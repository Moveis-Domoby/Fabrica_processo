---
titulo: Handoff — 2026-12-24 — SESSAO-96 o corte no card
tipo: handoff
data: 2026-12-24
atualizado: 2026-12-29
tags: [handoff, sessao, factory, corte, area/kanban-producao, area/tablet-tv, area/produtos]
---

# 📋 Handoff — 24/12/2026 — SESSAO-96: o corte no card

Demanda: [[SESSAO-96 - Corte no Card]] · diário (o detalhe técnico): [[SESSAO-96]] · formato: [[PLT - FACTORY - Formato do Projeto de Corte]] · banco: [[Banco - Cortes do FACTORY]].

## 1. O que o dono pediu
23/12, 23:18: "Pode, manda as etiquetas também, precisamos delas por agora" (o corte no card com a chapa cortada) e "Por enquanto apenas minimarcenaria" (dos trabalhos de fora, só ela, sem virar pedido).

## 2. O que foi feito
- **O sistema recebe os projetos de corte do FACTORY** por uma porta própria, com uma chave só para isso. Guarda no banco o leve (uma linha por chapa) e o desenho das chapas num armário privado. Mesmo arquivo de novo não muda nada; conteúdo novo vira versão nova.
- **Entra** o projeto com o número de um pedido nosso no nome (e já liga sozinho ao pedido: "ligado pelo nome") e o da **Minimarcenaria** (pela pasta dela no FACTORY ou pelo nome). O resto fica numa lista **"Fora do sistema"**, só com o código e o nome. O "JP" aparece lá com "parece ser da Minimarcenaria — confirme".
- **No card da SECC e da CNC**: "CNC: 2 de 4 chapas · 58 min previstos" (na mesma leitura do quadro, sem requisição nova). Sem projeto, nada aparece. Tudo cortado: "todas as chapas cortadas" — o card **não** anda sozinho.
- **Na janela do card**: o bloco **"Corte"** (só carrega no clique) com as chapas por máquina e material, o tempo previsto, quem cortou e "+1 móvel de fora do pedido" quando há.
- **A tela "Chapas"** (botão no quadro e no tablet da SECC e da CNC): os projetos com chapa a cortar (os nossos e os da Minimarcenaria, com selo), a ocupação da máquina, o desenho de cada chapa (as peças no lugar, nome e medida, a peça virada tracejada com "B", a sobra hachurada) e o botão grande **"Chapa cortada"**. No tablet, pede o PIN da pessoa e grava nome e hora; **"Desfazer"** é um fato novo. As outras telas abertas se atualizam na hora. Plano que mudou depois de cortar: as marcas ficam na versão delas e a tela avisa "o plano mudou depois de N chapas cortadas" até alguém tocar em "Conferi o que falta".
- **Quem libera no PCP** (e os admins) liga e desliga pedido, diz qual móvel do projeto é qual card (aí o card mostra só as chapas dele) e aceita o que está fora.
- **O fluxo do n8n** (arquivo para importar) e **o roteiro do PC** (primeira carga e reserva), os dois só leem a pasta do Drive.
- **Não feito:** a etiqueta do corte (**96b**: a sessão das etiquetas ainda não estava na main) e a sugestão automática de qual móvel é qual card (depende da sessão dos modelos que puxa do FACTORY).

## 3. Como testar, passo a passo
*Antes: o publicador liga o banco, a função da porta e o site, e roda a carga (seção 6).*
1. Entre como admin, abra **Fábrica › Produção › CNC**. O card do 14218 mostra "CNC: 0 de 1 chapa · 14 min previstos"; os do 14214, "0 de 4 chapas · 58 min previstos". Na **SECC**, os mesmos cards mostram a linha da seccionadora.
2. Toque no card do 14214 → na janela, **Corte › Ver as chapas do FACTORY**: as 4 chapas da CNC e a 1 da seccionadora, "ligado pelo nome", "+ 1 móvel de fora do pedido" (o nicho).
3. No quadro da CNC, toque em **Chapas**: aparece "Na CNC: N chapas a cortar · X previstos (da Minimarcenaria: …)", o 14214, o 14218 e os da Minimarcenaria com o selo roxo.
4. Abra o **14214 › Chapa 3**: confira o desenho com o do FACTORY (posição, giro, as peças viradas com "B"). Toque **Chapa cortada** → "Cortada por <você> às HH:MM". Em outra aba (ou no tablet da CNC) a contagem passa para "1 de 4" sozinha. Toque **Desfazer** → volta a "0 de 4" nas duas.
5. No **tablet da CNC**: Chapas → uma chapa → Chapa cortada → digite o PIN → sai com o nome da pessoa. Desfaça.
6. Como admin, na tela Chapas, aba **Fora do sistema**: o 0058 "JP" com "parece ser da Minimarcenaria — confirme" e o 0061 (Bruno). Não precisa aceitar nada para testar.
7. Prints da vitrine: `Handoffs/imagens/sessao96/` (01 a 11).

