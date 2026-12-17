import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import type { CacheMensagens } from '../cacheMensagens'
import { aplicarVoto } from '../grupos/cacheGrupos'
import { ContextoConversaGrupo } from '../grupos/contextoConversa'
import type { ContextoDaConversa } from '../grupos/contextoConversa'
import { previaDadosDe, previaDoTipo } from '../mensagem/previa'
import { porTipo } from '../mensagem/porTipo'
import type { MensagemChat } from '../tipos'
import { previaDoAviso } from '../../../supabase/functions/chat-push/nucleo'
import {
  dataExiste,
  emailValido,
  encerrado,
  gerarIcs,
  horarioDoEvento,
  isoDeBrasilia,
  linkWhatsApp,
  nomeDoArquivoIcs,
  normalizarTelefone,
  partesEmBrasilia,
  respostaOtimista,
  telefoneNaTela,
  temMarcacao,
  terminaEm,
} from './formato'
import { comparar, somar, somarMeses } from './dias'

const responderEvento = vi.fn()
const cancelarEvento = vi.fn()
vi.mock('./api', () => ({
  responderEvento: (...a: unknown[]) => responderEvento(...a),
  cancelarEvento: (...a: unknown[]) => cancelarEvento(...a),
  editarEvento: vi.fn(),
}))
const abrirParticular = vi.fn()
vi.mock('../api', async (orig) => ({ ...(await orig<typeof import('../api')>()), abrirParticular: (...a: unknown[]) => abrirParticular(...a) }))
vi.mock('@/autenticacao/sessao-contexto', () => ({ useSessao: () => ({ perfil: { id: 'eu' } }) }))
vi.mock('@/componentes/ui', async (orig) => ({ ...(await orig<typeof import('@/componentes/ui')>()), useNotificacao: () => vi.fn() }))

afterEach(() => {
  vi.clearAllMocks()
})

const EU = 'eu'
const msg = (p: Partial<MensagemChat>): MensagemChat => ({
  id: 7,
  conversa_id: 9,
  autor_id: 'ana',
  autor_nome: 'Ana',
  autor_foto: null,
  tipo: 'texto',
  texto: 'oi',
  criada_em: '2026-12-01T10:00:00Z',
  ...p,
})
const ctx = (p: Partial<ContextoDaConversa> = {}): ContextoDaConversa => ({
  eu: EU,
  conversaId: 9,
  tipo: 'canal',
  podePublicar: false,
  votar: vi.fn(),
  encerrarEnquete: vi.fn(),
  verVotos: vi.fn(),
  confirmarCiencia: vi.fn(),
  verCiencias: vi.fn(),
  trocarEnquete: vi.fn(),
  trocarMensagem: vi.fn(),
  abrirConversa: vi.fn(),
  ...p,
})
function montar(no: ReactNode, contexto: ContextoDaConversa | null = ctx()) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <ContextoConversaGrupo.Provider value={contexto}>{no}</ContextoConversaGrupo.Provider>
    </QueryClientProvider>,
  )
}
const daqui = (dias: number, horas = 0) => new Date(Date.now() + dias * 864e5 + horas * 36e5).toISOString()

describe('telefone, e-mail e marcação (o que o banco aceita)', () => {
  it('normaliza o telefone brasileiro e o de fora (só números, com o código do país)', () => {
    expect(normalizarTelefone('(84) 99999-8888')).toBe('5584999998888')
    expect(normalizarTelefone('084 3333-4444')).toBe('558433334444')
    expect(normalizarTelefone('+55 84 99999-8888')).toBe('5584999998888')
    expect(normalizarTelefone('55 84 99999 8888')).toBe('5584999998888')
    expect(normalizarTelefone('+1 415 555 0100')).toBe('14155550100')
    expect(normalizarTelefone('0044 20 7946 0958')).toBe('442079460958')
    expect(normalizarTelefone('123')).toBeNull()
    expect(normalizarTelefone('')).toBeNull()
  })
  it('mostra o telefone do jeito do galpão e monta o link do WhatsApp', () => {
    expect(telefoneNaTela('5584999998888')).toBe('+55 (84) 99999-8888')
    expect(telefoneNaTela('558433334444')).toBe('+55 (84) 3333-4444')
    expect(telefoneNaTela('14155550100')).toBe('+14155550100')
    expect(linkWhatsApp('5584999998888')).toBe('https://wa.me/5584999998888')
  })
  it('e-mail e marcação de página', () => {
    expect(emailValido('compras@fornecedor.com.br')).toBe(true)
    expect(emailValido('sem-arroba')).toBe(false)
    expect(temMarcacao('<script>x</script>')).toBe(true)
    expect(temMarcacao('3 < 4 e 5 > 2')).toBe(false)
  })
})

