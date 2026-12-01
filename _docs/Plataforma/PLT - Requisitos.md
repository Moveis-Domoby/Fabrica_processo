---
titulo: Plataforma — Requisitos
tipo: requisitos
data: 2026-08-19
atualizado: 2026-11-18
tags: [plataforma, requisitos, backlog]
---

# 📋 PLT — Requisitos da Plataforma

> [!abstract] Como usar
> O catálogo vivo de requisitos, registrado a partir da idealização do dono em 19/08/2026. Status: `💡 registrado` → `🔍 refinado` (debatido e detalhado) → `📐 especificado` (coberto por uma SESSAO-NN em `Demandas/`) → `✅ entregue` · `⏸️ adiado`. Nenhum requisito vira código sem passar por refinamento — as dúvidas de cada um estão em [[PLT - Perguntas em Aberto]].

## Núcleo — Kanban e fluxo

| ID | Requisito | Status |
|---|---|---|
| RF-01 | Kanban estilo ClickUp: quadros, etapas (colunas), cards, movimentação drag-and-drop | 💡 registrado |
| RF-02 | Card híbrido: pedido no PCP → cards por unidade nos setores → reagrupamento na expedição ([[D-001 - Unidade do card hibrido\|D-01]]) | 💡 registrado · ↪️ [[D-063 - Frete nao vira peca de producao o resto nasce no PCP e o PCP\|D-63]] (28/09): frete/entrega não vira unidade nem conta para o pedido completo (regra única: a descrição); o resto nasce no PCP e o PCP escolhe o lugar; pedido sem nada a produzir vai direto para Pedidos em aguardo |
| RF-03 | Entrada automática de pedido: pedido cadastrado no Tiny cria o card no PCP (via n8n + API) | 💡 registrado |
| RF-04 | Movimentação manual entre etapas; destino decidido por quem finaliza ([[D-003 - Destino do card manual hoje automacao via API amanha\|D-03]]) | 💡 registrado |
| RF-05 | Estados dentro da etapa: na fila → iniciado → finalizado ([[D-002 - Timer dois contadores por etapa dash compara e soma\|D-02]]) | 💡 registrado |
| RF-06 | Automações internas fáceis de configurar, estilo ClickUp ("quando X acontecer, faça Y") — sem depender de dev | ✅ entregue (SESSAO-27) — o canvas do Painel super admin (RF-118…RF-125) |
| RF-118 | Canvas de automações ([[D-099 - A automacao pode mover o card sozinha e serve para tudo quem\|D-99]]/D-103; ↪️ excluir — [[D-107 - Excluir automacao some de vez o que ela fez FICA na Auditoria\|D-107]]: some de vez, o histórico fica na Auditoria marcado "automação excluída"): Painel super admin → Automações; blocos QUANDO → FAÇA ligados em sequência, arrastáveis, com "+" que põe o próximo já ligado; nome, liga/desliga com confirmação; nasce desligada (garantido no banco); arquivar/reativar; lista paginada no servidor; usável no tablet para ligar/desligar e ver o histórico | ✅ entregue (SESSAO-27) |
| RF-119 | Motor no banco ([[D-103 - As regras do motor na hora no banco nunca derruba o gesto\|D-103]]): dispara no fechamento do gesto (gatilho adiado sobre os eventos e sobre a situação do pedido), nunca derruba o gesto nem a gravação do Tiny, cadeia até 5 (6ª barrada e registrada) + disjuntor de 50 por gesto; obedece às regras de uma pessoa; relógio só com "parado há" ligado ou execução esperando | ✅ entregue (SESSAO-27 — migration 51) |
| RF-120 | Catálogo de QUANDO: entrou na etapa · iniciado · peça marcada · parado N · arquivado · etiqueta posta/tirada · pedido novo · pedido mudou de situação · chamada de fora (Edge Function `api`, `POST /automacoes/:id/disparar`) | ✅ entregue (SESSAO-27) — a chamada de fora vale quando a função `api` for publicada — ↪️ *18/11: a função `api` no ar ainda é a de 28/08 (sem essa rota) — a chamada de fora segue sem valer.* |
| RF-121 | Catálogo de FAÇA: só se… · **se… senão** (duas saídas, cada uma com os próprios passos — [[D-106 - O Se senao a condicao com DUAS saidas cada uma com\|D-106]]) · mover · pôr/tirar etiqueta · preencher/limpar campo · avisar no sino · chamar endereço de fora (assinado) · esperar · arquivar · trazer de volta | ✅ entregue (SESSAO-27) |
| RF-122 | Histórico das execuções (D-103): o que disparou, a condição avaliada, cada passo e o resultado, paginado no servidor; "Trazer de volta" onde a automação arquivou; uma linha na trilha (Auditoria) por execução | ✅ entregue (SESSAO-27) |
| RF-123 | Etiquetas ([[D-101 - Utilitarios etiquetas varias por card so a automacao poe\|D-101]]): cadastro em Configurações → Utilitários (nome + cor da paleta das etiquetas), várias por card por evento com projeção; aparecem no quadro, no tablet e no card do pedido do PCP (ícone + nome + cor) | ✅ entregue (SESSAO-27) |
| RF-124 | Campos customizados (D-101): cadastro (texto, número, data, lista, sim/não; em peças e/ou pedidos); valor na peça ou no pedido (card do pedido = pedido); automação e admin preenchem; aparecem no card, no histórico do card, no PCP e no detalhe do pedido; a história na trilha | ✅ entregue (SESSAO-27) |
| RF-125 | Trazer de volta um card arquivado ([[D-102 - Trazer de volta um card arquivado bloco da automacao e botao\|D-102]]): evento `card_desarquivado`, bloco da automação e botão do admin; a peça livre que volta ao ESTOQUE volta a contar no Tiny | ✅ entregue (SESSAO-27) |
| RF-126 | Configurações e Super admin ([[D-100 - O Painel admin vira Configuracoes nasce o Painel super admin\|D-100]]): o "Painel admin" virou Configurações (`/configuracoes/*`, as antigas redirecionam); o Painel super admin (`/super-admin/*`, Automações e Auditoria) só para o dono, garantido no banco; a engrenagem do rodapé virou o seletor de tema | ✅ entregue (SESSAO-27) |
| RF-07 | Estrutura em 2 níveis como o ClickUp: setores contendo etapas internas; admin cadastra novos setores e novas etapas dentro de cada setor ([[D-012 - Setores do dia 1 os do ClickUp estrutura em 2 niveis\|D-12]]) | 💡 registrado |
| RF-08 | Toda etapa interna cadastrada nasce com **timer próprio automático** — card que chega nela conta tempo ali, sem configuração extra; sistema NÃO impõe etapas padrão ([[D-014 - Etapas internas cadastro livre cada uma com timer proprio\|D-14]]) | 💡 registrado |
| RF-09 | Entrada única pelo PCP; saídas terminais ESTOQUE (parado) ou ROTAS (entregue) ([[D-013 - Entrada unica e saidas terminais do fluxo\|D-13]]) | ↪️ [[D-058 - O lugar da peca pronta com pedido Pedidos em aguardo\|D-58]] (27/09): três fins de linha — Pedidos em aguardo (peça de pedido), ESTOQUE (só sem dono), ROTAS (pedido lançado) |
| RF-77 | Quadros de produção só por arrasto ([[D-059 - Quadros de producao so por arrasto o unico botao e Concluir\|D-59]]): soltar na etapa de início inicia o tempo de quem arrastou (limite 1 por pessoa e parecer seguem valendo); soltar em etapa que encaminha leva ao setor dela com a marcação 🟢🟡🔴; outra etapa só move; modo tablet igual, com PIN ao soltar | ✅ entregue (SESSAO-24) |
| RF-78 | Rotas das etapas ([[D-060 - Rotas das etapas etapa com nome de setor leva ao setor\|D-60]]): etapa com nome de setor e CONCLUÍDO levam ao setor configurado; editável em Setores e etapas ("manda para"); etapa nova com nome de setor já nasce com a rota | ✅ entregue (SESSAO-24) |
| RF-79 | "Concluir produção" só na LIMPEZA E EMBALAGEM (D-59): peça de pedido vivo → Pedidos em aguardo; sem pedido ou de pedido cancelado → ESTOQUE sem dono; só 🟢 | ✅ entregue (SESSAO-24) |