## 4. Critérios de aceite
- ✅ 14218 e 14214 entram pela porta no ensaio; chapas e peças batem com o LEIA.md (2/11 e 5/56; 14 e 58 min); de novo, nada muda (bateria do banco + testes).
- ✅ Projeto fora da regra guarda só código e nome (nenhuma versão, chapa ou arquivo).
- ✅ Chave sem o escopo: 403; sem chave: 401 (função, `escopo.ts` + testes); arquivo cortado/não JSON/outro formato: 422 com o motivo; enorme: 413.
- ✅ O card mostra "x de y chapas" na SECC e na CNC, vindo na mesma leitura do quadro (`plt_fn_quadro_setor` → `fn_quadro_cards`).
- ✅ A tela "Chapas" no tablet (1024×768 e 390×844 na vitrine), botão de 64 px, desenho legível; marcar, desfazer e ver na outra tela na hora.
- ✅ Marca com nome e hora; desfazer não apaga (fato novo); versão nova não herda marca.
- ⏳ O desenho confere com o do FACTORY em 3 chapas: a conta do lugar bate com a que o próprio FACTORY grava em **1.381 de 1.381 peças**; a comparação **visual** com a tela do FACTORY fica com o dono/Parizot (passo 4) — não abro o FACTORY.
- ✅ O fluxo do n8n passa no teste do arquivo (ligações, só GET no Drive, nada de segredo, sem guardar execução).
- ✅ Nada mudou em `G:\Meu Drive\FACTORY` (lista com hora completa antes e depois: igual).
- ✅ Permissão nova no catálogo, modo espião, `tsc`, lint, testes, build, bateria do banco (seção 7). JS inicial: 208,7 KB (igual).

## 5. Decisões
Do dono (vigentes): [[D-800 - O corte do FACTORY aparece no card e a chapa cortada se marca no sistema|D-800]] · [[D-801 - Dos trabalhos de fora so a Minimarcenaria entra como ocupacao da maquina|D-801]].
Provisórias ⏳ (levar ao dono): [[D-802 - O projeto liga sozinho ao pedido pelo numero no nome|D-802]] liga sozinho pelo número · [[D-803 - Os projetos JP esperam alguem confirmar que sao da Minimarcenaria|D-803]] JP espera confirmação · [[D-804 - Marcar a ultima chapa nao move o card|D-804]] a última chapa não move o card · [[D-805 - A Minimarcenaria aparece so na tela Chapas e na ocupacao da maquina|D-805]] Minimarcenaria só na tela Chapas · [[D-806 - O n8n leva o projeto com a pasta compartilhada como leitor|D-806]] o n8n leva, pasta como leitor · [[D-807 - Quem marca a chapa e quem liga projeto e pedido|D-807]] quem marca e quem liga · [[D-808 - O escopo cortes na chave da API fechado nos dois sentidos|D-808]] o escopo da chave · [[D-809 - Seis tabelas novas para os cortes o leve no banco o pesado no armario|D-809]] seis tabelas · [[D-810 - Versao nova nunca herda marca e Conferi o que falta tira o aviso|D-810]] versão nova e "Conferi" · [[D-811 - Qual movel e qual card e escolha a mao por enquanto|D-811]] móvel × card à mão · [[D-812 - A etiqueta do corte fica para a 96b|D-812]] etiqueta para a 96b.

## 6. O que está no ar e o que não está — a ordem de ligar (para o publicador)
**Nada está no ar.** Tudo no ramo `sessao-96-corte-no-card`. **Só entre 22h e 5h.** Antes: trazer a main mais nova e rodar o portão de novo.