describe('datas em Brasília e o fim do evento', () => {
  it('as partes e o ISO com o fuso de Brasília', () => {
    expect(isoDeBrasilia({ ano: 2026, mes: 12, dia: 10, hora: 14, minuto: 5 })).toBe('2026-12-10T14:05:00-03:00')
    expect(partesEmBrasilia('2026-12-10T17:05:00Z')).toEqual({ ano: 2026, mes: 12, dia: 10, hora: 14, minuto: 5 })
    expect(dataExiste(2026, 2, 31)).toBe(false)
    expect(dataExiste(2028, 2, 29)).toBe(true)
  })
  it('termina: o fim; sem fim, o começo; dia inteiro, a meia-noite depois do último dia', () => {
    expect(terminaEm({ inicio: '2026-12-10T14:00:00-03:00', dia_inteiro: false }).toISOString()).toBe('2026-12-10T17:00:00.000Z')
    expect(terminaEm({ inicio: '2026-12-10T14:00:00-03:00', fim: '2026-12-10T16:00:00-03:00', dia_inteiro: false }).toISOString()).toBe('2026-12-10T19:00:00.000Z')
    expect(terminaEm({ inicio: '2026-12-31T00:00:00-03:00', dia_inteiro: true }).toISOString()).toBe('2027-01-01T03:00:00.000Z')
    expect(encerrado({ inicio: daqui(-1), dia_inteiro: false })).toBe(true)
    expect(encerrado({ inicio: daqui(1), dia_inteiro: false })).toBe(false)
  })
  it('o horário do cartão', () => {
    expect(horarioDoEvento({ inicio: '2026-12-10T14:00:00-03:00', fim: '2026-12-10T16:30:00-03:00', dia_inteiro: false })).toBe('14:00 – 16:30')
    expect(horarioDoEvento({ inicio: '2026-12-10T00:00:00-03:00', dia_inteiro: true })).toBe('Dia inteiro')
    expect(horarioDoEvento({ inicio: '2026-12-10T14:00:00-03:00', dia_inteiro: false })).toBe('14:00')
  })
  it('as contas do calendário (mês curto, virada de ano)', () => {
    expect(somarMeses({ ano: 2026, mes: 1, dia: 31 }, 1)).toEqual({ ano: 2026, mes: 2, dia: 28 })
    expect(somar({ ano: 2026, mes: 12, dia: 31 }, 1)).toEqual({ ano: 2027, mes: 1, dia: 1 })
    expect(comparar({ ano: 2026, mes: 12, dia: 1 }, { ano: 2026, mes: 11, dia: 30 })).toBeGreaterThan(0)
  })
})

