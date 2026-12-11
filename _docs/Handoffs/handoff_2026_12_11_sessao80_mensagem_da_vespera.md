---
titulo: Handoff — 2026-12-11 — SESSAO-80 · Mensagem da véspera com janela e confirmação do cliente
tipo: handoff
data: 2026-12-11
atualizado: 2026-12-11
tags: [handoff, sessao, sessao-80, area/logistica-rotas, area/comercial]
---

# 📋 Handoff — 11/12/2026 — SESSAO-80 · Mensagem da véspera

Demanda: [[SESSAO-80 - Mensagem da Vespera com Janela e Confirmacao do Cliente]] · diário: [[SESSAO-80]]. Feita pela fila no ramo `sessao-80-aviso-da-vespera` (da main `9d474d4`). **Nada aplicado, nada publicado, nenhuma mensagem enviada, nenhuma chamada de verdade à Interleads.**

## 1. O que o dono pediu

11/12, 04:25–05:02: a mensagem das 18h15 com a janela de chegada ("o primeiro caminhão sai no máximo 8h30, o segundo 14h30"), **desligada**, com botão de teste ou produção, horário e modelo configuráveis; os botões "confirmo" e "não confirmo" aparecendo na rota; a IA da Interleads fora desse fluxo; **nenhuma pergunta aberta** (só botão, e "outro assunto" abre loja ou logística); e os dois nomes como variáveis (o do sistema e o da Interleads), também no disparo.

## 2. O que foi feito

- **Configurações › Mensagens de entrega** (só admin): situação Desligada · Teste · Produção (nasce **desligada**; Produção confirma mostrando quantos clientes da próxima rota receberiam; Teste abre a caixinha de até 3 contatos, digitados ou buscados na base); horário (18h15); a janela da Rota 1 e da Rota 2 (a 3 em diante segue a 2); o modelo aprovado com cada variável ligada a um dado e a ação de cada botão; as mensagens do fluxo editáveis, com prévia e o aviso se tiver pergunta; as etiquetas e os times da conversa; o último teste e o **"Enviar teste agora"**. Modelo sem botão ou com botão de mais de 20 letras aparece recusado, com a explicação. Sem as respostas da Interleads ligadas, não deixa ligar.
- **O envio no horário:** o banco chama a função nova uma vez por dia; um aviso por cliente (os pedidos dele juntos); sem celular ou com "Não avisar" fica registrado; falha passageira tenta de novo até 20h; falta de dado não manda e registra o motivo; nunca duas vezes.
- **A resposta:** "Confirmo" → selo "Cliente confirmou entrega" + agradecimento; "Preciso remarcar" → o pedido **sai da rota** (os outros mantêm a ordem), a rota e o cartão em "Programar" mostram "Cliente removido da rota por falar que não confirma a rota, entenda com ele o motivo", o sino avisa logística e admin, a conversa vai para o time Logística; "Outro assunto" → a mensagem com "Falar com a loja" / "Falar com logística"; texto digitado → um lembrete com os botões, e depois só a logística ("Cliente respondeu por mensagem"). Resposta atrasada só fica registrada.
- **A rota (Já programadas):** o **"Sai às"** de cada rota ao lado do "Equipe" (muda a janela; depois do envio só avisa), o selo de cada pedido, o **"Não avisar"**, e a confirmação ao tirar ou reprogramar quem já foi avisado. Tudo ao vivo.
- **A IA fora:** a etiqueta `agente-off` entra somada; a plataforma guarda se foi ela que pôs; na resposta, se sumiu, põe de novo; sai no "Falar com a loja" e no fim do fluxo (pedido entregue/cancelado ou fim do dia seguinte), só se foi a plataforma que pôs.
- **Os dois nomes** no disparo e na véspera: "no sistema"/"do pedido" e "na Interleads" (lido do contato na hora; sem contato ou nome estranho, vale o do sistema e fica no histórico). Modelos já salvos mandam o mesmo texto.

## 3. Como testar, passo a passo (depois de publicado)

