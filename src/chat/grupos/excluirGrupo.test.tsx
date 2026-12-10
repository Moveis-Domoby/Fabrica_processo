import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ProvedorNotificacao } from '@/componentes/ui'
import type { ConversaResumo } from '../tipos'
import { chaveConversa, chaveConversas, chaveMensagens } from '../consultas'
import type { DadosConversa } from './tipos'

/**
 * SESSAO-71 (o dono, 03/12): excluir grupo (só quem criou), o grupo excluído
 * na lista de quem estava ("Grupo excluído", sem mensagens), apagar da lista
 * e a leitura do super admin (registro das portas próprias).
 */
const api = vi.hoisted(() => ({
  dados: null as unknown,
  excluir: vi.fn(),
  apagar: vi.fn(),
}))
vi.mock('@/autenticacao/sessao-contexto', () => ({ useSessao: () => ({ perfil: { id: 'eu', nivel: 'operador', permissoes: [] } }) }))
vi.mock('./api', async (original) => ({
  ...(await original<typeof import('./api')>()),
  dadosDaConversa: async () => api.dados,
  excluirGrupo: (id: number) => api.excluir(id),
  apagarDaLista: (id: number) => api.apagar(id),
}))
vi.mock('./fotoGrupo', () => ({ useFotoDoGrupo: () => null, enviarFotoDoGrupo: vi.fn(), espalharFotoDoGrupo: vi.fn() }))
vi.mock('./ListaDeMembros', () => ({ ListaDeMembros: () => <p>membros</p> }))
vi.mock('./EncaixeMidiaDaConversa', () => ({ EncaixeMidiaDaConversa: () => null }))

import { DadosDaConversa } from './DadosDaConversa'
import { PainelGrupoExcluido } from './PainelGrupoExcluido'
import { aplicarExclusao, quandoExcluiu } from './exclusao'
import { ehSoLeitura, marcarSoLeitura } from '../soLeitura'

afterEach(() => {
  cleanup()
  api.excluir.mockReset()
  api.apagar.mockReset()
})

const dadosDoGrupo = (pode: boolean): DadosConversa => ({
  conversa_id: 9,
  tipo: 'canal',
  nome: 'Montagem',
  descricao: null,
  foto_caminho: null,
  visibilidade: 'privado',
  so_admins_enviam: false,
  so_admins_editam: true,
  obrigatorio: false,
  padrao: false,
  chamadas: 'todos',
  criada_por: pode ? 'eu' : 'ana',
  criada_em: '2026-12-01T10:00:00Z',
  membros: 3,
  administradores: 1,
  membros_pagina: [],
  publico_setores: null,
  eu: {
    papel: pode ? 'administrador' : 'membro',
    administra: pode,
    pode_editar: pode,
    pode_escrever: true,
    criador: pode,
    pode_ligar: false,
    pode_excluir: pode,
    pode_sair: true,
    admin_plataforma: false,
  },
})

const resumo = (p: Partial<ConversaResumo> = {}): ConversaResumo =>
  ({
    conversa_id: 9,
    tipo: 'canal',
    titulo: 'Montagem',
    foto_caminho: '9/grupo/a.webp',
    outro_id: null,
    outro_ativo: null,
    papel: 'membro',
    pode_escrever: true,
    administra: false,
    membros: 3,
    atividade_em: '2026-12-03T07:00:00Z',
    ultima_id: 55,
    ultima_previa: 'segredo do grupo',
    ultima_autor_id: 'ana',
    ultima_autor_nome: 'Ana',
    ultima_lida_id: 50,
    nao_lidas: 5,
    fixada_em: null,
    marcada_nao_lida: false,
    total_nao_lidas: 5,
    ...p,
  }) as ConversaResumo

function Envolver({ cliente, children }: { cliente: QueryClient; children: ReactNode }) {
  return (
    <QueryClientProvider client={cliente}>
      <ProvedorNotificacao>{children}</ProvedorNotificacao>
    </QueryClientProvider>
  )
}