describe('o arquivo de agenda (.ics), gerado no navegador', () => {
  const agora = new Date('2026-12-03T12:00:00Z')
  it('evento com hora: início e fim em UTC, local, lembrete 30 min antes, linhas CRLF', () => {
    const ics = gerarIcs({
      id: 42,
      nome: 'Treino da CIPA; turno 1, galpão',
      dados: { inicio: '2026-12-10T14:00:00-03:00', fim: '2026-12-10T16:00:00-03:00', dia_inteiro: false, local: 'Refeitório', descricao: 'Levar o EPI\ne a ficha' },
      agora,
    })
    expect(ics).toContain('BEGIN:VCALENDAR\r\n')
    expect(ics).toContain('UID:evento-42@domoby.com.br')
    expect(ics).toContain('DTSTART:20261210T170000Z')
    expect(ics).toContain('DTEND:20261210T190000Z')
    expect(ics).toContain('SUMMARY:Treino da CIPA\\; turno 1\\, galpão')
    expect(ics).toContain('DESCRIPTION:Levar o EPI\\ne a ficha')
    expect(ics).toContain('LOCATION:Refeitório')
    expect(ics).toContain('TRIGGER:-PT30M')
    expect(ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true)
  })
  it('dia inteiro: datas sem hora (o fim é o dia seguinte), sem fim vira 1 hora', () => {
    const dia = gerarIcs({ id: 1, nome: 'Folga', dados: { inicio: '2026-12-24T00:00:00-03:00', dia_inteiro: true }, agora })
    expect(dia).toContain('DTSTART;VALUE=DATE:20261224')
    expect(dia).toContain('DTEND;VALUE=DATE:20261225')
    const semFim = gerarIcs({ id: 2, nome: 'X', dados: { inicio: '2026-12-10T14:00:00-03:00', dia_inteiro: false }, agora })
    expect(semFim).toContain('DTEND:20261210T180000Z')
  })
  it('link vai junto; nome de arquivo seguro', () => {
    const ics = gerarIcs({ id: 3, nome: 'Reunião', dados: { inicio: '2026-12-10T14:00:00-03:00', dia_inteiro: false, link: 'https://meet.exemplo.com/abc' }, agora })
    expect(ics).toContain('URL:https://meet.exemplo.com/abc')
    expect(nomeDoArquivoIcs('Reunião / CIPA: <dez>')).toBe('Reuniao CIPA dez.ics')
  })
})

describe('a prévia na lista, na citação e no aviso com o sistema fechado', () => {
  it('contato e evento', () => {
    expect(previaDoTipo({ tipo: 'contato', texto: '', previaDados: { nome: 'Bia Souza' } })).toBe('👤 Contato: Bia Souza')
    expect(previaDoTipo({ tipo: 'contato', texto: 'Transportadora Rápida', previaDados: null })).toBe('👤 Contato: Transportadora Rápida')
    expect(previaDoTipo({ tipo: 'evento', texto: 'Treino da CIPA', previaDados: null })).toBe('📅 Evento: Treino da CIPA')
    expect(previaDoTipo({ tipo: 'evento', texto: 'Treino', previaDados: { situacao: 'cancelado' } })).toBe('📅 Evento cancelado: Treino')
    expect(previaDoAviso('contato', '', { nome: 'Bia Souza' })).toBe('👤 Contato: Bia Souza')
    expect(previaDoAviso('evento', 'Treino da CIPA', null)).toBe('📅 Evento: Treino da CIPA')
  })
  it('a citação do contato da plataforma usa o nome do cartão', () => {
    const m = msg({ tipo: 'contato', texto: '', dados: { usuario_id: 'u1' }, contato: { usuario_id: 'u1', nome: 'Bia', foto_caminho: null, ativo: true, funcao: 'SECC' } })
    expect(previaDadosDe(m)).toEqual({ nome: 'Bia' })
  })
})

