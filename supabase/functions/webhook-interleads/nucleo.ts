// ============================================================================
// PLATAFORMA DOMOBY · `webhook-interleads` — o núcleo (SESSAO-77)
//
// A Interleads chama para TODA mensagem da conta. Só interessam duas coisas, e
// só da caixa do WhatsApp oficial:
//   · o cliente respondeu a um disparo → o membro vira "respondeu", e a conversa
//     vai para quem a lista escolheu;
//   · a mensagem do disparo não foi entregue → o membro é encerrado com o motivo.
// SESSAO-80: e a mensagem da véspera — o toque num botão do aviso de entrega é do
// aviso (nunca do disparo); o texto digitado vai para o envio mais recente dos dois.
// O resto é ignorado sem gravar nada. O mesmo evento duas vezes não muda nada: a
// troca de situação do membro é atômica, e tudo vem depois dela.
// ============================================================================
import { mensagemDoErro } from '../_shared/interleads.ts'
import type { Interleads } from '../_shared/interleads.ts'
import { porEtiquetas } from '../_shared/enviar-modelo.ts'
import type { Banco } from '../_shared/enviar-modelo.ts'
import { casarVendedor, decidirEvento, formasDoTelefone, lerAtendimento } from '../_shared/interleads-puro.ts'
import { acharAviso, dadosDaEntrada, responderAoAviso } from '../_shared/aviso-entrega.ts'
import type { AvisoAchado } from '../_shared/aviso-entrega.ts'
import { botoesDoAviso, classificarResposta, lerConfigAviso } from '../_shared/aviso-entrega-puro.ts'
import type { AtendimentoDaLista, DecisaoWebhook } from '../_shared/interleads-puro.ts'

export interface AmbienteWebhook {
  banco: Banco
  api: Interleads
  /** O segredo guardado; null = respostas desligadas. Lança se o banco falhar. */
  lerSegredo: () => Promise<string | null>
  registro?: (linha: string) => void
  agora?: () => Date
  /** SESSAO-80: trata também a resposta à mensagem da véspera (ligado na função publicada). */
  avisoEntrega?: boolean
}

export interface RespostaWebhook {
  status: number
  corpo: Record<string, unknown>
  /** O que roda DEPOIS de responder (passar a conversa adiante). */
  depois?: () => Promise<void>
}

type Resposta = Extract<DecisaoWebhook, { tipo: 'resposta' }>
interface Achado {
  id: string
  lista_id: string
  status: string
  data_envio: string
  interleads_contato_id: number | null
  listas_disparo: { atendimento: unknown; janela_resultado_dias: number | null }
}

/** Comparação em tempo constante (pelos resumos: o tamanho também não vaza). */
export async function segredoConfere(recebido: string, guardado: string): Promise<boolean> {
  const resumo = async (t: string) =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))
  const [a, b] = [await resumo(recebido), await resumo(guardado)]
  let diferenca = 0
  for (let i = 0; i < a.length; i++) diferenca |= a[i] ^ b[i]
  return diferenca === 0
}

/** Guarda o segredo na memória por 1 min; se não bater, relê (ele pode ter sido trocado agora). */
export function criarConferencia(ler: () => Promise<string | null>, agoraMs: () => number = Date.now) {
  let guardado: { valor: string | null; ate: number } | null = null
  return async (k: string | null): Promise<boolean> => {
    if (!k) return false
    const bate = async () => !!guardado?.valor && (await segredoConfere(k, guardado.valor))
    if (guardado && guardado.ate > agoraMs() && (await bate())) return true
    guardado = { valor: await ler(), ate: agoraMs() + 60_000 }
    return bate()
  }
}

async function exigir<T>(pedido: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await pedido
  if (error) throw new Error(error.message)
  return data
}

