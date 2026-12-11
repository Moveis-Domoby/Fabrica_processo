---
titulo: "SESSAO-80 — diário de execução"
tipo: execucao
data: 2026-12-11
atualizado: 2026-12-11
tags: [execucao, sessao, area/logistica-rotas, area/comercial]
---

# SESSAO-80 — diário (fila do Escritório, 11/12/2026)

Demanda: [[SESSAO-80 - Mensagem da Vespera com Janela e Confirmacao do Cliente]] · handoff: [[handoff_2026_12_11_sessao80_mensagem_da_vespera]]. Ramo `sessao-80-aviso-da-vespera` (da main `9d474d4`, com a 79). Número 80 livre no cofre. Nada aplicado, nada publicado, nenhuma chamada à Interleads de verdade.

## Task list (espelho das frentes)

- [x] Frente 1 · Configurações › Mensagens de entrega (só admin) — `src/paginas/ConfigMensagensEntrega.tsx`
- [x] Frente 2 · o envio no horário — relógio + `plt_fn_aviso_entrega_preparar` + `_shared/aviso-entrega.ts` (`rodadaDeAvisos`) + função `aviso-entrega`
- [x] Frente 3 · a resposta do cliente — `plt_fn_aviso_entrega_achar/_responder` + `webhook-interleads/nucleo.ts` (`talvezDoAviso`)
- [x] Frente 4 · a rota mostra os avisos — `plt_fn_programadas` (+ aviso, rota_aviso, nao_avisar), `plt_fn_programacao_candidatos` (+ aviso_cliente), `src/rotas/avisoEntrega/AvisosDaRota.tsx`
- [x] Frente 5 · a IA fora do fluxo — etiqueta `agente-off` somada, guardada quem pôs, reposta na resposta, tirada no "Falar com a loja" e no fim do fluxo
- [x] Frente 6 · os dois nomes — `interleads-puro.ts` (fontes `*_interleads`, `resolverNomeInterleads`), `enviar-modelo.ts` (`acharContato`, `mandarModelo`), prévia pela ação `nome_contato` da função `interleads`
- [x] Frente 7 · cofre — demanda, 16 decisões provisórias (D-590…D-605), lições E-425 e A-320, banco (nota nova "Logistica 3" + bloco no Comercial), esquema, mapas, ordem, diário, handoff

## Decisões técnicas