## Tempo e produtividade (a razão de existir)

| ID | Requisito | Status |
|---|---|---|
| RF-10 | Timer automático por card por etapa: tempo de fila + tempo de execução, sem gesto extra além do clique de mover/iniciar/finalizar ([[D-002 - Timer dois contadores por etapa dash compara e soma\|D-02]]) | 💡 registrado |
| RF-11 | Contabilização por movimentação de usuário: usuário moveu o card para a etapa → +1 para ele e abre o timer daquela etapa | 💡 registrado |
| RF-12 | Histórico de eventos imutável e auditável (mantido mesmo com bonificação adiada — [[D-004 - Produtividade e bonificacao\|D-04]]) | 💡 registrado |
| RF-13 | Regras anti-manipulação, pesos por produto, contestação e ranking de bonificação | ⏸️ adiado (D-04 revisada) |
| RF-14 | Tempo parado no estoque como métrica de primeira classe | 💡 registrado |
| RF-15 | Execução um por vez: limite padrão de 1 card em execução por pessoa por setor, configurável por líder do setor/admin; líder pode **pausar** uma execução (urgência) — pausado não conta tempo nem ocupa o limite, e retomar passa pela mesma trava ([[D-048 - Execucao um por vez com pausa por lider tempo de PCP e\|D-48]]) | ✅ entregue (SESSAO-22) |
| RF-16 | Tempo em PCP é do PEDIDO: da entrada no PCP até a liberação completa; tempo de aguardo do pedido completo até o lançamento — ambos derivados de eventos, insumo futuro do cálculo de tempo de entrega (D-48) | ✅ entregue (SESSAO-22) |

## Qualidade nas transições (D-09)

