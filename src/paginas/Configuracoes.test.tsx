import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { Configuracoes } from './Configuracoes'
import { areasDeConfiguracoes, AREAS_DE_CONFIGURACOES, TELAS } from '@/permissoes/telas'
import { PALAVRAS_DAS_TELAS } from '@/permissoes/telasPalavras'
import { perfilDeTeste } from '@/permissoes/perfisDeTeste'
import type { Perfil } from '@/autenticacao/tipos'

/**
 * SESSAO-87 · a página principal de Configurações: as áreas na ordem, cada tela com
 * a permissão de hoje, a área sem tela some, a busca sem acento e sem maiúscula que
 * leva à aba — e NADA vai ao banco (a página se monta pelo catálogo e pela sessão).
 */
const sessao = vi.hoisted(() => ({ perfil: null as Perfil | null }))
const rpc = vi.hoisted(() => vi.fn())
vi.mock('@/lib/supabase', () => ({ supabase: { rpc, from: rpc } }))
vi.mock('@/autenticacao/sessao-contexto', () => ({ useSessao: () => ({ perfil: sessao.perfil, vinculos: [] }) }))

const DONO = perfilDeTeste({ nivel: 'super_admin' })
// o Admin completo tem tudo do catálogo, menos o que é só do dono
const ADMIN = perfilDeTeste({
  nivel: 'admin',
  permissoes: [...new Set(TELAS.flatMap((t) => t.permissao ?? []))].filter((p) => !p.startsWith('super.')),
})

function abrir(perfil: Perfil) {
  sessao.perfil = perfil
  render(
    <MemoryRouter initialEntries={['/configuracoes']}>
      <Configuracoes />
    </MemoryRouter>,
  )
}
const areas = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent?.replace('Só você vê', '').trim())

beforeEach(() => rpc.mockReset())

describe('Configurações — a página principal', () => {
  it('o dono vê as 6 áreas na ordem, com "Só você vê" no Super admin; nada vai ao banco', () => {
    abrir(DONO)
    expect(areas()).toEqual([...AREAS_DE_CONFIGURACOES])
    const superAdmin = screen.getByRole('heading', { name: /Super admin/ }).closest('section')!
    expect(within(superAdmin).getByText('Só você vê')).toBeInTheDocument()
    expect(within(superAdmin).getAllByRole('link').map((l) => l.textContent)).toEqual([
      expect.stringContaining('Automações'),
      expect.stringContaining('Auditoria'),
      expect.stringContaining('Modo espião'),
    ])
    expect(rpc).not.toHaveBeenCalled()
  })

  it('o Admin não vê a área Super admin', () => {
    abrir(ADMIN)
    expect(areas()).toEqual(AREAS_DE_CONFIGURACOES.filter((a) => a !== 'Super admin'))
    expect(screen.queryByText('Só você vê')).toBeNull()
  })

  it('área sem nenhuma tela liberada some (o gestor só com a Equipe)', () => {
    abrir(perfilDeTeste({ nivel: 'gestor', permissoes: ['configuracoes.equipe.ver'] }))
    expect(areas()).toEqual(['Pessoas e acesso'])
    expect(screen.getByRole('link', { name: /Equipe/ })).toHaveAttribute('href', '/configuracoes/equipe')
  })

  it('"Mínimos e reposição" abre a aba do Estoque', () => {
    abrir(DONO)
    expect(screen.getByRole('link', { name: /Mínimos e reposição/ })).toHaveAttribute('href', '/fabrica/logistica/estoque?aba=minimos')
  })

  it.each([
    ['pausa', /Motivos › De pausa/, '/configuracoes/motivos?aba=pausa'],
    ['MOTIVO DE RECUSA', /Motivos › Da entrega/, '/configuracoes/motivos?aba=entrega'],
    ['gravacao', /Integrações › Chat e chamadas/, '/configuracoes/integracoes?aba=chat'],
    ['tiny', /Integrações › Tiny/, '/configuracoes/integracoes?aba=tiny'],
    ['whatsapp', /Integrações › WhatsApp/, '/configuracoes/integracoes?aba=whatsapp'],
  ])('a busca "%s" acha e leva à aba', (termo, nome, para) => {
    abrir(DONO)
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar nas configurações' }), { target: { value: termo } })
    const links = screen.getAllByRole('link')
    // o nome do link junta a tela, a aba e a linha do que faz
    const achado = links.find((l) => nome.test(l.textContent ?? ''))
    expect(achado, links.map((l) => l.textContent).join(' || ')).toBeDefined()
    expect(achado).toHaveAttribute('href', para)
  })

  it('a busca "PIN" acha a Equipe e os Setores; "Whatsapp" acha também as Mensagens de entrega', () => {
    abrir(DONO)
    const caixa = screen.getByRole('searchbox', { name: 'Buscar nas configurações' })
    fireEvent.change(caixa, { target: { value: 'PIN' } })
    expect(screen.getByRole('link', { name: /Equipe/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Setores e etapas/ })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Caminhões/ })).toBeNull()
    fireEvent.change(caixa, { target: { value: 'Whatsapp' } })
    expect(screen.getByRole('link', { name: /Mensagens de entrega/ })).toBeInTheDocument()
    fireEvent.change(caixa, { target: { value: 'xyzw' } })
    expect(screen.getByText(/Nada encontrado/)).toBeInTheDocument()
  })

  it('o catálogo: cada área do menu de Configurações é uma das seis; cada tela tem a sua linha e as suas palavras (e só elas)', () => {
    expect(areasDeConfiguracoes(DONO).flatMap((a) => a.telas).length).toBe(15)
    const daConfiguracao = TELAS.filter((x) => x.menu?.grupo === 'configuracoes')
    for (const t of daConfiguracao) {
      expect(AREAS_DE_CONFIGURACOES).toContain(t.menu?.secao)
      expect(PALAVRAS_DAS_TELAS[t.rota]?.descricao, t.rota).toBeTruthy()
    }
    // nenhuma entrada de palavras sem a tela no catálogo (uma lista só, pela rota)
    expect(Object.keys(PALAVRAS_DAS_TELAS).sort()).toEqual(daConfiguracao.map((t) => t.rota).sort())
  })
})