export function criarWebhook(amb: AmbienteWebhook) {
  const { banco, api } = amb
  const registro = amb.registro ?? (() => {})
  const agora = amb.agora ?? (() => new Date())
  const confere = criarConferencia(amb.lerSegredo)

  /** O envio MAIS RECENTE que chegou a sair. Se ele já foi respondido, nenhum mais
   *  antigo toma o lugar (senão a 2ª mensagem do cliente marcaria outra lista). */
  async function maisRecente(filtrar: (q: ReturnType<Banco['from']>) => ReturnType<Banco['from']>) {
    const consulta = banco
      .from('listas_disparo_membros')
      .select(
        'id, lista_id, status, data_envio, interleads_contato_id, listas_disparo!inner(modelo, atendimento, janela_resultado_dias)',
      )
      .not('data_envio', 'is', null)
      .or('motivo_perda.is.null,motivo_perda.neq.erro_envio_mensagem')
    const [achado] = await exigir<Achado[]>(filtrar(consulta).order('data_envio', { ascending: false }).limit(1))
    return achado?.status === 'aguardando_resposta' ? achado : null
  }

  async function acharMembro(r: Resposta): Promise<Achado | null> {
    const pelaConversa =
      r.conversaId !== null ? await maisRecente((q) => q.eq('interleads_conversa_id', r.conversaId)) : null
    if (pelaConversa || !r.telefone) return pelaConversa
    // a conversa do envio pode ter sido fechada: o cliente volta numa nova
    return maisRecente((q) => q.in('telefone', formasDoTelefone(r.telefone)).not('listas_disparo.modelo', 'is', null))
  }

  /** Grava sem derrubar o que já foi feito (a situação do membro já mudou). */
  async function anotar(tabela: string, linha: Record<string, unknown>) {
    const { error } = await banco.from(tabela).insert(linha)
    if (error) registro(`webhook-interleads: falha ao gravar em ${tabela}: ${error.message}`)
  }
  const bruto = (tipo: string, evento: unknown, telefone: string | null) =>
    anotar('webhook_eventos_crm', {
      tipo,
      payload_bruto: evento,
      telefone_identificado: telefone,
      processado: true,
      processado_em: agora().toISOString(),
    })

  /**
   * SESSAO-80: a mensagem é da véspera? O toque num botão do aviso é do aviso; o
   * texto digitado vai para o envio mais recente (o aviso ou o disparo).
   */
  async function talvezDoAviso(r: Resposta, evento: unknown): Promise<RespostaWebhook | null> {
    const entrada = dadosDaEntrada(evento)
    const aviso: AvisoAchado | null = await acharAviso(banco, r.conversaId, r.telefone, entrada.respondida)
    if (!aviso) return null
    const cfg = lerConfigAviso({ mensagens: aviso.config?.mensagens })
    const acao = classificarResposta(entrada.texto, botoesDoAviso(aviso.botoes ?? [], cfg.mensagens.outro_assunto))
    if (acao === 'texto') {
      const membro = await acharMembro(r)
      if (membro && Date.parse(membro.data_envio) > Date.parse(aviso.enviado_em)) return null
    }
    await bruto('interleads_aviso_entrega', evento, r.telefone || null)
    // botão sem ação na Configuração: só fica registrado
    if (acao === 'nenhuma') return { status: 200, corpo: { ok: true, ignorado: 'botao_sem_acao' } }
    const { decidido, depois } = await responderAoAviso(
      banco,
      api,
      aviso,
      acao,
      { mensagemId: entrada.mensagemId, texto: entrada.texto, conversaId: r.conversaId },
      registro,
    )
    if (decidido.repetido) return { status: 200, corpo: { ok: true, ignorado: 'ja_tratado' } }
    return { status: 200, corpo: { ok: true, aviso_entrega: true }, depois }
  }

  async function aoResponder(r: Resposta, evento: unknown): Promise<RespostaWebhook> {
    if (amb.avisoEntrega) {
      const doAviso = await talvezDoAviso(r, evento)
      if (doAviso) return doAviso
    }
    const membro = await acharMembro(r)
    if (!membro) return { status: 200, corpo: { ok: true, ignorado: 'sem_disparo' } }
    const quando = agora()
    const prazo = new Date(quando)
    prazo.setDate(prazo.getDate() + (membro.listas_disparo.janela_resultado_dias ?? 7))
    // mensagem escrita antes do disparo e entregue atrasada não é resposta (o
    // relógio deles vem em segundos inteiros: 2 s de folga)
    if (r.quando && r.quando.getTime() + 2000 < Date.parse(membro.data_envio)) {
      return { status: 200, corpo: { ok: true, ignorado: 'antes_do_envio' } }
    }
    const mudou = await exigir<{ id: string }[]>(
      banco
        .from('listas_disparo_membros')
        .update({
          status: 'respondido_aguardando_resultado',
          data_resposta: quando.toISOString(),
          prazo_resultado_limite: prazo.toISOString(),
          ...(r.conversaId !== null ? { interleads_conversa_id: r.conversaId } : {}),
        })
        .eq('id', membro.id)
        .eq('status', 'aguardando_resposta')
        .select('id'),
    )
    if (!mudou.length) return { status: 200, corpo: { ok: true, ignorado: 'ja_tratado' } }

    await bruto('interleads_resposta', evento, r.telefone || null)
    await anotar('listas_disparo_eventos', {
      lista_id: membro.lista_id,
      membro_id: membro.id,
      tipo_evento: 'resposta_recebida',
      descricao: 'Cliente respondeu pelo WhatsApp.',
    })
    const atendimento = lerAtendimento(membro.listas_disparo.atendimento).resposta
    const { conversaId } = r
    return {
      status: 200,
      corpo: { ok: true },
      depois:
        conversaId === null
          ? undefined
          : () => passarAdiante(membro, atendimento, conversaId, r.contatoId ?? membro.interleads_contato_id),
    }
  }

  /** Quem atende e as etiquetas. Falhou: o membro CONTINUA "respondeu" e a linha do tempo avisa. */
  async function passarAdiante(
    membro: Achado,
    a: AtendimentoDaLista['resposta'],
    conversaId: number,
    contatoId: number | null,
  ): Promise<void> {
    const avisar = (descricao: string) =>
      anotar('listas_disparo_eventos', {
        lista_id: membro.lista_id,
        membro_id: membro.id,
        tipo_evento: 'erro_envio_mensagem',
        descricao,
        payload: { etapa: 'atendimento' },
      })

    let para = 'quem foi escolhido'
    try {
      if (a.quem === 'pessoa' && a.pessoa_id) {
        para = a.pessoa_nome ?? 'a pessoa escolhida'
        await api.atribuir(conversaId, { assignee_id: a.pessoa_id })
      } else if (a.quem === 'time' && a.time_id) {
        para = `o time ${a.time_nome ?? 'escolhido'}`
        await api.atribuir(conversaId, { team_id: a.time_id })
      } else if (a.quem === 'vendedor') {
        para = 'o vendedor do cliente'
        const contato = contatoId ? await api.contato(contatoId) : null
        const vendedor = casarVendedor(contato?.custom_attributes?.vendedor, await api.atendentes())
        if (vendedor) {
          para = vendedor.nome
          await api.atribuir(conversaId, { assignee_id: vendedor.id })
        } else if (a.reserva_time_id) {
          para = `o time ${a.reserva_time_nome ?? 'de reserva'}`
          await api.atribuir(conversaId, { team_id: a.reserva_time_id })
        }
      }
    } catch (e) {
      await avisar(`Não consegui passar a conversa para ${para}: ${mensagemDoErro(e)}`)
    }
    try {
      await porEtiquetas(api, conversaId, a.etiquetas)
    } catch (e) {
      await avisar(`Não consegui pôr as etiquetas da resposta na conversa: ${mensagemDoErro(e)}`)
    }
  }

  async function aoFalhar(mensagemId: number, motivo: string | null, evento: unknown): Promise<RespostaWebhook> {
    // SESSAO-80: a mensagem da véspera que o WhatsApp não entregou
    if (amb.avisoEntrega) {
      const { data, error } = await banco.rpc('plt_fn_aviso_entrega_falha_whatsapp', { p_mensagem_id: mensagemId, p_motivo: motivo })
      if (error) throw new Error(error.message)
      if (Number(data) > 0) {
        await bruto('interleads_aviso_falha_envio', evento, null)
        return { status: 200, corpo: { ok: true, aviso_entrega: true } }
      }
    }
    const perdidos = await exigir<{ id: string; lista_id: string; telefone: string }[]>(
      banco
        .from('listas_disparo_membros')
        .update({ status: 'perdido', motivo_perda: 'erro_envio_mensagem', data_resultado: agora().toISOString() })
        .eq('interleads_mensagem_id', mensagemId)
        .eq('status', 'aguardando_resposta')
        .select('id, lista_id, telefone'),
    )
    for (const m of perdidos) {
      await bruto('interleads_falha_envio', evento, m.telefone)
      await anotar('listas_disparo_eventos', {
        lista_id: m.lista_id,
        membro_id: m.id,
        tipo_evento: 'erro_envio_mensagem',
        descricao: `O WhatsApp não entregou a mensagem${motivo ? `: ${motivo}` : '.'}`,
      })
    }
    return { status: 200, corpo: perdidos.length ? { ok: true } : { ok: true, ignorado: 'sem_disparo' } }
  }

  return async function tratar(metodo: string, url: string, corpo: string): Promise<RespostaWebhook> {
    if (metodo !== 'POST') return { status: 405, corpo: { erro: 'metodo' } }
    try {
      if (!(await confere(new URL(url).searchParams.get('k')))) return { status: 401, corpo: { erro: 'nao_autorizado' } }
      let evento: unknown
      try {
        evento = JSON.parse(corpo)
      } catch {
        return { status: 400, corpo: { erro: 'formato' } }
      }
      const decisao = decidirEvento(evento, api.contaId, api.caixaId)
      if (decisao.tipo === 'resposta') return await aoResponder(decisao, evento)
      if (decisao.tipo === 'falha') return await aoFalhar(decisao.mensagemId, decisao.motivo, evento)
      return { status: 200, corpo: { ok: true, ignorado: decisao.porque } }
    } catch (e) {
      registro(`webhook-interleads: ${e instanceof Error ? e.message : 'falha'}`)
      return { status: 500, corpo: { erro: 'falha' } }
    }
  }
}
