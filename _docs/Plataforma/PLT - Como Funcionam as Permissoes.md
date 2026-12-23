---
titulo: "Como funcionam as permissões (para quem cria tela, botão ou porta)"
tipo: referencia
data: 2026-12-09
atualizado: 2026-12-14
tags: [plataforma, permissoes, acesso, area/acesso-usuarios]
---

# 🔐 Como funcionam as permissões

> A base nasceu na [[SESSAO-74 - Permissoes por Nivel Area e Cargo]] ([[D-540 - Nivel area e cargo a base nova das permissoes|D-540]], [[D-544 - Toda tela botao e porta nova nasce no catalogo com area e|D-544]]). **Toda tela, botão e porta nova nasce no catálogo, com área e nível.**

## O modelo em cinco linhas

1. **Nível** (Super admin › Admin › Gestor › Administrativo › Operador) diz quem está acima de quem. **Área** (Produção, PCP e Pedidos, Logística, Rotas, Loja, Financeiro, Comercial, Administrativo — editável pelo dono) é rótulo e filtro.
2. **Cargo** = nível + área + a lista de permissões. Toda pessoa tem um. O Admin completo é `*` (tudo, inclusive o que nascer depois, menos o que é só do dono e o que é "explícito"). O Super admin pode tudo, sem lista.
3. **Ajuste por pessoa:** permissões a mais e a menos; a conta pronta (`permissoes_efetivas`) é recalculada por gatilho.
4. **Setores são da pessoa:** a ação de produção vale nos setores dela (ou em todos, com `producao.setor.qualquer`); a de gestor, onde ela tem a marca "gestor deste setor".
5. **Modos de tela:** o cargo de modo (tablet, TV, entregador) prende a conta na tela dela.

## Criar uma tela nova

1. Acrescente a permissão em `src/permissoes/catalogo.ts` (grupo, área, tela, ação em português, nível sugerido, `hoje: ''` — o campo é história desde a SESSAO-81).
2. Rode `npm run permissoes:gerar` — grava o espelho no banco (a atualização do catálogo: o arquivo da constante `ARQ_CATALOGO` do gerador; **se ele já foi ligado no banco real, troque a constante por um arquivo novo antes** — atualização ligada não se reescreve).
3. Ponha a rota em `src/permissoes/telas.ts` (com `menu` se aparece no menu) e no `App.tsx`. O guarda e o menu saem dessa lista; o teste reprova rota que não esteja nela.
4. A porta de abertura da tela chama `plt_privado.fn_pode('codigo')` (ou `fn_pode_alguma(array[...])` quando serve a mais de uma tela).

## Criar um botão novo

- Na tela: `<Pode permissao="codigo">…</Pode>` (com `setor={id}` para valer só nos setores da pessoa, `gestorDe={id}` para só onde é gestor) ou `const { pode } = usePermissao()`.
- No banco: a porta do botão confere a mesma permissão. Quem age é sempre `plt_privado.fn_usuario_atual()` — **nunca** leia `auth.uid()` numa porta nova (é o ponto onde a SESSAO-75 encaixa o modo espião). Pessoa identificada pelo PIN: `fn_usuario_pode(pessoa, 'codigo')`; o aparelho: `fn_aparelho_no_setor(setor)`.

## As perguntas do motor (`plt_privado`)

| Pergunta | Use para |
|---|---|
| `fn_pode(c)` / `fn_pode_alguma(array)` | a pessoa logada tem a permissão |
| `fn_pode_no_setor(c, setor)` | e o setor está no alcance dela |
| `fn_pode_como_gestor(c, setor)` | e ela é gestora daquele setor |
| `fn_pode_no_card(c, card)` / `fn_alcanca_card(card)` | e o card está no alcance (todos, os do setor que gere, os avulsos dela) |
| `fn_pode_na_entrega(c, card)` / `fn_alcanca_entrega(card)` | e a entrega está no alcance (todas, ou as das rotas dela) |
| `fn_eh_do_meu_time(pessoa)` | a pessoa está abaixo e no time de quem pergunta |
| `fn_usuario_pode(pessoa, c)` | outra pessoa (a do PIN, o destinatário do aviso) tem |
| `fn_setores_que_giro(c…)` | os setores em que a pessoa é gestora para aquela tela |