| ID | Requisito | Status |
|---|---|---|
| RF-80 | Ao mover card para outro setor, marcação **obrigatória** de estado: 🟢 perfeito · 🟡 atenção · 🔴 danificado | 💡 registrado |
| RF-81 | Ao receber, **antes de iniciar qualquer etapa**: "O setor X marcou como Y — você concorda?" com registro do parecer do recebedor | 💡 registrado |
| RF-82 | Divergência: recebedor define novo estado → notifica líder → peça em **pausa momentânea** até o líder resolver | 💡 registrado |
| RF-83 | Concordância com 🔴: card vai para DANIFICADO | 💡 registrado |
| RF-84 | Notificação automática a líder/admin em divergência, 🟡 ou 🔴 — com o relato exato do que aconteceu ([[D-009 - Qualidade em 3 estados em TODA transicao com dupla atestacao\|D-09]] complemento 24/08; substitui a escolha manual) | 💡 registrado |
| RF-86 | Movimentação via API não exige estado de qualidade — atestação é gesto exclusivamente humano (D-09 complemento) | 💡 registrado |
| RF-85 | Toda decisão de qualidade entre etapas reflete na dashboard (qualidade por setor, divergências, origem dos danos) | 💡 registrado |

## Pessoas, perfis e permissões

| ID | Requisito | Status |
|---|---|---|
| RF-20 | Login por cadastro de usuário; configurações internas só por admin/líder | 💡 registrado |
| RF-21 | Convite para setor e gerenciamento de permissões pelo admin/líder | 💡 registrado |
| RF-26 | Arquivar usuário (tudo fica no nome dele; pendências realocadas ao líder direto; reversível) e excluir de fato (só cadastro sem história — a história não se apaga); só admin ([[D-049 - Saida de usuario excluir de fato so sem historia arquivar\|D-49]]) | ✅ entregue (SESSAO-22) |
| RF-22 | Visualização por setor — perfil configurável (operador vê a fila do seu setor) | 💡 registrado |
| RF-23 | Visualização por usuário — perfil configurável | 💡 registrado |
| RF-24 | Três níveis de navegação: simples (setor) · completa (líder) · total (admin geral) | 💡 registrado |
| RF-25 | Operação em tablet/PC fixo por setor com identificação rápida + celular pessoal ([[D-006 - Dispositivos tablet PC fixo por setor E celular pessoal\|D-06]]) | 💡 registrado |

## Dashboards e visualizações

| ID | Requisito | Status |
|---|---|---|
| RF-30 | Dashboard de produtividade: por setor, por usuário, por item produzido, por tempo parado no estoque | 💡 registrado |
| RF-31 | Comparativo fila vs execução por etapa, com soma dos dois ([[D-002 - Timer dois contadores por etapa dash compara e soma\|D-02]]) | 💡 registrado |
| RF-32 | Painel personalizável: o usuário escolhe itens e período de análise | 💡 registrado |
| RF-33 | Visualizações personalizadas salvas no banco, com troca fácil entre elas | 💡 registrado |

## Tarefas e delegação

| ID | Requisito | Status |
|---|---|---|
| RF-40 | Meus afazeres / afazeres do time | 💡 registrado |
| RF-41 | Delegação aleatória: item entra no setor → sorteia responsável no time | 💡 registrado |
| RF-42 | Delegação direta: líder/admin define quem executa | 💡 registrado |
| RF-43 | Modo de delegação personalizável por setor | 💡 registrado |
| RF-44 | Meu Painel em três filas: Delegados a mim (tarefas + cards) · Meus afazeres · Fila de prioridade em ordem de cadastro, reordenável e persistente por usuário — só exibição ([[D-051 - Meu Painel 2 0 tres filas subtarefas tarefa privada e\|D-51]]) | ✅ entregue (SESSAO-23) |
| RF-45 | Subtarefas na mesma tabela (`tarefa_mae_id`), até dois níveis, com concluir/reabrir e contador na mãe; tudo logado (D-51) | ✅ entregue (SESSAO-23) |
| RF-46 | Tarefa pessoal privada por padrão — invisível a líder/admin até o dono torná-la pública (criação/edição); garantido por RLS, não só na UI (D-51) | ✅ entregue (SESSAO-23) |
| RF-47 | Pendência de parecer de qualidade vira tarefa do "Sistema" no setor recebedor; o parecer a conclui sozinho; fora da fila de prioridade, com aviso no sino (D-51) | ✅ entregue (SESSAO-23) |
| RF-48 | Painel pessoal "Meu desempenho": tempo em afazeres por dia e por tarefa + KPIs, tudo gateado ao próprio no banco (D-51) | ✅ entregue (SESSAO-23) |

## API e integrações

