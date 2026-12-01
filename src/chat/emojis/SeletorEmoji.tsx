import { useEffect, useMemo, useRef, useState } from 'react'
import { EmojiPicker } from 'frimousse'
import type { EmojiData, EmojiPickerListComponents } from 'frimousse'
import { Search } from 'lucide-react'
import { cn } from '@/lib/cn'
import { carregarEmojis } from './dados'
import { emojisRecentes, escolherTom, tomDePele, usarEmoji } from './preferencias'
import type { TomEscolhido } from './preferencias'

/**
 * SESSAO-62 · o seletor de emojis (frimousse: leve, virtualizado e SEM estilo
 * próprio — o desenho é o da casa, por tokens). Todas as categorias do
 * padrão Unicode que o WhatsApp usa, busca em português (nome e
 * palavras-chave, com ou sem acento), tons de pele (lembrados por pessoa, no
 * aparelho), Recentes (no aparelho). O emoji é o desenho do próprio aparelho
 * (P8); o que o aparelho não desenha não aparece.
 *
 * Teclado: digitar busca; setas andam pela grade; Enter escolhe; Esc fecha
 * (quem abre cuida do Esc).
 */
const TONS: { tom: TomEscolhido; amostra: string; rotulo: string }[] = [
  { tom: 'none', amostra: '✋', rotulo: 'Sem tom de pele' },
  { tom: 'light', amostra: '✋🏻', rotulo: 'Pele clara' },
  { tom: 'medium-light', amostra: '✋🏼', rotulo: 'Pele morena clara' },
  { tom: 'medium', amostra: '✋🏽', rotulo: 'Pele morena' },
  { tom: 'medium-dark', amostra: '✋🏾', rotulo: 'Pele morena escura' },
  { tom: 'dark', amostra: '✋🏿', rotulo: 'Pele escura' },
]

// as peças da grade (fora do componente: o React não as recria a cada desenho)
const COMPONENTES_DA_LISTA: EmojiPickerListComponents = {
  CategoryHeader: ({ category, ...props }) => (
    <div {...props} className="bg-superficie px-3 pt-2 pb-1 text-xs font-semibold text-texto-suave">
      {category.label}
    </div>
  ),
  Row: ({ children, ...props }) => (
    <div {...props} className="px-1">
      {children}
    </div>
  ),
  // o seletor põe a pilha de fontes DELE no botão: tirada, vale a da casa
  // (emoji-nativo, com a fonte das bandeiras no Windows)
  Emoji: ({ emoji, ...props }) => (
    <button
      {...props}
      style={undefined}
      aria-label={emoji.label}
      className={cn(
        'emoji-nativo inline-flex size-11 items-center justify-center rounded-dm text-2xl leading-none',
        emoji.isActive && 'bg-superficie-sutil',
      )}
    >
      {emoji.emoji}
    </button>
  ),
}

// os dados vêm do próprio site (dados.ts), já filtrados para o aparelho
const resolver = () => carregarEmojis() as unknown as Promise<EmojiData>

