import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as EventoPonteiro } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { CircleAlert, FileUp, ImagePlus, TriangleAlert } from 'lucide-react'
import { Botao, Modal, useNotificacao } from '@/componentes/ui'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { enviarFigurinha, mexerNoPacote } from './api'
import type { PacoteFigurinhas } from './api'
import { chaveFigurinhas } from './chaves'
import { desenharFigurinha, ErroFigurinha, prepararFigurinha } from './converter'
import type { FigurinhaPreparada } from './converter'
import { ehIconeDoPacote, ErroZip, lerZip } from './zip'

/**
 * SESSAO-62 · importar figurinhas e criar de uma foto.
 *
 * Importar: arquivos WebP, PNG, JPG ou GIF (vários de uma vez) e o pacote do
 * WhatsApp (`.wastickers`) ou um `.zip`. Tudo vira figurinha NO NAVEGADOR
 * (512 × 512, até 100 kB; animada até 500 kB como veio; GIF animado vira
 * parada com aviso) e aparece ANTES de salvar, com o destino ("Só nas
 * minhas", um pacote meu, um pacote novo — e, para o admin, o da empresa).
 *
 * Criar de uma foto: escolher a imagem → recorte quadrado (arrastar e zoom)
 * → salvar. Sem remover fundo (pesado).
 *
 * As prévias são endereços locais da imagem (URL de objeto): todos são
 * soltos ao fechar (nenhum vazamento de memória).
 */
const MAX_POR_IMPORTACAO = 120
const ACEITA_ARQUIVOS = '.webp,.png,.jpg,.jpeg,.gif,.wastickers,.zip,image/webp,image/png,image/jpeg,image/gif,application/zip'

interface Item {
  chave: string
  nome: string
  previa: string | null
  pronta: FigurinhaPreparada | null
  erro: string | null
  aviso: string | null
  enviada: boolean
}

type Destino = { tipo: 'minhas' } | { tipo: 'pacote'; id: number } | { tipo: 'novo'; empresa: boolean }

function ehZip(arquivo: File, cabeca: Uint8Array): boolean {
  return /\.(wastickers|zip)$/i.test(arquivo.name) || (cabeca[0] === 0x50 && cabeca[1] === 0x4b && cabeca[2] === 0x03 && cabeca[3] === 0x04)
}