| ID | Requisito | Status |
|---|---|---|
| RF-50 | API aberta: criar, editar, mover e excluir cards em qualquer etapa ([[D-003 - Destino do card manual hoje automacao via API amanha\|D-03]]) | 💡 registrado |
| RF-51 | n8n como intermediador principal (Tiny → plataforma; plataforma → ClickUp ROTAS na transição — [[D-005 - Escopo producao primeiro logistica depois\|D-05]]) | 💡 registrado |
| RF-52 | Webhooks de saída: eventos da plataforma notificam sistemas externos | 💡 registrado |
| RF-115 | Conferência diária com o Tiny ([[D-050 - Integracao Tiny banco edicao no Tiny edita aqui apagar\|D-50]]): às 3h relê a busca do Tiny dos últimos 60 dias + os pedidos não terminados, pelo fluxo de carga do n8n acordado pelo banco só com trabalho; observações acompanham o Tiny, o resto "edição edita, apagar não apaga"; grava só o que mudou; uma linha por rodada no log (relidos, diferentes, quais e o quê); pedido vivo nunca avisado entra no PCP ([[D-096 - O pedido vivo que so a conferencia achou entra no PCP\|D-96]]) | ✅ entregue (SESSAO-29 — migration 49) |
| RF-116 | Cliente pelo cadastro do Tiny ([[D-098 - O cliente e achado pelo cadastro do Tiny o fluxo de vendas\|D-98]]): número do cadastro → CPF → o cliente que o pedido já tem → nome+fone; contato renomeado não duplica cliente; CPF nunca colide; nome sem código HTML ([[D-097 - O nome do cliente e gravado sem o codigo no lugar do apostrofo\|D-97]]) | ✅ entregue (SESSAO-29 — migration 49) · o número do cadastro no aviso de venda depende do dono colar a mudança no fluxo de vendas do n8n |

## Admin e estoque

