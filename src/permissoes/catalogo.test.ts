import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { CATALOGO, POR_CODIGO } from './catalogo'
import { TELAS } from './telas'

const RAIZ = path.resolve(__dirname, '../..')
function arquivos(pasta: string): string[] {
  return readdirSync(pasta).flatMap((n) => {
    const p = path.join(pasta, n)
    return statSync(p).isDirectory() ? arquivos(p) : /\.tsx?$/.test(n) ? [p] : []
  })
}
const DO_FRONT = arquivos(path.join(RAIZ, 'src')).filter((a) => !/\.test\.|perfisDeTeste|[\\/]permissoes[\\/]catalogo\.ts$/.test(a))
const textoDo = (a: string) => readFileSync(a, 'utf8')

// SESSAO-74: "toda tela, botão e porta nova nasce no catálogo, com área e nível".
describe('o catálogo das permissões', () => {
  it('código único, no formato área.tela.ação, com nível e quem tinha antes', () => {
    expect(new Set(CATALOGO.map((c) => c.codigo)).size).toBe(CATALOGO.length)
    for (const c of CATALOGO) expect(c.codigo).toMatch(/^[a-z_]+(\.[a-z_]+)+$/)
  })

  it('toda rota do App.tsx está na lista de telas (rota nova sem permissão reprova)', () => {
    const app = textoDo(path.join(RAIZ, 'src/App.tsx'))
    const rotas = [...app.matchAll(/<Route\s+path="([^"]+)"\s+element=\{(?!<Navigate|<RedirecionarComPrefixo)/g)].map((m) => m[1])
    // SESSAO-98: o pai /dashboards só redireciona (à primeira tela de Dashboards da pessoa)
    const fora = rotas.filter((r) => !['/entrar', '/convite/:token', '/producao/:codigo', '/dashboards'].includes(r) && !TELAS.some((t) => t.rota === r))
    expect(fora).toEqual([])
    expect(rotas.length).toBeGreaterThan(40)
  })

  it('toda tela da lista diz a permissão dela (ou por que é livre)', () => {
    for (const t of TELAS) expect(Boolean(t.permissao?.length) !== Boolean(t.livre)).toBe(true)
  })

  it('nenhum código citado nas telas fica fora do catálogo', () => {
    const citados = new Set<string>()
    for (const a of DO_FRONT)
      for (const m of textoDo(a).matchAll(/'((?:producao|pcp|pedidos|logistica|rotas|comercial|dashboards|chat|inicio|configuracoes|avisos|modos|super|produtos)\.[a-z_]+(?:\.[a-z_]+)*)'/g))
        citados.add(m[1])
    expect([...citados].filter((c) => !POR_CODIGO.has(c))).toEqual([])
  })

  it('as permissões "só de tela" são usadas por uma tela', () => {
    const tudo = DO_FRONT.map(textoDo).join('\n')
    expect(CATALOGO.filter((c) => c.soTela && !tudo.includes(`'${c.codigo}'`)).map((c) => c.codigo)).toEqual([])
  })

  it('o guarda do front: nada fora do motor decide pelo nível, pelo módulo ou pelo dono', () => {
    const ruins: string[] = []
    for (const a of DO_FRONT) {
      const t = textoDo(a)
      if (/[\\/]permissoes[\\/](motor|telas)\.ts$/.test(a)) continue
      const achados = [
        ...t.matchAll(/perfil\??\.papel\b|\.super_admin\b|\.modulos\b|ehSuperAdmin|temModulo|ehSoEntregador|ehSoTv|ehLinhaDeProducao|ehNivelLogistica|\behLider\b|lider_do_setor|perfil\??\.nivel\s*===?\s*'(super_admin|admin|gestor)'/g),
      ]
      if (achados.length) ruins.push(`${path.relative(RAIZ, a)}: ${achados.map((m) => m[0]).join(', ')}`)
    }
    expect(ruins).toEqual([])
  })

  // SESSAO-81 (a limpeza): as colunas antigas de plt_usuarios (papel, modulos, super_admin,
  // pode_auxiliar) saíram do banco. Nenhum arquivo do site (nem os testes) nem das funções do
  // servidor pode citá-las — "papel" só conta quando é o da pessoa (o objeto com o login dela,
  // ou o que se lê/grava em plt_usuarios), porque é também o papel na conversa e no tempo.
  it('o guarda da limpeza: as colunas antigas da pessoa não voltam (site e funções do servidor)', () => {
    const todos = [...arquivos(path.join(RAIZ, 'src')), ...arquivos(path.join(RAIZ, 'supabase', 'functions'))]
    const ruins: string[] = []
    for (const a of todos) {
      if (/[\\/]permissoes[\\/]catalogo\.test\.ts$/.test(a)) continue
      const t = textoDo(a)
      const achados = [
        ...t.matchAll(/\b(modulos|pode_auxiliar)\b|\bsuper_admin\s*:\s*(true|false)\b|\.super_admin\b|perfil\??\.papel\b/g),
        ...t.matchAll(/\{[^{}]*\b(auth_user_id|conta_tablet)\b[^{}]*\bpapel\s*:[^{}]*\}|\{[^{}]*\bpapel\s*:[^{}]*\b(auth_user_id|conta_tablet)\b[^{}]*\}/g),
        ...t.matchAll(/from\(\s*'plt_usuarios'\s*\)[^;]{0,300}?\b(papel|modulos|super_admin|pode_auxiliar)\b/g),
      ]
      if (achados.length) ruins.push(`${path.relative(RAIZ, a)}: ${achados.map((m) => m[0].slice(0, 60)).join(', ')}`)
    }
    expect(ruins).toEqual([])
  })
})