O roteiro do dono:
1. **Criar o modelo na Meta** (tela Modelos Meta da Interleads): `entrega_amanha_janela`, Utilidade, Português (BR), o corpo da demanda e os botões de resposta rápida "Confirmo" · "Preciso remarcar" · "Outro assunto". Esperar a aprovação.
2. Na Interleads, **"Sincronizar modelos"**.
3. Em **Configurações › Mensagens de entrega**, "Escolher modelo" → `Entrega amanha janela` → ligar as variáveis (1 Primeiro nome do pedido, 2 Número do pedido, 3 Data da entrega, 4 Início da janela, 5 Fim da janela); conferir as ações dos botões; **Salvar alterações**. Em Configurações › Interleads, as respostas precisam estar **ligadas**.
4. **Teste** → na caixinha, o seu número (ou busque o seu nome na base) → **Ligar o teste**.
5. Às 18h15 (ou **Enviar teste agora**, que manda na hora) o WhatsApp chega com a janela.
6. Confira que **só a plataforma responde, sem a IA**: (a) **antes de tocar**, escreva um texto (chega o lembrete com os botões) e outro (nada automático; a conversa vai para Logística); (b) "Outro assunto" (os dois botões) → "Falar com logística" (resposta; Logística); escrever agora não recebe nada; (c) "Confirmo" (agradecimento); (d) por último "Outro assunto" → "Falar com a loja": a `agente-off` sai, **a IA volta**, e o que você escrever depois é com a loja (a plataforma não responde mais). O último teste aparece na tela.
   - **A prova de que a etiqueta desliga a IA é esta**: com a `agente-off` na conversa, a IA não pode responder nada; depois do "Falar com a loja", ela volta. Se a IA responder com a etiqueta, o ajuste é na configuração da IA na Interleads.
   - Com **pedido na rota de amanhã**, a resposta vale de verdade ("Preciso remarcar" tira o pedido da rota; numa rota sem ordem salva, os que ficam podem se rearrumar pela sugestão). Sem pedido: amostra.
7. Em **Rotas › Programação › Já programadas**: o "Sai às" de cada rota, o selo de cada pedido e o "Não avisar".