export default function ImportarFigurinhas({
  modo,
  pacotes,
  admin,
  aoFechar,
}: {
  modo: 'arquivos' | 'foto'
  pacotes: PacoteFigurinhas[]
  admin: boolean
  aoFechar: (importou: boolean) => void
}) {
  const { perfil } = useSessao()
  const eu = perfil?.id ?? ''
  const clienteQuery = useQueryClient()
  const notificar = useNotificacao()
  const urls = useRef<string[]>([])
  const [itens, setItens] = useState<Item[]>([])
  const [lendo, setLendo] = useState(false)
  const [salvando, setSalvando] = useState<{ feitas: number; total: number } | null>(null)
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [destino, setDestino] = useState<Destino>({ tipo: 'minhas' })
  const [nomeNovo, setNomeNovo] = useState('')
  const [foto, setFoto] = useState<{ url: string; imagem: ImageBitmap | HTMLImageElement } | null>(null)

  // solta TODAS as prévias ao fechar
  useEffect(() => {
    const lista = urls.current
    return () => {
      for (const u of lista) URL.revokeObjectURL(u)
      lista.length = 0
    }
  }, [])
  useEffect(() => () => {
    if (foto && 'close' in foto.imagem) foto.imagem.close()
  }, [foto])

  function urlLocal(b: Blob): string {
    const u = URL.createObjectURL(b)
    urls.current.push(u)
    return u
  }

  async function lerArquivos(lista: FileList | null) {
    if (!lista || lista.length === 0) return
    setLendo(true)
    setErroGeral(null)
    const entradas: { nome: string; dados: Blob }[] = []
    let titulo: string | null = null
    try {
      for (const arquivo of Array.from(lista)) {
        const cabeca = new Uint8Array(await arquivo.slice(0, 4).arrayBuffer())
        if (ehZip(arquivo, cabeca)) {
          const z = await lerZip(arquivo)
          titulo ??= z.titulo
          for (const img of z.imagens) if (!ehIconeDoPacote(img.nome)) entradas.push(img)
        } else {
          entradas.push({ nome: arquivo.name, dados: arquivo })
        }
      }
    } catch (e) {
      setErroGeral(e instanceof ErroZip ? e.message : 'Não deu para abrir o pacote. Ele pode estar corrompido.')
    }
    if (entradas.length > MAX_POR_IMPORTACAO) {
      setErroGeral(`São ${entradas.length} imagens: entram as ${MAX_POR_IMPORTACAO} primeiras (o tamanho máximo de um pacote).`)
      entradas.length = MAX_POR_IMPORTACAO
    }
    if (titulo) {
      setNomeNovo(titulo)
      setDestino({ tipo: 'novo', empresa: false })
    }
    const novos: Item[] = []
    for (const [i, e] of entradas.entries()) {
      const chave = `${Date.now()}-${i}`
      try {
        const pronta = await prepararFigurinha(e.dados)
        novos.push({ chave, nome: e.nome, previa: urlLocal(pronta.webp), pronta, erro: null, aviso: pronta.aviso ?? null, enviada: false })
      } catch (erro) {
        novos.push({
          chave,
          nome: e.nome,
          previa: null,
          pronta: null,
          erro: erro instanceof ErroFigurinha ? erro.message : 'Não deu para transformar esta imagem.',
          aviso: null,
          enviada: false,
        })
      }
      // mostra aos poucos (um pacote de 30 não deixa a tela parada)
      // (o lote sai da lista ANTES: a função de atualizar pode rodar duas vezes)
      if (novos.length % 6 === 0) {
        const lote = novos.splice(0)
        setItens((atual) => [...atual, ...lote])
      }
    }
    const resto = novos.splice(0)
    setItens((atual) => [...atual, ...resto])
    setLendo(false)
  }

  async function escolherFoto(lista: FileList | null) {
    const arquivo = lista?.[0]
    if (!arquivo) return
    setErroGeral(null)
    try {
      const imagem = typeof createImageBitmap === 'function' ? await createImageBitmap(arquivo) : await carregarImg(arquivo)
      setFoto({ url: urlLocal(arquivo), imagem })
    } catch {
      setErroGeral('Não deu para abrir esta imagem. Escolha uma foto JPG, PNG ou WebP.')
    }
  }

  async function carregarImg(arquivo: Blob): Promise<HTMLImageElement> {
    const img = new Image()
    img.src = urlLocal(arquivo)
    await img.decode()
    return img
  }

  async function recortar(recorte: { x: number; y: number; lado: number }) {
    if (!foto) return
    try {
      const pronta = await desenharFigurinha(foto.imagem, recorte)
      setItens([{ chave: 'foto', nome: 'Figurinha da foto', previa: urlLocal(pronta.webp), pronta, erro: null, aviso: null, enviada: false }])
    } catch (e) {
      setErroGeral(e instanceof ErroFigurinha ? e.message : 'Não deu para criar a figurinha.')
    }
  }

  const prontas = itens.filter((i) => i.pronta && !i.enviada)

  async function salvar() {
    if (prontas.length === 0) return
    setErroGeral(null)
    let pacoteId: number | null = null
    try {
      if (destino.tipo === 'pacote') pacoteId = destino.id
      if (destino.tipo === 'novo') {
        const nome = nomeNovo.trim()
        if (!nome) {
          setErroGeral('Dê um nome ao pacote novo.')
          return
        }
        const p = await mexerNoPacote({ acao: 'criar', nome, empresa: destino.empresa })
        pacoteId = p?.id ?? null
      }
    } catch (e) {
      setErroGeral((e as Error).message)
      return
    }
    setSalvando({ feitas: 0, total: prontas.length })
    let ok = 0
    for (const item of prontas) {
      try {
        await enviarFigurinha({ ...item.pronta!, pacoteId })
        ok += 1
        setItens((atual) => atual.map((x) => (x.chave === item.chave ? { ...x, enviada: true } : x)))
      } catch (e) {
        setItens((atual) => atual.map((x) => (x.chave === item.chave ? { ...x, erro: (e as Error).message } : x)))
      }
      setSalvando({ feitas: ok, total: prontas.length })
    }
    setSalvando(null)
    clienteQuery.removeQueries({ queryKey: chaveFigurinhas(eu) })
    if (ok === prontas.length) {
      notificar({ titulo: ok === 1 ? 'Figurinha salva' : `${ok} figurinhas salvas`, tom: 'perfeito' })
      aoFechar(true)
    } else {
      notificar({ titulo: `${ok} de ${prontas.length} salvas`, descricao: 'As que falharam estão marcadas. Tente de novo.', tom: 'atencao' })
    }
  }

  const meus = pacotes.filter((p) => !p.empresa)
  const daEmpresa = pacotes.filter((p) => p.empresa)
  const valorDestino = destino.tipo === 'minhas' ? 'minhas' : destino.tipo === 'pacote' ? `p${destino.id}` : destino.empresa ? 'nova-empresa' : 'novo'

  return (
    <Modal
      aberto
      aoFechar={(aberto) => !aberto && !salvando && aoFechar(false)}
      titulo={modo === 'foto' ? 'Criar figurinha de uma foto' : 'Importar figurinhas'}
      descricao={
        modo === 'foto'
          ? 'Escolha a foto, arraste e aproxime para enquadrar no quadrado.'
          : 'Imagens WebP, PNG, JPG ou GIF (várias de uma vez) ou o pacote do WhatsApp (.wastickers ou .zip).'
      }
      tamanho="galpao"
      rodape={
        <>
          <Botao variante="secundaria" disabled={Boolean(salvando)} onClick={() => aoFechar(false)}>
            Cancelar
          </Botao>
          <Botao disabled={prontas.length === 0 || lendo} carregando={Boolean(salvando)} onClick={() => void salvar()}>
            {salvando
              ? `Salvando ${salvando.feitas + 1} de ${salvando.total}…`
              : prontas.length <= 1
                ? 'Salvar figurinha'
                : `Salvar ${prontas.length} figurinhas`}
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-3 p-4 sm:p-5">
        {modo === 'arquivos' && (
          <label className="flex min-h-toque-md cursor-pointer items-center justify-center gap-2 rounded-dm-lg border-2 border-dashed border-borda-forte p-4 text-sm font-semibold text-texto hover:bg-superficie-sutil">
            <FileUp aria-hidden className="size-5" />
            {itens.length ? 'Escolher mais arquivos' : 'Escolher os arquivos'}
            <input type="file" multiple accept={ACEITA_ARQUIVOS} className="sr-only" onChange={(e) => void lerArquivos(e.target.files)} />
          </label>
        )}
        {modo === 'foto' && !foto && (
          <label className="flex min-h-toque-md cursor-pointer items-center justify-center gap-2 rounded-dm-lg border-2 border-dashed border-borda-forte p-4 text-sm font-semibold text-texto hover:bg-superficie-sutil">
            <ImagePlus aria-hidden className="size-5" />
            Escolher a foto
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => void escolherFoto(e.target.files)} />
          </label>
        )}
        {modo === 'foto' && foto && <Recorte url={foto.url} imagem={foto.imagem} aoRecortar={(r) => void recortar(r)} />}

        {erroGeral && (
          <p role="alert" className="flex items-start gap-2 rounded-dm bg-danificado-fundo p-2 text-sm text-danificado-texto">
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /> {erroGeral}
          </p>
        )}
        {lendo && <p className="text-sm text-texto-fraco">Preparando as figurinhas…</p>}

        {itens.length > 0 && (
          <>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5" aria-label="Prévia das figurinhas">
              {itens.map((i) => (
                <li key={i.chave} className="flex flex-col items-center gap-1 rounded-dm border border-borda p-1.5 text-center">
                  {i.previa ? (
                    <img src={i.previa} alt={i.nome} width={88} height={88} className="size-22 object-contain" />
                  ) : (
                    <span className="flex size-22 items-center justify-center text-danificado-texto">
                      <CircleAlert aria-hidden className="size-6" />
                    </span>
                  )}
                  <span className="w-full truncate text-xs text-texto-suave" title={i.nome}>
                    {i.enviada ? '✓ Salva' : i.nome}
                  </span>
                  {i.pronta && !i.erro && (
                    <span className="text-[11px] text-texto-fraco tabular-nums">
                      {Math.ceil(i.pronta.webp.size / 1024)} kB{i.pronta.animada ? ' · animada' : ''}
                    </span>
                  )}
                  {i.aviso && (
                    <span className="flex items-start gap-1 text-[11px] text-atencao-texto">
                      <TriangleAlert aria-hidden className="mt-0.5 size-3 shrink-0" /> {i.aviso}
                    </span>
                  )}
                  {i.erro && <span className="text-[11px] text-danificado-texto">{i.erro}</span>}
                </li>
              ))}
            </ul>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-semibold text-texto">
                Importar para
                <select
                  value={valorDestino}
                  onChange={(e) => {
                    const v = e.target.value
                    if (v === 'minhas') setDestino({ tipo: 'minhas' })
                    else if (v === 'novo') setDestino({ tipo: 'novo', empresa: false })
                    else if (v === 'nova-empresa') setDestino({ tipo: 'novo', empresa: true })
                    else setDestino({ tipo: 'pacote', id: Number(v.slice(1)) })
                  }}
                  className="min-h-toque-md rounded-dm border border-borda-forte bg-superficie px-3 text-base font-normal text-texto"
                >
                  <option value="minhas">Só nas minhas figurinhas</option>
                  {meus.map((p) => (
                    <option key={p.id} value={`p${p.id}`}>
                      Pacote: {p.nome}
                    </option>
                  ))}
                  <option value="novo">Um pacote novo…</option>
                  {admin &&
                    daEmpresa.map((p) => (
                      <option key={p.id} value={`p${p.id}`}>
                        Pacote da empresa: {p.nome}
                      </option>
                    ))}
                  {admin && <option value="nova-empresa">Um pacote novo da empresa…</option>}
                </select>
              </label>
              {destino.tipo === 'novo' && (
                <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-semibold text-texto">
                  Nome do pacote
                  <input
                    value={nomeNovo}
                    maxLength={40}
                    onChange={(e) => setNomeNovo(e.target.value)}
                    placeholder="Ex.: Galpão"
                    className="min-h-toque-md rounded-dm border border-borda-forte bg-superficie px-3 text-base font-normal text-texto"
                  />
                </label>
              )}
            </div>
            {destino.tipo === 'novo' && destino.empresa && (
              <p className="text-xs text-texto-suave">O pacote da empresa aparece para todo mundo no chat.</p>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}

/**
 * O recorte quadrado: arrastar move a foto, a barra (ou a roda do mouse)
 * aproxima. A foto sempre cobre o quadrado inteiro.
 */
function Recorte({
  url,
  imagem,
  aoRecortar,
}: {
  url: string
  imagem: ImageBitmap | HTMLImageElement
  aoRecortar: (r: { x: number; y: number; lado: number }) => void
}) {
  const V = 280
  const iw = 'naturalWidth' in imagem ? imagem.naturalWidth : imagem.width
  const ih = 'naturalHeight' in imagem ? imagem.naturalHeight : imagem.height
  const minimo = V / Math.min(iw, ih)
  const [zoom, setZoom] = useState(1)
  const s = minimo * zoom
  const [pos, setPos] = useState(() => ({ x: (V - iw * minimo) / 2, y: (V - ih * minimo) / 2 }))
  const arrasto = useRef<{ x: number; y: number; px: number; py: number } | null>(null)

  const limitar = (x: number, y: number, escala: number) => ({
    x: Math.min(0, Math.max(V - iw * escala, x)),
    y: Math.min(0, Math.max(V - ih * escala, y)),
  })

  function mudarZoom(novo: number) {
    const z = Math.min(4, Math.max(1, novo))
    const novaS = minimo * z
    // aproxima pelo centro do quadrado
    const cx = (V / 2 - pos.x) / s
    const cy = (V / 2 - pos.y) / s
    setZoom(z)
    setPos(limitar(V / 2 - cx * novaS, V / 2 - cy * novaS, novaS))
  }

  function apertar(e: EventoPonteiro<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId)
    arrasto.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y }
  }
  function mover(e: EventoPonteiro<HTMLDivElement>) {
    const a = arrasto.current
    if (!a) return
    setPos(limitar(a.px + e.clientX - a.x, a.py + e.clientY - a.y, s))
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className="relative touch-none overflow-hidden rounded-dm-lg bg-superficie-sutil select-none"
        style={{ width: V, height: V, cursor: 'grab' }}
        onPointerDown={apertar}
        onPointerMove={mover}
        onPointerUp={() => (arrasto.current = null)}
        onPointerCancel={() => (arrasto.current = null)}
        onWheel={(e) => mudarZoom(zoom * (e.deltaY < 0 ? 1.1 : 0.9))}
        role="img"
        aria-label="Recorte da foto: arraste para enquadrar"
      >
        <img
          src={url}
          alt=""
          draggable={false}
          className="pointer-events-none absolute top-0 left-0 max-w-none origin-top-left"
          style={{ width: iw * s, height: ih * s, transform: `translate(${pos.x}px, ${pos.y}px)` }}
        />
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-dm-lg ring-2 ring-acao ring-inset" />
      </div>
      <label className="flex w-full max-w-xs items-center gap-2 text-sm text-texto-suave">
        Zoom
        <input
          type="range"
          min={1}
          max={4}
          step={0.05}
          value={zoom}
          onChange={(e) => mudarZoom(Number(e.target.value))}
          className="min-h-toque-md flex-1"
          aria-label="Aproximar a foto"
        />
      </label>
      <Botao
        variante="secundaria"
        onClick={() => aoRecortar({ x: -pos.x / s, y: -pos.y / s, lado: V / s })}
      >
        Usar este recorte
      </Botao>
    </div>
  )
}