| ID | Requisito | Status |
|---|---|---|
| RF-60 | Painel admin COMPLETO e bem estruturado (usuários, setores, etapas, permissões, automações, API keys) | 💡 registrado |
| RF-117 | Auditoria no Painel admin ([[D-095 - Auditoria no Painel admin o rastro de tudo quem quando onde\|D-95]] — ↪️ [[D-100 - O Painel admin vira Configuracoes nasce o Painel super admin\|D-100]]: mudou para o Painel super admin): a trilha de tudo (entradas/saídas, telas, movimentações, execuções, qualidade, estoque, ROTAS, tarefas, cadastros, chat sem mensagens) com quem, quando, onde, o quê e porquê; filtros e páginas no servidor; tarefa privada fora; aba das conferências com o Tiny (e, no futuro, os erros do n8n) | ✅ entregue (SESSAO-29 — migration 50 + tela) |
| RF-70 | Módulo de estoque (fase 2 — [[D-007 - Estoque modulo da mesma plataforma fase 2\|D-07]]): peças, produtos montados para venda/despacho, reposição | ✅ entregue (SESSAO-25) — acabados + matéria-prima/insumos; o estoque de PEÇA com plano de corte é o próximo passo ([[D-057 - Estoque em duas telas sugestao de minimo pelo top 20\|D-57]]) |
| RF-71 | Saldo do Tiny da fábrica dentro da plataforma: leitura derivada do último aviso de estoque de cada produto (webhook ou carga inicial), CNPJ conferido, sem tabela nova ([[D-055 - O numero do estoque o do Tiny menos o que a loja ja vendeu\|D-55]]) | ✅ entregue (SESSAO-25) |
| RF-72 | Disponível = saldo lido − itens de pedidos da loja ainda abertos (sem personalizado, sem cancelado, por SKU); nunca negativo na tela — negativo vira "necessidade extrema" ([[D-053 - Estoque na frente a 25 troca de ordem com a 24 e absorve\|D-53]]/D-55) | ✅ entregue (SESSAO-25) — ↩️ 28/09 ([[D-070 - O estoque dos acabados e a CONTAGEM da logistica entrada\|D-70]]): vale só para insumos; nos acabados o número é a contagem da logística (RF-100) |
| RF-73 | Peça pronta COM pedido = reservada (SKU + pedido); SEM pedido = livre; nunca somadas ao Tiny ([[D-054 - O fluxo do estoque so peca pronta perfeita e sem pedido\|D-54]]/D-56) | ✅ entregue (SESSAO-25) |
| RF-74 | Abaixo do mínimo do Tiny, o estoque gera no PCP o card de REPOSIÇÃO (um ciclo vivo por produto); o PCP libera as unidades ou "Não produzir"; pronta, a peça fica livre no estoque (D-54) | ✅ entregue (SESSAO-25) — geração automática ligada à parte, com o OK do dono |
| RF-75 | O ESTOQUE só recebe peça 🟢 — regra no banco e nas telas de mover/concluir/resolver (D-54) | ✅ entregue (SESSAO-25) |
| RF-76 | Tela de Estoque em abas (acabados · matéria-prima e insumos · sugestão de mínimo top 20 com rank), paginada no servidor, com busca e sinal por ícone + texto (D-57) | ✅ entregue (SESSAO-25) — ↪️ 28/09: abas Top 20+ · insumos · Configurações (RF-101/RF-102) |
| RF-100 | O número dos acabados é a CONTAGEM da logística (D-70): cadastrar produto ao estoque (entrada), baixa (sai a mais antiga) e contagem (acerta a diferença) — peças livres no ESTOQUE por evento, gate da logística/admin, trilha; a peça cadastrada entra na sugestão do PCP na liberação | ✅ entregue (ajuste de 28/09) |
| RF-101 | Top 20+ ([[D-071 - Top 20 a tela do estoque abre pelos 20 mais vendidos\|D-71]]): a tela abre pelos 20 mais vendidos dos 90 dias (rank), depois o que tem estoque; o resto em "Ver os outros produtos" e na busca pelo catálogo; paginado no servidor | ✅ entregue (ajuste de 28/09) |
| RF-102 | Configurações do estoque ([[D-072 - Minimo e capacidade do galpao na plataforma a sugestao\|D-72]]): capacidade do galpão, mínimo por produto editável na plataforma (vazio = o do Tiny), sugestão de mínimo que cabe no galpão (encolhe proporcional, rank preservado), "usar" por linha e "usar todas" | ✅ entregue (ajuste de 28/09) |
| RF-103 | Foto de cada produto ([[D-073 - Foto de cada produto no estoque so a logistica e o admin\|D-73]]): capa na biblioteca por SKU, reduzida no aparelho; só logística/admin cadastram; aparece em destaque no cartão e ampliada no detalhe | ✅ entregue (ajuste de 28/09) |
| RF-104 | Estoque enxuto ([[D-074 - Estoque enxuto i no lugar do texto abas em quadrados no canto\|D-74]]): "i" com balão no lugar do texto, abas em quadrados no canto superior direito, cartão com a foto em destaque e valores menores; peças e referência do Tiny no detalhe | ✅ entregue (ajuste de 28/09) |
| RF-105 | Tiny → plataforma ([[D-076 - O Tiny sobe a plataforma vale o saldo SOMADO das duas\|D-76]]): cada aviso de estoque (fábrica ou loja, pelo SKU) põe o produto numa fila; a leitura do saldo SOMADO das duas empresas sobe a plataforma quando o Tiny está acima (livres + reservadas); abaixo, nada; com o mínimo coberto, a reposição ainda no PCP sem nada liberado é arquivada; releitura de todos às 04:00 | ✅ entregue (ajuste de 30/09) |
| RF-106 | Plataforma → Tiny ([[D-077 - A plataforma manda no Tiny entrada baixa e contagem daqui\|D-77]]): entrada/baixa/contagem, arquivar peça livre, chegada/saída do ESTOQUE, peça livre usada em pedido e PCP que manda produzir a unidade reservada deixam o Tiny com as peças livres (balanço no depósito Fábrica da loja; sem ele, Geral da fábrica); fila por produto, 5 falhas → para e aparece em Configurações | ✅ entregue (ajuste de 30/09) |
| RF-107 | Venda reserva a peça ([[D-078 - A venda reserva a peca na hora o pedido segue no PCP\|D-78]]): pedido novo com peça pronta reserva na hora; o PCP vê a peça marcada e decide (usar → aguardo; produzir → a peça volta e o Tiny recebe); cancelado desfaz; faturado em diante consome; contagem física conta as reservadas | ✅ entregue (ajuste de 30/09) |
| RF-108 | Chave e situação do sincronismo ([[D-079 - Ponto de partida ligar copia uma vez o saldo do Tiny tudo\|D-79]]/D-80): Configurações do Estoque → Tiny — ↪️ desde a rodada do dono de 30/09, **Painel admin → Estoque** (ligado desde, fila, última leitura, parados com o erro, últimos ajustes); só o admin liga (copia o Tiny uma vez) e desliga; um fluxo único no n8n para o Tiny da fábrica · ↪️ 30/09: + **a lista das reservas presas no Tiny** (por móvel, o que o Tiny reserva × os pedidos abertos — o que a equipe limpa lá; paginada no servidor) | ✅ entregue (ajuste de 30/09; ligado 30/09 01:30; a lista na mesma manhã — migration 46) |
| RF-109 | Foto do produto acompanha o Tiny ([[D-082 - A foto do Tiny chega sozinha a plataforma a da camera fica\|D-82]]): produto novo com foto no Tiny, ou foto principal trocada no Tiny, ganha a cópia na plataforma sozinho (reduzida, fundo branco, cópia antiga fora da biblioteca); foto da câmera nunca é trocada; foto apagada no Tiny fica a última; o relógio do banco só chama a função com foto para copiar; falha espera 24 h e fica no histórico | ✅ entregue (ajuste de 30/09 — migration 44 + função `fotos-tiny`, ligado) |
| RF-110 | Top X ([[D-083 - O Top X manda no estoque e o tamanho da pagina e so ele tem\|D-83]]): configurável de 1 a 50 na tela do Estoque (logística/admin, valor único, com trilha), é o tamanho da página (1ª = 1º ao Xº) e a régua do mínimo — só o Top X tem mínimo e pede reposição; a lista é UMA pelo ranking (o "ver os outros" morreu); a capacidade do galpão saiu de uso; o cartão Galpão virou seis números (móveis em estoque · insumos por unidade · insumos por m² · prontos reservados · peças em produção · móveis em produção) | ✅ entregue (Ajuste Estoque 2, 30/09 — migration 45 aplicada; publicado) |
| RF-111 | Mínimo automático por dias úteis ([[D-084 - Sugestao por dias uteis de VENDA loja seg sab e minimo\|D-84]]): sugestão = vendidos 90 d (com o corte) ÷ dias úteis de venda (loja seg–sáb) × 6 × cobertura (1–8 semanas), teto no fim; o mínimo acompanha sozinho (recalcula nas trocas + 1×/dia), editar trava, "voltar ao automático" solta; corte de pedido fora do comum no Painel admin (padrão 10) tira a linha do ranking E da sugestão, com aviso no cartão | ✅ entregue (Ajuste Estoque 2, 30/09 — migration 45 aplicada; publicado) |
| RF-112 | Filtro e cartão novos do Estoque ([[D-086 - Reservados o cartao mostra TUDO que esta em producao\|D-86]]): filtro de 4 posições no topo (Todos · Necessidade de produção · Reservados para produção · Com estoque), paginado no servidor; cartão com em estoque em destaque, reservados p/ produção (tudo que está em produção), reservados em venda (um número: galpão + aguardo) e a bolinha vermelha que abre a decisão do pedido no PCP; sem os selos "Sem estoque"/"Faltam N" | ✅ entregue (Ajuste Estoque 2, 30/09 — migration 45 aplicada; publicado) |
| RF-113 | Vencimento e liga/desliga da reposição ([[D-085 - Reposicao parada 2 dias uteis da FABRICA seg sex no PCP sai\|D-85]]/D-87): reposição parada 2 dias úteis da fábrica (seg–sex) no PCP sai por evento (Sistema assina; parcial vence só a parte parada; a necessidade volta sem exigir movimento); liga/desliga no Painel admin agenda/desagenda o job (desligada = nada roda); desligada, o cartão em necessidade tem o ícone vermelho de "Lançar para produção" (autor + trilha); entregue desligada | ✅ entregue (Ajuste Estoque 2, 30/09 — migration 45 aplicada; publicado) |
| RF-114 | PCP em três abas ([[D-088 - O PCP em tres abas Reabastecimento Pedidos aguardando\|D-88]]): Reabastecimento (as reposições, na hora) · Pedidos aguardando liberação (só pedidos, com o selo verde "N peças no estoque" quando o galpão atende — migration 48) · Todos os pedidos (lista completa com busca, bolinha de cor da situação do Tiny, entregue mostra tudo liberado, olhinho abre o detalhe de produção que busca ao abrir e esquece ao fechar); Cancelados virou tela da Logística; paginação por rolagem; Top X e o quadro do Tiny no Painel admin → Estoque ([[D-089 - A lapidacao ao vivo do Estoque\|D-89]]) | ✅ entregue (Ajuste Estoque 2, 30/09 — migrations 47/48 aplicadas; publicado) |
| RF-87 | Pedidos em aguardo é o LUGAR da peça pronta de pedido ([[D-058 - O lugar da peca pronta com pedido Pedidos em aguardo\|D-58]]), com as abas "Pedidos" e "Produtos reservados" — paginadas no servidor, contadores de uma porta só (batem por construção); o painel conta "concluídas" só a chegada vinda da produção | ✅ entregue (SESSAO-24) |
| RF-88 | Cancelamento em 3 estágios ([[D-061 - Cancelamento em tres estagios a aba Cancelados guarda\|D-61]]): no PCP → aba Cancelados do PCP (paginada, sob demanda, para sempre); em produção → etiqueta "Pedido cancelado" e conclui para o ESTOQUE sem dono; pronto → vai sozinho ao ESTOQUE sem dono (produto pelo SKU) | ✅ entregue (SESSAO-24) |
| RF-89 | Sugestão do estoque na liberação ([[D-062 - A sugestao do estoque na liberacao o que e peca igual e quem\|D-62]]): "peça igual" (SKU; personalizado = SKU + descrição idêntica; sem SKU = descrição), desmarcada por padrão; PCP/logística e admin aceitam; aceitar faz a unidade nascer em Pedidos em aguardo | ✅ entregue (SESSAO-24) |

