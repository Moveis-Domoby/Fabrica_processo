---
titulo: "SESSAO-59 — diário de execução"
tipo: execucao
data: 2026-12-01
atualizado: 2026-12-01
tags: [execucao, sessao-59, area/kanban-producao, area/pcp, area/expedicao]
---

# 📓 SESSAO-59 — Trocar peças entre pedidos (diário)

Demanda: [[SESSAO-59 - Troca de Pecas entre Pedidos]] · handoff: [[handoff_2026_12_01_sessao59_troca_de_pecas]] · fila do Escritório (01/12, ~01:55–03:30), mesa própria (worktree), branch `sessao-59-troca-de-pecas-entre-pedidos`.

## Leitura
- Camada 1 (CLAUDE.md + Regras de Ouro), o pedido 2×. O número 59 estava livre na main.
- **Banco vivo NÃO foi lido:** a mesa não tem a ligação do banco (só as chaves do site no `.env.local`). As funções foram lidas pela **última migration que as recria** (E-24/A-97): `plt_fn_liberar_peca` (20261109020000), `fn_liberar_peca_avaliar`/`plt_fn_liberar_peca_destino` (20261105010000), `fn_projetar_peca_vinculada` (20261028020000), `fn_vincular_peca_producao` e `fn_recalcular_liberacao` (20261111010000), `fn_vagas_pedido`/`plt_cards_unidade_vaga_uq` (20261104010000), `fn_pedido_voltar_pcp` (20261109020000), `fn_pode_ver_expedicao` (20261019120000), `fn_avisos_catalogo` (20261124120000), check dos tipos de evento (20261116010000). **O publicador confere o corpo vivo antes de aplicar** (ver o handoff).

