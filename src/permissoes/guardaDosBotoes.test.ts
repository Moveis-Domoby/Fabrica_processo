/**
 * SESSAO-76 · O GUARDA DOS BOTÕES (o do front).
 *
 * 1. Toda ação do catálogo aparece em pelo menos uma pergunta de permissão na tela
 *    (`<Pode>`, `pode()`, `podeAlguma()`, `podeNoSetor()`, `podeComoGestor()`,
 *    `useAcesso()` ou a lista das telas). A que não aparece precisa estar nas
 *    EXCEÇÕES, com o motivo — e exceção que passou a aparecer sai da lista.
 * 2. Nas telas que esta etapa cobriu (Comercial, Chat, Afazeres, Sugestões,
 *    Configurações e Dashboards — e, desde a 76c, a operação: Produção, PCP,
 *    Logística, Rotas e o tablet), todo arquivo que grava (porta do banco ou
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
const DO_PIN =
  'é da pessoa do PIN no tablet: a conta logada é a do aparelho e a tela não conhece as permissões de quem digita — o tablet mostra o gesto e a porta confere a permissão DELA ao identificar'
const SEM_TELA =
  'nenhuma tela chama esta porta hoje (o número de produção não tem campo em tela nenhuma): sem botão para esconder; a porta do banco recusa quem não pode'

/** As ações sem pergunta na tela, cada uma com o motivo. Só diminui. */
export const EXCECOES: Record<string, string> = {
  // SESSAO-98 (o dono, 28/12): a tela Qualidade saiu do menu (o que ela mostrava está em
  // Motivos, na parte "Onde a peça sai com problema"); a permissão não sai do catálogo
  // sem a autorização do dono — fica parada até ele decidir se tira.
  'dashboards.qualidade.ver': 'sem tela desde a SESSAO-98: a Qualidade saiu do menu e a permissão espera o dono decidir se sai do catálogo',
  'modos.tablet.so': MODO,
  'modos.tv.so': MODO,
  'modos.entregador.so': MODO,
  'avisos.pcp': AVISO,
  'avisos.logistica': AVISO,
  'avisos.lideranca': AVISO,
  'avisos.admin': AVISO,
  'avisos.peca_pronta': AVISO,
  'avisos.sistema': AVISO,
  'chat.ligar': `${BANCO} (o "pode ligar" da conversa)`,
  'chat.gravar': `${BANCO} (a gravação da chamada)`,
  'chat.figurinhas.empresa': `${BANCO} (o "admin" das figurinhas)`,
  // SESSAO-76c: a operação passou a perguntar na tela; sobraram as duas sem botão próprio
  'producao.pin.qualquer_setor': DO_PIN,
  'pcp.producao.definir_id': SEM_TELA,
}

