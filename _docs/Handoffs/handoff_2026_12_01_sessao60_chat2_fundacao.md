---
titulo: Handoff — 2026-12-01 · SESSAO-60 Chat 2.0 · fundação (lista e mensagens)
tipo: handoff
data: 2026-12-01
atualizado: 2026-12-01
tags: [handoff, sessao, sessao-60, chat, area/chat]
---

# 📋 Handoff — 01/12/2026 · SESSAO-60: Chat 2.0 · a fundação (lista de conversas e mensagens)

Demanda: [[SESSAO-60 - Chat 2.0 - Fundacao Lista e Mensagens]] · diário: [[SESSAO-60]] · pacote do cofre: [[SESSAO-60 - pacote do cofre]] · benchmark: [[Chat 2.0 - Benchmark de Mercado (01-12-2026)]]. Fila do Escritório, noite do Chat 2.0, branch `sessao-59-chat-base`. **Nada publicado** (ordem do dono para a noite).

## 1. O que o dono pediu

O chat no nível do WhatsApp, pronto e bem validado (guia da noite, 01/12 02:11). Esta frente é a **fundação**: lista de conversas e conversa 2.0, e os encaixes que as frentes de arquivos, emojis e grupos preenchem.

## 2. O que foi feito

- **Lista de conversas:** fixar até 5 no topo (na ordem em que foram fixadas; a 6ª avisa), arquivar (pasta "Arquivadas" no fim; a conversa volta sozinha quando chega mensagem, menos se estiver silenciada), silenciar (8 h, 1 semana, sempre — não soma no contador, menos menção a você), marcar como não lida, filtros (Todas, Não lidas, Menções, Grupos, Canais, Particulares), busca pelo nome, menu por ⋮ / botão direito / segurar o dedo, prévia por tipo ("🎤 Áudio 0:42", "📷 Foto", "📞 Chamada perdida"…), bolinha de online, "digitando…".
- **Conversa:** responder (deslizar para a direita ou menu; tocar na citação leva à original), reagir (6 rápidas), encaminhar para até 5 conversas, favoritar + a tela **Mensagens favoritas**, fixar até 3 mensagens (faixa no topo), dados da mensagem (quem leu e quem falta), ✓ e ✓✓, formatação estilo WhatsApp e links, separador de data ("Hoje", "Ontem", dia da semana), "N mensagens não lidas", botão ↓ com contador, rascunho guardado no aparelho, busca na conversa, "Não enviada — tocar para reenviar" sem duplicar, teclado (Enter, Shift+Enter, ↑ edita a última, Esc).
- **Banco:** 3 atualizações (só em arquivo): o vocabulário novo das mensagens, reações, favoritas, fixadas, preferências da pessoa, portas novas e a abertura do app trazendo a lista nova. O site de hoje continua funcionando com o banco novo (provado).
- Na tela, a conversa em grupo passou a se chamar **grupo** (para não confundir com os canais de avisos).

## 3. Como testar, passo a passo

Antes: subir o banco (as 3 atualizações) e o site juntos (§6). Na vitrine (`npx vite --config vite.vitrine.config.ts --port 5160`, dados de mentira) dá para ver tudo sem o banco.

1. **Chat** → as conversas fixadas no topo com o alfinete. ⋮ numa conversa → **Fixar no topo** em várias: na 6ª aparece "Você já tem 5 conversas fixadas…".
2. ⋮ → **Silenciar** → 8 horas: sino cortado, o número fica cinza e sai do contador do balão.
3. ⋮ → **Arquivar**: some da lista; no fim da lista aparece **Arquivadas (1)**. Mande uma mensagem nessa conversa de outra conta: ela volta.
4. Pílulas **Não lidas**, **Grupos**, **Particulares**; lupa da lista → busque um nome.
5. Abra um grupo: a faixa "N mensagens não lidas" e, embaixo, as novas. ⋮ numa mensagem → 👍: o chip aparece; toque no chip → quem reagiu.
6. ⋮ → **Responder** → escreva `*negrito* _itálico_ https://domoby.com.br` → Enter: a citação, o negrito, o link. Quando a outra pessoa abrir, o ✓ vira ✓✓ azul.
7. ⋮ numa mensagem sua → **Dados da mensagem**: Leram / Ainda não leram.
8. ⋮ → **Fixar na conversa** (grupo: só quem administra): a faixa no topo; toque nela → a conversa rola até a mensagem.
9. ⋮ → **Favoritar** → estrela no balão da lista → **Mensagens favoritas** → **Ir para a mensagem**.
10. ⋮ → **Encaminhar** → escolha 2 conversas → aparece "Encaminhada" nelas.
11. Lupa do cabeçalho da conversa → "chapa" → setas pulam entre os achados.
12. Desligue a internet e envie: "Não enviada — tocar para reenviar"; religue, toque: sai uma mensagem só.
13. Campo vazio + **↑**: edita a sua última mensagem; **Esc** cancela.