Prints (vitrine: as telas de verdade sobre um banco local com uma rota de mentira) em `C:\Users\wccau\.escritorio\telas\domoby\sessao-80-aviso-da-vespera\`: 01–06 Configurações (produção, caixinha, teste, modelo recusado, celular, confirmar produção) · 07–11 Já programadas (selos, removido, "Sai às", tirar avisado; celular e tablet) · 12 Programar · 13 o sino.

## 4. Critérios de aceite

- ✅ Nasce desligada; desligada o relógio roda e nada é criado — bateria.
- ✅ Teste com contato que tem pedido: só ele, com a janela da rota dele; sem pedido: amostra que não muda rota — bateria.
- ✅ Produção: um por cliente, rodar duas vezes não duplica, sem celular = "Não avisado: sem celular" — bateria + vitrine.
- ✅ "Sai às" 13h na Rota 1 → "entre 13h e 17h" — bateria + Vitest.
- ✅ Confirmo / Preciso remarcar / Outro assunto / Falar com a loja / Falar com logística / texto (lembrete e depois) — bateria (o banco) + Vitest (a conversa, com a Interleads falsa) + vitrine.
- ✅ Resposta atrasada não muda a rota; o mesmo evento duas vezes não muda nada; o toque do aviso não mexe no disparo — bateria + Vitest.
- ✅ Botão ≤ 20 letras (modelo maior recusado na tela e no banco); nenhum texto padrão faz pergunta — Vitest + bateria + print 04.
- ✅ Os dois nomes no disparo e na véspera; modelo salvo manda o mesmo texto — Vitest.
- ✅ Fim do fluxo: tira só a etiqueta que a plataforma pôs — Vitest + bateria.
- ✅ Tudo com a Interleads falsa. tsc, lint, Vitest (186 arquivos / 1.529 testes), build e a bateria do banco (3.239 ✔ / 0 ✘) verdes.
- ✅ Prints no computador, 768 e 375 (vitrine). ⚠️ Não validado no site real: as portas novas não existem no banco de produção ainda.

## 5. Decisões

Todas ⏳ provisórias: as 14 do pedido — [[D-590 - A tela Mensagens de entrega e so de admin|D-590]] … [[D-603 - Os dois nomes no sistema e na Interleads|D-603]] — e duas da sessão: [[D-604 - Achar o aviso da resposta e o fluxo aberto por 48 horas|D-604]] (a resposta vale por 48 h enquanto o fluxo está aberto, porque o "Outro assunto" pede um segundo toque) e [[D-605 - Falha passageira tenta de novo ate as 20h|D-605]] (tenta de novo a cada 10 min até 20h; o relógio só existe enquanto há falha). Numeração pulou para 590 para não bater com as permissões (75/76) paradas na fila.

## 6. A ordem de ligar (para o publicador)

**Nunca:** ligar Teste ou Produção, clicar em "Enviar teste agora", rodar o envio na mão, mexer em rota, chamar a função `aviso-entrega` com corpo.

0. **Condições:** review aprovado; main trazida; lint, build, `npm test`, `npm run test:banco` verdes. `select count(*) from listas_disparo where status = 'disparando'` → **0** (senão: parar, "esperando o disparo terminar"). Antes do banco, conferir que o corpo vivo das recriadas é o da origem (`pg_get_functiondef`, fim de linha normalizado): `plt_fn_programadas` ← `20261118110000`; `plt_fn_programacao_candidatos` e `fn_avisos_catalogo` ← as da 79 (`20261210110000`, `20261210130000` — **a 79 precisa estar ligada antes**); `plt_privado.fn_logar_programacao` ← `20261014140000`. Diferente → parar.
1. **Banco — só `20261211100000_plt_aviso_da_vespera.sql`** (`--so`). **Dados: nenhum muda.** Tabelas novas vazias, a configuração nasce com UMA linha desligada, a coluna nova `nao_avisar` nasce false. Não precisa de autorização de dado.
   - Antes (anotar): `select count(*) from plt_programacoes`; `select to_regclass('public.plt_avisos_entrega_config')` → nulo.
   - Depois: `select situacao, to_char(horario,'HH24:MI') from plt_avisos_entrega_config` → `desligada`, `18:15`; `select jobname, schedule, active from cron.job where jobname like 'plt-aviso-entrega%'` → `plt-aviso-entrega` `15 21 * * *` e `plt-aviso-entrega-encerrar` `55 2 * * *`, ativos (o `-retentar` NÃO existe); `select count(*) from plt_avisos_entrega` → 0; `plt_programacoes` com a mesma contagem e `select count(*) from plt_programacoes where nao_avisar` → 0; `has_function_privilege('authenticated', …, 'execute')` → **true** para `plt_fn_aviso_entrega_config()`, `plt_fn_aviso_entrega_salvar(jsonb)`, `plt_fn_aviso_entrega_clientes(text,integer,integer)`, `plt_fn_rota_sai_as(date,bigint,integer,time)`, `plt_fn_programacao_nao_avisar(bigint,boolean)` e **false** (e `anon` false) para `plt_fn_aviso_entrega_preparar(boolean,boolean)`, `_anotar(bigint,text,jsonb)`, `_fim_rodada()`, `_achar(bigint,text,bigint)`, `_responder(bigint,text,bigint,text)`, `_falha_whatsapp(bigint,text)`, `_para_encerrar()`; `has_table_privilege('authenticated','public.plt_avisos_entrega','select')` → false; a varredura das funções de regra (§6 do [[handoff_2026_12_03_sessao69_chat_correcoes_do_teste|handoff da 69]]) → 0 linhas; `select * from plt_privado.fn_avisos_catalogo() where tipo = 'cliente_aviso_entrega'` → 1 linha. Medir a lista de Já programadas (como logística) ≤ 50 ms.
   - ✅ ligado pela fila em 11/12/2026 ~10:13 (Natal): antes, nenhum disparo em andamento, as quatro funções recriadas iguais às de origem, a configuração não existia, 335 programações; depois, configuração **desligada** às 18:15, os dois relógios (21:15 e 02:55 UTC, ativos; sem o de tentar de novo), 0 avisos, 335 programações e 0 com "não avisar", permissões como esperado, varredura 0 linhas, catálogo 1 linha, Já programadas ~21 ms.
2. **Funções** (depois do banco), mandando junto `_shared/` inteiro (`interleads-puro.ts`, `interleads.ts`, `enviar-modelo.ts`, `aviso-entrega-puro.ts`, `aviso-entrega.ts`) nos mesmos caminhos:
   - `aviso-entrega` (**nova**, conferência de token **desligada**, como está no `config.toml`): `index.ts`, `nucleo.ts`. Ela importa `../webhook-interleads/nucleo.ts`: mandar esse arquivo junto.
   - `webhook-interleads` (conferência **desligada**, como hoje), `interleads` (ligada), `enviar-proximo-disparo` e `disparar-membro-individual` (ligadas).
   - Depois: `OPTIONS` em `aviso-entrega`, `interleads` e `disparar-membro-individual` → 200; `POST` em `aviso-entrega` **sem** X-Segredo e sem token → 401; `POST` em `webhook-interleads` sem `?k=` → 401; o próximo minuto do relógio da `enviar-proximo-disparo` → 200 sem envio. Não mexer nos segredos (nenhum novo).
   - ✅ ligado pela fila em 11/12/2026 ~10:17 (Natal), nesta ordem: `aviso-entrega` (OPTIONS 200; POST sem segredo 401), `interleads` (OPTIONS 200; sem token 401 na porta), `webhook-interleads` (sem `?k=` 401), `enviar-proximo-disparo` (o relógio do minuto seguinte deu 200, nenhum envio), `disparar-membro-individual` (OPTIONS 200; sem token 401). Nenhuma função de envio chamada de verdade; segredos intocados.
3. **Site** (main), depois das funções. Conferência no ar, só olhar: Configurações › Mensagens de entrega mostra **"Desligada"**; Já programadas mostra o "Sai às" das rotas (sem selos, porque está desligada).
   - ✅ ligado pela fila em 11/12/2026 ~10:18 (Natal) e conferido no ar com o usuário de teste (~10:20): entrada sem erro; Mensagens de entrega "Desligada", sem contatos de teste; Já programadas com o "Sai às" e sem selos; no disparo, as opções de nome no sistema e na Interleads (janela fechada sem salvar); console sem erro, chamadas novas 200; nada gravado (0 avisos, 0 fatos, 0 "Sai às", 0 "não avisar"), só o registro de atividade normal da navegação.
4. **Para voltar:** as funções antigas estão nas atualizações de origem (item 0); os relógios saem com `cron.unschedule('plt-aviso-entrega')` e `cron.unschedule('plt-aviso-entrega-encerrar')`.

## 7. Para a sessão de permissões (76): o que entra no catálogo e no filtro do espião

| O quê | Onde | Quem pode hoje |
|---|---|---|
| Tela Configurações › Mensagens de entrega (`/configuracoes/mensagens-entrega`) | menu Configurações | admin |
| Situação, horário, modelo, mensagens, janelas, conversa, contatos de teste (porta `plt_fn_aviso_entrega_config` / `_salvar`) | a tela | admin (conferido no banco) |
| Busca de cliente do teste (`plt_fn_aviso_entrega_clientes`) | caixinha do teste | admin |
| "Enviar teste agora" (função `aviso-entrega`, `testar_agora`) | a tela | admin (conferido na função) |
| Catálogo da Interleads e o nome do contato (`interleads`: `catalogo`, `nome_contato` — novo) | tela e prévia do disparo | Comercial ou admin |
| Botão "Sai às" da rota (`plt_fn_rota_sai_as`) | Já programadas | `fn_pode_ver_expedicao` |
| "Não avisar" / "Avisar o cliente" (`plt_fn_programacao_nao_avisar`) | Já programadas | `fn_pode_ver_expedicao` |
| Selos do aviso, o "Cliente removido…", o aviso de janela antiga (na leitura `plt_fn_programadas`) | Já programadas | `fn_pode_ver_expedicao` |
| Aviso "Cliente removido…" no cartão (`plt_fn_programacao_candidatos`) | Programar | `fn_pode_ver_expedicao` |
| Confirmação ao tirar/reprogramar quem já foi avisado | Já programadas | quem programa |
| Sino tipo `cliente_aviso_entrega` | sino | admin + logística (desligável) |
| Relógios `plt-aviso-entrega`, `plt-aviso-entrega-retentar`, `plt-aviso-entrega-encerrar` e o gatilho do fim por "entregue/cancelado" | banco | máquina — **com o espião: a rodada nunca pode avisar pedido/cliente marcado** (o filtro entra em `fn_aviso_entrega_alvos`) |
| Portas da máquina (`plt_fn_aviso_entrega_preparar/_anotar/_fim_rodada/_achar/_responder/_falha_whatsapp/_para_encerrar`) | funções `aviso-entrega` e `webhook-interleads` | só a chave de serviço |
| **Tabelas novas** para o filtro do espião: `plt_avisos_entrega_config`, `plt_avisos_entrega`, `plt_avisos_entrega_eventos`, `plt_rotas_saida`; coluna nova `plt_programacoes.nao_avisar` | banco | só pelas portas |

## 8. Desempenho

- Mensagens de entrega: **1** leitura ao abrir; o catálogo da Interleads só no clique; a prévia com nome na Interleads = +1 só se o modelo usa esse nome. Já programadas: as mesmas leituras de antes (selos e "Sai às" vêm na leitura da rota); Programar: idem. Nenhum relógio buscando dado, nenhum `postgres_changes` (canal "rotas").
- Ensaio ×100 (20.000 avisos, banco de teste): achar o aviso 2–3 ms; "Já programadas" com selos 13–36 ms (50 linhas); selo e conversa pelo índice.

## 9. O cofre

Demanda, diário, 16 decisões, [[Memoria - Banco e SQL 2#E-425|E-425]], [[Memoria - Tiny n8n e Integracoes 2#A-320|A-320]], [[Banco - Logistica ROTAS e Entregas 3]], esquema e mapas. Verificador: zero erro.

## 10. Ficou pendente

- O teste do dono (§3) — até ele, o formato dos botões dentro da conversa (lista de opções da Interleads) e a ligação "mensagem respondida" são a melhor informação, não fato. O 1º evento real fica gravado bruto.
- Revisões (rodadas 2 e 3): a loja encerra o fluxo; texto depois de botão só registra; botão nosso depois do fim reabre o fluxo (diário).
- Ideias para depois: o aviso de hoje (quem entra na rota no próprio dia); o imprevisto automático; a saída e o "você é o próximo".

### Aguardando decisão do dono

As 16 provisórias; as que mais mudam o dia a dia: a janela padrão (D-592), o texto digitado depois do lembrete (D-596) e a IA voltando no fim do dia seguinte (D-598).
