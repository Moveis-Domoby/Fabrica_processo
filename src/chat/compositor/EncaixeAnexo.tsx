import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BarChart3, CalendarClock, FileText, ImagePlus, Paperclip, Upload, UserRound } from 'lucide-react'
import { MenuDeAcoes } from '../componentes/MenuDeAcoes'
import type { PropsEncaixe } from './contrato'
import { ModalNovaEnqueteSobDemanda as ModalNovaEnquete } from '../grupos/sobDemanda'
import { ModalContatoSobDemanda, ModalEventoSobDemanda } from '../contatoEvento/sobDemanda'

/**
 * ENCAIXE DOS ARQUIVOS — frente de arquivos (SESSAO-61): o clipe ("Foto ou
 * vídeo", "Documento"), ARRASTAR E SOLTAR na conversa (a área de soltar
 * acende) e COLAR (Ctrl+V) um print, uma imagem copiada ou arquivos copiados
 * no Windows. Tudo abre a TELA DE ENVIO (prévia, legenda, várias, tirar uma,
 * qualidade original) — um pedaço próprio, só baixa quando há arquivo.
 */
const TelaDeEnvio = lazy(() => import('../midia/TelaDeEnvio'))

/** Os arquivos de um colar/soltar (o navegador entrega como "arquivos" ou como itens). */
function arquivosDe(dados: DataTransfer | null): File[] {
  if (!dados) return []
  const lista = Array.from(dados.files ?? [])
  if (lista.length > 0) return lista
  const itens: File[] = []
  for (const item of Array.from(dados.items ?? [])) {
    if (item.kind === 'file') {
      const f = item.getAsFile()
      if (f) itens.push(f)
    }
  }
  return itens
}

/** O print colado vem sem nome ("image.png"): ganha um nome com a hora. */
function comNome(arquivos: File[]): File[] {
  return arquivos.map((f) => {
    if (f.name && f.name !== 'image.png' && f.name !== 'image.jpeg') return f
    const agora = new Date()
    const dois = (n: number) => String(n).padStart(2, '0')
    const nome = `Print ${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())} ${dois(agora.getHours())}.${dois(agora.getMinutes())}.${dois(agora.getSeconds())}.${(f.type.split('/')[1] || 'png').replace('jpeg', 'jpg')}`
    return new File([f], nome, { type: f.type, lastModified: f.lastModified })
  })
}

/**
 * SESSAO-66 (junção): a ENQUETE (frente de grupos) entra como item do clipe,
 * como no WhatsApp — `comEnquete` só nos grupos e canais, fora da edição.
 */
