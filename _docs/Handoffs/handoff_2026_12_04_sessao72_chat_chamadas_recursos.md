---
titulo: Handoff — 2026-12-04 — SESSAO-72 · Chat 2.0, chamadas — correções e recursos dentro da chamada
tipo: handoff
data: 2026-12-04
atualizado: 2026-12-06
tags: [handoff, sessao, sessao-72, chat, area/chat]
---

# 📋 Handoff — 04/12/2026 — SESSAO-72 · Chat 2.0: chamadas — correções do primeiro teste e recursos dentro da chamada

Demanda: [[SESSAO-72 - Chat 2.0 - Chamadas Correcoes e Recursos]] · diário: [[SESSAO-72]] · portão: [[SESSAO-72 - Portao de qualidade]]. Branch `sessao-72-chat-chamadas-recursos` (do topo da `sessao-71-chat-excluir-grupo-e-avisos`, `06169d9`). **Nada aplicado nem publicado por esta sessão.**

## 1. O que o dono pediu
O retorno da voz no fone; quem apresenta ser levado para a própria tela; quem assiste precisar rolar a tela compartilhada; a análise das gravações; e recursos dentro da chamada (chat na própria conversa, reações, rabiscos liberados por quem apresenta, levantar a mão "e coisas assim"). Pelo chat da sala: a voz em WebM, com a troca para MP4 preparada no n8n e desligada.

## 2. O que foi feito
- **Retorno da voz**: provado que a página nunca toca a própria voz (só "remote audio" nos elementos de som, nas duas abas) e que o microfone é pedido com cancelamento de eco. O retorno do teste era o mesmo PC (a outra aba tocava a voz do dono no mesmo fone).
- **Quem apresenta** fica na chamada: o navegador é pedido para não pular para a tela escolhida, a aba da chamada sai da lista, e a própria tela vira o quadradinho "Você está apresentando" (Parar, Ver grande).
- **Quem assiste**: a tela inteira ajustada à área (sem rolar), zoom (Ajustar, −, 100%, +), tela cheia (botão ou dois cliques). Celular deitado com a faixa das pessoas na lateral.
- **Gravação**: liga no clique (o começo não se perde enquanto o Drive abre); sobe durante a gravação (256 kB na voz, 1 MB no vídeo); mono; vídeo ~700 kbit/s; vídeo se alguma câmera estiver ligada (porta nova no banco), aviso se ligar no meio; a voz em WebM (~22 MB por hora; antes ~43).
- **Na chamada**: chat (a conversa de sempre), reações, mão (ordem, abaixar todas, abaixa ao falar), rabiscos que somem em 6 s, pessoas (rede, microfone, câmera, mãos; silenciar, silenciar todos e tirar para quem administra), fixar, Grade × Quem fala, foto ou inicial, atalhos + "?", sons com preferência, "Você está no mudo".

## 3. Como testar, passo a passo (depois de publicado) — com DOIS aparelhos
Use **dois aparelhos diferentes** (ex.: o computador e o celular, ou dois computadores em lugares diferentes), cada um com a sua conta. No mesmo PC a outra aba toca a sua voz no mesmo fone — o "retorno" do teste de 04/12.
1. No computador, abra um grupo e toque na câmera; atenda no celular.
2. No computador, toque em **Tela** e escolha uma janela: você continua na chamada; aparece o quadradinho "Você está apresentando". No celular, a tela aparece inteira, sem rolar; teste **+**, **100%**, **Ajustar** e a tela cheia.
3. No computador, **Ver grande** → **Permitir rabiscos** (pare e apresente de novo: volta ao quadradinho, com os rabiscos fechados). No celular, **Rabiscar** e desenhe: o traço aparece no mesmo lugar nos dois e some em ~6 s.
4. **Reagir** 👏 no celular: sobe na tela do computador com o nome. Teste também o **+** (qualquer emoji, com busca). Passe o mouse num quadro e toque no botão do canto para **fixar** a pessoa. **Mão** no celular: aparece "levantou a mão" e o número na lista de **Pessoas**.
5. No computador (quem administra o grupo): **Pessoas** → silenciar o celular (ele vê o aviso e o microfone desliga); **Abaixar todas as mãos**; **Tirar da chamada** (o celular vê que foi tirado e continua no grupo).
6. **Chat** dentro da chamada: mande uma mensagem; ela aparece no grupo para quem não está na chamada.
7. **Mais → Gravar** numa chamada de voz, fale 3 minutos: o selo mostra "enviado" crescendo. Pare: o arquivo chega ao Drive (WebM) e o e-mail sai.
8. Teclado no computador: Ctrl+D, Ctrl+E, Ctrl+Alt+H, Ctrl+Alt+C, segurar Espaço com o microfone desligado, "?".

## 4. Critérios de aceite
Todos marcados na demanda, com a prova no [[SESSAO-72 - Portao de qualidade|portão]].