> **Continuação de 29/12 (mais-1):** o ramo já traz a **93** e a **94** juntas. Elas **têm que estar no ar antes** (a 96 recria a lista do modo espião a partir da da 93 e gera o catálogo por cima do da 94). Os carimbos mudaram: **`20261224160000_plt_96_catalogo.sql`** e **`20261224170000_plt_96_cortes.sql`** (eram 100000/110000). **Antes de aplicar, compare com o banco vivo:** `select tabela from plt_privado.fn_espiao_tabelas()` e `select codigo from plt_privado.fn_catalogo()` — tudo o que estiver vivo tem que estar nos dois arquivos (as peças `plt_modelo_pecas` na lista; `producao.card.imprimir_etiquetas` no catálogo). Faltou algo vivo: **pare**. Retrato antes de quem tem o quê: `select id, permissoes_efetivas from plt_usuarios` (guarde). **Depois:** ninguém perdeu permissão; só quem é administrador ganhou `producao.chapas.ligar` (conte quantos ganharam; o dono contou 8). Os dois arquivos da 96 se aplicam **depois** dos três da 94.

**Dados que já existem:** o catálogo refaz a conta pronta das permissões de quem tem cargo — **autorizado pelo dono em 28/12/2026, 21:32: "Sim, pode seguir"** (refazer a conta pronta das permissões das pessoas, para os administradores ganharem a permissão de ligar projeto de corte a pedido). Fora isso, nada muda. A atualização dos cortes é só estrutura (tabelas novas, funções, a regra do escopo ampliada e validada, o armário novo com a regra). A carga grava linhas **novas** nas tabelas novas — autorizada pelo dono em 23/12, 23:18 ("Pode"). Cards, pedidos e chaves ficam como estão; **não crie chave**.

1. **Banco** — `npm run banco:aplicar -- --so 20261224160000_plt_96_catalogo.sql` e depois `--so 20261224170000_plt_96_cortes.sql` (nessa ordem, depois dos da 94).
   - Antes (leitura): `select count(*) from pg_tables where tablename like 'plt_corte_%'` → 0; `select pg_get_constraintdef(oid) from pg_constraint where conname = 'plt_chaves_api_escopo_ck'` → sem `cortes`; `select escopo, count(*) from plt_chaves_api group by 1` (anote).
   - Depois: as 6 tabelas existem e estão vazias; a regra tem `cortes`; a contagem das chaves é a mesma; `select id from storage.buckets where id = 'plt-cortes'` → 1; `select count(*) from plt_privado.fn_catalogo() where codigo = 'producao.chapas.ligar'` → 1; `select has_function_privilege('authenticated', 'plt_privado.fn_corte_pode_ler(text)', 'execute')` → true; o quadro de um setor ainda abre (`select jsonb_typeof(plt_fn_quadro_setor(<id da CNC>, 10))` como alguém logado, ou abrir a tela).
2. **Função `api`** — publicar `supabase/functions/api` (leva `_shared/projeto-factory.ts` junto). Depois: `POST /api/cortes` sem chave → 401; com uma chave de escrita → 403 "Esta chave não é de cortes".
3. **Site** — subir o ramo na main. Conferência sem login: abre na tela de entrar, sem erro no console.
4. **Carga** (autorizada) — primeiro `node scripts/factory/cortes/enviar-projetos.mjs --seco --so-dentro` (esperado em 29/12: **8 projetos** — 0019, 0038 e 0054 da Minimarcenaria; 0068 (14214), 0069 (14218), 0071 (14025), 0074 (14231 e 14242) e 0081 (14248) de pedido, o banco confere cada número — com as chapas e peças por projeto; o `--seco` sem `--so-dentro` lista também as 9 pastas sem o arquivo do projeto, entre elas a 0055 da Minimarcenaria, que ainda não tem arquivo). Se o dono já criou a chave de cortes: `DOMOBY_API_URL=… DOMOBY_CHAVE_CORTES=… node … --so-dentro`. **Sem a chave:** pelo caminho seguro da 88 e da 89 — `SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/factory/cortes/enviar-projetos.mjs --so-dentro --direto` (do ambiente, nunca escrito em arquivo), e diga no reporte.
   - Depois: `select plt_fn_cortes_conferencia()` (chave de serviço) → os projetos com as mesmas chapas e peças do `--seco`, `marcadas = 0`, o 0068 ligado ao 14214, o 0069 ao 14218, o 0071 ao 14025, o 0074 ao 14231 **e** ao 14242, o 0081 ao 14248 (se os pedidos existem).