describe('as respostas do evento no cache (o evento "voto" de outra pessoa, sem reler)', () => {
  it('a conta do meu toque: troca de Vou para Talvez sem contar duas vezes; tocar de novo tira', () => {
    const antes = { contagem: [3, 1, 0], votantes: 4, minhas: [0] }
    expect(respostaOtimista(antes, 1)).toEqual({ contagem: [2, 2, 0], votantes: 4, minhas: [1] })
    expect(respostaOtimista(antes, null)).toEqual({ contagem: [2, 1, 0], votantes: 3, minhas: [] })
    expect(respostaOtimista({ contagem: [0, 0, 0], votantes: 0, minhas: [] }, 2)).toEqual({ contagem: [0, 0, 1], votantes: 1, minhas: [2] })
  })
  it('a resposta de outra pessoa ao vivo troca a contagem e mantém a MINHA', () => {
    const ev = msg({ tipo: 'evento', dados: { inicio: daqui(2), dia_inteiro: false }, enquete: { contagem: [1, 0, 0], votantes: 1, minhas: [0] } })
    const c: CacheMensagens = { pages: [{ mensagens: [ev], fixadas: [], min_lida: 0, ponteiro: 0 }], pageParams: [null] }
    const depois = aplicarVoto(c, { mensagem_id: 7, contagem: [2, 0, 0], votantes: 2, usuario_id: 'bia', opcoes: [0] }, EU)
    expect(depois?.pages[0].mensagens[0].enquete).toEqual({ contagem: [2, 0, 0], votantes: 2, minhas: [0] })
  })
})

