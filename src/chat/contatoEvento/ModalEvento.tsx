import { useState } from 'react'
import { CalendarPlus, Link2, MapPin, Save } from 'lucide-react'
import { Botao, Campo, Modal, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import type { EnvioDoEncaixe } from '../compositor/contrato'
import type { MensagemChat } from '../tipos'
import { editarEvento } from './api'
import { dataExiste, encerrado, isoDeBrasilia, partesEmBrasilia, temMarcacao } from './formato'
import type { DadosEvento } from './formato'
import { Interruptor } from './Interruptor'
import { comparar } from './dias'
import type { Dia } from './dias'
import { SeletorData, SeletorHora } from './SeletorData'

type Onde = 'local' | 'link'

function padraoDoInicio(): { dia: Dia; hora: number; minuto: number } {
  // a próxima hora cheia (em Brasília), + 1 h de folga
  const p = partesEmBrasilia(new Date(Date.now() + 2 * 60 * 60 * 1000))
  return { dia: { ano: p.ano, mes: p.mes, dia: p.dia }, hora: p.hora, minuto: 0 }
}

function hojeEmBrasilia(): Dia {
  const p = partesEmBrasilia(new Date())
  return { ano: p.ano, mes: p.mes, dia: p.dia }
}

/**
 * Criar ou editar um evento (SESSAO-70): nome (≤ 80), descrição (≤ 1.000),
 * começa (data e hora — com o seletor da plataforma, nunca o do navegador),
 * termina (opcional, depois do começo), dia inteiro, local (≤ 120) ou link
 * (só https://). Horário de Brasília. Carregado só no clique.
 */
export default function ModalEvento({
  aberto,
  aoFechar,
  enviar,
  editando,
  aoSalvar,
}: {
  aberto: boolean
  aoFechar: () => void
  /** Criar: pela porta única de envio (o encaixe cuida do id do aparelho). */
  enviar?: (envio: EnvioDoEncaixe) => Promise<void>
  /** Editar: o evento como está (quem criou e os administradores do grupo). */
  editando?: MensagemChat | null
  aoSalvar?: (m: MensagemChat) => void
}) {
  const notificar = useNotificacao()
  const antes = editando?.dados as DadosEvento | undefined
  const ini = antes ? partesEmBrasilia(antes.inicio) : null
  const fimAntes = antes?.fim ? partesEmBrasilia(antes.fim) : null
  const padrao = padraoDoInicio()

  const [nome, setNome] = useState(editando?.texto ?? '')
  const [descricao, setDescricao] = useState(antes?.descricao ?? '')
  const [diaInteiro, setDiaInteiro] = useState(antes?.dia_inteiro ?? false)
  const [diaIni, setDiaIni] = useState<Dia>(ini ? { ano: ini.ano, mes: ini.mes, dia: ini.dia } : padrao.dia)
  const [horaIni, setHoraIni] = useState(ini ? { h: ini.hora, m: ini.minuto } : { h: padrao.hora, m: padrao.minuto })
  const [temFim, setTemFim] = useState(Boolean(fimAntes))
  const [diaFim, setDiaFim] = useState<Dia | null>(fimAntes ? { ano: fimAntes.ano, mes: fimAntes.mes, dia: fimAntes.dia } : null)
  const [horaFim, setHoraFim] = useState(fimAntes ? { h: fimAntes.hora, m: fimAntes.minuto } : { h: (horaIni.h + 1) % 24, m: horaIni.m })
  const [onde, setOnde] = useState<Onde>(antes?.link ? 'link' : 'local')
  const [local, setLocal] = useState(antes?.local ?? '')
  const [link, setLink] = useState(antes?.link ?? '')
  const [erros, setErros] = useState<Partial<Record<'nome' | 'descricao' | 'inicio' | 'fim' | 'local' | 'link', string>>>({})
  const [salvando, setSalvando] = useState(false)

  function montar(): DadosEvento | null {
    const novos: typeof erros = {}
    const n = nome.trim()
    if (!n) novos.nome = 'Dê um nome ao evento.'
    else if (n.length > 80) novos.nome = 'O nome tem no máximo 80 caracteres.'
    else if (temMarcacao(n)) novos.nome = 'Tire os sinais < e > do nome.'
    const desc = descricao.trim()
    if (desc.length > 1000) novos.descricao = 'A descrição tem no máximo 1.000 caracteres.'
    else if (temMarcacao(desc)) novos.descricao = 'Tire os sinais < e > da descrição.'

    const inicio = isoDeBrasilia({ ...diaIni, hora: diaInteiro ? 0 : horaIni.h, minuto: diaInteiro ? 0 : horaIni.m })
    let fim: string | undefined
    if (temFim) {
      if (!diaFim) novos.fim = 'Escolha o dia do fim, ou desligue "Termina".'
      else {
        fim = isoDeBrasilia({ ...diaFim, hora: diaInteiro ? 0 : horaFim.h, minuto: diaInteiro ? 0 : horaFim.m })
        if (diaInteiro ? comparar(diaFim, diaIni) <= 0 : new Date(fim) <= new Date(inicio)) {
          novos.fim = diaInteiro ? 'O último dia tem de ser depois do primeiro.' : 'O fim tem de ser depois do começo.'
        }
      }
    }
    if (!dataExiste(diaIni.ano, diaIni.mes, diaIni.dia)) novos.inicio = 'Essa data não existe.'
    const dados: DadosEvento = { inicio, dia_inteiro: diaInteiro }
    if (fim) dados.fim = fim
    if (!novos.inicio && !novos.fim && encerrado(dados)) {
      novos.inicio = 'Esse horário já passou. Escolha um horário que ainda vai acontecer.'
    }
    if (onde === 'local' && local.trim()) {
      if (local.trim().length > 120) novos.local = 'O local tem no máximo 120 caracteres.'
      else if (temMarcacao(local)) novos.local = 'Tire os sinais < e > do local.'
      else dados.local = local.trim()
    }
    if (onde === 'link' && link.trim()) {
      const l = link.trim()
      if (!/^https:\/\/[^\s<>"']+$/.test(l) || l.length > 500) novos.link = 'O link tem de começar com https://'
      else dados.link = l
    }
    if (desc) dados.descricao = desc
    setErros(novos)
    return Object.keys(novos).length > 0 ? null : dados
  }

  async function salvar() {
    const dados = montar()
    if (!dados) return
    if (editando) {
      setSalvando(true)
      try {
        const m = await editarEvento(editando.id, nome.trim(), dados)
        aoSalvar?.(m)
        notificar({ titulo: 'Evento atualizado', tom: 'perfeito' })
        aoFechar()
      } catch (e) {
        notificar({ titulo: 'Não deu para salvar o evento', descricao: (e as Error).message, tom: 'atencao' })
      } finally {
        setSalvando(false)
      }
      return
    }
    // o envio cuida do "não enviada — tocar para reenviar" se a rede cair
    void enviar?.({ tipo: 'evento', texto: nome.trim(), dados: dados as unknown as Record<string, unknown> }).catch(() => undefined)
    aoFechar()
  }

  const hoje = hojeEmBrasilia()

  return (
    <Modal
      aberto={aberto}
      aoFechar={(v) => !v && aoFechar()}
      titulo={editando ? 'Editar evento' : 'Novo evento'}
      descricao="Horário de Brasília. Quem está na conversa responde Vou, Talvez ou Não vou."
      rodape={
        <>
          <Botao variante="secundaria" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao icone={editando ? <Save /> : <CalendarPlus />} carregando={salvando} onClick={() => void salvar()}>
            {editando ? 'Salvar' : 'Enviar evento'}
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Campo rotulo="Nome do evento" maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} erro={erros.nome} autoComplete="off" autoFocus />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="chat-evento-descricao" className="text-sm font-medium text-texto">
            Descrição (opcional)
          </label>
          <textarea
            id="chat-evento-descricao"
            rows={3}
            maxLength={1000}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            aria-invalid={erros.descricao ? true : undefined}
            aria-describedby="chat-evento-descricao-conta"
            className={cn(
              'w-full resize-y rounded-dm border bg-superficie px-3 py-2 text-base text-texto',
              erros.descricao ? 'border-danificado-forte' : 'border-borda-forte',
            )}
          />
          <p id="chat-evento-descricao-conta" className="text-xs text-texto-suave tabular-nums">
            {erros.descricao ?? `${descricao.length} de 1.000`}
          </p>
        </div>
        <Interruptor
          rotulo="Dia inteiro"
          ajuda="Sem hora marcada (folga, inventário, feriado)."
          ligado={diaInteiro}
          aoMudar={setDiaInteiro}
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <SeletorData
              rotulo={diaInteiro ? 'Dia' : 'Começa'}
              valor={diaIni}
              minimo={hoje}
              aoMudar={(d) => {
                setDiaIni(d)
                if (diaFim && comparar(diaFim, d) < 0) setDiaFim(d)
              }}
              erro={erros.inicio}
            />
          </div>
          {!diaInteiro && (
            <SeletorHora rotulo="Hora do começo" hora={horaIni.h} minuto={horaIni.m} aoMudar={(h, m) => setHoraIni({ h, m })} />
          )}
        </div>
        <Interruptor
          rotulo="Termina"
          ajuda={diaInteiro ? 'Mais de um dia: escolha o último.' : 'Opcional. Sem o fim, o evento encerra quando começa.'}
          ligado={temFim}
          aoMudar={(v) => {
            setTemFim(v)
            if (v && !diaFim) setDiaFim(diaInteiro ? null : diaIni)
          }}
        />
        {temFim && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <SeletorData
                rotulo={diaInteiro ? 'Último dia' : 'Termina'}
                valor={diaFim}
                minimo={diaIni}
                aoMudar={setDiaFim}
                erro={erros.fim}
              />
            </div>
            {!diaInteiro && (
              <SeletorHora rotulo="Hora do fim" hora={horaFim.h} minuto={horaFim.m} aoMudar={(h, m) => setHoraFim({ h, m })} />
            )}
          </div>
        )}
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-texto">Onde (opcional)</legend>
          <div className="flex gap-1.5" role="group" aria-label="Local ou link">
            {(['local', 'link'] as const).map((o) => (
              <button
                key={o}
                type="button"
                aria-pressed={onde === o}
                onClick={() => setOnde(o)}
                className={cn(
                  'inline-flex min-h-toque-md items-center gap-1.5 rounded-full border px-4 text-sm font-medium',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco',
                  onde === o ? 'border-acao-ativa bg-acao text-acao-texto' : 'border-borda-forte text-texto hover:bg-superficie-sutil',
                )}
              >
                {o === 'local' ? <MapPin aria-hidden className="size-4" /> : <Link2 aria-hidden className="size-4" />}
                {o === 'local' ? 'Local' : 'Link'}
              </button>
            ))}
          </div>
          {onde === 'local' ? (
            <Campo rotulo="Local" rotuloOculto prefixo={<MapPin />} placeholder="Ex.: Refeitório, Galpão 2" maxLength={120} value={local} onChange={(e) => setLocal(e.target.value)} erro={erros.local} autoComplete="off" />
          ) : (
            <Campo rotulo="Link" rotuloOculto prefixo={<Link2 />} type="url" inputMode="url" placeholder="https://" maxLength={500} value={link} onChange={(e) => setLink(e.target.value)} erro={erros.link} autoComplete="off" />
          )}
        </fieldset>
      </div>
    </Modal>
  )
}