export function SeletorEmoji({
  eu,
  aoEscolher,
  colunas = 8,
  focarBusca = false,
}: {
  eu: string
  aoEscolher: (emoji: string) => void
  colunas?: number
  /** No computador a busca já ganha o foco; no celular não (o teclado cobriria a grade). */
  focarBusca?: boolean
}) {
  const [tom, setTom] = useState<TomEscolhido>(() => tomDePele(eu))
  const [recentes, setRecentes] = useState<string[]>(() => emojisRecentes(eu))
  const [busca, setBusca] = useState('')
  const [escolhendoTom, setEscolhendoTom] = useState(false)
  const campoBusca = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (focarBusca) campoBusca.current?.focus({ preventScroll: true })
  }, [focarBusca])

  function escolher(emoji: string) {
    setRecentes(usarEmoji(eu, emoji))
    aoEscolher(emoji)
  }

  const amostraTom = useMemo(() => TONS.find((t) => t.tom === tom) ?? TONS[0], [tom])

  return (
    <EmojiPicker.Root
      locale="pt"
      resolveEmojiData={resolver}
      skinTone={tom}
      columns={colunas}
      onEmojiSelect={({ emoji }) => escolher(emoji)}
      className="flex h-full min-h-0 flex-col"
    >
      <div className="flex items-center gap-1.5 border-b border-borda p-2">
        <label className="relative flex min-w-0 flex-1 items-center">
          <span className="sr-only">Buscar emoji</span>
          <Search aria-hidden className="pointer-events-none absolute left-2.5 size-4 text-texto-fraco" />
          <EmojiPicker.Search
            ref={campoBusca}
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar emoji"
            className="h-10 w-full min-w-0 rounded-dm border border-borda-forte bg-superficie pr-2 pl-8 text-base text-texto placeholder:text-texto-fraco sm:text-sm"
          />
        </label>
        <div className="relative">
          <button
            type="button"
            onClick={() => setEscolhendoTom((v) => !v)}
            aria-label={`Tom de pele: ${amostraTom.rotulo}`}
            aria-expanded={escolhendoTom}
            className="toque-seguro inline-flex size-10 items-center justify-center rounded-dm text-xl leading-none hover:bg-superficie-sutil"
          >
            <span className="emoji-nativo">{amostraTom.amostra}</span>
          </button>
          {escolhendoTom && (
            <div
              role="group"
              aria-label="Tom de pele"
              className="absolute top-full right-0 z-10 mt-1 flex gap-0.5 rounded-dm-lg border border-borda bg-superficie p-1 shadow-lg"
            >
              {TONS.map((t) => (
                <button
                  key={t.tom}
                  type="button"
                  onClick={() => {
                    setTom(t.tom)
                    escolherTom(eu, t.tom)
                    setEscolhendoTom(false)
                  }}
                  aria-label={t.rotulo}
                  aria-pressed={t.tom === tom}
                  className={cn(
                    'inline-flex size-11 items-center justify-center rounded-dm text-2xl leading-none hover:bg-superficie-sutil',
                    t.tom === tom && 'bg-info-fundo ring-2 ring-info-borda',
                  )}
                >
                  <span className="emoji-nativo">{t.amostra}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {recentes.length > 0 && busca.trim() === '' && (
        <div className="border-b border-borda px-2 pt-1.5 pb-1">
          <p className="px-1 text-xs font-semibold text-texto-suave">Recentes</p>
          <div className="flex flex-wrap" role="group" aria-label="Emojis recentes">
            {recentes.slice(0, colunas * 2).map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => escolher(e)}
                aria-label={`Recente ${e}`}
                className="emoji-nativo inline-flex size-11 items-center justify-center rounded-dm text-2xl leading-none hover:bg-superficie-sutil focus-visible:bg-superficie-sutil"
              >
                {e}
              </button>
            ))}
          </div>
        </div>
      )}

      <EmojiPicker.Viewport className="relative min-h-0 flex-1 overflow-y-auto outline-none">
        <EmojiPicker.Loading className="absolute inset-0 flex items-center justify-center text-sm text-texto-fraco">
          Carregando os emojis…
        </EmojiPicker.Loading>
        <EmojiPicker.Empty className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-texto-fraco">
          {({ search }) => <>Nenhum emoji para “{search}”.</>}
        </EmojiPicker.Empty>
        <EmojiPicker.List
          className="pb-2 select-none"
          components={COMPONENTES_DA_LISTA}
        />
      </EmojiPicker.Viewport>
      <EmojiPicker.ActiveEmoji>
        {({ emoji }) => (
          <p className="h-7 truncate border-t border-borda px-3 text-xs leading-7 text-texto-suave" aria-live="polite">
            {emoji ? emoji.label : 'Toque num emoji para escolher'}
          </p>
        )}
      </EmojiPicker.ActiveEmoji>
    </EmojiPicker.Root>
  )
}
