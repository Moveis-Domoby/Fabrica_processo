---
titulo: "SESSAO-76c — diário (o juiz: consertos, testes de novo e a publicação)"
tipo: execucao
data: 2026-12-11
tags: [plataforma, execucao, permissoes, espiao, testes]
---

# SESSAO-76c — diário

Demanda: [[SESSAO-76c - Permissoes o Juiz e a Publicacao]]. Fila do Escritório, 11/12/2026, mesa própria (worktree), sem o dono na conversa.

## 1 · A main de hoje (frente 5)

- `git cherry HEAD origin/main`: faltavam os 12 commits da SESSAO-80 (o resto do "+" eram commits da 79 e da Interleads já trazidos com conflito resolvido — conteúdo presente). Trazidos por cherry-pick, na ordem, sem merge.
- Conflitos resolvidos: `interleads/nucleo.ts` (a ação nova `nome_contato` pergunta ao motor a mesma permissão do catálogo), `CartaoMensagem`/`ListasDisparoDetalhe` (o nome na Interleads + o `aoEditar` condicionado), `Layout.tsx` (fica o menu da 74, gerado da lista de telas), `AbaJaProgramadas.tsx` (os `<Pode>` da 76 + o lembrete do avisado da 80), notas do cofre (as duas versões; índices regerados).
- **A armadilha do corte:** a atualização da 80 tem o MESMO carimbo da primeira das permissões (`20261211100000_…`). O corte "antes da troca" virou o nome inteiro `20261211100000_plt_permissoes_motor` (em ordem de nome, a da 80 vem antes, como em produção) — em `gerar.mjs`, `inventario.mjs` e nas provas.
- A 80 no catálogo: `configuracoes.mensagens_entrega.gerir` (Admin; hoje "admin"); a tela em `telas.ts`; "Sai às" e "Não avisar" pedem `rotas.programacao.programar`; a função `aviso-entrega` pergunta ao motor (antes: `papel = 'admin'`). No espião: salvar a configuração e o "Sai às" recusam de dentro do teste; a rodada só lê o real (o filtro em `fn_aviso_entrega_alvos`).
- As etapas 76a e 76b (só cofre) trazidas por cherry-pick; as lições colidiram com a 80: renumeradas (80: E-425, E-426, A-320; 76a: E-427, A-321; 76b: A-322, E-428).

## 2 · O banco

- **Gerador das portas (`gerar.mjs`):** (a) as frases antigas de papel ("é gesto da logística…") nas recusas por permissão viram "Você não tem a permissão de …", geradas da ação do catálogo (`frasesDePermissao`); (b) a opção `exigir` põe a recusa com a frase no começo da leitura principal da tela (plpgsql: depois do 1º begin; sql: um `select` antes).
- **Mapa das portas:** parada avulsa (salvar, concluir, tirar) pela permissão; tirar a que não existe = erro; o stand-by direto só com a permissão dele (a de liberar peça só por dentro do "Liberar peça", marca `plt.standby_tiny_adiante`); `fn_alertar_erro` manda o erro de automação só a quem recebe os avisos do sistema; o público `sistema` em `fn_aviso_publico_de`; `exigir` no PCP, Expedição, Estoque, Danificados, Devoluções, Programação, Rotas e nas 4 aberturas dos painéis.
- **Catálogo:** `pcp.pedido.standby` sem "lider" no hoje (o líder nunca alcançou o card do pedido); `avisos.logistica` sem a promessa de "peça pronta"; a permissão nova das mensagens de entrega.
- **Atualização nova, à mão: `20261211400000_plt_76c_juiz.sql`** (só estrutura): `plt_fn_servidor_pode_sair` e `fn_espiao_de`; o gatilho que impede chamada, entrada em chamada, gravação e código de gravação de dentro do teste; `fn_recusa_em_portugues` (7 tabelas) + as regras de mudar/apagar que deixam a linha visível chegar ao gatilho; listas de disparo idem; `fn_tarefa_para_outros`; a leitura das listas com a frase (`fn_ler_ou_recusar` na regra); o catálogo dos avisos com o erro das automações do dono.
- **Editadas no lugar (nada disso foi aplicado ainda):** `20261211300000` (o "Encerrar e apagar" apaga tudo o que aponta para a conta temporária, em voltas — B-X16), `20261211130000` (o cadastro do Gestor com a área do cargo — B-045), `20261211190000` (os cargos Entregador sem chat e Tablet sem chat e sugestões — D-608).
- Espião: `espiao-filtro.mjs` com as 2 portas da 80; os dois geradores refeitos ("igual" depois).

## 3 · As funções do servidor (B-X13)

`_shared/nada-sai.ts` (a resposta da pergunta "pode sair?"), `quem-chamou.ts` com a opção `sai`; `disparar-membro-individual` (o envio direto), `aviso-entrega` ("Enviar teste agora") e `interleads` (ligar/desligar) perguntam "pode sair?". Testes no vitest. A varredura de escrita ganhou o bloco 6 (a pergunta do banco dentro/fora do teste, as chamadas e o código de gravação, e o guarda estático das funções do servidor).

## 4 · O ambiente de teste

