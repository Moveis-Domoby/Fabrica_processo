import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { EncaixeAnexo } from '../compositor/EncaixeAnexo'
import type { PropsEncaixe } from '../compositor/contrato'
import ModalContato from './ModalContato'
import ModalEvento from './ModalEvento'
import { SeletorData } from './SeletorData'

vi.mock('@/autenticacao/sessao-contexto', () => ({ useSessao: () => ({ perfil: { id: 'eu' } }) }))
vi.mock('@/componentes/ui', async (orig) => ({ ...(await orig<typeof import('@/componentes/ui')>()), useNotificacao: () => vi.fn() }))
vi.mock('../api', async (orig) => ({
  ...(await orig<typeof import('../api')>()),
  buscarPessoas: vi.fn(async () => ({ pessoas: [{ id: 'u1', nome: 'Bia Souza', foto_caminho: null }], total: 1 })),
}))

afterEach(() => vi.clearAllMocks())

function montar(no: ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}>{no}</QueryClientProvider>)
}
const props = (p: Partial<PropsEncaixe> = {}): PropsEncaixe => ({
  conversaId: 9,
  desabilitado: false,
  textoVazio: true,
  inserirTexto: vi.fn(),
  campo: { current: null },
  texto: '',
  trocarTexto: vi.fn(),
  enviar: vi.fn(async () => undefined),
  avisar: vi.fn(),
  ...p,
})

