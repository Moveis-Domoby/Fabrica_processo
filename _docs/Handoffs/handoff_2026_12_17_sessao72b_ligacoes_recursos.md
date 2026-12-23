---
titulo: Handoff — 2026-12-17 — SESSAO-72b · Ligações, o último ajuste da 72 e a junção com o sistema de hoje
tipo: handoff
data: 2026-12-17
tags: [handoff, sessao, sessao-72, sessao-72b, chat, area/chat]
---

# 📋 Handoff — 17/12/2026 — SESSAO-72b · Ligações: o último ajuste da 72 e a junção com o sistema de hoje

Demanda: [[SESSAO-72 - Chat 2.0 - Chamadas Correcoes e Recursos]] (seção "Continuação 72b") · diário: [[SESSAO-72]] (seção 72b) · portão: [[SESSAO-72 - Portao de qualidade]] (seção 72b) · o handoff da 72: [[handoff_2026_12_04_sessao72_chat_chamadas_recursos]] (o que a 72 trouxe; **para ligar, vale ESTE**). Branch `sessao-72-chat-chamadas-recursos`, com a main de 17/12 (a 85 e a 84 publicadas) juntada. **Nada aplicado nem publicado por esta sessão** (o publicador ligou tudo em 18/12/2026 — §4).

## 1. O que foi feito
- **A junção:** os recursos da 72 (chat, reações, mão, rabiscos, pessoas, fixar, atalhos, a gravação mais leve) por cima da 85 (a janela que só toca de verdade, a reprise só do que faltou, câmera e microfone pedidos no clique). Os testes da 85 passam sem mudança.
- **O chat da chamada não come mais letras:** o tempo da chamada é uma peça própria; a conversa não se redesenha com o relógio, quem fala, reação, mão ou rede (40 textos a 4× mais lento: zero perdas).
- **Silenciado continua silenciado:** nem a permissão que chega depois, nem um fone conectado reabrem o microfone; "silenciar todos" alcança quem ainda não tinha permitido; Espaço/atalho com a pergunta aberta mostram "Esperando você permitir o microfone" e soltar deixa no mudo; "Você está no mudo" só para quem tem o microfone; tirado da chamada apaga câmera e microfone e a janela não toca de novo.
- **Mac:** ⌘+D e ⌘+E; a lista do "?" com as teclas do Mac; compartilhar a tela bloqueado pelo Mac mostra o caminho dos Ajustes do Sistema.
- **Banco:** a atualização da 72 com carimbo novo e o corpo de hoje (permissões e modo espião).

## 2. Como testar (o dono, passo a passo)
Antes: o publicador liga a atualização do banco, as duas funções e o site (§4). **Dois aparelhos diferentes**, cada um com a sua conta.
1. No computador, abra um grupo em que você administra e ligue (voz). Atenda no celular.
2. No computador, toque em **Chat** e escreva frases compridas enquanto o celular reage (**Reagir**) e liga/desliga o microfone. Nenhuma letra pode sumir.
3. No celular, peça para a pessoa **não** responder à pergunta do navegador (o microfone mostra "Esperando você permitir"). No computador, **Pessoas → Silenciar todos**. No celular, toque em **Permitir**: o microfone continua desligado.
4. No celular, toque no microfone para falar; no computador, **Silenciar** essa pessoa: o celular vê "… silenciou o seu microfone" e continua no mudo.
5. No computador, **Tirar da chamada**: o celular sai, a câmera e o microfone apagam e a janela "está ligando" não volta, nem se a internet cair e voltar.
6. **No Mac do Guilherme:** ⌘+D (microfone), ⌘+E (câmera), Control+Option+H (mão), **?** (a lista com ⌘ e Option). Toque em **Tela**: se o Mac não deixar, a ligação diz para abrir Ajustes do Sistema → Privacidade e Segurança → Gravação de Tela.
7. Refaça os passos do handoff da 72 (tela compartilhada, rabiscos, fixar, gravação de 3 min) — o que só dá no real (o LiveKit da nuvem, o Drive).