describe('excluir o grupo (só quem criou)', () => {
  it('quem não criou não vê a área de perigo', async () => {
    api.dados = dadosDoGrupo(false)
    render(
      <Envolver cliente={new QueryClient()}>
        <DadosDaConversa conversaId={9} eu="eu" aoFechar={vi.fn()} aoIrPara={vi.fn()} aoSilenciar={vi.fn()} aoSair={vi.fn()} />
      </Envolver>,
    )
    await screen.findByText('Montagem')
    expect(screen.queryByText('Área de perigo')).toBeNull()
    expect(screen.queryByRole('button', { name: /Excluir grupo/ })).toBeNull()
  })

  it('quem criou confirma com o texto do dono; a lista e a conversa trocam na hora', async () => {
    api.dados = dadosDoGrupo(true)
    api.excluir.mockResolvedValue({ conversa_id: 9, excluida_em: '2026-12-03T07:30:00Z', excluida_por_nome: 'Eu', pessoas: 3 })
    const cliente = new QueryClient()
    cliente.setQueryData(chaveConversas('eu'), { pages: [{ itens: [resumo()], totalNaoLidas: 5, proximo: null }], pageParams: [null] })
    cliente.setQueryData(chaveMensagens('eu', 9), { pages: [], pageParams: [] })
    render(
      <Envolver cliente={cliente}>
        <DadosDaConversa conversaId={9} eu="eu" aoFechar={vi.fn()} aoIrPara={vi.fn()} aoSilenciar={vi.fn()} aoSair={vi.fn()} />
      </Envolver>,
    )
    expect(await screen.findByText('Área de perigo')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Excluir grupo' }))
    const janela = await screen.findByRole('dialog')
    expect(within(janela).getByRole('heading', { name: 'Excluir o grupo “Montagem”?' })).not.toBeNull()
    expect(
      within(janela).getByText(
        'Todos saem do grupo, ninguém mais poderá mandar mensagens nem ver o que foi conversado. Cada pessoa vê o grupo como excluído até apagá-lo da própria lista.',
      ),
    ).not.toBeNull()
    expect(within(janela).getByRole('button', { name: 'Cancelar' })).not.toBeNull()
    fireEvent.click(within(janela).getByRole('button', { name: 'Excluir grupo' }))
    await waitFor(() => expect(api.excluir).toHaveBeenCalledWith(9))
    await waitFor(() => {
      const c = cliente.getQueryData<{ pages: { itens: ConversaResumo[] }[] }>(chaveConversas('eu'))!.pages[0].itens[0]
      expect(c.excluida_em).toBe('2026-12-03T07:30:00Z')
    })
    const c = cliente.getQueryData<{ pages: { itens: ConversaResumo[]; totalNaoLidas: number }[] }>(chaveConversas('eu'))!.pages[0]
    expect(c.itens[0].ultima_previa).toBeNull()
    expect(c.itens[0].nao_lidas).toBe(0)
    expect(c.itens[0].foto_caminho).toBeNull()
    expect(c.totalNaoLidas).toBe(0) // as não lidas do grupo saem do contador
    expect(cliente.getQueryData(chaveMensagens('eu', 9))).toBeUndefined()
  })
})

describe('o grupo excluído na lista de quem estava', () => {
  it('o aviso ao vivo troca a linha e o resumo no lugar (sem reler nada)', () => {
    const cliente = new QueryClient()
    cliente.setQueryData(chaveConversas('eu'), { pages: [{ itens: [resumo()], totalNaoLidas: 5, proximo: null }], pageParams: [null] })
    cliente.setQueryData(chaveConversa('eu', 9), resumo())
    aplicarExclusao(cliente, 'eu', 9, '2026-12-03T07:30:00Z', 'Ana')
    expect(cliente.getQueryData<ConversaResumo>(chaveConversa('eu', 9))).toMatchObject({
      excluida_em: '2026-12-03T07:30:00Z',
      excluida_por_nome: 'Ana',
      pode_escrever: false,
      ultima_previa: null,
    })
  })

  it('abrir mostra só quem excluiu e quando, e o "Apagar da minha lista" (com confirmação)', async () => {
    api.apagar.mockResolvedValue(undefined)
    const cliente = new QueryClient()
    cliente.setQueryData(chaveConversas('eu'), {
      pages: [{ itens: [resumo({ excluida_em: '2026-12-03T07:30:00Z', excluida_por_nome: 'Ana' })], totalNaoLidas: 0, proximo: null }],
      pageParams: [null],
    })
    render(
      <Envolver cliente={cliente}>
        <PainelGrupoExcluido conversa={resumo({ excluida_em: '2026-12-03T07:30:00Z', excluida_por_nome: 'Ana' })} eu="eu" />
      </Envolver>,
    )
    const aviso = screen.getByRole('status')
    expect(aviso.textContent).toBe(`Este grupo foi excluído por Ana em ${quandoExcluiu('2026-12-03T07:30:00Z')}.`)
    expect(screen.queryByText(/segredo/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Apagar da minha lista' }))
    const janela = await screen.findByRole('dialog')
    fireEvent.click(within(janela).getByRole('button', { name: 'Apagar da minha lista' }))
    await waitFor(() => expect(api.apagar).toHaveBeenCalledWith(9))
    await waitFor(() =>
      expect(cliente.getQueryData<{ pages: { itens: ConversaResumo[] }[] }>(chaveConversas('eu'))!.pages[0].itens).toHaveLength(0),
    )
  })

  it('a data sai em Brasília, por extenso', () => {
    expect(quandoExcluiu('2026-12-03T02:30:00Z')).toBe('2 de dezembro de 2026')
  })
})

describe('o grupo vazio do super admin (só leitura)', () => {
  it('as leituras daquela conversa vão pelas portas dele', () => {
    expect(ehSoLeitura(4242)).toBe(false)
    marcarSoLeitura(4242)
    marcarSoLeitura(4242)
    expect(ehSoLeitura(4242)).toBe(true)
    expect(ehSoLeitura(4243)).toBe(false)
  })
})
