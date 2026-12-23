import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { ChevronDown, Crosshair, ScanEye } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { Forma3d } from '../../../supabase/functions/_shared/forma3d.ts'
import { Controle3d } from './controle'
import { chaveDaPeca, montarCena, type Cena, type PecaVista } from './montar'
import { MEDIDAS_DO_3D, type Cor } from './motor'

/**
 * SESSAO-89 · O VISUALIZADOR 3D (Fábrica › Produtos). O móvel com todos os níveis
 * de detalhe que o FACTORY manda (chapas com o formato, furos, fitas, ferragens,
 * perfis, sapatas, vidro), escrito no sistema a partir do comportamento aprovado
 * pelo dono em 14/12 no visualizador do FACTORY:
 *  - 1 toque marca a peça e todas as iguais (nome, medidas e material); tocar numa
 *    ferragem marca a peça dela; 2 toques abrem e fecham a porta e a gaveta;
 *  - um dedo gira (sempre na mesma distância); pinça ou rodinha aproximam; dois
 *    dedos no mesmo sentido, botão direito ou Shift + arrastar andam com o móvel;
 *  - Explodir (em graus, sem mexer na distância), Raio-x, Centralizar.
 * O desenho e os gestos moram no controle (controle.ts), fora do React. Ao sair,
 * solta a placa de vídeo (o contexto e o bloco).
 */

const num = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
const medidasDaPeca = (p: PecaVista) => `${num(p.comprimento)} × ${num(p.largura)} × ${num(p.espessura)} mm`

/** Uma cor do tema (os tokens) como [r, g, b] de 0 a 1 para a placa de vídeo. */
function corDoTema(variavel: string, reserva: Cor): Cor {
  try {
    const el = document.createElement('span')
    el.style.color = `var(${variavel})`
    el.style.display = 'none'
    document.body.appendChild(el)
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(getComputedStyle(el).color)
    el.remove()
    return m ? [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255] : reserva
  } catch {
    return reserva
  }
}

/** Monta e mede (o tempo vai para a conferência). */
function montarMedindo(forma: Forma3d): Cena {
  const t0 = performance.now()
  const c = montarCena(forma)
  MEDIDAS_DO_3D.ultimaMontagemMs = performance.now() - t0
  return c
}

export interface PropsDoVisualizador {
  forma: Forma3d
  /** o número da peça que abre marcada (?peca=) */
  pecaInicial?: number | null
  /** sem WebGL (ou o contexto caiu): a tela mostra a foto e o aviso */
  aoFicarSem3d: () => void
  /** o selo da situação da versão (rascunho, esperando aprovação…) — à vista no 3D */
  selo?: React.ReactNode
  nomeDoMovel: string
}

interface Grupo {
  chave: string
  peca: PecaVista
  indices: number[]
}