const TELA_DA_ROTA = 'a tela inteira é de uma permissão só (o guarda da rota, em permissoes/telas.ts): quem não pode nem abre'
const DO_GRUPO = 'o que a pessoa pode no grupo (participar, administrar) vem do banco com a conversa; a porta recusa'
const DA_PESSOA = 'é da própria pessoa (o que ela mesma criou, o próprio perfil, os próprios avisos)'
const JANELA = (quem: string) =>
  `é janela: só abre pelo gesto que já pergunta a permissão (${quem}); a porta confere de novo`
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
  'paginas/ClassificacaoProdutos.tsx': TELA_DA_ROTA,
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
  'paginas/ConfigMensagensEntrega.tsx': TELA_DA_ROTA,
  // SESSAO-76c: as telas da operação
  'kanban/componentes/ModalConcluirAvulso.tsx': JANELA('o Concluir da janela do card, do quadro e do lançamento manual; no tablet, o PIN'),
  'kanban/componentes/ModalMotivoPausa.tsx': JANELA('o Pausar da janela do card e o arrasto até PARADO no quadro; no tablet, o PIN'),
  'kanban/componentes/ModalMoverCard.tsx': JANELA('o arrasto do quadro, que pergunta mover; no tablet, o PIN'),
  'kanban/componentes/ModalMoverParaFila.tsx': JANELA('o Mover da janela do card'),
  'kanban/componentes/ModalNovoPedido.tsx': JANELA('o Incluir pedido do PCP'),
  'kanban/componentes/ModalParecer.tsx': JANELA('o arrasto do quadro, que pergunta o parecer; no tablet, o PIN'),
  'kanban/componentes/ModalPausarGeral.tsx': JANELA('o Pausar tudo do quadro, que pergunta executar no setor; no tablet, o PIN'),
  'kanban/componentes/ModalPecaCancelada.tsx': 'recebe do PCP as perguntas de resolver o aviso, cancelar e ocultar (e só abre pelo aviso do PCP)',
  'kanban/componentes/ModalRevogarParcial.tsx': JANELA('o revogar das entregas parciais (PCP e Rotas) e da ficha do pedido'),
  'kanban/componentes/ModalSaidaPedido.tsx': JANELA('o Ocultar e o Cancelar do PCP, da janela do card, do aviso da peça cancelada e da liberação'),
  'kanban/componentes/ModalStandby.tsx': JANELA('o Stand-by do PCP'),
  'kanban/componentes/ModalTrocarPeca.tsx': JANELA('o Trocar com outro pedido da janela do card'),
  'kanban/componentes/ModalVoltarPcp.tsx': JANELA('o Mover para o PCP da janela do card'),
  'kanban/componentes/QuadroKanban.tsx': 'não grava: o ".delete" é da seleção do montar juntos, na memória; os gestos chegam da tela do quadro, que pergunta',
  'kanban/janela/AnexosDoCard.tsx': 'recebe da janela do card as perguntas (anexar, tirar, ver os tirados); no tablet, cada envio pede o PIN e a porta confere a pessoa',
  'kanban/janela/ResponsaveisPorSetor.tsx': 'recebe da janela do card a pergunta do responsável (sem ela, só mostra)',
  'logistica/componentes/FotoProduto.tsx': 'recebe de quem a mostra a pergunta de trocar a foto (a janela do produto pergunta)',
  'logistica/componentes/ModalLiberarPeca.tsx': JANELA('o Liberar para outro pedido da Expedição'),
  'rotas/AbaCalendario.tsx': 'só lê: o "Ver mais" de cada dia e o endereço da tela',
  'rotas/JanelaEnderecoPedido.tsx': JANELA('o Editar endereço da ficha do pedido e da programação'),
  'rotas/ModaisEntrega.tsx': JANELA('o Não entregue, o Pedido devolvido e o Desfazer das telas de entregas e da ficha'),
  'rotas/ModaisProgramacao.tsx': JANELA('a Equipe da rota; o Detalhe anota a programação, de quem abre a tela dela'),
  'rotas/ModalEntregaParcial.tsx': JANELA('o Entrega parcial das telas de entregas'),
  'rotas/ModalMomentoParada.tsx': JANELA('o Mudar o momento da parada, que pergunta montar a rota'),
  'rotas/ModalParadaAvulsa.tsx': 'só lê (a busca do endereço); quem grava é a tela que abre a janela, e ela pergunta',
  'rotas/ModalPontoNoMapa.tsx': JANELA('o Marcar no mapa da programação'),
  'tablet/ModalImagensProduto.tsx': 'recebe da tela do setor a pergunta de enviar as imagens do produto',
}

const PASTAS_COBERTAS = [
  'comercial/', 'chat/', 'afazeres/', 'tech/', 'dashboards/', 'metas/', 'paginas/',
  // SESSAO-76c: as telas da operação
  'kanban/', 'logistica/', 'rotas/', 'tablet/',
  // SESSAO-87: Integrações (as chaves que saíram das telas de Configurações)
  'integracoes/',
]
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
