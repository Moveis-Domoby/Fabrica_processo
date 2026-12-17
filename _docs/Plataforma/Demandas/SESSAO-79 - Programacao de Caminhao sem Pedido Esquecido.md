---
titulo: "SESSAO-79 — Programação de caminhão sem pedido esquecido"
tipo: demanda
status: em desenvolvimento
data: 2026-12-10
atualizado: 2026-12-10
tags: [plataforma, demanda, area/logistica-rotas, area/kanban-producao]
---

# 🎯 SESSAO-79 — Programação de caminhão sem pedido esquecido: retirada fora da lista, etapa "ENTREGUE" que não fecha nada e entrega reagendada que não cai

> Gravada pela própria sessão a partir do pedido da fila (o pedido é a demanda inteira). Status: 🔨 em execução → entregue no ramo em 10/12/2026 (ver o handoff).

## Leitura da sessão

- Mapas: [[MOC - Logistica e ROTAS]] · [[MOC - Kanban e Producao]]
- Banco: [[Banco - Logistica ROTAS e Entregas 2]] · [[Banco - Setores Etapas e Execucao]]
- Decisões: [[D-194 - A data de entrega mudada ou removida so na plataforma o tiny|D-194]] · [[D-374 - Quem entra numa rota que ja existe vai para o lugar mais perto|D-374]] · [[D-268 - A Visao do dia conta o que o QUADRO mostra a fila e a coluna|D-268]]

## O pedido (texto fiel da fila)

**Origem:** o dono avaliou no chat, em 10/12/2026 às 03:45, os pedidos 13978, 13982, 14038 e 14096 da Programação de caminhão (print dele), com o banco vivo. Às 03:59 ele mandou as três correções para a fila: *"Mande as correções para a fila"*.

**Número:** 79. Se estiver ocupado no cofre, use o próximo livre e diga no reporte. A 76 está reservada (testes das permissões).

**Frente:** `sessao-79-programacao-sem-pedido-esquecido`. Nasce da **main de hoje** (`origin/main` mais nova).

**A demanda não existe no cofre.** Este pedido é a demanda inteira (veja "Regras desta mesa").

## ⚠️ A sessão 75 roda ao lado
- A 74 e a 75 (permissões por nível e modo espião) **não estão na main** e só sobem junto com a 76. Esta mesa não depende delas e não mexe na frente delas.
- As regras de permissões e do espião do `regras-revisor.md` passam a valer quando elas estiverem na main. **Nesta mesa,** use as permissões que estão na main hoje (`fn_pode_ver_expedicao`, `fn_pode_mexer_entrega`).
- Liste cada tela, botão, porta e relógio novo ou mudado na seção **"para a sessão de permissões"** do handoff do cofre, como a 77 e a 78 fizeram. Assim a 76 os põe no catálogo e no filtro do espião. O aviso diário desta sessão nunca pode contar nem avisar linha marcada.

## O caso real (10/12, banco vivo)
- **13978** (Monte Alegre; transporte no Tiny: "Shaolin Transportes"): as 2 peças estão prontas desde 26/11 e a entrega estava prevista para 27/11. Nunca foi programado.
- **13982** (Pium, Parnamirim): programado para 30/11 às 08:22 e tirado às 09:02 (o closet ainda estava na Limpeza). Ficou pronto às 17:57 do mesmo dia e nunca voltou para uma rota.
- **14038** (Emaús, Parnamirim): programado para 02/12. Às 17:29 de 02/12, "não entregue": *"Entrega reagendada — Ficou para amanhã, quinta-feira (03/12), pela manhã"*. O "não entregue" apagou a programação e o pedido voltou para a lista geral sem marca nenhuma. Ninguém reprogramou.
- **14096** (transporte "Retirada", pago por Pix em 07/12): às 16:01 de 07/12, depois da troca de peças com o 14084, a mesa foi para a etapa **"ENTREGUE" de LIMPEZA E EMBALAGEM**.
  - Essa etapa não conclui a produção.
  - Por isso o pedido aparece na Programação de caminhão como "Em produção", sem endereço, e o Tiny segue em "Preparando envio".
  - Quase certamente o cliente já levou. Quem fecha é a logística.