export function Visualizador3D({ forma, pecaInicial, aoFicarSem3d, selo, nomeDoMovel }: PropsDoVisualizador) {
  const palcoRef = useRef<HTMLDivElement>(null)
  const controleRef = useRef<Controle3d | null>(null)
  const cena = useMemo(() => montarMedindo(forma), [forma])
  const grupos: Grupo[] = useMemo(() => {
    const mapa = new Map<string, Grupo>()
    cena.pecas.forEach((p, i) => {
      const k = chaveDaPeca(p)
      const g = mapa.get(k)
      if (g) g.indices.push(i)
      else mapa.set(k, { chave: k, peca: p, indices: [i] })
    })
    return [...mapa.values()]
  }, [cena])
  const [marcada, setMarcada] = useState<string | null>(() => {
    const i = pecaInicial == null ? -1 : cena.pecas.findIndex((p) => p.numero === pecaInicial)
    return i >= 0 ? chaveDaPeca(cena.pecas[i]) : null
  })
  const [raioX, setRaioX] = useState(false)
  const [explodir, setExplodir] = useState(0)
  const [listaAberta, setListaAberta] = useState(false)

  const semO3d = useEffectEvent(() => aoFicarSem3d())
  // o controle (e a placa de vídeo) nasce com a cena e morre com a tela
  useEffect(() => {
    const palco = palcoRef.current
    if (!palco) return
    const cores = {
      marcada: corDoTema('--dm-3d-marcada', [0.94, 0.54, 0.14]),
      fundo: corDoTema('--dm-3d-fundo', [0.95, 0.95, 0.96]),
    }
    const controle = Controle3d.criar(palco, cena, cores, { aoMarcar: setMarcada, aoPerderO3d: semO3d })
    if (!controle) {
      semO3d()
      return
    }
    controleRef.current = controle
    const conferencia = import.meta.env.DEV ? (window as { __visualizador3d?: unknown }) : null
    if (conferencia) conferencia.__visualizador3d = { MEDIDAS_DO_3D, cena, controle }
    return () => {
      controle.liberar()
      controleRef.current = null
      if (conferencia) delete conferencia.__visualizador3d
    }
  }, [cena])
  // o que a tela muda vai para o controle (que redesenha uma vez)
  useEffect(() => {
    controleRef.current?.mudar({ marcada, raioX, explodir })
  }, [marcada, raioX, explodir, cena])

  const grupoMarcado = marcada ? grupos.find((g) => g.chave === marcada) : undefined
  const temMovimento = cena.movimentos.length > 0

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-dm-lg border border-borda bg-superficie">
      <div
        ref={palcoRef}
        role="img"
        aria-label={`O móvel ${nomeDoMovel} em 3D. Arraste para girar; toque numa peça para marcá-la.`}
        className="relative min-h-0 w-full flex-1 cursor-grab touch-none select-none active:cursor-grabbing"
      />

      {/* o que está marcado (o texto do arquivo vai só como texto, nunca como HTML) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-1 p-3 sm:p-4">
        {selo && <div className="pointer-events-auto">{selo}</div>}
        {grupoMarcado ? (
          <div aria-live="polite" className="max-w-[min(100%,34rem)] rounded-dm bg-superficie/90 px-3 py-2 shadow-sm">
            <p className="flex items-center gap-2 text-lg font-semibold text-texto">
              <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-[var(--dm-3d-marcada)]" />
              <span className="break-words">{grupoMarcado.peca.nome}</span>
            </p>
            <p className="text-sm text-texto-suave tabular-nums">
              {medidasDaPeca(grupoMarcado.peca)}
              {grupoMarcado.peca.material ? ` · ${grupoMarcado.peca.material}` : ''}
            </p>
            <p className="text-xs text-texto-suave">
              Peça {grupoMarcado.peca.numero} de {cena.pecas.length}
              {grupoMarcado.indices.length > 1 ? ` · ${grupoMarcado.indices.length} iguais (marcadas)` : ' · única'}
            </p>
          </div>
        ) : (
          <p className="max-w-[min(100%,34rem)] rounded-dm bg-superficie/80 px-3 py-1.5 text-sm text-texto-suave">
            {cena.pecas.length} peças · um toque marca a peça{temMovimento ? ' · dois toques abrem porta e gaveta' : ''}
          </p>
        )}
      </div>

      {/* os botões (embaixo, ao alcance do polegar) */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-borda bg-superficie px-3 py-2 sm:px-4">
        <label className="flex min-h-toque-md min-w-0 flex-1 basis-48 items-center gap-3 text-sm font-medium text-texto">
          Explodir
          <input
            type="range"
            min={0}
            max={100}
            value={explodir}
            onChange={(e) => setExplodir(Number(e.target.value))}
            aria-valuetext={`${explodir}%`}
            className="h-11 min-w-0 flex-1 accent-[var(--dm-3d-marcada)]"
          />
        </label>
        <button
          type="button"
          aria-pressed={raioX}
          onClick={() => setRaioX((v) => !v)}
          className={cn(
            'inline-flex min-h-toque-md items-center gap-2 rounded-dm border px-4 text-sm font-medium',
            raioX ? 'border-transparent bg-acao text-acao-texto' : 'border-borda-forte bg-superficie text-texto hover:bg-superficie-sutil',
          )}
        >
          <ScanEye aria-hidden className="size-4" />
          Raio-x
        </button>
        <button
          type="button"
          onClick={() => controleRef.current?.centralizar()}
          className="inline-flex min-h-toque-md items-center gap-2 rounded-dm border border-borda-forte bg-superficie px-4 text-sm font-medium text-texto hover:bg-superficie-sutil"
        >
          <Crosshair aria-hidden className="size-4" />
          Centralizar
        </button>
        <button
          type="button"
          aria-expanded={listaAberta}
          aria-controls="pecas-do-3d"
          onClick={() => setListaAberta((v) => !v)}
          className="inline-flex min-h-toque-md items-center gap-2 rounded-dm border border-borda-forte bg-superficie px-4 text-sm font-medium text-texto hover:bg-superficie-sutil"
        >
          Peças ({cena.pecas.length})
          <ChevronDown aria-hidden className={cn('size-4 transition-transform', listaAberta && 'rotate-180')} />
        </button>
      </div>

      {listaAberta && (
        <div id="pecas-do-3d" className="max-h-[40%] overflow-y-auto border-t border-borda bg-superficie">
          <table className="w-full text-sm">
            <caption className="sr-only">As peças do móvel (toque numa linha para marcar no 3D)</caption>
            <thead className="sticky top-0 bg-superficie-sutil text-left text-texto-suave">
              <tr>
                <th className="px-3 py-1.5 font-medium">Peça</th>
                <th className="px-3 py-1.5 font-medium">Medidas</th>
                <th className="hidden px-3 py-1.5 font-medium sm:table-cell">Material</th>
                <th className="px-3 py-1.5 text-right font-medium">Qtd</th>
              </tr>
            </thead>
            <tbody>
              {grupos.map((g) => (
                <tr
                  key={g.chave}
                  aria-selected={g.chave === marcada}
                  className={cn('border-t border-borda', g.chave === marcada && 'bg-atencao-fundo')}
                >
                  <td className="px-3 py-0">
                    <button
                      type="button"
                      onClick={() => setMarcada(g.chave)}
                      className="min-h-toque-md w-full text-left font-medium break-words text-texto"
                    >
                      {g.peca.nome}
                      <span className="block text-xs font-normal text-texto-suave sm:hidden">{g.peca.material}</span>
                    </button>
                  </td>
                  <td className="px-3 tabular-nums whitespace-nowrap text-texto-suave">{medidasDaPeca(g.peca)}</td>
                  <td className="hidden px-3 text-texto-suave sm:table-cell">{g.peca.material}</td>
                  <td className="px-3 text-right tabular-nums">{g.indices.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
