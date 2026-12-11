import { useRef, useState } from 'react'
import type { DragEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Camera, Mic, Paperclip, Upload } from 'lucide-react'
import { Botao, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { useGestosDoAnexo } from '../anexos/capa'
import { ACEITA_ANEXO, anexarAoCard, listarAnexosDoCard } from './api'
import type { AnexoDoCard } from './api'
import { GravadorDeAudio } from './GravadorDeAudio'
import { ItemAnexo } from './ItemAnexo'
import { ModalPinOperador } from '@/tablet/ModalPinOperador'

/**
 * Os anexos do card (SESSAO-31 · §3 · D-125 resp. 8). Enviar por botão, arrastar
 * e soltar, câmera (tablet/celular) e gravar áudio. Tirar = some para todos; o
 * admin ainda vê (com quem tirou).
 *
 * ↪️ SESSAO-73 (o dono: "clicar na imagem ou arquivo já abre ele direto sem
 * clicar em mais nada"): a lista já vem na leitura da janela — grade de
 * miniaturas, e clicar abre o visualizador. Só os tirados e os que passam de 30
 * continuam no clique.
 */
export function AnexosDoCard({
  cardId,
  anexos,
  total,
  capaId,
  podeAnexar,
  setorDoPin,
  podeTirar = true,
  somenteVer,
  verRemovidos,
  aoAbrir,
}: {
  cardId: number
  /** Os 30 mais recentes, da janela (ausente só num banco de antes). */
  anexos?: AnexoDoCard[]
  total: number
  /** O anexo que é a capa (nulo = sem capa); indefinido = aqui não se mexe em capa (PCP, tablet). */
  capaId: number | null | undefined
  podeAnexar: boolean
  /**
   * SESSAO-76c (o tablet): com o setor, cada envio pede o PIN antes e sai no nome de
   * quem digitou — o banco confere a permissão de anexar DESSA pessoa.
   */
  setorDoPin?: number | null
  /** SESSAO-76c: tirar anexo é uma permissão própria (a janela pergunta e passa aqui). */
  podeTirar?: boolean
  somenteVer: boolean
  verRemovidos: boolean
  aoAbrir: (anexoId: number) => void
}) {
  const notificar = useNotificacao()
  const [todos, setTodos] = useState(false)
  const [comRemovidos, setComRemovidos] = useState(false)
  const [gravando, setGravando] = useState(false)
  const [sobre, setSobre] = useState(false)
  const arquivoRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)

  const pedirLista = comRemovidos || todos || (anexos === undefined && total > 0)
  const lista = useQuery({
    queryKey: ['card-anexos', cardId, comRemovidos],
    queryFn: () => listarAnexosDoCard(cardId, comRemovidos),
    enabled: pedirLista,
    gcTime: 0,
  })
  const mostrados = (pedirLista ? lista.data : undefined) ?? anexos ?? []
  const { capa, tirar, reler } = useGestosDoAnexo(cardId)
  // no tablet: o arquivo escolhido espera o PIN de quem anexa
  const [esperandoPin, setEsperandoPin] = useState<{ arquivos: File[]; duracaoS?: number } | null>(
    null,
  )
  const enviar = useMutation({
    mutationFn: async (v: { arquivos: File[]; duracaoS?: number; operadorId?: string }) => {
      for (const arquivo of v.arquivos)
        await anexarAoCard(cardId, arquivo, { duracaoS: v.duracaoS, operadorId: v.operadorId })
    },
    onSuccess: async (_d, v) => {
      notificar({
        titulo: v.arquivos.length === 1 ? 'Anexo enviado' : `${v.arquivos.length} anexos enviados`,
        tom: 'perfeito',
      })
      await reler()
    },
    onError: (e) =>
      notificar({
        titulo: 'Não deu para anexar',
        descricao: e instanceof Error ? e.message : undefined,
        tom: 'danificado',
      }),
  })

  function mandar(v: { arquivos: File[]; duracaoS?: number }) {
    if (setorDoPin != null) setEsperandoPin(v)
    else enviar.mutate(v)
  }

  function aoSoltar(e: DragEvent) {
    e.preventDefault()
    setSobre(false)
    if (!podeAnexar) return
    const arquivos = Array.from(e.dataTransfer.files)
    if (arquivos.length > 0) mandar({ arquivos })
  }

  return (
    <section
      aria-label="Anexos"
      className={cn('flex flex-col gap-2 rounded-dm p-1', sobre && 'ring-2 ring-acao-ativa')}
      onDragOver={(e) => {
        if (!podeAnexar) return
        e.preventDefault()
        setSobre(true)
      }}
      onDragLeave={() => setSobre(false)}
      onDrop={aoSoltar}
    >
      <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold text-texto">
        <Paperclip aria-hidden className="size-4 text-texto-suave" />
        Anexos <span className="font-normal text-texto-suave tabular-nums">({total})</span>
        {verRemovidos && (
          <label className="ml-auto inline-flex min-h-toque-md items-center gap-2 text-xs font-normal text-texto-suave">
            <input
              type="checkbox"
              className="size-4 accent-marca-500"
              checked={comRemovidos}
              onChange={(e) => setComRemovidos(e.target.checked)}
            />
            Mostrar os tirados (só o admin vê)
          </label>
        )}
      </h3>

      {podeAnexar && (
        <div className="flex flex-wrap gap-2">
          <input
            ref={arquivoRef}
            type="file"
            multiple
            accept={ACEITA_ANEXO}
            className="hidden"
            onChange={(e) => {
              const arquivos = Array.from(e.target.files ?? [])
              e.target.value = ''
              if (arquivos.length > 0) mandar({ arquivos })
            }}
          />
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const arquivos = Array.from(e.target.files ?? [])
              e.target.value = ''
              if (arquivos.length > 0) mandar({ arquivos })
            }}
          />
          <Botao
            variante="secundaria"
            tamanho="sm"
            icone={<Upload />}
            carregando={enviar.isPending}
            onClick={() => arquivoRef.current?.click()}
          >
            Enviar arquivo
          </Botao>
          <Botao
            variante="secundaria"
            tamanho="sm"
            icone={<Camera />}
            onClick={() => cameraRef.current?.click()}
          >
            Câmera
          </Botao>
          <Botao
            variante="secundaria"
            tamanho="sm"
            icone={<Mic />}
            onClick={() => setGravando(true)}
          >
            Gravar áudio
          </Botao>
          <span className="self-center text-xs text-texto-fraco">
            ou arraste o arquivo para cá · até 25 MB
          </span>
        </div>
      )}
      {gravando && (
        <GravadorDeAudio
          aoCancelar={() => setGravando(false)}
          aoTerminar={(arquivo, duracaoS) => {
            setGravando(false)
            mandar({ arquivos: [arquivo], duracaoS })
          }}
        />
      )}

      {pedirLista && lista.isPending && (
        <p className="text-sm text-texto-fraco">Carregando os anexos…</p>
      )}
      {pedirLista && lista.isError && (
        <p className="text-sm text-danificado-texto">
          Não deu para carregar a lista dos anexos. Feche o card e abra de novo.
        </p>
      )}
      {comRemovidos && lista.data?.length === 0 && (
        <p className="text-sm text-texto-fraco">Nenhum anexo.</p>
      )}
      {mostrados.length > 0 && (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {mostrados.map((a) => (
            <ItemAnexo
              key={a.id}
              anexo={a}
              ehCapa={a.id === capaId}
              aoAbrir={() => aoAbrir(a.id)}
              aoMudarCapa={
                capaId === undefined ? undefined : () => capa.mutate(a.id === capaId ? null : a.id)
              }
              aoTirar={a.pode_tirar && podeTirar && !somenteVer ?() => tirar.mutateAsync(a.id) : undefined}
            />
          ))}
        </ul>
      )}
      {setorDoPin != null && (
        <ModalPinOperador
          acao={esperandoPin ? 'Anexar no card' : null}
          setorId={setorDoPin}
          aoFechar={() => setEsperandoPin(null)}
          aoIdentificado={(operador) => {
            const pendente = esperandoPin
            setEsperandoPin(null)
            if (pendente) enviar.mutate({ ...pendente, operadorId: operador.usuario_id })
          }}
        />
      )}
      {!todos && !comRemovidos && anexos !== undefined && total > anexos.length && (
        <Botao variante="fantasma" tamanho="sm" className="self-start" onClick={() => setTodos(true)}>
          Ver todos os {total} anexos
        </Botao>
      )}
    </section>
  )
}
