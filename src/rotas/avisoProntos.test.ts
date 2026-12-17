import { describe, expect, it, vi } from 'vitest'
import { escolhaInicial, SEM_FILTROS } from './filtrosProgramacao'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))

describe('o aviso "Pedidos prontos esperando programação" (SESSAO-79)', () => {
  it('o toque abre a Programação de caminhão no filtro de atrasados', async () => {
    const { destinoDoAviso } = await import('@/notificacoes/api')
    const destino = destinoDoAviso({ tipo: 'prontos_sem_programacao', card_id: null })
    expect(destino).toBe('/fabrica/rotas/programacao?previsao=atrasados')
  })
  it('a aba Programar abre com o filtro de previsão que veio no endereço', () => {
    expect(escolhaInicial('atrasados')).toEqual({ ...SEM_FILTROS, previsao: 'atrasados' })
    expect(escolhaInicial(null)).toEqual(SEM_FILTROS)
    expect(escolhaInicial('qualquer')).toEqual(SEM_FILTROS)
  })
})