Em política: sempre `(select plt_privado.fn_pode('…'))`. Sem pessoa logada e fora do navegador (gatilho, rotina, n8n, chave de serviço) o motor responde **sim**; o visitante sem login, **não**.

## O que nunca fazer (o guarda reprova)

- Ler `papel`, `super_admin`, `modulos`, `lider_do_setor` ou `pode_auxiliar` numa regra, ou chamar os ajudantes antigos (`fn_eh_admin`, `fn_pode_ver_expedicao`…: são cascas obsoletas).
- Na tela, perguntar pelo nível (`perfil.nivel === 'admin'`) para liberar algo.
- Mostrar a palavra "super" para quem está abaixo.

## Tela que junta permissões de donos diferentes: Integrações (SESSAO-87)

Configurações › Integrações reúne chaves que vinham de seis telas ([[D-673 - Em Integracoes cada linha segue a permissao de ver e de mudar de hoje|D-673]]):

- **Cada linha segue a permissão de hoje.** Ver = a permissão da tela de onde a chave saiu; mudar = a da porta de gravar de hoje. Quem só pode ver vê o estado, sem o botão.
- **A porta de abertura** (`plt_fn_integracoes_abrir`) devolve `null` em toda linha que a pessoa não vê; a tela esconde o bloco sem linha.
- **A rota** (`telas.ts`) pede qualquer uma das permissões de ver: a tela aparece para quem vê pelo menos uma linha.
- **As permissões de ver:** o saldo do Tiny e a reposição, `configuracoes.estoque.gerir` · entregue vai ao Tiny, `configuracoes.caminhoes.gerir` ou `super.tiny` (mudar: só `super.tiny`) · consulta de hora em hora e acesso da fábrica, `super.tiny` · Interleads, `configuracoes.interleads.ver`/`.ligar` (mudar: `.ligar`) · mensagem da véspera, `configuracoes.mensagens_entrega.gerir` · chat e chamadas, `configuracoes.chat.gerir` · outros programas, `configuracoes.api.gerir` · espaço, `configuracoes.espaco.ver`.
- **Nas telas de onde a chave saiu** fica o estado e o link "Mudar em Integrações" — o link só aparece para quem abre Integrações.
- **Item de menu que abre para mais gente do que deve aparecer no menu:** o campo `menuPede` do catálogo (o Estoque abre também para quem só configura o estoque, mas o item da Fábrica segue só para quem vê o estoque).

## Onde está a prova

`npm run test:banco` roda, depois da bateria antiga, `supabase/testes/permissoes/provas.mjs`: o guarda, o catálogo igual nos dois lados, a matriz (cada permissão × cada nível, na porta de verdade), a hierarquia e o dono invisível. Permissão nova entra na matriz sozinha; se a porta não provar com argumentos comuns, monte o caso em `cenarios.mjs`. O inventário porta → regra: `node scripts/permissoes/inventario.mjs`.

## As funções do servidor (SESSAO-75)

A função do servidor confere o login de quem chamou (localmente, com as chaves públicas) e pergunta ao motor por `plt_fn_servidor_pode(login, array['codigo'])` — devolve o id da pessoa se ela tem alguma das permissões. O código usado na função conta como "porta" no catálogo (a prova lê `supabase/functions/`). Chamada sem login (o webhook da Interleads, o relógio do envio) é sistema e passa pela regra própria dela (o segredo, a fila).

## Como funciona o modo espião (SESSAO-75)

O "mundo à parte": o dono abre um teste dentro da produção; ele e os convidados mexem num mundo que só eles enxergam; ao encerrar, tudo some de verdade. **Sem tabela nova** ([[D-570 - O modo espiao a marca o guarda e a limpeza sem tabela nova|D-570]]).