- Os três prontos são os únicos "prontos e atrasados" da lista inteira e ficaram de 9 a 14 dias sem ninguém notar.

## Como é hoje (banco vivo, lido em 10/12 por volta das 04:10; confira de novo antes de escrever)
- **A lista "sem programação"** sai de `plt_fn_programacao_candidatos` (o mesmo conjunto de `plt_fn_programacao(…, p_so_sem_programacao => true)`), que lê `plt_privado.vw_pedidos_para_rota` com `programacao_data is null`.
  - Não olha o transporte do Tiny.
  - `vw_pedidos_vivos` já traz `estado` (pronto, em produção, no PCP), `primeira_pronta_em` e `ultima_pronta_em`.
  - A `data_prevista` dela já é a data mudada na plataforma (`plt_pedido_datas`), quando existe.
  - `vw_pedidos_para_rota` também alimenta outras telas: não tire a retirada da view inteira.
- **O transporte** é `pedidos.raw->>'nome_transportador'`. Nos últimos 90 dias:
  - "Entrega própria" 657, "Shaolin Transportes" 46, "Retirada" 41, "Entrega própria - PA" 9, vazio 3, "Retirada na fábrica" 1 e "Retirada - SHAOLIM TRANSPORTES" 1.
  - O último é a transportadora parceira buscando na fábrica: é entrega, não retirada do cliente.
  - `forma_envio` é "X" em todos e não serve.
- **A retirada fecha hoje pelo Tiny:** marcado "Entregue" lá, a plataforma registra "Entregue no Tiny" e arquiva as peças. Exemplo: o 14107, em 08/12, foi para PEDIDOS EM AGUARDO às 15:49 e marcado Entregue no Tiny às 15:51.
- **A etapa "ENTREGUE"** (id 30) de LIMPEZA E EMBALAGEM:
  - está ativa, com `conclui_producao = false`;
  - nasceu em 29/08 junto com as outras etapas do setor, na configuração inicial, e nunca foi alterada;
  - nesse setor, as etapas que concluem a produção são ESTOQUE e EXPEDIÇÃO;
  - foi usada 8 vezes, em 6 peças (26/10 a 07/12), como "o cliente levou direto da Limpeza". Em 3 a peça foi para PEDIDOS EM AGUARDO logo depois. Em 2 (as duas do pedido 13782) ficou lá até o Tiny dizer Entregue. A do 14096 está lá desde 07/12;
  - várias portas leem `plt_etapas.ativa`, entre elas `plt_fn_quadro_setor`, `plt_fn_card_mover_para_fila`, `fn_resolver_etapa_fila`, `fn_etapa_inicio` e `fn_mesma_peca_json`. Confira o que acontece com uma peça que está numa etapa quando ela é desativada.
- **"Não entregue":** `plt_fn_entrega_nao_realizada(p_card_id, p_motivo_id, p_observacao)`.
  - Permissão: `fn_pode_mexer_entrega` (entregador, logística, admin).
  - Grava o fato `entrega_nao_realizada` (motivo, observação, data e caminhão de onde saiu) e **apaga a programação**.
  - Os motivos (`plt_motivos`, tipo `nao_entregue`): Cliente estava ausente; Entrega reagendada; Cliente recusou receber; Caminhão quebrou; Faltou tempo na rota; Sem acesso ao local; Móvel danificado no transporte; Endereço errado/não encontrado; Móvel diferente do pedido; Cliente cancelou o pedido.
  - Nos últimos 60 dias: reagendada 12, ausente 9, cancelou 5, recusou 2, faltou tempo 1, móvel diferente 1. "Entrega reagendada" é o motivo mais comum.
- **A data na plataforma:** `plt_fn_pedido_data_entrega(p_pedido_id, p_data, p_remover)` grava em `plt_pedido_datas` (o Tiny não muda), registra `data_entrega_alterada` e avisa as telas. Permissão: `fn_pode_ver_expedicao`.
- **Programar:** `plt_fn_programar_entrega(p_card_id, p_data, p_caminhao_id, p_rota, p_ordem_origem)`.
- **Avisos:** o catálogo é `plt_privado.fn_avisos_catalogo()` (tipo, grupo, público, obrigatório). `fn_avisar_logistica` manda para admin + logística. Precedente de aviso "uma vez por condição": `busca_endereco_fora` (SESSAO-56).
- **Relógios do banco:** o pg_cron já tem rotinas diárias, por exemplo `plt-chat-aniversarios` (11:00 UTC = 08:00 em Natal) e `plt-tiny-estoque-varredura` (07:00 UTC).

