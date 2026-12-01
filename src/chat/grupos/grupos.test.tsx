import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { CacheMensagens } from '../cacheMensagens'
import type { MensagemChat } from '../tipos'
import { TextoFormatado } from '../mensagem/formatacao'
import { previaDoTipo } from '../mensagem/previa'
import { aplicarCiencia, aplicarVoto, resumoComDadosNovos, votoOtimista } from './cacheGrupos'
import { ContextoConversaGrupo } from './contextoConversa'
import type { ContextoDaConversa } from './contextoConversa'
import { fraseDoSistema, listaDeNomes } from './frasesSistema'
import MensagemEnquete from './MensagemEnquete'
import { MensagemTextoDoGrupo } from './desenhos'

vi.mock('@/autenticacao/sessao-contexto', () => ({ useSessao: () => ({ perfil: { id: 'eu' } }) }))

const EU = 'eu'
const msg = (p: Partial<MensagemChat>): MensagemChat => ({
  id: 1,
  conversa_id: 9,
  autor_id: 'ana',
  autor_nome: 'Ana',
  autor_foto: null,
  tipo: 'texto',
  texto: 'oi',
  criada_em: '2026-12-01T10:00:00Z',
  ...p,
})
const cache = (m: MensagemChat): CacheMensagens => ({
  pages: [{ mensagens: [m], fixadas: [], min_lida: 0, ponteiro: 0 }],
  pageParams: [null],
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
  ...p,
})

describe('frases das mensagens de sistema (montadas na tela)', () => {
  const c = { eu: EU, autorId: 'ana', autorNome: 'Ana' }
  it('adicionou, com "você" e "e mais N"', () => {
    expect(fraseDoSistema({ acao: 'membro_adicionado', alvos: [{ id: 'b', nome: 'Bruno' }], qtd: 1 }, c, null)).toBe('Ana adicionou Bruno')
    expect(fraseDoSistema({ acao: 'membro_adicionado', alvos: [{ id: 'eu', nome: 'Eu' }, { id: 'b', nome: 'Bruno' }], qtd: 2 }, c, null)).toBe(
      'Ana adicionou você e Bruno',
    )
    expect(listaDeNomes([{ id: 'a', nome: 'A' }, { id: 'b', nome: 'B' }, { id: 'c', nome: 'C' }, { id: 'd', nome: 'D' }, { id: 'e', nome: 'E' }], 7, EU)).toBe(
      'A, B e mais 5',
    )
  })
  it('virou administrador, saiu, regras e o texto guardado como reserva', () => {
    expect(fraseDoSistema({ acao: 'admin_promovido', alvos: [{ id: 'eu', nome: 'Eu' }] }, c, null)).toBe('Você agora é administrador')
    expect(fraseDoSistema({ acao: 'saiu' }, { ...c, autorId: 'eu' }, null)).toBe('Você saiu')
    expect(fraseDoSistema({ acao: 'so_admins_enviam', ligado: true }, c, null)).toBe('Ana mudou: só administradores enviam mensagens')
    expect(fraseDoSistema({ acao: 'nome', nome: 'Montagem' }, c, null)).toBe('Ana mudou o nome para “Montagem”')
    expect(fraseDoSistema({ acao: 'acao_que_ainda_nao_existe' }, c, 'Atualização do grupo')).toBe('Atualização do grupo')
  })
  it('ação com alguém mas sem alvo (mensagem antiga): o texto guardado, nunca "0 pessoas"', () => {
    expect(fraseDoSistema({ acao: 'membro_adicionado' }, c, 'Ana Souza adicionou Davi Rocha')).toBe('Ana Souza adicionou Davi Rocha')
    expect(fraseDoSistema({ acao: 'membro_removido', qtd: 0 }, c, 'Atualização do grupo')).toBe('Atualização do grupo')
    expect(fraseDoSistema({ acao: 'criou', nome: 'X' }, c, null)).toBe('Ana criou o grupo “X”')
  })
  it('a prévia da lista sai da ação (sem os nomes)', () => {
    expect(previaDoTipo({ tipo: 'sistema', texto: 'Atualização do grupo', previaDados: { acao: 'membro_adicionado' } })).toBe('Pessoas adicionadas')
  })
})