export function EncaixeAnexo(props: PropsEncaixe & { comEnquete?: boolean; eu?: string }) {
  const ancora = useRef<HTMLSpanElement>(null)
  const entradaMidia = useRef<HTMLInputElement>(null)
  const entradaDoc = useRef<HTMLInputElement>(null)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  const [escolhidos, setEscolhidos] = useState<File[] | null>(null)
  const [enqueteAberta, setEnqueteAberta] = useState(false)
  const [formulario, setFormulario] = useState<'contato' | 'evento' | null>(null)
  const [soltando, setSoltando] = useState<HTMLElement | null>(null)
  const desabilitado = props.desabilitado

  function abrir(arquivos: File[]) {
    if (arquivos.length === 0 || desabilitado) return
    setEscolhidos((atual) => [...(atual ?? []), ...comNome(arquivos)])
  }

  // colar e arrastar valem na CONVERSA inteira (não só no campo de texto)
  useEffect(() => {
    const conversa = ancora.current?.closest('section') as HTMLElement | null
    if (!conversa) return
    let profundidade = 0
    const temArquivo = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files')
    const aoColar = (e: ClipboardEvent) => {
      const arquivos = arquivosDe(e.clipboardData)
      if (arquivos.length === 0) return // texto: o campo cola normalmente
      e.preventDefault()
      abrir(arquivos)
    }
    const aoEntrar = (e: DragEvent) => {
      if (!temArquivo(e) || desabilitado) return
      e.preventDefault()
      profundidade += 1
      setSoltando(conversa)
    }
    const aoPassar = (e: DragEvent) => {
      if (!temArquivo(e) || desabilitado) return
      e.preventDefault()
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
    }
    const aoSair = (e: DragEvent) => {
      if (!temArquivo(e)) return
      profundidade = Math.max(0, profundidade - 1)
      if (profundidade === 0) setSoltando(null)
    }
    const aoSoltar = (e: DragEvent) => {
      if (!temArquivo(e)) return
      e.preventDefault()
      profundidade = 0
      setSoltando(null)
      abrir(arquivosDe(e.dataTransfer))
    }
    conversa.addEventListener('paste', aoColar)
    conversa.addEventListener('dragenter', aoEntrar)
    conversa.addEventListener('dragover', aoPassar)
    conversa.addEventListener('dragleave', aoSair)
    conversa.addEventListener('drop', aoSoltar)
    return () => {
      conversa.removeEventListener('paste', aoColar)
      conversa.removeEventListener('dragenter', aoEntrar)
      conversa.removeEventListener('dragover', aoPassar)
      conversa.removeEventListener('dragleave', aoSair)
      conversa.removeEventListener('drop', aoSoltar)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `abrir` só lê o estado pela função de troca
  }, [desabilitado])

  return (
    <span ref={ancora} className="contents">
      <button
        type="button"
        disabled={desabilitado}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setMenu({ x: r.left, y: r.top })
        }}
        onFocus={() => void import('../midia/TelaDeEnvio')}
        onPointerEnter={() => void import('../midia/TelaDeEnvio')}
        aria-label="Anexar arquivo"
        aria-haspopup="menu"
        className="toque-seguro inline-flex h-toque-md w-toque-md shrink-0 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil disabled:opacity-50"
      >
        <Paperclip aria-hidden className="size-5" />
      </button>
      <input
        ref={entradaMidia}
        type="file"
        accept="image/*,video/*"
        multiple
        hidden
        onChange={(e) => {
          abrir(Array.from(e.target.files ?? []))
          e.target.value = ''
        }}
      />
      <input
        ref={entradaDoc}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          abrir(Array.from(e.target.files ?? []))
          e.target.value = ''
        }}
      />
      <MenuDeAcoes
        aberto={menu !== null}
        ancora={menu}
        rotulo="Anexar"
        // SESSAO-70 (o dono, 03/12: "Veja o botão de clip do WhatsApp"): a ordem do
        // WhatsApp, só com o que existe na plataforma — Documento, Fotos e vídeos,
        // Contato, Enquete (grupos e canais), Evento. Ícones coloridos pelos tokens.
        itens={[
          { rotulo: 'Documento', icone: <FileText />, cor: 'bg-etiqueta-violeta-fundo text-etiqueta-violeta-texto', aoEscolher: () => entradaDoc.current?.click() },
          { rotulo: 'Fotos e vídeos', icone: <ImagePlus />, cor: 'bg-etiqueta-azul-fundo text-etiqueta-azul-texto', aoEscolher: () => entradaMidia.current?.click() },
          ...(props.eu
            ? [{ rotulo: 'Contato', icone: <UserRound />, cor: 'bg-etiqueta-ciano-fundo text-etiqueta-ciano-texto', aoEscolher: () => setFormulario('contato') }]
            : []),
          ...(props.comEnquete
            ? [{ rotulo: 'Enquete', icone: <BarChart3 />, cor: 'bg-atencao-fundo text-atencao-texto', aoEscolher: () => setEnqueteAberta(true) }]
            : []),
          { rotulo: 'Evento', icone: <CalendarClock />, cor: 'bg-etiqueta-rosa-fundo text-etiqueta-rosa-texto', aoEscolher: () => setFormulario('evento') },
        ]}
        aoFechar={() => setMenu(null)}
      />
      {soltando &&
        createPortal(
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-info-fundo/85 p-6">
            <div className="flex flex-col items-center gap-2 rounded-dm-lg border-2 border-dashed border-info-borda px-8 py-10 text-center text-info-texto">
              <Upload aria-hidden className="size-10" />
              <p className="text-base font-semibold">Solte aqui para enviar</p>
              <p className="text-sm">Fotos, vídeos e documentos até 25 MB</p>
            </div>
          </div>,
          soltando,
        )}
      {props.eu && (
        <ModalContatoSobDemanda eu={props.eu} aberto={formulario === 'contato'} aoFechar={() => setFormulario(null)} enviar={props.enviar} />
      )}
      <ModalEventoSobDemanda aberto={formulario === 'evento'} aoFechar={() => setFormulario(null)} enviar={props.enviar} />
      {props.comEnquete && (
        <ModalNovaEnquete aberto={enqueteAberta} aoFechar={() => setEnqueteAberta(false)} enviar={props.enviar} />
      )}
      {escolhidos && (
        <Suspense fallback={null}>
          <TelaDeEnvio
            arquivos={escolhidos}
            conversaId={props.conversaId}
            enviar={props.enviar}
            aoMudar={setEscolhidos}
            aoAdicionar={() => entradaDoc.current?.click()}
            aoFechar={() => setEscolhidos(null)}
          />
        </Suspense>
      )}
    </span>
  )
}
