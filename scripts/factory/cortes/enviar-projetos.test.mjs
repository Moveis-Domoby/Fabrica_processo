// SESSAO-96 mais-1 · o seco do roteiro do PC com os nomes da pasta do Drive de 29/12 (21 pastas).
// Uma pasta de mentira, no temporário: o Drive do FACTORY nunca é tocado.
import { mkdtemp, mkdir, readFile, writeFile, copyFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { classificarPelaPasta, conferirProjetos, destino, lerPasta, temJeitoDeEntrar } from './enviar-projetos.mjs'

const AQUI = path.dirname(fileURLToPath(import.meta.url))
const EXEMPLO = path.join(AQUI, 'exemplos', '0069-14218.factorypcp.json')

// as pastas de hoje: com o arquivo do projeto (o nome do arquivo é o da pasta) ou só com as saídas das máquinas
const COM_ARQUIVO = ['0006 teste parizot', '0019 Minimarcenaria', '0054 Mini marcenaria 28 12 pt1', '0058 JP 28-12 R3 UpMobb v2-parte02',
  '0068 14214 e nicho duplo', '0071 14025 - Bruno', '0074 14231 e 14242', '0080 Cômoda - 3und']
const SEM_ARQUIVO = ['0049 - Bruno 2', '0055 Mini marcenaria 28 12 pt2', '0057 JP 28-12 R3 UpMobb v2-parte01', '0061 - Bruno FINAL', '0079 Cômodas - 2und']

let pasta
beforeAll(async () => {
  pasta = await mkdtemp(path.join(os.tmpdir(), 'cortes-seco-'))
  for (const d of COM_ARQUIVO) {
    await mkdir(path.join(pasta, d))
    // o exemplo de verdade com o código e o nome trocados pelos da pasta
    const json = JSON.parse(await readFile(EXEMPLO, 'utf8'))
    const cod = d.slice(0, 4)
    json.projeto.cod = cod
    json.projeto.nome = d
    await writeFile(path.join(pasta, d, `${d}.factorypcp`), JSON.stringify(json))
  }
  for (const d of SEM_ARQUIVO) {
    await mkdir(path.join(pasta, d, 'CNC'), { recursive: true })
    await writeFile(path.join(pasta, d, 'desktop.ini'), '')
  }
  await copyFile(EXEMPLO, path.join(pasta, 'solto-na-raiz.json'))
})
afterAll(async () => {
  if (pasta) await rm(pasta, { recursive: true, force: true })
})

describe('o seco da pasta do Drive', () => {
  it('lê os projetos que têm arquivo e lista as pastas sem ele', async () => {
    const { projetos, semArquivo } = await lerPasta(pasta)
    expect(projetos.map((p) => p.subpasta)).toEqual([...COM_ARQUIVO].sort())
    expect(semArquivo).toEqual([...SEM_ARQUIVO].sort())
  })

  it('cada projeto vai para o lugar certo', async () => {
    const lidos = await conferirProjetos(pasta)
    const por = Object.fromEntries(lidos.map((x) => [x.lido?.cod ?? x.subpasta, x]))
    expect(por['0074'].cls.numeros).toEqual([14231, 14242])
    expect(destino(por['0074'].cls)).toBe('pedido 14231, 14242 (o banco confere)')
    expect(por['0071'].cls.numeros).toEqual([14025])
    expect(destino(por['0054'].cls)).toBe('Minimarcenaria')
    expect(por['0054'].cls.numeros).toEqual([])
    expect(destino(por['0058'].cls)).toBe('fora (parece da Minimarcenaria)')
    expect(destino(por['0080'].cls)).toBe('fora')
    expect(destino(por['0006'].cls)).toBe('fora')
    // o "só os que têm jeito de entrar" leva os de pedido e os da Minimarcenaria, nunca o JP
    expect(lidos.filter(temJeitoDeEntrar).map((x) => x.lido.cod).sort()).toEqual(['0019', '0054', '0068', '0071', '0074'])
  })

  it('a pasta sem arquivo diz o que seria, pelo nome', () => {
    expect(destino(classificarPelaPasta('0055 Mini marcenaria 28 12 pt2').cls)).toBe('Minimarcenaria')
    expect(classificarPelaPasta('0055 Mini marcenaria 28 12 pt2').cod).toBe('0055')
    expect(destino(classificarPelaPasta('0057 JP 28-12 R3 UpMobb v2-parte01').cls)).toBe('fora (parece da Minimarcenaria)')
    expect(destino(classificarPelaPasta('0049 - Bruno 2').cls)).toBe('fora')
    expect(destino(classificarPelaPasta('0061 - Bruno FINAL').cls)).toBe('fora')
    expect(destino(classificarPelaPasta('0079 Cômodas - 2und').cls)).toBe('fora')
  })
})