## ROTAS e mapa

| ID | Requisito | Status |
|---|---|---|
| RF-127 | Rota da Programação calculada PELAS RUAS ([[D-108 - A rota da Programacao e calculada PELAS RUAS parte da fabrica\|D-108]] — ↩️ a linha reta da [[D-039 - ROTAS programacao de caminhao com mapa e sugestao caminhoes\|D-39]]): parte da fábrica (Rua Tancredo Neves, Planalto) e volta para ela; serviço gratuito de rotas (OSRM) chamado por Edge Function identificada; distância e tempo ("só dirigindo") por trecho e totais; aviso fixo de "sugestão inicial"; a rota de cada sequência de paradas fica guardada no cache do mapa (reabrir = 1 leitura, 0 chamada ao serviço); serviço fora do ar → linha reta tracejada + aviso, tela viva | ✅ entregue (SESSAO-28) |
| RF-128 | Ordem das paradas à mão ([[D-109 - A ordem das paradas a sugestao e a do mais perto mas qualquer\|D-109]]): sugestão do mais perto a partir da fábrica; subir/descer redesenha na hora; "Salvar ordem" grava a ordem do caminhão no dia (uma linha na Auditoria) e "Voltar à sugestão" desfaz; na montagem a ordem vai junto com o Programar (novos entram no fim); trocar dia/caminhão zera | ✅ entregue (SESSAO-28) |
| RF-129 | O mapa mostra também a rota já programada de cada caminhão no dia escolhido ([[D-110 - O mapa da Programacao mostra tambem a rota JA PROGRAMADA\|D-110]]), sem consulta nova | ✅ entregue (SESSAO-28) |
| RF-131 | Programação em duas abas filhas ([[D-111 - A Programacao em duas abas Programar e Ja programadas itens\|D-111]]): **Programar** (montar a rota) e **Já programadas** (todas as não entregues, por dia e por caminhão, paginadas no servidor; "Ver entregues" sob demanda); cada caminhão com a sua cor; escolher um acende a rota dele e os outros do mesmo dia ficam transparentes | ✅ entregue (ajustes da SESSAO-28, 03/10) |
| RF-132 | Itens sempre à vista (D-111): cada pedido mostra os móveis com a quantidade (sem o frete); total de peças na rota e por caminhão | ✅ entregue (ajustes da SESSAO-28) |
| RF-133 | Montar a rota (D-111): lista pelo dia de entrega mais perto, com "Ordenar por" (mais perto da rota/da fábrica, número); marcou, sobe para "Na rota" e se ARRASTA (mouse, dedo, teclado); trecho aceso no mapa com km/tempo; programar = uma chamada só (tudo ou nada, a ordem junto) | ✅ entregue (ajustes da SESSAO-28) |
| RF-134 | Busca de endereços ([[D-112 - Busca de enderecos recusa do servico nao e nao existe\|D-112]]): recusa do serviço não vira "não existe"; três tentativas; segundo buscador gratuito (Photon) quando o primeiro recusa | ✅ entregue (ajustes da SESSAO-28) |
| RF-130 | Trânsito ao vivo, interdição do dia programado e horário de chegada garantido (D-108 — evolução futura: depende de serviço pago, ex. Google Routes) | 💡 registrado — decisão nova do dono, se um dia quiser |