5. **n8n: fica com o dono** (não importar nem ativar). O passo a passo: (a) no Drive da conta do dono, compartilhar a pasta **FACTORY** com a conta da empresa **como leitor**; (b) criar a chave em Configurações › Integrações, escopo "Só projetos de corte (FACTORY)"; (c) importar `_docs/Fabrica n8n/domoby-factory-cortes.json`; (d) em "Configuração (preencha)", colar o id da pasta **Projetos** (o fim do endereço dela no Drive); (e) escolher a credencial do Google Drive da empresa nos 4 nós do Drive e criar a credencial de cabeçalho `X-Chave-API` com a chave no nó "Mandar para a porta"; (f) ativar. Ele usa a variável `SUPABASE_FABRICA_URL` que o n8n já tem.

**O que ligar para o dono conferir logado:** o card do 14218 com as chapas; a tela "Chapas" no tablet da CNC; marcar e desfazer uma chapa.

## 7. Desempenho
- Requisições: o quadro continua com 1 (o corte vem dentro); a tela "Chapas" = 1 para a lista (+1 por "Ver mais"), 1 no clique do projeto, 1 arquivo no clique da chapa (guardado); o bloco da janela = 1 no clique. Ao vivo pelo canal do setor; nada de relógio.
- Ensaio ×100 (900 projetos, 5.400 chapas): lista da CNC p50 41 ms (p95 70); detalhe 6,6 ms; página do quadro com 10 cards com corte 7,5 ms; fora 4,9 ms; sem varredura sequencial.
- Pacote: JS inicial **208,7 KB** (a 90 deixou 208,6); a tela "Chapas" é pedaço próprio.
- Dívida: nenhuma nova.

## 8. O cofre
Notas novas: a demanda, este handoff, o diário, [[PLT - FACTORY - Formato do Projeto de Corte]], [[Banco - Cortes do FACTORY]], D-800…D-812; lições E-510 (o `cd` de novo) e A-410 (a conta do lugar conferida em todas as peças); os mapas de Kanban, Tablet, Produtos e n8n; a Ordem; a nota da API. Verificador: ver o reporte da fila (rodado no fim, zero erro).

## 9. Ficou pendente
- **96b — a etiqueta do corte** (rodapé completo, código de barras da furadeira, por chapa e pelo projeto; QR só com modelo 3D) — depois da sessão das etiquetas.
- A sugestão automática de qual móvel é qual card (comparar as peças com o modelo ligado ao produto) — depois da sessão dos modelos que puxa do FACTORY.
- O projeto aceito da lista "Fora do sistema" só entra no próximo envio (o FACTORY salvando, o n8n ou a carga pelo PC).
- A conferência visual do desenho com a tela do FACTORY (passo 4).

### Aguardando decisão do dono
As 11 provisórias da seção 5 — principalmente: ligar sozinho pelo número do nome; quem pode ligar; o JP por confirmação.

### Próximo passo sugerido
Ligar o n8n (seção 6, passo 5) e conferir no galpão; depois a 96b.

## 10. Continuação de 29/12 (mais-1): a 96 junto com a 93 e a 94
- **Juntou** a main nova (a 98), a 93 (os móveis puxados do FACTORY) e a 94 (as etiquetas, no estado aprovado). A 96 sobe **depois** das duas, com os carimbos novos (seção 6).
- **A lista do modo espião** tem a tabela das peças (93) e as seis do corte; **o catálogo** tem a permissão de imprimir etiquetas (94) e a de ligar projeto de corte (96). Uma prova nova na bateria acusa qualquer tabela que suma da lista ou permissão que suma do catálogo, depois de cada atualização.
- **Pasta do Drive de 29/12** (21 pastas, 12 com o arquivo do projeto): datas no nome nunca viram pedido; o 0074 liga nos dois pedidos; o 0071 entra pelo 14025; os do Bruno sem número e os JP ficam fora; a **0055** é Minimarcenaria pelo nome, mas **ainda não tem o arquivo do projeto** na pasta (só a saída da seccionadora) — entra quando o FACTORY salvar o projeto lá.
- **Testes:** bateria do banco inteira verde (migrations duas vezes, permissões 207 conferências e 7.017 chamadas da matriz, espião 109, escrita 38); `npm test` 2.039 verdes (os 2 que caíram por tempo com a máquina cheia passam sozinhos: a janela do card e o chat); lint e build verdes; JS inicial **208,5 KB**.
- **Na vitrine, com a frente juntada:** o quadro da SECC com "Etiquetas" e "Chapas" lado a lado; "Etiquetas das peças" (16 etiquetas); "Ver as peças" do modelo (15 peças); os cards da CNC com as chapas e a tela "Chapas" — prints `mais1-10` a `mais1-14` em `Handoffs/imagens/sessao96/`.
