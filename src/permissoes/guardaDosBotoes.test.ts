/**
 * SESSAO-76 · O GUARDA DOS BOTÕES (o do front).
 *
 * 1. Toda ação do catálogo aparece em pelo menos uma pergunta de permissão na tela
 *    (`<Pode>`, `pode()`, `podeAlguma()`, `podeNoSetor()`, `podeComoGestor()`,
 *    `useAcesso()` ou a lista das telas). A que não aparece precisa estar nas
 *    EXCEÇÕES, com o motivo — e exceção que passou a aparecer sai da lista.
 * 2. Nas telas que esta etapa cobriu (Comercial, Chat, Afazeres, Sugestões,
 *    Configurações e Dashboards), todo arquivo que grava (porta do banco ou
 *    gravação direta) pergunta a permissão — ou está nas EXCEÇÕES DE ARQUIVO,
 *    com o motivo.
 * Permissão nova entra sozinha: sem pergunta na tela, este teste reprova.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { CATALOGO } from './catalogo'

const SRC = path.resolve(__dirname, '..')
function arquivos(pasta: string): string[] {
  return readdirSync(pasta).flatMap((n) => {
    const p = path.join(pasta, n)
    if (statSync(p).isDirectory()) return arquivos(p)
    return /\.(ts|tsx)$/.test(n) && !/\.test\./.test(n) ? [p] : []
  })
}
const TODOS = arquivos(SRC)
const relativo = (p: string) => path.relative(SRC, p).replace(/\\/g, '/')
const texto = new Map(TODOS.map((p) => [relativo(p), readFileSync(p, 'utf8')]))
const fora = new Set(['permissoes/catalogo.ts'])
const usado = [...texto].filter(([n]) => !fora.has(n)).map(([, t]) => t).join('\n')
const aparece = (c: string) => usado.includes(`'${c}'`) || usado.includes(`"${c}"`)

const MODO = 'a conta de modo é presa pela casa do modo (o cargo), não por botão'
const AVISO = 'não é botão: decide quem recebe o aviso, no banco (Configurações › Avisos mostra a escolha)'
const BANCO = 'a tela usa a decisão que o banco devolve junto com o dado (a regra do banco pergunta ao motor)'
const OPERACAO = 'botão das telas da operação, fora desta etapa: a porta do banco recusa; a matriz (metade A) confere na tela'

/** As ações sem pergunta na tela, cada uma com o motivo. Só diminui. */
export const EXCECOES: Record<string, string> = {
  'modos.tablet.so': MODO,
  'modos.tv.so': MODO,
  'modos.entregador.so': MODO,
  'avisos.pcp': AVISO,
  'avisos.logistica': AVISO,
  'avisos.lideranca': AVISO,
  'avisos.admin': AVISO,
  'avisos.sistema': AVISO,
  'chat.ligar': `${BANCO} (o "pode ligar" da conversa)`,
  'chat.gravar': `${BANCO} (a gravação da chamada)`,
  'chat.figurinhas.empresa': `${BANCO} (o "admin" das figurinhas)`,
  // a operação (Produção, PCP, Logística, Rotas) — dívida registrada para a 76c
  ...Object.fromEntries(
    [
      'producao.card.mover', 'producao.qualidade.parecer', 'producao.card.pausar_outros', 'producao.auxiliar',
      'producao.pin.qualquer_setor', 'producao.pin.mover_logistica', 'producao.card.priorizar', 'producao.card.etiquetar',
      'producao.card.responsavel', 'producao.card.delegar', 'producao.card.capa', 'producao.card.arquivar', 'producao.card.desarquivar',
      'producao.card.mensagem_propria', 'producao.anexo.tirar', 'producao.anexo.ver_tirado', 'producao.avulso.criar',
      'producao.avulso.editar', 'producao.avulso.editar_meus', 'producao.avulso.concluir', 'producao.avulso.lancar',
      'producao.avulso.lancar_todos', 'pcp.pedido.liberar', 'pcp.pedido.liberar_parcial', 'pcp.pedido.remover', 'pcp.avisos.resolver',
      'pcp.ajuste.abrir', 'pcp.producao.definir_id', 'pedidos.tiny.ver', 'logistica.peca.alocar', 'logistica.destino.decidir',
      'logistica.estoque.repor', 'logistica.estoque.minimos', 'logistica.estoque.cobertura', 'logistica.estoque.imagem',
      'logistica.devolucao.ver', 'logistica.devolucao.decidir', 'rotas.mapa.marcar', 'rotas.entrega.parcial_ver',
    ].map((c) => [c, OPERACAO]),
  ),
}