## Comunicação interna (chat)

| ID | Requisito | Status |
|---|---|---|
| RF-90 | Chat interno com duas portas: `Início → Chat` (lista à esquerda, conversa à direita; no celular uma coisa por vez) e o balão arrastável em toda tela logada (fora do `/tablet`), com o badge de não lidas e posição guardada por pessoa no aparelho ([[D-065 - Chat interno canais particulares e Avisos gerais quem cria\|D-65]]) | ✅ entregue (SESSAO-26) |
| RF-91 | Canais de grupo (só líder/admin criam; quem cria administra), particulares 1:1 e Avisos gerais (todos leem; o admin escreve e define quem mais escreve) (D-65) | ✅ entregue (SESSAO-26) |
| RF-92 | Cada um lê só as conversas de que participa — RLS por participação e canal de websocket privado; nem admin lê conversa alheia, nem pela API (D-65) | ✅ entregue (SESSAO-26) |
| RF-93 | Comunicação por websocket (Broadcast do banco, canal privado); leitura só por página — 5 conversas e 10 mensagens, a próxima ao rolar; sem polling ([[D-067 - Chat por websocket leitura so por pagina 10 mensagens 5\|D-67]]) | ✅ entregue (SESSAO-26) |
| RF-94 | Data de nascimento no cadastro (própria no Meu Perfil, qualquer uma pelo admin) e parabéns automático nos Avisos gerais às 08:00 de Natal ([[D-066 - Aniversarios o Sistema publica os parabens nos Avisos gerais\|D-66]]) | ✅ entregue (SESSAO-26) |
| RF-95 | Dados sensíveis do cadastro (CPF, PIN, convite, data de nascimento) fora da API — leitura por coluna em `plt_usuarios` ([[D-068 - Dados sensiveis do cadastro fora da API\|D-68]]) | ✅ entregue (SESSAO-26) |
| RF-136 | Lista: fixar (≤5, ordem), arquivar (pasta no fim; volta sozinha com mensagem nova, salvo silenciada), silenciar (8 h / 1 semana / sempre), marcar como não lida, filtros (Todas, Não lidas, Menções, Grupos, Canais, Particulares), busca pelo nome; menu por ⋮, botão direito ou segurar. (Chat 2.0, [[SESSAO-60 - Chat 2.0 - Fundacao Lista e Mensagens|SESSAO-60]]) | 📦 entregue no ramo (01/12), espera o dono validar |
| RF-137 | Prévia por tipo num lugar só; "digitando…"/"gravando áudio…"; bolinha de online nas particulares. (Chat 2.0, [[SESSAO-60 - Chat 2.0 - Fundacao Lista e Mensagens|SESSAO-60]]) | 📦 entregue no ramo (01/12), espera o dono validar |
| RF-138 | Conversa: responder (deslizar ou menu; citação no compositor com ✕; tocar na citação rola até a original), reagir, encaminhar, favoritar (+ tela "Mensagens favoritas" em `/inicio/chat/favoritas`), fixar mensagem (faixa no topo), dados da mensagem, ✓/✓✓, formatação estilo WhatsApp e links, separador de data, divisória "N mensagens não lidas", botão ↓ com contador, rascunho, busca na conversa, "Não enviada — tocar para reenviar", teclado (Enter, Shift+Enter, ↑ edita a última, Esc). (Chat 2.0, [[SESSAO-60 - Chat 2.0 - Fundacao Lista e Mensagens|SESSAO-60]]) | 📦 entregue no ramo (01/12), espera o dono validar |
| RF-139 | Envio idempotente (o mesmo id do aparelho = uma mensagem). (Chat 2.0, [[SESSAO-60 - Chat 2.0 - Fundacao Lista e Mensagens|SESSAO-60]]) | 📦 entregue no ramo (01/12), espera o dono validar |
| RF-140 | Chamadas de voz e vídeo no chat** — particular e grupo; tocar, atender (com vídeo ou só voz), recusar, cancelar, perdida, entrar depois; microfone, câmera, trocar câmera, onde ouvir, compartilhar tela (computador), economia de dados, minimizar e navegar; histórico por cursor (a junção mostra). SESSAO-63. (Chat 2.0, [[SESSAO-63 - Chat 2.0 - Chamadas de Voz e Video|SESSAO-63]]) | 📦 entregue no ramo (01/12), espera o dono validar |
| RF-141 | Gravar as chamadas de voz e vídeo do chat para o Google Drive da empresa, com aviso a todos ("● Gravando · Fulano"), destino padrão configurável, outro e-mail com confirmação para fora da empresa, uma por vez, envio durante a chamada que retoma depois de queda, e-mail com o link ao fim, registro na trilha de atividade. (Chat 2.0, [[SESSAO-64 - Chat 2.0 - Gravacao das Chamadas|SESSAO-64]]) | 📦 entregue no ramo (01/12), espera o dono validar |
| RF-142 | Notificações do chat: som, contador no título da aba, aviso do navegador com a aba escondida e push com o sistema fechado (mensagem e chamada), ligados pela pessoa, com Meu Perfil → Avisos do chat. (Chat 2.0, [[SESSAO-66 - Chat 2.0 - Juncao e Notificacoes|SESSAO-66]]) | 📦 entregue no ramo (01/12), espera o dono validar |
| RF-143 | Chamadas e gravação na linha do tempo da conversa ("Ligar de volta", "Entrar", aviso da gravação). (Chat 2.0, [[SESSAO-66 - Chat 2.0 - Juncao e Notificacoes|SESSAO-66]]) | 📦 entregue no ramo (01/12), espera o dono validar |

