import { useMemo } from 'react'
import type { ChapaDoDesenho, PecaDoProjeto } from '../../../supabase/functions/_shared/projeto-factory.ts'

/**
 * SESSAO-96 · o desenho de uma chapa como o FACTORY mostra: as peças no lugar
 * (o contorno já posicionado, com o giro e o lado), com o nome e a medida, e a
 * faixa da sobra. O eixo é o do FACTORY: x para a direita, y para CIMA (a origem no
 * canto de baixo, à esquerda) — o SVG desenha de cima para baixo, então o y vira.
 *
 * A peça "virada" (lado B para cima) leva o contorno tracejado e o selo "B": o
 * operador sabe que a face de baixo é a outra. A sobra (o que não tem peça) fica
 * hachurada, com o texto do FACTORY ("sobra 1835×2428").
 */
export interface DesenhoDaChapaProps {
  chapa: ChapaDoDesenho
  pecas: Record<string, PecaDoProjeto>
  /** O nome do móvel some quando a peça está pequena demais para ele. */
  className?: string
}

export function DesenhoDaChapa({ chapa, pecas, className }: DesenhoDaChapaProps) {
  const W = chapa.largura
  const H = chapa.altura
  const desenho = useMemo(() => {
    const itens = chapa.pecas.map((p, i) => {
      const xs = p.cont.map((c) => c[0])
      const ys = p.cont.map((c) => c[1])
      const x0 = Math.min(...xs)
      const x1 = Math.max(...xs)
      const y0 = Math.min(...ys)
      const y1 = Math.max(...ys)
      const def = pecas[p.id]
      return {
        chave: `${p.id}-${i}`,
        caminho: `M${p.cont.map(([x, y]) => `${x},${H - y}`).join('L')}Z`,
        cx: (x0 + x1) / 2,
        cy: H - (y0 + y1) / 2,
        largura: x1 - x0,
        altura: y1 - y0,
        nome: def?.nome ?? 'peça',
        medida: def ? `${fmt(def.l)} × ${fmt(def.w)}` : '',
        ladoB: p.lado === 'B',
        x1,
        y1,
      }
    })
    const maxX = Math.max(0, ...itens.map((p) => p.x1))
    const maxY = Math.max(0, ...itens.map((p) => p.y1))
    // a sobra: a faixa maior que ficou sem peça (à direita ou em cima, no eixo do FACTORY)
    const livreX = W - maxX
    const livreY = H - maxY
    const sobra =
      livreX < 30 && livreY < 30
        ? null
        : livreX * H >= livreY * W
          ? { x: maxX, y: 0, w: livreX, h: H, lado: 'à direita' }
          : { x: 0, y: 0, w: W, h: livreY, lado: 'em cima' }
    return { itens, sobra }
  }, [chapa, pecas, W, H])

  // a letra acompanha o tamanho da chapa (mm): legível no tablet sem encher a peça
  const letra = Math.max(Math.min(W, H) / 28, 22)
  return (
    <svg
      viewBox={`-10 -10 ${W + 20} ${H + 20}`}
      className={className}
      role="img"
      aria-label={`Desenho da chapa de ${fmt(W)} por ${fmt(H)} milímetros com ${chapa.pecas.length} peças`}
    >
      <defs>
        <pattern id={`sobra-${chapa.maquina}-${chapa.ordem}`} width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="40" stroke="var(--dm-borda-forte)" strokeWidth="6" />
        </pattern>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="var(--dm-superficie-sutil)" stroke="var(--dm-texto-suave)" strokeWidth={6} />
      {desenho.sobra && (
        <g>
          <rect
            x={desenho.sobra.x}
            y={desenho.sobra.y}
            width={desenho.sobra.w}
            height={desenho.sobra.h}
            fill={`url(#sobra-${chapa.maquina}-${chapa.ordem})`}
            stroke="none"
          />
          <text
            x={desenho.sobra.x + desenho.sobra.w / 2}
            y={desenho.sobra.y + desenho.sobra.h / 2}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={letra * 1.1}
            fill="var(--dm-texto-suave)"
            fontWeight={600}
          >
            {chapa.sobra_texto && /sobra \d/.test(chapa.sobra_texto) ? chapa.sobra_texto : `sobra ${desenho.sobra.lado}`}
          </text>
        </g>
      )}
      {desenho.itens.map((p) => {
        const deitado = p.altura > p.largura * 1.4
        // o espaço ao longo do texto (a peça em pé leva o texto girado) e quantas letras cabem nele
        const comprimento = deitado ? p.altura : p.largura
        const grossura = deitado ? p.largura : p.altura
        const letras = Math.floor((comprimento * 0.9) / (letra * 0.58))
        const cabe = letras >= 4 && grossura > letra * 2.4
        const nomeCurto = p.nome.length > letras ? `${p.nome.slice(0, Math.max(letras - 1, 1))}…` : p.nome
        const medidaCabe = (p.medida.length + (p.ladoB ? 4 : 0)) <= letras
        return (
          <g key={p.chave}>
            <path
              d={p.caminho}
              fill={p.ladoB ? 'var(--dm-info-fundo)' : 'var(--dm-marca-100)'}
              stroke={p.ladoB ? 'var(--dm-info-forte)' : 'var(--dm-marca-700)'}
              strokeWidth={4}
              strokeDasharray={p.ladoB ? '18 10' : undefined}
            >
              <title>{`${p.nome} · ${p.medida} mm${p.ladoB ? ' · virada (lado B para cima)' : ''}`}</title>
            </path>
            {cabe && (
              <text
                x={p.cx}
                y={p.cy}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={letra}
                fill="var(--dm-texto)"
                transform={deitado ? `rotate(-90 ${p.cx} ${p.cy})` : undefined}
              >
                <tspan x={p.cx} dy={medidaCabe ? -letra * 0.55 : 0} fontWeight={600}>
                  {nomeCurto}
                </tspan>
                {medidaCabe && (
                  <tspan x={p.cx} dy={letra * 1.15} fill="var(--dm-texto-suave)">
                    {p.medida}
                    {p.ladoB ? ' · B' : ''}
                  </tspan>
                )}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

function fmt(v: number): string {
  return v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
}