## Decisões técnicas
1. **Fato novo `peca_trocada`, um em cada peça**, com projeção irmã da do `peca_vinculada` (não reaproveitei a projeção dela porque o `peca_vinculada` tem outros leitores — reposição, destino do cancelado — que não devem ver a troca).
2. **Índice único não adiável** (`plt_cards_unidade_vaga_uq`): a projeção do 1º fato põe a OUTRA peça com `indice_unidade` negativo (instante, mesma transação, sem fato); o 2º fato a põe na vaga nova; a liberação dos dois pedidos é recalculada só quando o par fecha. Lição [[Memoria - Banco e SQL 2#A-269|A-269]].
3. **O código e a descrição do item** que cada peça passa a ter = o retrato da OUTRA peça (que é do pedido novo) — garante que o índice da vaga nunca estoura. A chave de "peça igual" é a mesma (`fn_chave_peca`), então é o mesmo móvel.
4. **Peça cujo pai é uma reposição** (veio do estoque por D-201) mantém a reposição como pai (como o `peca_vinculada` faz); as outras ganham o card do pedido novo como pai.
5. **Concorrência:** trava as 2 peças e os 2 cards de pedido pelo id; confere tudo de novo depois da trava; a tela manda o pedido que viu em cada peça (`p_numero_a/b`) — se mudou (outra troca passou antes), recusa com "acabou de mudar de pedido". Sem isso, a 2ª troca destrocaria as peças.
6. **Tiny:** `fn_pedido_voltar_pcp` recusa quando não falta liberar nada (a vaga do pedido continua coberta depois da troca) — então a troca usa **só a parte do Tiny**: `fn_tiny_pedido_enfileirar(pedido, situação, 'volta_pcp')`, sem o fato da volta e sem a marca no card. Ida ao Tiny desligada + "Voltar para…" = recusa com a explicação. Nulo = deixar como está. Lição [[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 3#A-270|A-270]].
7. **"Adiantamento"** = [pronta (PEDIDOS EM AGUARDO), ordem do setor, ordem da etapa]. Peças no mesmo ponto: nenhuma é "menos adiantada" (a regra do programado não se aplica).
8. **Liberar peça:** a porta de conferência (`plt_fn_liberar_peca_destino`) devolve também a avaliação da troca quando não há vaga — **uma requisição só**; `fn_liberar_peca_avaliar` e `plt_fn_liberar_peca` não mudaram.
9. **O sino** vai para o card do pedido que recebeu a peça mais adiantada (o urgente); público "pcp" (logística, PCP e admin — a régua de sempre). O registro de atividade (Auditoria) sai sozinho do fato (gatilho `fn_logar_evento`).
10. **Onde mora o botão:** o card do quadro não tem menu "⋯"; a opção "Trocar com peça de outro pedido" entra na janela do **Mover** logo depois do "PCP" (como o dono pediu para o PCP em 17/11). Quem não tem o Mover (o nível logística, ou a peça em PEDIDOS EM AGUARDO) ganha um botão próprio "Trocar com outro pedido" na janela do card.
11. A janela lê ao abrir (a peça) e quando o número é achado (o mesmo jeito da janela de liberar peça: espera a pessoa parar de digitar, 350 ms).

## Arquivos
- `supabase/migrations/20261201100000_plt_troca_de_pecas.sql` (nova) · `20261116010000_plt_sessao51_base.sql` (o `validate` saiu — E-19).
- `supabase/testes/testar-migrations.mjs`: bloco "SESSAO-59" no fim + a 59 nas listas de reaplicação da SESSAO-38 e da 53.
- `src/kanban/troca.ts`, `src/kanban/componentes/ModalTrocarPeca.tsx`, `EscolhaDaTroca.tsx` (novos) · `ModalMoverParaFila.tsx`, `janela/JanelaDoCard.tsx`, `logistica/componentes/ModalLiberarPeca.tsx`, `logistica/api.ts`, rótulos (história e Auditoria), `kanban/tipos.ts`.
- Testes de tela: `ModalTrocarPeca.test.tsx`, `ModalLiberarPecaTroca.test.tsx`.

## Comandos e resultados
- `npm run test:banco`: o bloco da 59 verde (28 conferências). 1ª rodada: 2 erros meus no teste (motivo da peça cancelada `cancelada`, não `cancelado`; o pedido cancelado pela plataforma pede o evento junto) e o check dos tipos de evento sem validar na conferência da SESSAO-38 (pus a 59 na lista de reaplicação). Na rodada com vitest e build rodando juntos, 1 conferência de **tempo** de outra sessão (a leitura da rota com o ponto, 50,6 ms × orçamento de 50 ms) estourou — ver o resultado da rodada final no handoff.
- `npm run lint`: 0 erro (2 avisos de "fast refresh" consertados movendo funções para `troca.ts`).
- `npm test`: 131 arquivos, 930 testes verdes. `npm run build`: ok — janela da troca em pedaço próprio (4,97 kB; a escolha 3,98 kB); o pacote inicial não cresceu de forma relevante (index 403,98 kB / 122,11 kB comprimido).
- Erro meu: um `cd` escapou num comando (E-334).

## Validação na tela
Navegador da fila, usuário de teste, servidor local na porta 5191, **com as respostas das portas novas simuladas no navegador** (as portas ainda não existem no banco de produção; o "Trocar" simulado devolve um erro, e o "Liberar peça" foi bloqueado no navegador) — nada foi gravado. Prints em `.escritorio/telas/domoby/sessao-59-…` (01 a 12): a opção no Mover, a janela com 2 peças, a escolhida com o resumo, o erro do banco na janela, o Tiny com as 3 saídas, o motivo de não dar, 375 e 768; a oferta na janela de liberar peça, o modo troca, 375 e 768.

## Publicação pela fila (01/12/2026 ~03:00)
- Autorização: a do dono de 24/11 (fila publica banco, funções e site pela porta do publicador). Nenhuma mudança de dados.
- Antes de ligar: lint 0 erro, build ok, 930 testes de tela verdes, bateria do banco TUDO VERDE. A mesa já tinha a main mais nova.
- Conferências de antes (só leitura): corpo vivo de `fn_recalcular_liberacao`, `plt_fn_liberar_peca_destino`, `fn_avisos_catalogo` igual ao das migrations de origem (md5); portas novas inexistentes; 0 `peca_trocada`; check validado.
- `20261116010000_plt_sessao51_base.sql`: marcada como já aplicada (no ar desde 17/11; aqui só um comentário no lugar do `validate`) — não reaplicada.
- `20261201100000_plt_troca_de_pecas.sql`: aplicada com `--so`; integração do Tiny intacta.
- Conferências de depois: grants das portas certos, check validado com `peca_trocada`, `plt_fn_liberar_peca` e `fn_liberar_peca_avaliar` intocadas, aviso novo no catálogo, gatilhos ligados, 0 troca gravada. Regra lida num par real (14020 × 14030) sem trocar nada. Leitura ~25 ms.
- Site: publicado em seguida. Conferência com login no ar: fica com o dono.

---

# SESSAO-59b

Continuação da 59 (padrão da 56b), 02/12/2026 ~03:45–04:40, fila do Escritório, mesa própria nascida da main do GitHub (`merge-base --is-ancestor origin/main HEAD` ok; `origin/main..HEAD` vazio na partida; nada do chat novo 60–67). Pedido: `_escritorio/handoffs/sessao-59b-troca-em-secc-cnc-furacao-prompt-claude-code.md`.

## Task list (espelha o pedido)
1. Descobrir por que SECC, CNC e FURAÇÃO "não têm o Mover"; a troca aparecer lá (regra, não lista de setores); risco de agrupamento no SECC/CNC.
2. Gramática ("do MONTAGEM") na janela da troca e na oferta do liberar peça.
3. Botões do Tiny desligados na janela da troca com a ida ao Tiny desligada.
4. Testes de tela "sem/com Mover"; prints de SECC, CNC e FURAÇÃO no computador, 768 e 375.
5. Cofre: ordem, diário, handoff; tsc, lint, vitest, build.

## O que a tela mostrou (antes de codar) — a premissa não batia (E-386)
- Login de teste (admin), servidor local 5156. **FURAÇÃO**, card do pedido 14027 (Armário Alto 2/2, A FURAR): a janela **mostra o Mover**, e a troca estava dentro dele (2ª opção, depois do PCP). Prints `00-*`.
- **SECC** e **CNC** hoje só têm **cards avulsos de lote de corte** ("Terceirizado - Neto (cutplanning)", "Lote 01 - Mini Marcenaria"), que não são peça de pedido; o Mover também aparece neles. As peças de pedido passam por lá (o 14027 tem "CNC · Pegou Alisson") mas no momento não havia nenhuma.
- No código, o Mover (`mostraMover`) não olha o setor: aparece para líder e admin em todo setor de produção. Não existe configuração de setor que tire o Mover. **Conclusão:** "esses setores não têm o Mover" é o jeito de trabalhar (não movem card; cortam por lote), não a tela — a troca estava escondida num botão que eles não usam.
- Pergunta ao dono pelo chat (03:55). Resposta: *"O mover deve existir para todo tipo de card, seja avulso ou não; o de trocar pedido entra apenas para os cards que são de pedido de fato, com um botão próprio que pára de ser dentro de mover, porém faça isso para TODOS os setores, nenhum deles deve ser exceção."* → [[D-490 - A troca de pecas tem botao proprio em todos os setores fora do Mover|D-490]] (vigente).
- 2ª pergunta (o Tiny precisa de um ajuste mínimo no banco): *"Pode fazer esse ajuste"*.

## Decisões técnicas
1. `JanelaDoCard.tsx`: o botão "Trocar com outro pedido" aparece sempre que `mostraTrocar` (sem o `!podeMover && !podeVoltarPcp`); `ModalMoverParaFila` perdeu `aoEscolherTroca` e a opção. `mostraTrocar` não mudou (peça viva de pedido em setor de produção ou em PEDIDOS EM AGUARDO, logística/PCP/admin, fora do tablet). Nenhum nome de setor no código.
2. Texto: `ondeDaPeca` → "em <onde>" / "em <onde> (pronta)"; a oferta do liberar peça → "tem esta peça em X … fica com a que está em X". O texto do banco ("continua em …") já estava certo.
3. Tiny: migration `20261202100000_plt_troca_tiny_ligado.sql` recria só a porta pública `plt_fn_troca_avaliar` (mesma assinatura/régua/grants) + `tiny_ligado`; a janela passa `tinyLigado={av.tiny_ligado !== false}` ao `EscolhaDaTroca` (que já sabia apagar). Sem a chave (banco antigo) = ligada → **site pode subir antes ou depois do banco sem quebrar**.
4. **Agrupamento no SECC/CNC:** o corte ali é por card avulso de lote (não tem pedido, não troca). O "montar juntos" (lote de tempo) fica com a peça física (D-409) e a contagem por pedido é recalculada pela própria troca (`fn_recalcular_liberacao` nos dois pedidos). O "corte de pedido grande" do Estoque é configuração de setor, não muda. Risco não encontrado; nenhuma mudança na regra do banco.

## Arquivos
- `src/kanban/janela/JanelaDoCard.tsx`, `src/kanban/componentes/ModalMoverParaFila.tsx`, `src/kanban/troca.ts`, `src/kanban/componentes/ModalTrocarPeca.tsx`, `src/logistica/componentes/ModalLiberarPeca.tsx`.
- Testes: `src/kanban/janela/JanelaDoCardTroca.test.tsx` (novo: os 6 setores de produção com o botão ao lado do Mover, o Mover sem a troca, o botão abre a janela, logística, líder sem acesso, operador, avulso, tablet); `ModalTrocarPeca.test.tsx` (texto "em", Tiny desligado); `ModalLiberarPecaTroca.test.tsx` (texto).
- `supabase/migrations/20261202100000_plt_troca_tiny_ligado.sql` (nova); `supabase/testes/testar-migrations.mjs` (bloco "SESSAO-59b" + a 59b nas duas listas que reaplicam a 59 — E-81).

## Comandos e resultados
- `tsc -b` 0 erro · `npm run lint` 0 erro · `npm run build` ok (janela da troca 5,00 kB; JanelaDoCard 41,78 kB; index 403,98 kB / 122,13 kB comprimido — igual à 59).
- `vitest`: 132 arquivos, 944 de 945 na rodada cheia; a 1 que caiu (Estrutura, SESSAO-48) é de tempo sob carga e passou sozinha (2/2).
- `npm run test:banco`: bloco 59b verde (3 conferências); 1 falha antiga e alheia (SESSAO-33, fluxo do Tiny de madrugada — a mesma do reporte da 59).
- Erro meu: o 1º print caiu na raiz da mesa (reincidência do E-320) — movido para a pasta de prints antes de qualquer commit.

## Validação na tela (banco de produção, só leitura)
- FURAÇÃO real (14027): botão próprio ao lado do Mover; o Mover sem a troca; a janela da troca lê o banco; "13918" → "não tem esse móvel em produção". LIMPEZA real (13918, João limpando): botão + janela; "14041" → "está programado para a entrega de 01/12: tire-o da programação antes". **Nenhum "Trocar" tocado**; a porta de escrita ficou bloqueada no navegador durante os prints simulados.
- SECC e CNC sem peça de pedido no momento: prints com o **mesmo card do 14027 e o nome do setor trocado só no navegador** (a janela real veio do banco; só o rótulo do setor foi simulado) — computador, 768 e 375. A troca com candidata, o texto "em MONTAGEM · Montando" e os botões do Tiny apagados: resposta simulada no navegador (o banco vivo ainda não manda `tiny_ligado`). Prints `01…12` em `.escritorio/telas/domoby/sessao-59b-troca-em-secc-cnc-furacao/`.

### 59b · publicação pela fila (02/12/2026, 05:08)

- Antes: md5 do corpo vivo de `plt_fn_troca_avaliar` = o da `20261201100000` (`3100afef…`, 388 caracteres); 0 `peca_trocada`. Mesa = main do GitHub + os 3 commits da 59b (nada de `chat2` nem 60–67).
- Bateria antes de ligar: lint 0 erro, build ok (122,13 kB), banco TUDO VERDE; vitest 945/945 com 2 processos (nas duas rodadas cheias em paralelo caíram 12 e 7 testes **diferentes** por tempo — máquina carregada, o mesmo padrão que a revisão anotou).
- `publicar.mjs banco 20261202100000_plt_troca_tiny_ligado.sql` → aplicada; integração do Tiny idêntica (estrutura e linhas).
- Depois: definição com `tiny_ligado`; `anon` sem execução, `authenticated` com; `security definer`, `stable`; 0 `peca_trocada`.
- Cofre: bloco 14 no arquivo do esquema, a nota do banco, o handoff, a Ordem e o mapa marcados como ligados. Depois, `publicar.mjs site`.
