import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { ProvedorNotificacao } from '@/componentes/ui'
import type { ConversaResumo } from '../tipos'
import { chaveConversas } from '../consultas'

/**
 * SESSAO-71 (revisão r1): apagar o grupo excluído da lista com ele aberto
 * FECHA o painel — nunca sobra a "conversa fantasma" ("Conta excluída", com a
 * caixa de escrever ligada). E a conversa que o banco diz que não é mais
 * minha não monta o painel normal.
 */
const api = vi.hoisted(() => ({ apagar: vi.fn(), buscarConversa: vi.fn() }))
vi.mock('@/autenticacao/sessao-contexto', () => ({ useSessao: () => ({ perfil: { id: 'eu', nivel: 'operador', permissoes: [] } }) }))
vi.mock('../contexto', () => ({ useChat: () => ({ pronto: true, definirConversaVisivel: () => undefined, totalNaoLidas: 0 }) }))
vi.mock('./api', async (original) => ({
  ...(await original<typeof import('./api')>()),
  apagarDaLista: (id: number) => api.apagar(id),
}))
vi.mock('../api', async (original) => ({
  ...(await original<typeof import('../api')>()),
  buscarConversa: (id: number) => api.buscarConversa(id),
  buscarConversas: async () => ({ itens: [], totalNaoLidas: 0, arquivadas: 0, proximo: null }),
}))

import { PainelConversa } from '../componentes/PainelConversa'

afterEach(() => {
  cleanup()
  api.apagar.mockReset()
  api.buscarConversa.mockReset()
})

const excluido = {
  conversa_id: 9,
  tipo: 'canal',
  titulo: 'Pintura — mutirão de sábado',
  foto_caminho: null,
  outro_id: null,
  outro_ativo: null,
  papel: 'membro',
  pode_escrever: false,
  administra: false,
  membros: 0,
  atividade_em: '2026-12-03T07:30:00Z',
  ultima_id: null,
  ultima_previa: null,
  ultima_autor_id: null,
  ultima_autor_nome: null,
  ultima_lida_id: 0,
  nao_lidas: 0,
  fixada_em: null,
  total_nao_lidas: 0,
  excluida_em: '2026-12-03T07:30:00Z',
  excluida_por_nome: 'Ana Souza',
  so_leitura: false,
} as unknown as ConversaResumo

function Pagina({ cliente }: { cliente: QueryClient }) {
  const [aberta, setAberta] = useState<number | null>(9)
  return (
    <QueryClientProvider client={cliente}>
      <ProvedorNotificacao>
        {aberta === null ? <p>lista de conversas</p> : <PainelConversa conversaId={aberta} aoVoltar={() => setAberta(null)} />}
      </ProvedorNotificacao>
    </QueryClientProvider>
  )
}

describe('apagar da lista com o grupo aberto (revisão r1)', () => {
  it('fecha o painel e não mostra a caixa de escrever', async () => {
    api.apagar.mockResolvedValue(undefined)
    api.buscarConversa.mockResolvedValue(null)
    const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    cliente.setQueryData(chaveConversas('eu'), { pages: [{ itens: [excluido], totalNaoLidas: 0, arquivadas: 0, proximo: null }], pageParams: [null] })
    render(<Pagina cliente={cliente} />)
    expect(screen.getByRole('status').textContent).toContain('Este grupo foi excluído por Ana Souza')
    fireEvent.click(screen.getByRole('button', { name: 'Apagar da minha lista' }))
    const janela = await screen.findByRole('dialog')
    fireEvent.click(within(janela).getByRole('button', { name: 'Apagar da minha lista' }))
    await waitFor(() => expect(screen.getByText('lista de conversas')).not.toBeNull())
    expect(api.apagar).toHaveBeenCalledWith(9)
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByText('Conta excluída')).toBeNull()
    expect(screen.queryByText(/Diga um oi/)).toBeNull()
  })

  it('a conversa que não é mais minha mostra o aviso, nunca o painel com a caixa de escrever', async () => {
    api.buscarConversa.mockResolvedValue(null)
    const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    cliente.setQueryData(chaveConversas('eu'), { pages: [{ itens: [], totalNaoLidas: 0, arquivadas: 0, proximo: null }], pageParams: [null] })
    render(<Pagina cliente={cliente} />)
    expect(await screen.findByText('Esta conversa não está mais na sua lista.')).not.toBeNull()
    expect(screen.queryByRole('textbox')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Voltar às conversas' }))
    expect(screen.getByText('lista de conversas')).not.toBeNull()
  })
})
