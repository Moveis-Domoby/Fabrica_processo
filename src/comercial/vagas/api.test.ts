import { describe, expect, it } from 'vitest'
import { comUnidade, diaCurto, partesDaBarra } from './api'
import { podeAbrir, telasDoMenu } from '@/permissoes/telas'
import type { Perfil } from '@/autenticacao/tipos'

describe('SESSAO-82 · a barra do dia', () => {
  it('as quatro partes somam 100 e respeitam a ordem (na rota, reservado, previsto, livre)', () => {
    const p = partesDaBarra({ capacidade: 20, na_rota: 6, reservado: 0, previsto: 4 })
    expect(p).toEqual({ naRota: 30, reservado: 0, previsto: 20, livre: 50 })
  })
  it('lotado: a barra para em 100 e o livre some', () => {
    const p = partesDaBarra({ capacidade: 8, na_rota: 6, reservado: 1, previsto: 4 })
    expect(p.naRota + p.reservado + p.previsto + p.livre).toBeCloseTo(100)
    expect(p.livre).toBe(0)
    expect(p.previsto).toBeCloseTo(12.5)
  })
  it('sem capacidade, nada', () => {
    expect(partesDaBarra({ capacidade: 0, na_rota: 3, reservado: 0, previsto: 0 })).toEqual({ naRota: 0, reservado: 0, previsto: 0, livre: 0 })
  })
})

describe('SESSAO-82 · a unidade vem do banco', () => {
  it('volumes no singular e no plural; m³ quando a cubagem vier', () => {
    expect(comUnidade(1, 'volumes')).toBe('1 volume')
    expect(comUnidade(7, 'volumes')).toBe('7 volumes')
    expect(comUnidade(2.5, 'm3')).toBe('2,5 m³')
  })
  it('o dia curto', () => {
    expect(diaCurto('2026-12-15')).toMatch(/15\/12$/)
  })
})

describe('SESSAO-82 · o vendedor só com o painel, o chat e o que é pessoal', () => {
  const VENDEDOR = ['chat.conversar', 'chat.gravar', 'chat.grupo.criar', 'chat.ligar', 'chat.mencionar_todos', 'chat.mensagem.fixar',
    'inicio.sugestoes.enviar', 'comercial.painel_vendedor.ver', 'comercial.painel_vendedor.pedir_vaga']
  const perfil = { id: 'v', nivel: 'administrativo', permissoes: VENDEDOR, modo: null } as unknown as Perfil
  it('o menu: Meu painel, Meus afazeres, Chat, Painel do vendedor e Sugestão de melhoria', () => {
    expect(telasDoMenu(perfil).map((t) => t.menu!.rotulo)).toEqual([
      'Meu painel', 'Meus afazeres', 'Chat', 'Painel do vendedor', 'Sugestão de melhoria',
    ])
  })
  it('qualquer outro endereço não abre', () => {
    for (const r of ['/fabrica/rotas/programacao', '/fabrica/producao/pcp', '/comercial/recompra', '/fabrica/logistica/estoque', '/configuracoes/caminhoes'])
      expect(podeAbrir(perfil, r)).toBe(false)
    expect(podeAbrir(perfil, '/comercial/painel-do-vendedor')).toBe(true)
  })
})
