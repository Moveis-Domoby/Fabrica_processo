// SESSAO-93 · os tipos das regras puras do puxador (para o teste em src/produtos/puxarDoFactory.test.ts)
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface LadoComFita {
  lado: string
  borda_mm: number | null
  fita: string
}
export interface FitasDaPeca {
  c1: string | null
  c2: string | null
  l1: string | null
  l2: string | null
}
export function codigoDoArquivo(relativoAMoveis: string): string
export function fitasDaPeca(lados: Record<string, LadoComFita | undefined> | null | undefined, comprimento: number, largura: number): FitasDaPeca
export function conferirComA3d(linha: any, pecaDa3d: any): string | null
export function pecaDeChapa(linha: any): any
export function pecasDeTubo(tubos: any[], primeiroRef: number): any[]
export function consumoDeFita(linhas: any[]): any[]
export function montarPacote(args: {
  lido: any
  forma: any
  movel: { codigo: string; nome: string; linha: string | null; medidas_mm: { largura: number; altura: number; profundidade: number }; peso_kg: number }
  versao: number
  alteradoEm: string
  versaoPrograma: string
}): { pacote: any; avisos: string[] }
export function conteudoDoPacote(pacote: any): any
export function agoraComFuso(d?: Date): string
