import type { DadosSistema } from './tipos'
import { textoDaGravacao } from '../chamadas/gravacao/regras'

/**
 * A frase de uma mensagem de sistema (SESSAO-65), montada NA TELA a partir
 * dos dados (ação, quem fez, alvos) — o banco não guarda frase pronta, então
 * o texto muda aqui sem mexer no histórico. "Você" no lugar do próprio nome.
 */
interface Contexto {
  eu: string
  autorId: string | null
  autorNome: string
  /** Canal de avisos ou grupo (muda a palavra). */
  ehCanal?: boolean
}

function quem(id: string | null | undefined, nome: string, eu: string): string {
  return id && id === eu ? 'Você' : nome
}

function quemMinusculo(id: string | null | undefined, nome: string, eu: string): string {
  return id && id === eu ? 'você' : nome
}

/** "Ana", "Ana e Bruno", "Ana, Bruno e Carla", "Ana, Bruno e mais 3". */
export function listaDeNomes(alvos: { id: string; nome: string }[], qtd: number, eu: string): string {
  const nomes = alvos.map((a) => quemMinusculo(a.id, a.nome, eu))
  const total = Math.max(qtd, nomes.length)
  if (nomes.length === 0) return total === 1 ? '1 pessoa' : `${total} pessoas`
  if (total > nomes.length) return `${nomes.slice(0, 2).join(', ')} e mais ${total - 2}`
  if (nomes.length === 1) return nomes[0]
  return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
}

export function fraseDoSistema(dados: DadosSistema | null | undefined, ctx: Contexto, textoGuardado: string | null): string {
  if (!dados?.acao) return textoGuardado ?? ''
  // revisão r1: ação que fala de alguém, mas sem alvo nenhum (mensagem de antes
  // do formato novo): o texto guardado, nunca "adicionou 0 pessoas"
  const precisaDeAlvo = /^(membro_|admin_|publicador_)/.test(dados.acao)
  if (precisaDeAlvo && (dados.alvos?.length ?? 0) === 0 && !dados.qtd) return textoGuardado ?? ''
  const autor = quem(ctx.autorId, ctx.autorNome, ctx.eu)
  const alvos = listaDeNomes(dados.alvos ?? [], dados.qtd ?? dados.alvos?.length ?? 0, ctx.eu)
  const alvo1 = dados.alvos?.[0]
  const alvoUm = alvo1 ? quemMinusculo(alvo1.id, alvo1.nome, ctx.eu) : 'alguém'
  const coisa = ctx.ehCanal ? 'canal' : 'grupo'
  const ligado = dados.ligado === true
  switch (dados.acao) {
    case 'criou':
      return dados.qtd
        ? `${autor} criou o ${coisa} “${dados.nome ?? ''}” e adicionou ${alvos}`
        : `${autor} criou o ${coisa} “${dados.nome ?? ''}”`
    case 'membro_adicionado':
      return `${autor} adicionou ${alvos}`
    case 'membro_removido':
      return `${autor} removeu ${alvoUm}`
    case 'saiu':
      return `${autor} saiu`
    case 'entrou':
      return `${autor} entrou pelo “Explorar grupos”`
    case 'admin_promovido':
      return alvo1?.id === ctx.eu ? 'Você agora é administrador' : `${autor} tornou ${alvoUm} administrador`
    case 'admin_rebaixado':
      return alvo1?.id === ctx.eu ? 'Você não é mais administrador' : `${alvoUm[0].toUpperCase()}${alvoUm.slice(1)} não é mais administrador`
    case 'admin_automatico':
      return alvo1?.id === ctx.eu
        ? 'Você agora é administrador (o grupo ficou sem administrador)'
        : `${alvoUm[0].toUpperCase()}${alvoUm.slice(1)} agora é administrador (o grupo ficou sem administrador)`
    case 'publicador_adicionado':
      return `${autor} liberou ${alvoUm} para publicar`
    case 'publicador_removido':
      return `${autor} tirou de ${alvoUm} a permissão de publicar`
    case 'nome':
      return `${autor} mudou o nome para “${dados.nome ?? ''}”`
    case 'descricao':
      return dados.apagada ? `${autor} apagou a descrição` : `${autor} mudou a descrição`
    case 'foto':
      return dados.apagada ? `${autor} tirou a foto do ${coisa}` : `${autor} mudou a foto do ${coisa}`
    case 'so_admins_enviam':
      return ligado
        ? `${autor} mudou: só administradores enviam mensagens`
        : `${autor} mudou: todos podem enviar mensagens`
    case 'so_admins_editam':
      return ligado
        ? `${autor} mudou: só administradores mudam os dados do ${coisa}`
        : `${autor} mudou: todos podem mudar os dados do ${coisa}`
    case 'visibilidade':
      return dados.valor === 'aberto'
        ? `${autor} abriu o grupo: ele aparece em “Explorar grupos”`
        : `${autor} deixou o grupo privado`
    // SESSAO-68 (o dono, 02/12): a configuração "Chamadas" do grupo
    case 'chamadas':
      return dados.valor === 'admins'
        ? `${autor} deixou só os administradores iniciarem chamadas`
        : dados.valor === 'desligadas'
          ? `${autor} desligou as chamadas deste grupo`
          : `${autor} deixou todos iniciarem chamadas`
    case 'obrigatorio':
      return ligado ? `${autor} tornou o canal obrigatório` : `${autor} tornou o canal opcional`
    case 'publico':
      return `${autor} mudou quem recebe este canal`
    case 'arquivou':
      return `${autor} arquivou o ${coisa} — ninguém envia mais mensagens`
    case 'gravou_chamada':
      // SESSAO-66: a gravação concluída (o texto é o da frente da gravação)
      return `${textoDaGravacao({ souEu: ctx.autorId === ctx.eu, por_nome: ctx.autorNome, video: dados.video === true, situacao: 'concluida', duracao_s: dados.duracao_s ?? null })}${dados.destino ? ` · enviada para ${dados.destino}` : ' · enviada ao Drive da empresa'}`
    default:
      return textoGuardado ?? ''
  }
}

/** A prévia curta da lista (só a ação — os nomes não vêm no sinal). */
export function previaDoSistema(acao: string | undefined, textoGuardado: string | null): string {
  switch (acao) {
    case 'criou':
      return 'Conversa criada' // vale para grupo e canal (a prévia não sabe o tipo)
    case 'membro_adicionado':
      return 'Pessoas adicionadas'
    case 'membro_removido':
      return 'Uma pessoa foi removida'
    case 'saiu':
      return 'Uma pessoa saiu'
    case 'entrou':
      return 'Uma pessoa entrou'
    case 'admin_promovido':
    case 'admin_automatico':
      return 'Novo administrador'
    case 'admin_rebaixado':
      return 'Administração mudou'
    case 'publicador_adicionado':
    case 'publicador_removido':
      return 'Quem publica mudou'
    case 'nome':
      return 'O nome mudou'
    case 'descricao':
      return 'A descrição mudou'
    case 'foto':
      return 'A foto mudou'
    case 'so_admins_enviam':
    case 'so_admins_editam':
    case 'visibilidade':
    case 'obrigatorio':
    case 'publico':
      return 'As regras mudaram'
    case 'chamadas':
      return 'As chamadas do grupo mudaram'
    case 'arquivou':
      return 'Grupo arquivado'
    case 'gravou_chamada':
      return '⏺ Chamada gravada'
    default:
      return textoGuardado ?? ''
  }
}