## Requisitos não-funcionais

| ID | Requisito | Status |
|---|---|---|
| RNF-01 | React + design system próprio documentado; toda implementação nova segue o padrão | 💡 registrado |
| RNF-02 | Paginação obrigatória em telas com muitos dados — regra do doc de estilização | 💡 registrado |
| RNF-03 | Banco: mesmo Supabase da fábrica ([[D-008 - Banco o mesmo Supabase da fabrica\|D-08]]) | 💡 registrado |
| RNF-04 | Quem coda: exclusivamente o Claude Code, em sessões ordenadas ([[D-010 - Metodo de trabalho sessoes Claude Code ordenadas CLAUDE md\|D-10]]), sob as regras de [[CLAUDE - Regras do Claude Code (repo)]] | 💡 registrado |
| RNF-05 | Eventos append-only: movimentação nunca é sobrescrita, só acrescentada ([[D-004 - Produtividade e bonificacao\|D-04]]) | 💡 registrado |
| RNF-06 | Plataforma publicada numa URL estável, acessível dos tablets/celulares do galpão, com deploy repetível ([[D-023 - Replanejamento da jornada a partir da 5 posicao\|D-23]] — SESSAO-08) | 💡 registrado |
| RNF-07 | **Lei de requisição (pedido do dono, SESSAO-22): cada tela requisita apenas o que mostra** — paginação no servidor, total por agregado barato, "Ver mais" busca só a próxima página; baixar o conjunto inteiro para filtrar no cliente é proibido (regra 17 do CLAUDE + Modelo de Sistema) | ✅ entregue (SESSAO-22) |
| RNF-08 | **O banco espelha o Tiny em até 24h** (P17/D-50): o que o aviso de venda não traz (marcador sozinho, contato renomeado, campo apagado, pedido que nunca chegou) é corrigido pela conferência da madrugada, e a divergência vira número visível (Auditoria) | ✅ entregue (SESSAO-29) |

## Ver também

[[PLT - Visao Geral]] · [[PLT - Decisoes de Produto]] · [[PLT - Perguntas em Aberto]] · [[000 - ORDEM DAS SESSOES]]