## O que fazer

### Frente 1 · Retirada fora da Programação de caminhão
- **Uma regra só no banco** para "o cliente retira" *(provisória)*: o nome do transportador do Tiny, sem acento, sem maiúscula e sem espaço sobrando, é "retirada" ou começa com "retirada na " (fábrica, loja). Qualquer outro continua sendo entrega, inclusive "Retirada - SHAOLIM TRANSPORTES".
- **A lista "sem programação"** e tudo o que conta ou filtra esse conjunto não trazem pedido de retirada:
  - as contagens (pronto, em produção, no PCP, atrasados, hoje, semana…), as cidades e os bairros;
  - `plt_fn_programacao` com `p_so_sem_programacao`;
  - confira se o calendário das rotas conta esse conjunto.
- **Não muda:**
  - pedido já programado (fica onde está);
  - as Rotas do dia, o PCP, a Expedição e PEDIDOS EM AGUARDO: a retirada continua aparecendo neles.
- Se o vendedor trocar o transporte no Tiny, o pedido entra ou sai da lista sozinho, porque a regra lê o pedido.
- **O transporte à vista** *(provisória)*: no cartão da lista, um selo com o nome do transportador quando ele não é entrega própria (por exemplo "Shaolin Transportes", como no 13978). "Entrega própria", "Entrega própria - PA" e vazio não ganham selo.

### Frente 2 · A etapa "ENTREGUE" que não fecha nada
- **Desative** (não apague) a etapa "ENTREGUE" de LIMPEZA E EMBALAGEM, numa atualização do banco. **Autorizado pelo dono em 10/12.** A história das peças que passaram por ela continua legível.
- **Antes, garanta:**
  - ninguém consegue mover peça para uma etapa desativada (nenhuma porta, nem o tablet);
  - peça que já está numa etapa desativada **não some**: continua no quadro do setor e na janela do card, com o aviso *"Esta etapa foi desativada: mova a peça para a etapa certa."*, e sai normalmente (por exemplo para EXPEDIÇÃO);
  - se a casa já faz isso, prove com teste. Se não, faça.
- **Não mova a mesa do 14096 nem nenhuma peça real.** Quem fecha esse pedido é a logística.
- **Para não voltar com outro nome** *(provisória)*: em Configurações, ao criar ou renomear etapa de setor de produção com nome de fim de linha ("entregue", "retirado", "expedido", "finalizado" e parecidos) sem marcar que conclui a produção, mostre o aviso *"Esta etapa não conclui a produção nem registra a entrega: a peça continua contando como em produção."* Só avisa, não bloqueia.

### Frente 3 · Entrega reagendada que não cai e aviso de pedido pronto esquecido
- **Na janela "Não entregue"**, o campo **"Para quando ficou combinado?"** (uma data, de hoje em diante):
  - obrigatório no motivo "Entrega reagendada" *(provisória)*;
  - opcional nos outros;
  - escondido em "Cliente cancelou o pedido".
- **Com a data, no mesmo gesto e na mesma porta:**
  - a data vira a **data de entrega do pedido na plataforma**, com a mesma regra e o mesmo fato de "mudar a data de entrega" (o Tiny não muda);
  - quem pode marcar "não entregue" pode dar a data nesse gesto *(provisória)*;
  - quem pode programar (logística e admin) vê também **"Já colocar na rota de dd/mm"**, marcado: o pedido volta programado para aquele dia, no mesmo caminhão e na mesma rota de onde saiu, no fim da ordem *(provisória)*;
  - para quem não pode programar, a opção não aparece, e o pedido fica na lista com a data nova e o selo.