| | |
|---|---|
| ![[imagens/sessao60-01-lista-1280.png]] | ![[imagens/sessao60-02-conversa-1280.png]] |
| ![[imagens/sessao60-04-menu-da-mensagem-reacoes-1280.png]] | ![[imagens/sessao60-06-enviada-lida-e-nao-enviada-1280.png]] |
| ![[imagens/sessao60-07-busca-na-conversa-1280.png]] | ![[imagens/sessao60-10-sexta-fixada-recusada-1280.png]] |
| ![[imagens/sessao60-14-conversa-768.png]] | ![[imagens/sessao60-15-dados-da-mensagem-768.png]] |
| ![[imagens/sessao60-11-lista-375.png]] | ![[imagens/sessao60-13-menu-da-mensagem-celular-375.png]] |
| ![[imagens/sessao60-17-favoritas-375.png]] | ![[imagens/sessao60-18-ir-para-a-favorita-375.png]] |
| ![[imagens/sessao60-19-balao-aberto-375.png]] | ![[imagens/sessao60-23-arquivadas-1280.png]] |
| ![[imagens/sessao60-r2-01-nao-enviada-visivel-375.png]] | ![[imagens/sessao60-r2-04-conversa-sem-rede-375.png]] |
| ![[imagens/sessao60-r2-02-segurar-abre-o-menu-375.png]] | ![[imagens/sessao60-r2-03-deslizar-responde-375.png]] |
| ![[imagens/sessao60-r2-12-cinquenta-conversas-fim-768.png]] | |

## 4. Critérios de aceite

- ✅ Abrir o chat = 1 leitura; abrir uma conversa = 1 leitura — contadas no teste de integração (`chat.integracao.test.tsx`).
- ✅ Fixar até 5 na ordem, aviso na 6ª; arquivar, silenciar, não lida e filtros — no banco (bateria) e na tela (vitrine), também no balão.
- ✅ Responder, reagir, encaminhar, favoritar (+ tela), fixar (até 3), dados da mensagem, ✓/✓✓, digitando, online, formatação, links, separadores, rascunho, busca — bateria + testes de tela + prints. ⚠️ prints em 375/768/1280 de **parte** dos estados (lista do diário), não de todos.
- ✅ Envio idempotente: no banco (mesmo id = 1 mensagem; dois ao mesmo tempo = 1) e na tela (reenvio com o mesmo id).
- ✅ Site de hoje com o banco novo: as portas antigas provadas na bateria.
- ✅ Quem não participa não lê nada por nenhuma porta (10 portas + 3 tabelas + preferências + websocket), papel simulado.
- ✅ Encaixes vazios não desenham nada; o "+" das reações só aparece quando a frente de emojis ligar.
- ⏳ Rubrica do crítico: ver o reporte da fila (com as provas e o que faltou).

## 5. Decisões

Todas provisórias, no pacote do cofre §1: páginas 30/15 (P1, revisa D-67), 5 fixadas (P3), 3 mensagens fixadas (P4), reações (P5), só "online agora" (P14), leitura sempre ligada (P15), **"digitando…" só na conversa aberta**, **gestos pessoais fora da trilha** (toca D-40), "grupo" na tela, avisos não arquivam, @todos provisório, encaminhar, busca sem acento, rascunho no aparelho, "ir até" com teto de 300.

## 6. O que está no ar e o que não está — a ordem de ligar (quando o dono mandar)

Nada está no ar. **Banco e site sobem juntos** (E-73). Ordem:

1. **Antes (só leitura):** `select md5(prosrc) from pg_proc where proname = 'plt_fn_abertura'` → tem de dar `926de6a71bed21570d767ed84539996d` (a abertura vigente; se outra frente mexeu nela, refazer a 3ª atualização a partir da nova). `select count(*) from plt_chat_mensagens where tipo not in ('texto','aniversario','mencao')` → 0.
2. **Banco, na ordem:** `20261201100500_plt_chat2_fundacao_esquema.sql` → `20261201101000_plt_chat2_fundacao_portas.sql` → `20261201102000_plt_chat2_fundacao_abertura.sql` (aplicador com `--so`). **Nenhuma grava, muda ou apaga dado existente**: só colunas novas (com padrão), checks (`not valid` + validar), índices, tabelas vazias, funções, permissões e políticas do websocket. O único comando com efeito em dado é `validate constraint` — leitura. ⚠️ A 1ª **refaz o índice (conversa, id) das mensagens com o autor incluído** e cria o índice da busca: as duas coisas travam a escrita de mensagens por alguns segundos (a tabela é pequena; trava de 5 s protege) — **aplicar fora do expediente**. ↪️ revisão r1: a 1ª foi renumerada de `20261201100000` para `20261201100500` (a 100000 é a troca de peças, já no ar); o aplicador grava por versão — conferir que a 100500 aparece como nova antes de aplicar.
3. **Depois (só leitura):** `select count(*) from pg_indexes where indexname = 'plt_chat_mensagens_busca_idx'` → 1; `select proname from pg_proc where proname like 'plt_fn_chat_%_v2'` → 3 (enviar, conversas, mensagens); como uma pessoa de teste: `select jsonb_array_length(plt_fn_abertura(null,false)->'conversas') <= 20`.
4. **Site:** subir a branch (o mesmo momento). Conferir no navegador: abrir o chat → uma leitura `plt_fn_chat_conversas_v2`.
5. **Supabase → Realtime:** nada a ligar (os canais já são privados).

Sem função de servidor, sem segredo, sem n8n nesta frente.

## 7. Desempenho

Pacote inicial (main com a troca de peças) **233,2 → 229,2 KB**; pedaço do chat 20,6 KB, favoritas 1,64 KB. **Lado a lado com hoje** (revisão r1, `supabase/testes/bancada-chat.mjs`, mesmo volume ×100, PGlite, 31 rodadas, duas vezes): lista de hoje com o índice de hoje **32–33 ms** × lista nova (fixadas + 15) **18,5–20,7 ms**; abertura de hoje **33 ms** × abertura nova **21–22 ms** — as novas ficaram mais rápidas (a contagem das não lidas lê só o índice, com o autor incluído; as menções só se contam onde fazem falta). Página de mensagens 4–6 ms. Busca geral: sem tela nesta frente; ~0,17–0,3 s quando o termo está em todas as mensagens — **dívida para a frente que ligar a busca geral**. Nada de relógio buscando dado nem `postgres_changes` (`grep` limpo). Detalhe e planos: [[SESSAO-60]].

## 8. Os contratos para as outras frentes (arquivos 61, emojis 62, grupos 65, junção 66)

**Gravar mensagem:** pela porta `plt_fn_chat_enviar_v2(p_conversa_id, p_tipo, p_texto, p_dados, p_resposta_a, p_cliente_id, p_encaminhada)` (o que a pessoa envia: texto, anexo, audio, figurinha, enquete) ou, no servidor/maquinaria, `plt_privado.fn_chat_inserir(conversa, autor, tipo, texto, dados, resposta_a, cliente_id, encaminhada)` (sistema, chamada). Ninguém faz `insert` direto.

**Validador:** cada frente troca **só** a sua: `plt_privado.fn_chat_validar_anexo(jsonb)` e `_audio` (61), `_figurinha` (62), `_enquete` (65), `_chamada` (63/64) — mesma assinatura `(p_dados jsonb) returns void`, `create or replace` na própria faixa. A despachante `fn_chat_validar_dados` não se edita. `fn_chat_pode_fixar_mensagem` e `fn_chat_pode_mencionar_todos` são da 65.