describe('o cartão do evento', () => {
  const Corpo = porTipo.evento.Corpo
  const evento = (p: Partial<MensagemChat> = {}) =>
    msg({
      tipo: 'evento',
      texto: 'Treino da CIPA',
      autor_id: EU,
      dados: { inicio: daqui(2), fim: daqui(2, 2), dia_inteiro: false, local: 'Refeitório', descricao: 'Levar o EPI' },
      enquete: { contagem: [1, 0, 0], votantes: 1, minhas: [] },
      ...p,
    })
  it('mostra nome, data por extenso, local, a descrição recolhida e responde "Vou" (otimista)', async () => {
    responderEvento.mockResolvedValue({ contagem: [2, 0, 0], votantes: 2, minhas: [0] })
    const c = ctx()
    montar(<Corpo mensagem={evento()} minha souAdmin={false} />, c)
    expect(await screen.findByText('Treino da CIPA')).toBeTruthy()
    expect(screen.getByText('Refeitório')).toBeTruthy()
    expect(screen.queryByText('Levar o EPI')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Ver a descrição' }))
    expect(screen.getByText('Levar o EPI')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^Vou: 1/ }))
    expect(c.trocarEnquete).toHaveBeenCalledWith(7, { contagem: [2, 0, 0], votantes: 2, minhas: [0] })
    expect(responderEvento).toHaveBeenCalledWith(7, 0)
    expect(screen.getByRole('button', { name: 'Editar' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Cancelar evento' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Adicionar à agenda' })).toBeTruthy()
  })
  it('tocar de novo na minha resposta tira; falha do servidor volta como estava', async () => {
    responderEvento.mockRejectedValue(new Error('Este evento já terminou: as respostas não mudam mais.'))
    const c = ctx()
    const m = evento({ enquete: { contagem: [1, 0, 0], votantes: 1, minhas: [0] } })
    montar(<Corpo mensagem={m} minha souAdmin={false} />, c)
    const vou = await screen.findByRole('button', { name: /^Vou: 1, sua resposta/ })
    expect(vou.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(vou)
    expect(responderEvento).toHaveBeenCalledWith(7, null)
    await waitFor(() => expect(c.trocarEnquete).toHaveBeenLastCalledWith(7, m.enquete))
  })
  it('membro comum do grupo não edita nem cancela o evento de outra pessoa; o administrador sim', async () => {
    const outro = evento({ autor_id: 'ana' })
    const { unmount } = montar(<Corpo mensagem={outro} minha={false} souAdmin={false} />, ctx({ administra: false }))
    await screen.findByText('Treino da CIPA')
    expect(screen.queryByRole('button', { name: 'Editar' })).toBeNull()
    unmount()
    montar(<Corpo mensagem={outro} minha={false} souAdmin={false} />, ctx({ administra: true }))
    expect(await screen.findByRole('button', { name: 'Editar' })).toBeTruthy()
  })
  it('cancelado: riscado, "Cancelado", respostas congeladas, sem agenda nem editar', async () => {
    montar(<Corpo mensagem={evento({ dados: { inicio: daqui(2), dia_inteiro: false, cancelado: true } })} minha souAdmin={false} />)
    expect(await screen.findByText('Cancelado')).toBeTruthy()
    expect(screen.getByText('Treino da CIPA').className).toContain('line-through')
    expect((screen.getByRole('button', { name: /^Vou/ }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.queryByRole('button', { name: 'Adicionar à agenda' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Editar' })).toBeNull()
  })
  it('passou do horário: "Encerrado" e congelado', async () => {
    montar(<Corpo mensagem={evento({ dados: { inicio: daqui(-1), dia_inteiro: false } })} minha souAdmin={false} />)
    expect(await screen.findByText('Encerrado')).toBeTruthy()
    expect((screen.getByRole('button', { name: /^Talvez/ }) as HTMLButtonElement).disabled).toBe(true)
  })
  it('cancelar pede confirmação e troca o cartão no lugar', async () => {
    cancelarEvento.mockResolvedValue({ id: 7, dados: { inicio: daqui(2), dia_inteiro: false, cancelado: true } })
    const c = ctx()
    montar(<Corpo mensagem={evento()} minha souAdmin={false} />, c)
    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar evento' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Cancelar o evento?' })
    await act(async () => {
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar evento' }))
    })
    expect(cancelarEvento).toHaveBeenCalledWith(7)
    expect(c.trocarMensagem).toHaveBeenCalledWith({ id: 7, dados: { inicio: expect.any(String), dia_inteiro: false, cancelado: true } })
  })
})

describe('o cartão do contato', () => {
  const Corpo = porTipo.contato.Corpo
  it('da plataforma: foto, nome, setor e "Conversar" (abre a particular)', async () => {
    abrirParticular.mockResolvedValue(55)
    const c = ctx()
    montar(
      <Corpo
        mensagem={msg({ tipo: 'contato', texto: '', dados: { usuario_id: 'u1' }, contato: { usuario_id: 'u1', nome: 'Bia Souza', foto_caminho: null, ativo: true, funcao: 'SECC' } })}
        minha={false}
        souAdmin={false}
      />,
      c,
    )
    expect(await screen.findByText('Bia Souza')).toBeTruthy()
    expect(screen.getByText('SECC')).toBeTruthy()
    // sem o serviço de chamadas ligado, o "Ligar" não aparece
    expect(screen.queryByRole('button', { name: 'Ligar' })).toBeNull()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Conversar' }))
    })
    expect(abrirParticular).toHaveBeenCalledWith('u1')
    expect(c.abrirConversa).toHaveBeenCalledWith(55)
  })
  it('pessoa que saiu: "não está mais ativa", sem botões', async () => {
    montar(
      <Corpo
        mensagem={msg({ tipo: 'contato', texto: '', dados: { usuario_id: 'u1' }, contato: { usuario_id: 'u1', nome: 'Caio', foto_caminho: null, ativo: false, funcao: null } })}
        minha={false}
        souAdmin={false}
      />,
    )
    expect(await screen.findByText('Não está mais ativa na plataforma')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Conversar' })).toBeNull()
  })
  it('de fora: telefone formatado, "Abrir no WhatsApp" com wa.me e noopener, "Enviar e-mail"', async () => {
    montar(
      <Corpo
        mensagem={msg({ tipo: 'contato', texto: 'Transportadora Rápida', dados: { telefone: '5584999998888', email: 'frete@rapida.com.br', empresa: 'Rápida Ltda' } })}
        minha={false}
        souAdmin={false}
      />,
    )
    expect(await screen.findByText('+55 (84) 99999-8888')).toBeTruthy()
    const zap = screen.getByRole('link', { name: 'Abrir no WhatsApp' })
    expect(zap.getAttribute('href')).toBe('https://wa.me/5584999998888')
    expect(zap.getAttribute('rel')).toBe('noopener noreferrer')
    expect(screen.getByRole('link', { name: 'Enviar e-mail' }).getAttribute('href')).toBe('mailto:frete@rapida.com.br')
    expect(screen.getByRole('button', { name: 'Copiar' })).toBeTruthy()
  })
})