- **A marca:** a coluna `espiao uuid` (vazia = o real) nas tabelas que recebem gravação de gente. A lista mora num lugar só: `plt_privado.fn_espiao_tabelas()` (com o pai de cada uma).
- **Quem está onde:** `plt_usuarios.espiao_sessao` (o teste em que a pessoa está) e `plt_usuarios.espiao` (a conta temporária). O ponto único: `plt_privado.fn_espiao_atual()` — o teste da pessoa logada (nulo = o real).
- **A gravação:** o guarda (`fn_espiao_guarda`, um gatilho em cada tabela marcada) põe a marca sozinho em toda gravação dentro do teste — **a porta nova não precisa fazer nada para gravar**. De dentro, mexer em linha real (ou pendurar algo num pai real, como mensagem numa conversa real) é recusado com *"No modo espião só dá para mexer no que nasceu no teste. Use 'Copiar para o teste'."*
- **A leitura:** uma regra restritiva por tabela marcada cuida da leitura direta pelo navegador. **Porta nova (`security definer`) que lê tabela marcada tem que filtrar**:

```sql
where (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual())
```

  A prova (`supabase/testes/permissoes/espiao.mjs`, bloco 8) reprova porta nova sem o filtro. As portas antigas ainda sem ele estão em `espiao-divida.json`, uma lista que **só diminui**: pagou uma, tire de lá.
- **Encerrar:** só pela função do servidor `autenticacao` (`espiao-encerrar`), que chama `plt_fn_espiao_encerrar` (apaga as linhas marcadas e o que a máquina pendurou nelas, tira os convidados, apaga as contas temporárias) e depois apaga os logins e os arquivos. A trava "eventos e logs nunca se apagam" abre exceção **só** para linha marcada e **só** dentro dessa porta (`plt.espiao_limpeza`).
- **Arquivo novo de teste:** guarde em `espiao/<id do teste>/…` no armário, para sair por prefixo.

### O modo espião, rodada 2 (o que já é automático)

- **Nada sai:** as portas que chamam para fora (webhooks/n8n, push, automações, a fila do Tiny, o disparo) pulam o que é de teste. Porta nova que chama para fora começa com `if plt_privado.fn_espiao_atual() is not null then return …; end if;` (ou, num gatilho, `if new.espiao is not null …`).
- **Nada conta:** os gatilhos de tempo e presença pulam a linha marcada; as portas de painel leem **só o real** (`espiao is null`), nem dentro do teste.
- **O filtro nas portas de leitura é gerado:** `node scripts/permissoes/espiao-filtro.mjs` reescreve cada leitura de tabela marcada nas portas estáveis (e na abertura) — `from public.x a` vira `from (select * from public.x where <filtro>) a` — e grava a atualização com a trava de impressão digital. Porta de leitura nova: rode o gerador (ou escreva o filtro à mão).
- **A prova:** `espiao.mjs` chama **toda** porta, como três pessoas de fora, com os ids do teste: nada do teste pode aparecer.
- **Os sinais ao vivo** de quem está num teste não saem ([[D-581 - Os sinais ao vivo de dentro do teste nao saem|D-581]]); "marcar como lida" no real, de dentro do teste, não grava ([[D-582 - Marcar como lida no real de dentro do teste nao grava|D-582]]).

### O modo espião, SESSAO-76 (as portas que gravam e o ambiente de teste)