O servidor de mentira roda as funções de VERDADE da Interleads, da mensagem da véspera e das chamadas, com a Interleads, o LiveKit e o n8n falsos por trás (os modelos aparecem; nada sai do computador). A semente ganhou o dado dos ⏭️ (ver o reporte da fila e a seção 6).

## 5 · O plano de volta

`scripts/permissoes/plano-de-volta.mjs`: `--lista` (o que muda: 601 funções, 75 regras, 64 gatilhos, em `plano-de-volta.json`), `--consulta` (UMA consulta só de leitura que, no banco real, devolve o arquivo de volta) e `--testar` (no banco local: ANTES → consulta → liga tudo → aplica a volta → **igual ao antes** → liga de novo → igual ao ligado). Verde. Achado no caminho: a ordem das permissões de execução vinha diferente depois da volta (mesmo conteúdo) — a comparação ordena.

## 6 · Erros e lições

- O shell da fila come as barras invertidas dos roteiros escritos por heredoc (`\\b` virou um caractere de controle num regex; `\\s` virou `s`): roteiro com barra invertida vai pela ferramenta de arquivo ([[Memoria - Git Shell e Windows 2#E-429|E-429]]).
- A matriz de teste esperava coisas contra as decisões (o dono na Equipe, o "ver como" do Gestor, o grupo que deixava todos editarem): o juiz segue a decisão e o catálogo, e conserta a matriz ([[Memoria - Testes e Validacao ao Vivo#A-323|A-323]]).

## 7 · Os testes de novo no navegador (o ambiente local)

- As recusas e os "pode" pelo mesmo cliente das telas (roteiro `.teste-permissoes/agente/juiz.js`, fora do git): 50 casos, todos certos (A-043, A-082 a A-084, B-004 a B-077, B-082). B-X13 (o envio ao cliente real de dentro do teste: recusado, nada nas "saídas") e B-X16 (a conta temporária que entrou: o teste encerra) pela tela, com print.
- As telas: arquivar e trazer de volta, a caixa de comentar, o novo card avulso, a parada no celular do entregador, as entregas parciais em Rotas, o "Novo grupo", os setores do Gestor, o cadastro pelo Gestor, o dono como Admin, os avisos sem "super", a exportação escondida, as mensagens de entrega.
- As 31 linhas antes puladas, por um agente com o dado novo: 29 certas, 1 defeito real achado e consertado (A-003: espiar com o PIN não abria o quadro), 1 impossível no ambiente (B-033, os segredos do n8n).
- Matrizes finais: A ✅ 110 · ❌ 0 · ⏭️ 2 (reservadas) · B ✅ 106 (com a linha nova das mensagens de entrega) · ❌ 0 · ⏭️ 2 (reservada e a gravação).

## 8 · Baterias e desempenho

- A bateria antiga conferia as frases antigas: o gerador grava a lista "frase antiga → frase nova" (`--frases`) e `supabase/testes/permissoes/frases-na-bateria.mjs` faz as 152 conferências aceitarem também a nova; as conferências que contrariam decisões novas (o entregador e a parada, a leitura principal que recusa) foram reescritas.
- `test:banco` completo, **duas rodadas seguidas verdes** (TUDO VERDE; permissões 201 conferências e 6049 chamadas; espião 109; varredura de escrita 36). tsc, lint, vitest (194 arquivos, 1622) e build verdes duas vezes.
- ×100 (antes da troca × depois, mesmo banco): quadro 60→62 ms, PCP admin 26→25 ms (o operador agora recebe a frase), programação admin 206→208 ms (já acima do orçamento antes — dívida antiga), chat 5,8→5,9 ms, abertura 11,6→12,8 ms. Sem piora relevante.
- O plano de volta testado de novo com a versão final: igual ao antes; religado igual.

## Rodada 2 (a revisão r1) — lição [[Memoria - Git Shell e Windows 2#E-430|E-430]]

1. **A subtarefa era atalho para tarefa de outra pessoa** (o gatilho pulava toda subtarefa). Agora só a herança normal passa (responsável vazio ou o da mãe); outro responsável segue a régua, no setor da mãe. Prova nova na bateria das permissões e no navegador (o Operador recusado; a subtarefa pela tela passa).
2. **"0 linhas" calado ao mudar tarefa:** escolhido o tratamento da frente 2.1 (nenhuma regra de produto nova): a regra de mudar das tarefas deixa a linha visível (inclusive para quem a criou) chegar ao gatilho `plt_tarefas_mudar_recusa`, que aplica a mesma régua de antes e recusa com a frase. D-615 atualizada.
3. **O "Como testar" do espião:** a faixa no alto da lista e os botões "Enviar"/"Disparar" apagados (print `76c-r2-como-testar-1-2-faixa-e-enviar-desligado.png`).
- **Notas da revisão aplicadas no handoff:** o publicador aplica pelo aplicador da casa, pelo nome do arquivo (o carimbo repetido da 80 e da primeira das permissões); o aviso das listas de disparo que recusam a leitura.
- Lição do caminho: `String.replace` com "$$" no texto de troca vira "$" (o corpo da função quebrou na hora); o roteiro de troca usa função ou `split/join`.