- **Sem data** (os outros motivos): segue como hoje, mais o selo abaixo.
- **Na lista "sem programação", dois selos novos no cartão**, vindos na mesma leitura da lista (uma requisição só; índice no que for preciso):
  - **"Não entregue em 02/12 · Entrega reagendada — 'Ficou para amanhã…' · combinado para 03/12"**: a última volta de rota do pedido, enquanto ele não for programado de novo nem entregue;
  - **"Pronto há N dias"** (a partir de `ultima_pronta_em`), em vermelho quando a data de entrega já passou.
- **O aviso diário "Pedidos prontos esperando programação":**
  - tipo novo no catálogo, no grupo Expedição e estoque, para o público logística (admin + logística). Dá para desligar, como os outros;
  - **um resumo por dia, às 7h30 de Natal, de segunda a sábado** *(provisória)*;
  - só sai se houver pedido de entrega (retirada não entra) **pronto e sem programação**, com a data de entrega (a da plataforma, se houver) **já passada ou de hoje**, ou sem data e pronto há 3 dias ou mais *(provisória)*;
  - o texto mostra até 5 pedidos (número, cliente, há quantos dias está pronto e a data combinada) e "e mais N";
  - o clique abre a Programação de caminhão no filtro de atrasados;
  - roda pelo relógio do banco (pg_cron), uma vez por dia. Rodar duas vezes no mesmo dia não duplica. Nada de relógio na tela nem polling;
  - com o caso de hoje, o 13978, o 13982 e o 14038 entrariam no primeiro aviso.

### Frente 4 · Cofre
- A demanda, a linha na Ordem das Sessões, o diário e o handoff em `_docs/Handoffs/`, com "como testar passo a passo".
- As decisões provisórias registradas.
- O esquema do banco atualizado.
- A seção **"para a sessão de permissões"** no handoff do cofre (veja o topo).
- A ideia para depois: o botão **"Cliente retirou"** na Expedição, para fechar a retirada pela plataforma e mandar "Entregue" ao Tiny pela fila de saída que já existe, sem depender de alguém lembrar do Tiny.

## Decisões provisórias desta demanda (registre como ⏳)
1. "O cliente retira" = transportador "retirada" ou começando com "retirada na …". "Retirada - <transportadora>" é entrega.
2. O selo de transporte só aparece quando não é entrega própria.
3. A etapa "ENTREGUE" é desativada, não apagada. Peça que já está nela continua visível, com aviso.
4. O aviso de nome de fim de linha em Configurações só avisa, não bloqueia.
5. A data combinada é obrigatória em "Entrega reagendada", opcional nos outros motivos e escondida em "Cliente cancelou o pedido".
6. Quem marca "não entregue" pode dar a data nesse gesto. "Já colocar na rota" aparece só para quem programa e vem marcado.
7. O aviso diário sai às 7h30, de segunda a sábado, em resumo, para logística e admin.
8. O aviso conta o pronto com entrega vencida ou de hoje, e o pronto sem data há 3 dias ou mais.

## Fora do escopo
- **Pedidos reais:** não programe, não mova a mesa do 14096, não mude data e não marque nada no Tiny. Os quatro pedidos do caso são da logística.
- O botão "Cliente retirou" (fica como ideia, no handoff).
- As Rotas do dia, o app do entregador fora da janela de "não entregue", o n8n e o Tiny.
- As permissões e o espião (74, 75 e 76): só a lista no handoff.
- Apagar ou editar fato: nunca. Correção é fato novo.
- O ClickUp.

## Critérios de aceite
- [ ] **Retirada:**
  - pedido pronto com transporte "Retirada" ou "Retirada na fábrica" não aparece na lista "sem programação" nem nas contagens, cidades e bairros;
  - "Retirada - SHAOLIM TRANSPORTES", "Shaolin Transportes" e "Entrega própria" aparecem;
  - trocar o transporte do pedido faz ele sair ou entrar;
  - retirada já programada continua entre as programadas.
- [ ] **Selo do transporte:** "Shaolin Transportes" aparece no cartão; "Entrega própria" não.
- [ ] **Etapa:**
  - a "ENTREGUE" de LIMPEZA E EMBALAGEM fica desativada;
  - nenhuma porta move peça para etapa desativada;
  - a peça que já estava nela aparece no quadro e na janela do card, com o aviso, e sai para EXPEDIÇÃO normalmente;
  - o aviso de nome de fim de linha aparece em Configurações.