- **A dívida acabou:** toda porta que lê tabela marcada — de leitura **ou que grava** — tem o filtro. A lista `espiao-divida.json` está vazia e a prova (`espiao.mjs`, bloco 8) reprova qualquer nome nela. Porta nova: rode `node scripts/permissoes/espiao-filtro.mjs` (ele regera as duas atualizações, a das portas de leitura e a das que gravam).
- **Porta nova que grava o que não tem marca** (configuração, cadastro, presença, tempo, estoque, Tiny) tem que entrar numa das listas do gerador, com o motivo: `RECUSA_DENTRO` (recusa de dentro do teste com a frase de sempre), `IGNORA_DENTRO` (não grava, sem erro) ou `PODE_DENTRO` (pode como está, com o porquê). A varredura de escrita (`espiao-escrita.mjs`, bloco 5) reprova a que não estiver.
- **O navegador não grava direto** nas tabelas sem marca de dentro de um teste (o gatilho `plt_espiao_so_o_real`). Tabela nova sem marca que o navegador grave direto: ponha na lista da atualização `20261211380000`.
- **Os números do estoque** não contam o teste; os sinais ao vivo têm prova um por um.
- **Testar no navegador sem tocar a produção:** `npm run teste:permissoes` ([[SESSAO-76-como-testar]]). Desligar só com `npm run teste:permissoes:desligar`.
- **Na tela:** o guarda dos botões (`src/permissoes/guardaDosBotoes.test.ts`) reprova ação do catálogo sem pergunta de permissão na tela (exceções com motivo, a lista só diminui).

## A limpeza (SESSAO-81, 14/12/2026)

- As colunas antigas da pessoa (`papel`, `modulos`, `super_admin`, `pode_auxiliar`) **não existem mais** ([[D-619 - A limpeza das colunas antigas o que sai e o que fica|D-619]]). O guarda do banco (`plt_privado.fn_colunas_antigas_citadas()`), o guarda das permissões e o teste do site reprovam qualquer citação nova.
- **Ficam:** `conta_tablet` (a marca "esta conta é um aparelho") e `lider_do_setor` (a marca "gestor deste setor" — o motor lê).
- **Pessoa nova nasce com cargo.** Sem cargo, só a conta de aparelho (recebe o cargo de tablet); o resto é recusado com "Escolha o cargo da pessoa." ([[D-620 - Quem nasce sem cargo so a conta de aparelho o resto e recusado|D-620]]).
- **Porta recriada depois da troca** parte da versão viva e leva `-- RECRIADA DEPOIS DA TROCA` na primeira linha do corpo (a trava da atualização das portas de 11/12 aceita, ao rodar tudo de novo na bateria — [[Memoria - Migrations Aplicador e Ensaio 2#A-326|A-326]]).
- **Aviso com público próprio:** um público novo é um ramo em `fn_aviso_publico_de` ligado a uma permissão do grupo Avisos (o exemplo: "Peça pronta na Expedição", [[D-618 - Peca pronta na Expedicao tem publico proprio e o Joao Lucas recebe|D-618]]).
- **A bateria antiga** (os blocos de antes da troca) monta gente pelas colunas antigas: só no banco do teste, a ponte as devolve, com a regra de reserva renomeada (`teste_*`) — [[Memoria - Migrations Aplicador e Ensaio 2#A-325|A-325]].

## O aviso urgente e o "remarcar" (SESSAO-86, 18/12/2026)

- **`rotas.programacao.remarcar`** — "Recebe e pode remarcar rota de um pedido com entrega reagendada" ([[D-680 - A permissao nova Recebe e pode remarcar rota de um pedido com|D-680]]): explícita (o "tudo" do Admin não leva), nível Operador; nasce só para João Lucas e Guilherme, por ajuste da pessoa ([[D-681 - So Joao Lucas e Guilherme tem a permissao de remarcar o super|D-681]]).
- **Quem tem recebe** o aviso "Cliente respondeu à mensagem da entrega" com urgência — o público `remarcar_entrega` em `fn_aviso_publico_de`. Sem ninguém com a permissão, chega ao super admin.
- **Regra "só esses pedidos":** a porta de programar aceita a permissão nova **só** no pedido que saiu da rota pela resposta do cliente e ainda não voltou (`plt_privado.fn_pedido_saiu_pelo_cliente`, o critério do selo da lista); nos outros, recusa com "Você só pode remarcar o pedido que saiu da rota a pedido do cliente." ([[D-685 - Remarcar sem poder programar os outros pedidos|D-685]]). Na tela, o "Programar" aparece para ela só com esse pedido marcado.
- **O "X" do aviso urgente** confere o nível na porta (`nivel = 'super_admin'`); a tela só mostra o que o banco diz (`extra.pode_fechar`) — nada de perguntar o nível na tela.