**`dados` por tipo** (a prévia lê `nome`, `mime`, `duracao_s`, `imagem`, `video`, `situacao`, `acao` — use esses nomes):
- texto: nulo ou `{"mencoes":["<uuid>"],"todos":true}` (a porta limpa quem não participa).
- anexo: `{"caminho":"<conversa>/<autor>/<uuid>.pdf","nome":"relatorio.pdf","mime":"application/pdf","tamanho":182344,"imagem":false,"largura":1600,"altura":900,"miniatura":"…","thumbhash":"…"}`; texto = legenda ('' pode). Encaminhar **copia** os dados (o mesmo caminho): a 61 garante a leitura no destino.
- audio: `{"caminho":"…","mime":"audio/ogg","duracao_s":42,"tamanho":126000,"onda":"<base64>"}`; texto ''.
- figurinha: `{"sha256":"…","animada":false,"pacote_id":12}`; texto ''.
- enquete: texto = a pergunta; `{"opcoes":["Sim","Não"],"multipla":false}`.
- chamada: `{"chamada_id":"…","video":true,"situacao":"perdida|recusada|encerrada","duracao_s":190}`; texto ''.
- sistema: texto = a frase pronta ("Ana adicionou Davi"); `{"acao":"membro_adicionado", …}` (`acao` obrigatória, até 40).

**Desenho:** `src/chat/mensagem/porTipo.ts` — uma linha por tipo (`anexo: { Corpo: lazy(...), formato: 'bolha' }`); `PropsCorpo = { mensagem, minha, souAdmin }`. A prévia de todos os tipos já está em `mensagem/previa.ts`.

**Encaixes do compositor** (`src/chat/compositor/`, contrato em `contrato.ts`): `EncaixeEmoji` + `TEM_SELETOR_DE_REACAO`/`SeletorDeReacao` (62); `EncaixeAnexo` (61); `EncaixeAudio` + `AUDIO_LIGADO` (61, troca o enviar pelo microfone com o texto vazio). Cada um recebe `{ conversaId, desabilitado, textoVazio, inserirTexto, enviar, avisar }`; `enviar` já cuida do id do aparelho, da citação aberta e do "não enviada".

**Websocket:** `plt-chat-c:{conversa}` (só o banco): `mensagem` (a mensagem inteira, com `dados`, `resposta`, `cliente_id`), `mensagem_mudou` (editada/apagada/dados), `reacao` `{mensagem_id, usuario_id, emoji, anterior}`, `fixada` `{mensagem_id, fixada, fixada_por_nome, autor_nome, tipo, texto, previa_dados}`, `lida` `{min_lida}`. `plt-chat-u:{pessoa}`: `mensagem` (+ `tipo`, `previa_dados`, `menciona`), `mensagem_mudou`, `lida`, `conversa_alterada`, `favorita`, `reacao` (para o autor — **a 66 decide se avisa**), `entrou`, `saiu`, `renomeada`, `permissao`. `plt-chat-e:{conversa}` (o navegador escreve): `digitando`, `gravando_audio`, `parou` `{usuario_id, nome}`, no máximo 1 a cada 3 s. `plt-chat-online`: presença.

## 9. Ficou pendente

- **Grupos (65):** "@" com a lista de pessoas no compositor (o banco já aceita as menções), a regra P12 do @todos, P11 (canal obrigatório), as mensagens de erro do banco que ainda dizem "canal".
- **Emojis (62):** o emoji sozinho grande (1 a 3) no desenho do texto.
- **Junção (66):** o aviso de reação para o autor; o contador no título da aba.
- Prints de todos os estados em todos os tamanhos (fiz os principais); o "segurar o dedo" e o "deslizar para responder" foram feitos com o código de gesto mas **não** testados num aparelho de toque de verdade.
- Uma verificação antiga da bateria (SESSAO-33, o fluxo do n8n) falha de madrugada: o lote do Tiny deixa a fábrica de fora nas varreduras da madrugada (a revisão r1 confirmou) — sem relação com o chat.
- Notas da revisão r1 (para as frentes certas): a prévia da lista mostra os asteriscos crus ("*negrito*") — tirar as marcas na prévia (junção); no "digitando" e na presença quem envia diz o próprio id e nome (dá para fingir ser outro no "digitando…"; risco baixo, registrado); a conta do tablet entra na presença (a bolinha pode acender para o tablet — filtrar na junção).

### Aguardando decisão do dono
As provisórias do §5 — principalmente "digitando só na conversa aberta" e "gestos pessoais fora da trilha".

### Próximo passo sugerido
As frentes 61, 62 e 65 nascem desta branch e preenchem os encaixes; a vitrine (`vitrine-s60/`) serve para elas verem o encaixe ligado.
