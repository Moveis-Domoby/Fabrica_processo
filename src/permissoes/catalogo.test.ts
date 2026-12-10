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
    const fora = rotas.filter((r) => !['/entrar', '/convite/:token', '/producao/:codigo'].includes(r) && !TELAS.some((t) => t.rota === r))
    expect(fora).toEqual([])
    expect(rotas.length).toBeGreaterThan(40)
  })

  it('toda tela da lista diz a permissão dela (ou por que é livre)', () => {
    for (const t of TELAS) expect(Boolean(t.permissao?.length) !== Boolean(t.livre)).toBe(true)
  })

  it('nenhum código citado nas telas fica fora do catálogo', () => {
    const citados = new Set<string>()
    for (const a of DO_FRONT)
      for (const m of textoDo(a).matchAll(/'((?:producao|pcp|pedidos|logistica|rotas|comercial|dashboards|chat|inicio|configuracoes|avisos|modos|super)\.[a-z_]+(?:\.[a-z_]+)*)'/g))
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
})