- **Numeração:** a 75 e a 76 (permissões, paradas na fila) já usam D-580…D-582, E-420/421 e A-317. Para não bater na hora de juntar, esta sessão usou **D-590…D-605, E-425, A-320** (sobra folga).
- **Banco = decide e grava; servidor = conversa** ([[Memoria - Tiny n8n e Integracoes 2#A-320|A-320]]). O aviso é projeção dos fatos (`plt_avisos_entrega_eventos` → gatilho `fn_aviso_entrega_projetar`, M-13).
- **Relógio:** um por dia no horário da tela (salvar reagenda pelo nome), o de tentar de novo só nasce no fim da rodada com falha (até 20h) e sai sozinho, e o fim do fluxo às 23h55 + o fato entregue/cancelado chamando (trabalho nasce do fato). O banco chama a função pelo pg_net com o X-Segredo da configuração (o padrão do push do chat).
- **A função `aviso-entrega`** sobe com a conferência de token desligada (`config.toml`): o banco chama sem token; a tela ("Enviar teste agora") manda o token do admin, conferido dentro com as chaves públicas (como `interleads`).
- **A resposta** entra pelo mesmo webhook da 77 (`webhook-interleads`, `avisoEntrega: true` no `index.ts`); o toque num botão do aviso nunca chega ao disparo.
- **Envio comum:** `enviarModelo` virou `enviarModelo` (variáveis do disparo) + `mandarModelo` (o envio comum, nunca duas vezes); `porEtiquetas` devolve as etiquetas de antes. O disparo não muda de comportamento (os 126 testes do disparo verdes; só os rótulos "no sistema").
- **"Ainda sem resposta"** = fluxo aberto por 48 h ([[D-604 - Achar o aviso da resposta e o fluxo aberto por 48 horas|D-604]]): o "Outro assunto" precisa do segundo toque.
- **Telefone do cliente:** o cadastro (`clientes.raw->>'celular'`, senão `fone`), só celular (fixo = "Não avisado: sem celular").

## Arquivos

- Banco: `supabase/migrations/20261211100000_plt_aviso_da_vespera.sql`; bateria `supabase/testes/blocos/sessao-80-aviso-da-vespera.mjs` (+ a linha em `testar-migrations.mjs`); atalho `supabase/testes/so-bloco.mjs` (roda só os blocos pedidos).
- Servidor: `_shared/aviso-entrega-puro.ts` (regras puras e os textos padrão), `_shared/aviso-entrega.ts`, `_shared/enviar-modelo.ts`, `_shared/interleads-puro.ts`, `_shared/interleads.ts` (`name` do contato), `aviso-entrega/{index,nucleo}.ts`, `webhook-interleads/{index,nucleo}.ts`, `interleads/nucleo.ts` (`nome_contato`), `config.toml`.
- Telas: `src/paginas/ConfigMensagensEntrega.tsx`, `src/rotas/avisoEntrega/{api.ts,AvisosDaRota.tsx}`, `AbaJaProgramadas.tsx`, `CartaoPedido.tsx`, `rotas/api.ts`, `App.tsx`, `Layout.tsx`, `navegacao/pedacos.ts`, `auditoria/rotulos.ts`, `notificacoes/api.ts`; disparo: `MensagemAtendimentoModal.tsx`, `CartaoMensagem.tsx`, `DispararModal.tsx`, `ListasDisparoDetalhe.tsx`, `comercial/lib/disparo/{interleads,pedidosDaLista}.ts`.
- Testes: `src/rotas/avisoEntrega/avisoEntrega.test.ts` (31 casos, Interleads e banco falsos); três testes do disparo ajustados aos rótulos novos.
- Vitrine: `vitrine-s80/` + `vite.vitrine80.config.ts` (banco local semeado com uma rota de amanhã; Interleads de mentira).

## Erros e como foram resolvidos

- `v_mudou || 'situacao'` → "malformed array literal" só ao salvar com mudança ([[Memoria - Banco e SQL 2#E-425|E-425]]): `array_append`.
- "Último teste" pegava a rodada errada: dentro da mesma transação os `criado_em` empatam → desempate por `id`.
- Teste da bateria "regras privadas" pegava `fn_aviso_pode_ouvir` (que é de propósito para quem está logado): excluída da conta.
- Lint: `Date.now()` no desenho (prévia sem rota) → `useState(() => …)`; o rótulo da auditoria das ações novas entrou nos grupos do filtro (o teste da auditoria cobra).
- A 79 media 353 ms na lista "sem programação" na 1ª bateria (teto 300, banco de teste, computador carregado) — ver o resultado da bateria final no handoff.

## Comandos

`node supabase/testes/so-bloco.mjs sessao-80-aviso-da-vespera.mjs` · `npm run lint` · `npx tsc -p tsconfig.app.json --noEmit` · `npm test` · `npm run build` · `npm run test:banco` · `npx vite --config vite.vitrine80.config.ts --port 5187`.

## Medidas

- Ensaio ×100 (20.000 avisos, banco de teste): achar o aviso pelo telefone 3,2 ms; "Já programadas" com os selos (50 linhas) 13,5 ms; o selo e a conversa saem por índice.
- Requisições: Configurações › Mensagens de entrega = 1 ao abrir; o catálogo da Interleads só no clique ("Trocar modelo"/"Alterar"); a prévia com nome na Interleads = +1 só quando o modelo usa esse nome. "Já programadas" continua com as mesmas leituras (os selos vêm na leitura da rota). Nenhum relógio buscando dado, nenhum `postgres_changes` (canal "rotas").

## Fecho

- Bateria do banco inteira: **3.239 ✔ / 0 ✘** (a lista "sem programação" da 79 em 212 ms no banco de teste; na 1ª rodada, com o computador carregado, deu 353 ms e falhou o teto de 300 — a 2ª passou). Vitest 186 arquivos / 1.529; lint limpo; build verde.
- Verificador (`--gerar` e depois sem nada): **✅ zero erro** (16 avisos, os de notas antigas + o handoff no teto exato). O mapa de Logística passou do teto com as 16 decisões: as que são da conversa na Interleads (D-590, D-597, D-598, D-601…D-604) ficaram na área Comercial.
- Leitura da demanda: 181,4 KB (meta 150) — a lista de leitura veio do pedido (dois mapas + quatro notas da Interleads + três handoffs).
- Um `cd` escapou ([[Memoria - Git Shell e Windows 2#E-426|E-426]]).

## Rodada 2 (revisão r1, 11/12)

- **"Falar com a loja" encerra o fluxo:** a porta da resposta grava o fato `fim_do_fluxo` (porque: loja) no mesmo gesto; a busca do aviso (`plt_fn_aviso_entrega_achar`) não acha mais esse aviso pela conversa nem pelo telefone — só pela mensagem com botões respondida (um botão nosso tocado de propósito depois). Assim, a primeira mensagem do cliente à loja não religa a etiqueta nem recebe o lembrete.
- **Texto depois de um botão que fechou a conversa só registra:** resposta `so_registro` (não muda o selo — a projeção pula) quando o aviso já tem "confirmou", "não confirmou", "logística" ou "texto depois do lembrete"; o servidor não manda nada nem passa a conversa (só confere a etiqueta da pausa). De quebra, o sino de "respondeu por mensagem" sai uma vez só, não a cada texto.
- Cosmético: a prévia das mensagens do fluxo usa o pedido e o dia da prévia do modelo (print `r2-01-previa-do-fluxo-mesma-data.png`).
- Handoff: o passo 6 do "Como testar" refeito na ordem certa e a nota da ordem numa rota sem ordem salva.
- Provas: 2 casos novos no Vitest e 4 conferências novas no bloco do banco.

## Rodada 3 (revisão r2, 11/12)

- **Botão nosso depois do fim do fluxo reabre o fluxo:** na porta da resposta, se o aviso já tinha fim do fluxo e a resposta é um botão (não texto) e não está atrasada, entra o fato `fluxo_reaberto` (projeção: limpa `fim_fluxo_em` e `agente_off_tirada_em`). O fato `etiqueta_reposta` passou a marcar a etiqueta como da plataforma (`agente_off_posta = true`, `agente_off_tirada_em` limpo). A porta devolve quem é dona da etiqueta agora e o servidor decide o "Falar com a loja" por esse valor (não pelo retrato de antes de reabrir). Resultado: "loja" → "Confirmo" → a etiqueta volta como da plataforma e o fim do fluxo (entregue, cancelado, fim do dia seguinte) tira de novo.
- Handoff: as "ideias para depois" voltaram para "Ficou pendente", ao lado da nota das revisões.
- Provas: 2 casos novos no Vitest e 3 conferências novas no bloco do banco.