- [ ] **"Não entregue" com "Entrega reagendada":**
  - exige a data;
  - com a data, a data do pedido muda na plataforma (o Tiny não) e o fato registra;
  - com "Já colocar na rota", o pedido aparece entre as programadas no dia, no caminhão e na rota certos, no fim da ordem;
  - sem a opção, ou para o entregador, ele aparece na lista com a data nova e o selo.
- [ ] **"Cliente estava ausente" sem data:** como hoje, mais o selo.
- [ ] **Selos** "Não entregue em…" e "Pronto há N dias" na lista, numa leitura só.
- [ ] **Aviso diário:**
  - com o caso do dono reproduzido (três prontos atrasados), o relógio gera um resumo para cada pessoa de logística e admin com o aviso ligado;
  - sem nenhum pedido nessa situação, não gera nada;
  - rodar duas vezes no mesmo dia não duplica;
  - retirada não entra;
  - o clique abre a lista no filtro de atrasados.
- [ ] tsc, lint, vitest, build e a bateria do banco verdes (se uma falha já existia antes, só registre).
- [ ] Prints da lista com os selos, da janela de "não entregue" e do aviso, no computador, a 768 e a 375.

## Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.** O que faltar vira decisão provisória registrada.
- **Grave a demanda** em `_docs/Plataforma/Demandas/SESSAO-79 - Programacao de Caminhao sem Pedido Esquecido.md`, no padrão do `TEMPLATE - Demanda.md` (status `em desenvolvimento`), com o texto deste pedido. Ponha a linha da 79 na Ordem das Sessões.
- **Ciclo do `CLAUDE.md`:**
  - task list espelhando as frentes;
  - diário em `_docs/Plataforma/Execucao/SESSAO-79.md`;
  - um commit por frente;
  - tsc, lint, vitest, build e a bateria do banco.
- **Banco:**
  - leia no banco vivo, antes de escrever, as funções e views citadas em "Como é hoje";
  - as atualizações são numeradas depois da última que está na main (a da 78 é `20261210100000_`; confira) e ficam só escritas em arquivo;
  - siga a Lei de Desempenho e Escala: índice no que filtrar, uma requisição por tela, nada de polling.
- **Testes:** banco local e vitrine. **Não mexa em pedido real**, nem para testar.
- **ClickUp:** não mexa.
- **Reporte:** `_escritorio/handoffs/sessao-79-programacao-sem-pedido-esquecido-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

## Para o publicador
- **Banco:** aplique as atualizações na ordem, conferindo antes e depois:
  - as portas novas e mudadas existem, e quem pode executar cada uma está certo;
  - **na lista "sem programação", com os dados reais:**
    - o 14096 (retirada) saiu. Hoje é a única retirada nela;
    - os prontos que a logística ainda não programou continuam lá (de madrugada eram o 13978, o 13982 e o 14038), e o 13978 mostra o selo "Shaolin Transportes";
  - a etapa "ENTREGUE" está desativada, e a mesa do 14096, se ainda estiver nela, continua aparecendo no quadro de LIMPEZA E EMBALAGEM;
  - o relógio diário existe, às 7h30 de Natal, de segunda a sábado;
  - **não rode o aviso na mão:** o primeiro sai sozinho.
- **Funções do servidor:** nenhuma esperada.
- **Conferência no ar, só leitura:**
  - abrir a Programação de caminhão e ver os selos;
  - abrir a janela de "não entregue" e ver o campo da data;
  - **sem confirmar nada. Não marque entrega, não programe e não mude data de pedido real.**
- **Depois, o site.**

Texto para o dono sempre em português de gente, sem códigos.

## Resultado (preencher ao entregar)

Entregue no ramo em 10/12/2026 pela fila — [[handoff_2026_12_10_sessao79_programacao_sem_pedido_esquecido|handoff]] · diário [[SESSAO-79]] · decisões [[D-571 - O cliente retira e o pedido de retirada fora da lista sem programacao|D-571]]…[[D-579 - Os selos Nao entregue em e Pronto ha N dias na lista sem programacao|D-579]].