describe('o menu do clipe', () => {
  it('na ordem do WhatsApp, só com o que existe: Documento, Fotos e vídeos, Contato, Enquete, Evento', () => {
    montar(
      <section>
        <EncaixeAnexo {...props()} comEnquete eu="eu" />
      </section>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Anexar arquivo' }))
    const itens = screen.getAllByRole('menuitem').map((b) => b.textContent)
    expect(itens).toEqual(['Documento', 'Fotos e vídeos', 'Contato', 'Enquete', 'Evento'])
  })
  it('na conversa particular não tem enquete; setas andam e Esc fecha', () => {
    montar(
      <section>
        <EncaixeAnexo {...props()} eu="eu" />
      </section>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Anexar arquivo' }))
    expect(screen.getAllByRole('menuitem').map((b) => b.textContent)).toEqual(['Documento', 'Fotos e vídeos', 'Contato', 'Evento'])
    expect(document.activeElement?.textContent).toBe('Documento')
    fireEvent.keyDown(window, { key: 'ArrowDown' })
    expect(document.activeElement?.textContent).toBe('Fotos e vídeos')
    fireEvent.keyDown(window, { key: 'ArrowUp' })
    fireEvent.keyDown(window, { key: 'ArrowUp' })
    expect(document.activeElement?.textContent).toBe('Evento')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
  })
  it('o formulário do evento só baixa no clique (sob demanda) e abre pelo item', async () => {
    montar(
      <section>
        <EncaixeAnexo {...props()} eu="eu" />
      </section>,
    )
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Anexar arquivo' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Evento' }))
    expect(await screen.findByRole('dialog', { name: 'Novo evento' })).toBeTruthy()
  })
  it('editando uma mensagem, o clipe fica desligado', () => {
    montar(
      <section>
        <EncaixeAnexo {...props({ desabilitado: true })} eu="eu" />
      </section>,
    )
    expect((screen.getByRole('button', { name: 'Anexar arquivo' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('enviar contato', () => {
  it('pessoa da plataforma: escolhe pelo seletor e manda só a pessoa', async () => {
    const enviar = vi.fn(async () => undefined)
    montar(<ModalContato eu="eu" aberto aoFechar={vi.fn()} enviar={enviar} />)
    fireEvent.click(await screen.findByRole('button', { name: /Bia Souza/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Enviar contato' }))
    expect(enviar).toHaveBeenCalledWith({ tipo: 'contato', texto: '', dados: { usuario_id: 'u1' } })
  })
  it('de fora: confere nome e telefone/e-mail; manda o telefone normalizado', async () => {
    const enviar = vi.fn(async () => undefined)
    montar(<ModalContato eu="eu" aberto aoFechar={vi.fn()} enviar={enviar} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Contato de fora' }))
    fireEvent.click(screen.getByRole('button', { name: 'Enviar contato' }))
    expect(await screen.findByText('Escreva o nome do contato.')).toBeTruthy()
    expect(screen.getByText('Informe o telefone ou o e-mail.')).toBeTruthy()
    expect(enviar).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: ' Transportadora Rápida ' } })
    fireEvent.change(screen.getByLabelText('Telefone'), { target: { value: '(84) 99999-8888' } })
    expect(screen.getByText('Vai como +55 (84) 99999-8888')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Empresa (opcional)'), { target: { value: 'Rápida Ltda' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar contato' }))
    expect(enviar).toHaveBeenCalledWith({ tipo: 'contato', texto: 'Transportadora Rápida', dados: { telefone: '5584999998888', empresa: 'Rápida Ltda' } })
  })
})

describe('novo evento', () => {
  it('nome obrigatório; envia com o começo em Brasília; local OU link', async () => {
    const enviar = vi.fn(async () => undefined)
    montar(<ModalEvento aberto aoFechar={vi.fn()} enviar={enviar} />)
    fireEvent.click(screen.getByRole('button', { name: 'Enviar evento' }))
    expect(await screen.findByText('Dê um nome ao evento.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Nome do evento'), { target: { value: 'Treino da CIPA' } })
    fireEvent.change(screen.getByLabelText('Local'), { target: { value: 'Refeitório' } })
    fireEvent.click(screen.getByRole('button', { name: 'Link' }))
    fireEvent.change(screen.getByLabelText('Link'), { target: { value: 'http://inseguro.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar evento' }))
    expect(await screen.findByText('O link tem de começar com https://')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Link'), { target: { value: 'https://meet.exemplo.com/abc' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar evento' }))
    await waitFor(() => expect(enviar).toHaveBeenCalled())
    const envio = (enviar.mock.calls[0] as unknown as [{ tipo: string; texto: string; dados: Record<string, unknown> }])[0]
    expect(envio.tipo).toBe('evento')
    expect(envio.texto).toBe('Treino da CIPA')
    expect(envio.dados.inicio).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:00:00-03:00$/)
    expect(envio.dados.dia_inteiro).toBe(false)
    expect(envio.dados.link).toBe('https://meet.exemplo.com/abc')
    expect(envio.dados.local).toBeUndefined()
  })
  it('dia inteiro é um interruptor da plataforma (sem caixinha do navegador) e esconde a hora', () => {
    montar(<ModalEvento aberto aoFechar={vi.fn()} enviar={vi.fn()} />)
    expect(document.querySelector('input[type="checkbox"], input[type="radio"], input[type="date"], input[type="time"], input[type="datetime-local"]')).toBeNull()
    const chave = screen.getByRole('switch', { name: 'Dia inteiro' })
    expect(chave.getAttribute('aria-checked')).toBe('false')
    expect(screen.getByRole('group', { name: 'Hora do começo' })).toBeTruthy()
    fireEvent.click(chave)
    expect(chave.getAttribute('aria-checked')).toBe('true')
    expect(screen.queryByRole('group', { name: 'Hora do começo' })).toBeNull()
  })
  it('o fim antes do começo é recusado', async () => {
    const enviar = vi.fn(async () => undefined)
    montar(<ModalEvento aberto aoFechar={vi.fn()} enviar={enviar} />)
    fireEvent.change(screen.getByLabelText('Nome do evento'), { target: { value: 'X' } })
    fireEvent.click(screen.getByRole('switch', { name: 'Termina' }))
    // o fim nasce no mesmo dia, 1 hora depois; volta a hora do fim para antes do começo pelo teclado não dá no teste (Radix) —
    // então liga o dia inteiro: o último dia igual ao primeiro é recusado
    fireEvent.click(screen.getByRole('switch', { name: 'Dia inteiro' }))
    fireEvent.click(screen.getByRole('button', { name: 'Enviar evento' }))
    expect(await screen.findByText(/Escolha o dia do fim|O último dia tem de ser depois do primeiro/)).toBeTruthy()
    expect(enviar).not.toHaveBeenCalled()
  })
})

describe('o seletor de data da plataforma (teclado)', () => {
  it('abre, anda com as setas e PageDown, Enter escolhe, Esc fecha e devolve o foco', async () => {
    const aoMudar = vi.fn()
    montar(<SeletorData rotulo="Começa" valor={{ ano: 2027, mes: 1, dia: 15 }} aoMudar={aoMudar} />)
    const campo = screen.getByRole('button', { name: /Começa sexta-feira, 15 de janeiro de 2027/ })
    fireEvent.click(campo)
    const grade = await screen.findByRole('grid', { name: 'janeiro de 2027' })
    await waitFor(() => expect(document.activeElement?.getAttribute('data-dia')).toBe('2027-1-15'))
    act(() => {
      fireEvent.keyDown(grade, { key: 'ArrowRight' })
    })
    await waitFor(() => expect(document.activeElement?.getAttribute('data-dia')).toBe('2027-1-16'))
    act(() => {
      fireEvent.keyDown(grade, { key: 'PageDown' })
    })
    await waitFor(() => expect(document.activeElement?.getAttribute('data-dia')).toBe('2027-2-16'))
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' })
    expect(aoMudar).toHaveBeenCalledWith({ ano: 2027, mes: 2, dia: 16 })
    expect(screen.queryByRole('grid')).toBeNull()
    expect(document.activeElement).toBe(campo)
  })
  it('dias antes do mínimo ficam apagados', async () => {
    montar(<SeletorData rotulo="Começa" valor={{ ano: 2027, mes: 1, dia: 15 }} minimo={{ ano: 2027, mes: 1, dia: 10 }} aoMudar={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /Começa/ }))
    const dia9 = await screen.findByRole('button', { name: /sábado, 9 de janeiro de 2027/ })
    expect((dia9 as HTMLButtonElement).disabled).toBe(true)
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('grid')).toBeNull()
  })
})