const TELA_DA_ROTA = 'a tela inteira é de uma permissão só (o guarda da rota, em permissoes/telas.ts): quem não pode nem abre'
const DO_GRUPO = 'o que a pessoa pode no grupo (participar, administrar) vem do banco com a conversa; a porta recusa'
const DA_PESSOA = 'é da própria pessoa (o que ela mesma criou, o próprio perfil, os próprios avisos)'
/** Arquivos das telas cobertas que gravam sem perguntar no próprio arquivo. */
export const EXCECOES_ARQUIVO: Record<string, string> = {
  'comercial/components/CustomerLifetimeModal.tsx': 'só lê (a porta de leitura das vendas do cliente)',
  'comercial/components/CustomersTable.tsx': 'só lê (o botão de envio pergunta na tela das listas)',
  'comercial/components/ItemsModal.tsx': 'só lê (a porta de leitura das vendas do cliente)',
  'chat/chamadas/ProvedorLigado.tsx': `${BANCO} (entrar e sair da chamada)`,
  'chat/componentes/ModaisDaMensagem.tsx': DO_GRUPO,
  'chat/componentes/ModaisNovos.tsx': DO_GRUPO,
  'chat/grupos/DadosDaConversa.tsx': DO_GRUPO,
  'chat/grupos/ListaDeMembros.tsx': DO_GRUPO,
  'chat/grupos/ModaisDaEnquete.tsx': DO_GRUPO,
  'chat/grupos/ModaisNovosGrupos.tsx': 'abre só depois do "Novo grupo", que pergunta a permissão (ListaConversas)',
  'chat/grupos/ModalExplorar.tsx': DO_GRUPO,
  'afazeres/BolhaExecucao.tsx': DA_PESSOA,
  'afazeres/ModalTarefa.tsx': `${DA_PESSOA}; a tarefa do time abre pela tela do time, que pede a permissão`,
  'dashboards/componentes/Visualizacoes.tsx': `${DA_PESSOA} (as visões salvas de cada um)`,
  'paginas/Automacoes.tsx': TELA_DA_ROTA,
  'paginas/Avisos.tsx': DA_PESSOA,
  'paginas/Caminhoes.tsx': TELA_DA_ROTA,
  'paginas/ClassificacaoProdutos.tsx': TELA_DA_ROTA,
  'paginas/ConfigChamadas.tsx': TELA_DA_ROTA,
  'paginas/ConfigChat.tsx': TELA_DA_ROTA,
  'paginas/controleTempo/AbaCalendario.tsx': 'a aba só aparece para quem muda as regras (ControleTempo pergunta)',
  'paginas/controleTempo/AbaEquipe.tsx': 'a aba só aparece para quem muda as regras (ControleTempo pergunta)',
  'paginas/controleTempo/AbaExpediente.tsx': 'a aba só aparece para quem muda as regras (ControleTempo pergunta)',
  'paginas/controleTempo/AbaHoraExtra.tsx': 'a aba é da hora extra (ControleTempo pergunta)',
  'paginas/controleTempo/AbaModelos.tsx': 'a aba só aparece para quem muda as regras (ControleTempo pergunta)',
  'paginas/controleTempo/AbaRecalculo.tsx': 'a aba só aparece para quem muda as regras (ControleTempo pergunta)',
  'paginas/controleTempo/AbaRegras.tsx': 'a aba só aparece para quem muda as regras (ControleTempo pergunta)',
  'paginas/controleTempo/DesligarTempo.tsx': 'a aba só aparece para quem muda as regras (ControleTempo pergunta)',
  'paginas/controleTempo/NomesDoTrello.tsx': 'a aba só aparece para quem muda as regras (ControleTempo pergunta)',
  'paginas/MeuPerfil.tsx': DA_PESSOA,
  'paginas/Utilitarios.tsx': TELA_DA_ROTA,
}

const PASTAS_COBERTAS = ['comercial/', 'chat/', 'afazeres/', 'tech/', 'dashboards/', 'metas/', 'paginas/']
const GRAVA = /\.rpc\(|\.insert\(|\.update\(|\.delete\(|\.upsert\(|useMutation/
const PERGUNTA = /usePermissao|<Pode|\bpode\(|podeAlguma|podeNoSetor|podeComoGestor|useAcesso/

describe('o guarda dos botões (SESSAO-76)', () => {
  it('toda ação do catálogo aparece numa pergunta da tela, ou está nas exceções com o motivo', () => {
    const faltam = CATALOGO.filter((p) => !p.reservada && !aparece(p.codigo) && !EXCECOES[p.codigo]).map((p) => p.codigo)
    expect(faltam).toEqual([])
  })
  it('exceção que passou a aparecer na tela sai da lista (a lista só diminui)', () => {
    const pagas = Object.keys(EXCECOES).filter((c) => aparece(c))
    expect(pagas).toEqual([])
  })
  it('as exceções só citam ações que existem no catálogo', () => {
    const codigos = new Set(CATALOGO.map((p) => p.codigo))
    expect(Object.keys(EXCECOES).filter((c) => !codigos.has(c))).toEqual([])
  })
  it('nas telas cobertas, todo arquivo que grava pergunta a permissão (ou tem o motivo)', () => {
    const semPergunta = [...texto]
      .filter(([n]) => PASTAS_COBERTAS.some((p) => n.startsWith(p)) && n.endsWith('.tsx'))
      .filter(([n, t]) => GRAVA.test(t) && !PERGUNTA.test(t) && !EXCECOES_ARQUIVO[n])
      .map(([n]) => n)
    expect(semPergunta).toEqual([])
  })
  it('as exceções de arquivo existem e ainda gravam sem perguntar (a lista só diminui)', () => {
    const sobrando = Object.keys(EXCECOES_ARQUIVO).filter((n) => {
      const t = texto.get(n)
      return !t || !GRAVA.test(t) || PERGUNTA.test(t)
    })
    expect(sobrando).toEqual([])
  })
})