describe('o cache com os eventos da frente (sem reler)', () => {
  const enquete = msg({ tipo: 'enquete', dados: { opcoes: ['a', 'b'], multipla: false }, enquete: { contagem: [1, 0], votantes: 1, minhas: [0] } })
  it('voto de outra pessoa troca a contagem e mantém o MEU voto', () => {
    const c = aplicarVoto(cache(enquete), { mensagem_id: 1, contagem: [1, 1], votantes: 2, usuario_id: 'bruno', opcoes: [1] }, EU)
    expect(c?.pages[0].mensagens[0].enquete).toEqual({ contagem: [1, 1], votantes: 2, minhas: [0] })
  })
  it('meu voto otimista troca a opção sem contar duas vezes', () => {
    expect(votoOtimista(enquete, [1])).toEqual({ contagem: [0, 1], votantes: 1, minhas: [1] })
    expect(votoOtimista(enquete, [])).toEqual({ contagem: [0, 0], votantes: 0, minhas: [] })
  })
  it('a ciência sobe a contagem e marca a minha', () => {
    const c = aplicarCiencia(cache(msg({ ciencia: { qtd: 2, minha: false } })), { mensagem_id: 1, qtd: 3, usuario_id: EU }, EU)
    expect(c?.pages[0].mensagens[0].ciencia).toEqual({ qtd: 3, minha: true })
  })
  it('"só admins enviam" ligado fecha o compositor de quem não administra', () => {
    const r = resumoComDadosNovos(
      { conversa_id: 9, tipo: 'canal', administra: false, pode_escrever: true } as never,
      { so_admins_enviam: true, nome: 'Novo' },
    )
    expect(r.pode_escrever).toBe(false)
    expect(r.titulo).toBe('Novo')
  })
})

describe('as bolhas desta frente', () => {
  it('enquete: barras, o meu voto marcado e tocar vota (escolha única troca)', () => {
    const votar = vi.fn()
    const m = msg({ tipo: 'enquete', texto: 'Almoço?', dados: { opcoes: ['11h', '12h'], multipla: false }, enquete: { contagem: [2, 1], votantes: 3, minhas: [0] } })
    render(
      <ContextoConversaGrupo.Provider value={ctx({ votar })}>
        <MensagemEnquete mensagem={m} minha={false} souAdmin={false} />
      </ContextoConversaGrupo.Provider>,
    )
    expect(screen.getByRole('radio', { name: /11h: 2 votos, seu voto/ })).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(screen.getByRole('radio', { name: /12h/ }))
    expect(votar).toHaveBeenCalledWith(m, [1])
    expect(screen.getByText('3 pessoas votaram')).toBeInTheDocument()
  })
  it('enquete encerrada: não vota mais', () => {
    const m = msg({ tipo: 'enquete', texto: 'X?', dados: { opcoes: ['a', 'b'], multipla: true, encerrada: true } })
    render(
      <ContextoConversaGrupo.Provider value={ctx()}>
        <MensagemEnquete mensagem={m} minha souAdmin={false} />
      </ContextoConversaGrupo.Provider>,
    )
    expect(screen.getByText('Enquete encerrada')).toBeInTheDocument()
    expect(screen.getAllByRole('checkbox')[0]).toBeDisabled()
    expect(screen.queryByText('Encerrar')).not.toBeInTheDocument()
  })
  it('aviso com ciência: "Li e estou ciente" para quem lê; "visto por N" no canal', () => {
    const confirmarCiencia = vi.fn()
    const m = msg({ texto: 'Use óculos', dados: { pedir_ciencia: true }, ciencia: { qtd: 4, minha: false }, vistos: 7 })
    render(
      <ContextoConversaGrupo.Provider value={ctx({ tipo: 'avisos', confirmarCiencia })}>
        <MensagemTextoDoGrupo mensagem={m} minha={false} souAdmin={false} />
      </ContextoConversaGrupo.Provider>,
    )
    expect(screen.getByText('Confirme que leu este aviso')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Li e estou ciente/ }))
    expect(confirmarCiencia).toHaveBeenCalledWith(m)
    expect(screen.getByText('Visto por 7')).toBeInTheDocument()
  })
  it('aviso confirmado vira "Você confirmou"; quem publicou vê quantos confirmaram', () => {
    const verCiencias = vi.fn()
    const m = msg({ texto: 'Regra', dados: { pedir_ciencia: true }, ciencia: { qtd: 12, minha: false } })
    render(
      <ContextoConversaGrupo.Provider value={ctx({ tipo: 'avisos', podePublicar: true, verCiencias })}>
        <MensagemTextoDoGrupo mensagem={m} minha souAdmin={false} />
      </ContextoConversaGrupo.Provider>,
    )
    fireEvent.click(screen.getByRole('button', { name: /12 confirmaram · ver quem falta/ }))
    expect(verCiencias).toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: /Li e estou ciente/ })).not.toBeInTheDocument()
  })
  it('menções destacadas na bolha (@todos e @Nome Sobrenome), sem HTML do usuário', () => {
    const { container } = render(<TextoFormatado texto={'Oi @Ana Souza e @todos, <b>x</b>'} mencoes />)
    const marcas = [...container.querySelectorAll('[data-mencao]')].map((e) => e.textContent)
    expect(marcas).toEqual(['@Ana Souza', '@todos'])
    expect(container.querySelector('b')).toBeNull()
  })
})