## 3. Critérios (todos com prova no portão)
40 textos sem perda · o teste do relógio × conversa · os testes da 85 intactos · os da 72 na junção · os 4 casos da Frente 3 · silenciado com a permissão pendente · atalhos com Mac simulado (**o Mac de verdade fica para o passo 6**) · quem não administra não modera, sem `chat.gravar` não grava, do espião nada sai · tsc, lint, testes 2×, build (248,8 KB, teto 250), a bateria do banco (1ª toda verde, 3.786 ✔; 2ª e 3ª com 1 ✘ fora desta frente: o tempo de 300 ms da lista "sem programação" da SESSAO-79 no banco de teste, que oscila no limite nesta máquina — 299,8 / 346,9 / 300,1 ms; permissões e espião verdes 2×) · verificador do cofre.

## 4. Para o publicador — a ordem de ligar
**Só depois da 85 como `publicado` (está) e só entre 22h e 5h.** Ordem: **banco → funções → site.**

**Antes (só leitura):**
- `select count(*) from plt_chat_chamadas where situacao in ('tocando','em_andamento')` → **0**
- `select count(*) from plt_chat_gravacoes where situacao = 'gravando'` → **0**
- `select to_regprocedure('public.plt_fn_chat_chamada_moderar(uuid,bigint,text,uuid)'), to_regprocedure('public.plt_fn_chat_gravacao_iniciar_v2(uuid,bigint,text,boolean)')` → as duas **nulas** (ainda não existem)
- a última atualização ligada é a da 84 (`20261217100000`) ou a da 82d (`20261217200000`); esta vem depois das duas.

✅ ligado pela fila em 18/12/2026 04:1x (antes: 0 chamadas vivas, 0 gravações em curso, as duas portas nulas; depois: as duas existem, logado não executa e a chave de serviço sim, varredura de permissão 0 linhas, Tiny intacto) — **1 · Banco:** só `supabase/migrations/20261217210000_plt_chat_chamada_recursos.sql` (`--so`). **Duas funções novas e as permissões delas; nenhum dado gravado, mudado ou apagado** (não há `insert`/`update`/`delete` fora dos corpos das funções — a bateria confere) → não precisa de autorização de dados. Roda duas vezes sem erro.
**Depois do banco (só leitura):** as duas `to_regprocedure` acima **não nulas**; `has_function_privilege('authenticated', '<as duas>', 'execute')` → **false** e `service_role` → **true**; a varredura de permissão (a do portão das permissões) → **0 linhas**; ler `storage.objects` como logado sem erro.

✅ ligado pela fila em 18/12/2026 04:2x — **2 · Funções:** `chat-chamada` e `chat-gravacao` (com a conferência de token de cada uma como está hoje). A `chat-gravacao` passa a chamar a porta nova (`…_v2`); a antiga continua no banco e sai numa limpeza.
✅ ligado pela fila em 18/12/2026 04:3x (merge na main) — **3 · Site:** o merge na main publica.
**Depois, no ar:** entrar com o usuário de teste, abrir a tela de entrada e o chat — sem erro no console. **Não ligar para ninguém.**
**Não tocar:** as três chaves de Configurações → Chat (ligadas), os segredos, o n8n (a conversão da voz para MP4 continua preparada e desligada).

**Juntar com a main:** o código junta sozinho com a main de 17/12 03:21 (`5e4c4e9`); se a 82d entrar antes, conflitam só as notas geradas do cofre (rode `node scripts/cofre/verificar.mjs --gerar`).

## 5. Pendências e decisões para o dono
- ⏳ [[D-649 - Silenciado continua no mudo mesmo com a permissao chegando depois|D-649]] e ⏳ [[D-650 - No Mac os atalhos e a tela compartilhada falam a lingua do Mac|D-650]] (novas) · as provisórias da 72 (D-523…D-527) continuam provisórias.
- O Mac de verdade (atalhos e a tela bloqueada), o LiveKit da nuvem e o Drive só no teste do dono.
- A gravação de 3 minutos não foi refeita na junção: o código da gravação não mudou desde a prova da 72 (rodada 2).
- O silenciar de uma pessoa só fica disponível quando o microfone dela está ligado (como na 72); quem ainda não permitiu é alcançado pelo "Silenciar todos".

- **Débito fora desta frente:** o teto de 300 ms da lista "sem programação" (bloco da SESSAO-79) no banco de teste está no limite nesta máquina e reprova a bateria de vez em quando; vale rever o teto ou a medida numa sessão própria.

## 6. O verificador do cofre
Ver o portão (seção 72b): `node scripts/cofre/verificar.mjs` — zero erro.