## 5. Decisões
[[D-522 - A voz da gravacao em WebM e a troca para MP4 no n8n|D-522]] (do dono) · ⏳ [[D-523 - Gravar video quando alguma camera esta ligada|D-523]] · [[D-524 - Recursos passageiros da chamada pelo canal de dados|D-524]] · [[D-525 - Moderar a chamada so quem administra o grupo|D-525]] · [[D-526 - O chat da chamada e a conversa de sempre|D-526]] · [[D-527 - Mais dois recursos de mercado e as preferencias da chamada|D-527]]

## 6. A ordem de ligar (para o publicador)
1. **Condições do pedido:** a 71 publicada (`estado=publicado` no `.status` dela); antes das 06:00 de Brasília (ou o "pode publicar" do dono); review `APROVADO`; portão verde; `atualizar` + lint, build com o orçamento (teto 240 KB — **pare** se passar), `npm test`, `npm run test:banco` 2×.
   - Ao juntar com a main (a 70 e a 71 já estão lá, conferido em 06/12): o código, as atualizações do banco e a bateria juntam **sozinhos** (junção de teste — ver o portão). Conflitam só **5 notas do cofre**: o mapa do chat (teto de 15 KB: manter as linhas das sessões dos dois lados, com a versão enxuta da lista antiga) e a ordem das sessões (manter todas as linhas); e os três índices gerados (decisões, lições, esquema do banco) — pegar qualquer lado e rodar `node scripts/cofre/verificar.mjs --gerar`.
2. **Banco — só a `20261204100000_plt_chat_chamada_recursos.sql`**, depois da `20261203120000` (71).
   - Antes (leitura): `select to_regprocedure('public.plt_fn_chat_chamada_moderar(uuid,bigint,text,uuid)'), to_regprocedure('public.plt_fn_chat_gravacao_iniciar_v2(uuid,bigint,text,boolean)')` → nulo, nulo.
   - **Dados:** nenhum. Só duas funções novas (e as permissões delas). Nenhuma linha existente é gravada, mudada ou apagada — autorização de dado não é necessária.
   - Depois (leitura): as duas `to_regprocedure` → não nulas; `select has_function_privilege('authenticated','public.plt_fn_chat_chamada_moderar(uuid,bigint,text,uuid)','execute'), has_function_privilege('service_role','public.plt_fn_chat_chamada_moderar(uuid,bigint,text,uuid)','execute')` → `false, true` (o mesmo para a `_v2`); `select count(*) from pg_proc where proname = 'plt_fn_chat_gravacao_iniciar'` → **1** (a antiga continua).
3. **Conferência pós-banco OBRIGATÓRIA** (só leitura): (a) a varredura das funções de regra → **0 linhas** (consulta no handoff da 69, §6, e em `supabase/testes/blocos/sessao-69-permissoes.mjs`); (b) a leitura de `storage.objects` como `authenticated` sem erro. Erro → não suba nada e avise.
4. **Funções do servidor** (depois do banco): `chat-chamada` (moderar) e `chat-gravacao` (chama a porta nova). Sem segredo novo — os do LiveKit e do n8n já estão lá.
5. **Site:** logo depois. A tela de entrada abre sem erro no console.
6. **Não toque** nas três chaves de Configurações → Chat (ligadas), em segredos nem no n8n de produção. O fluxo de conversão para MP4 é **do dono**, quando o servidor do n8n tiver o ffmpeg: conferir `ffmpeg -version` num nó "Execute Command"; importar `_docs/Fabrica n8n/domoby-gravacao-converter-mp4.json`; escolher a credencial do Drive nos 3 nós; no fluxo "Gravação — concluir", reimportar (ganhou o nó **desligado** "Converter para MP4") e ligá-lo apontando para o fluxo de conversão. Sem isso, a voz fica em WebM (toca no Drive, Chrome, Android, VLC).

## 7. Desempenho
Pacote inicial **+12 bytes** comprimidos (o número do portão segue **239,3 KB**); o pedaço da tela da chamada cresce (ver o portão); o chat da chamada e o painel de emojis usam os pedaços que já existiam. Nada de relógio buscando dado: os relógios novos são de tela (reação, rabisco, aviso de mudo). Moderar: 1 ida ao banco + 1–3 à API do LiveKit, só no clique; ×100 ≤ 0,2 ms nas consultas, 1,0 a 1,5 ms a porta inteira.

## 8. O cofre
Demanda, diário, portão, este handoff, 6 decisões, 8 lições (E-398 a E-403, A-302, A-303), bloco do banco, mapa e ordem; índices regerados. O verificador: ver o portão (item 9).

## 9. Ficou pendente
- Ligar a conversão para MP4 (depende do ffmpeg no servidor do n8n) — o dono.
- A foto de cada pessoa no quadradinho só na particular (no grupo, a inicial): a sala não traz a foto; trazer pede mudar a porta de entrar na chamada.
- No tablet do setor o chat da chamada não aparece (o tablet não monta o chat).
- A porta antiga de iniciar a gravação sai numa limpeza futura (depois de a função nova subir).
- O teste de verdade com o LiveKit da nuvem e o Drive de verdade é do dono (o roteiro acima).
