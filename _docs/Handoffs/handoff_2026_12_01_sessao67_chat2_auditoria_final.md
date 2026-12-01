---
titulo: Handoff — 2026-12-01 · SESSAO-67 Chat 2.0 · auditoria final
tipo: handoff
data: 2026-12-01
atualizado: 2026-12-01
tags: [handoff, sessao, sessao-67, chat, area/chat]
---

# 📋 Handoff — 01/12/2026 · Chat 2.0 · auditoria final (o crítico de tudo)

Demanda: [[SESSAO-67 - Chat 2.0 - Auditoria Final]] · a lista de achados: [[SESSAO-67 - Auditoria do Chat 2.0]] · diário: [[SESSAO-67]]. Branch `sessao-67-chat-auditoria-final` (nasce da junção e a contém). **Nada publicado.** O "Como testar" e o "Para ligar" do chat inteiro continuam no handoff consolidado [[handoff_2026_12_01_sessao66_chat2_juncao_notificacoes]] — atualizado com a seção 8 (o que a auditoria mudou e o que ficou).

## 1. O que o dono pediu

*"Os críticos criticando TUDO sem exceção, para que nenhuma ponta solta exista, seja peso desnecessário no sistema e no banco, seja layout feio e mal otimizado e coisas do tipo."* Um segundo olhar, de fora, sobre o Chat 2.0 inteiro, consertando o que achar.

## 2. O que foi feito

**PRONTO PARA VALIDAR.** Auditoria do conjunto (banco com ataques de verdade num banco local, rede e websocket contados, telas em 375/768/1280, acessibilidade, funções do servidor): **3 críticos, 20 importantes, 36 detalhes**. Os 3 críticos e 17 dos 20 importantes foram corrigidos e provados de novo; os outros 3 importantes estão justificados (§9).

Os três críticos:
- **Gravação:** quem estava numa chamada conseguia fazer o sistema **compartilhar qualquer arquivo do Google Drive da empresa** com um e-mail de fora. Agora o envio fica preso à gravação daquela chamada.
- **Foto dos grupos:** a limpeza da madrugada **apagaria a foto de todo grupo** no dia seguinte. Agora a foto atual nunca é apagada.
- **Conversa arquivada e silenciada:** **tocava o som e o aviso** a cada mensagem (e relia a lista inteira). Agora fica quieta, como deve.

Também: busca 13× mais rápida no pior caso; chamada não fura "grupo arquivado"/"só administradores"; mensagem apagada não pode mais ser lida por fora; nenhum erro técnico ou em inglês na tela; o nome do grupo cabe no cabeçalho do celular; Enter quebra linha no celular; leitor de tela, foco, teclado e "reduzir movimento"; toques de 44 px; arquivos perigosos com nome disfarçado barrados; o websocket do mês cabe no plano gratuito.

## 3. Como testar, passo a passo

Antes: ligar o chat como no handoff consolidado (§3), **mais a 12ª atualização do banco** (`20261201170000`, só permissão — §6). Depois do roteiro do consolidado, estes, com mais uma pessoa (B):
1. **Silêncio de verdade:** B arquiva uma conversa e a silencia "Sempre". Você manda 3 mensagens. Em B: nenhum som, nenhum aviso; a conversa continua em "Arquivadas".
2. **Foto do grupo:** troque a foto de um grupo hoje; amanhã ela continua lá.
3. **Chamada:** num grupo "só administradores enviam", B (que não é administradora) não vê os botões de ligar; você liga e B vê "Entrar na chamada" e entra.
4. **Celular:** abra um grupo de nome comprido — o nome aparece melhor; a lupa está no "⋮" → "Buscar nesta conversa". No campo de mensagem, Enter quebra a linha; o botão envia.
5. **Busca:** na lupa da lista, busque "guarda-roupa" — volta na hora.
6. **Arquivo:** tente anexar um arquivo chamado `teste.bat.` (com o ponto no fim): o chat recusa.
7. **Gravação** (com a gravação ligada): grave 30 s e pare — o e-mail chega com o link do arquivo certo, como antes.

Prints (vitrine, dados de mentira): `telas/domoby/sessao-67-chat-auditoria-final/` — `a01…a09` (antes: 375, 768, 1280, balão, seletor de emoji, dados do grupo), `d01` (depois, 375) e `d02` (depois, balão).

## 4. Critérios de aceite

- ✅ Nota de auditoria completa, com prova em cada achado — [[SESSAO-67 - Auditoria do Chat 2.0]].
- ✅ Críticos e importantes corrigidos ou justificados (AUD-07, AUD-10 e AUD-23 justificados em §9); detalhes baratos corrigidos.
- ✅ lint 0, build ok, testes verdes e bateria do banco duas vezes verde (números no §7 e no reporte da fila).
- ✅ Tabela final de números aqui (§7), no reporte e no consolidado (§8).
- ✅ Handoff consolidado atualizado (§8 dele).
- ✅ Rubrica do crítico inteira com prova (a nota de auditoria, §1–§5).

## 5. Decisões provisórias (o dono confirma ou troca)

- [[D-486 - Comecar chamada em grupo segue a regra de escrever|D-486]] — começar chamada em grupo segue a regra de escrever; entrar na que existe continua livre.
- [[D-487 - A leitura direta das mensagens e conversas sai da API|D-487]] — ⚠️ **permissão**: a leitura direta das mensagens e conversas sai (tudo pelas portas). Volta com uma linha.
- [[D-488 - No celular e no tablet o Enter quebra a linha|D-488]] — no toque, Enter quebra a linha; envia pelo botão.
- [[D-489 - Online agora e digitando mais economicos|D-489]] — "online" some 5 min depois de esconder a aba; "digitando" a cada 5 s.

## 6. O que está no ar e o que não está

Nada no ar. Banco: as correções foram feitas **nas próprias atualizações das frentes** (nenhuma aplicada) + **uma nova**, a 12ª, `20261201170000_plt_chat2_auditoria.sql` — só tira a permissão de leitura direta (não grava, não muda, não apaga dado). Ordem de ligar: a do consolidado (1–11) e **por último a 12ª**. Conferência antes: `select has_table_privilege('authenticated','public.plt_chat_mensagens','select')` → true; depois → false (o mesmo para `plt_chat_conversas`). Funções: `chat-gravacao`, `chat-push`, `chat-chamada` e `chat-limpar-orfaos` mudaram — publicar as versões desta branch. O fluxo do n8n da gravação **não muda**. ⚠️ Nunca reaplicar sozinha uma das 11 do meio depois de todas aplicadas (ver o banco: [[Banco - Chat 2.0]]).

## 7. Desempenho

- **Pacote inicial:** main 233,2 KB → junção 237,1 KB → **auditoria 238,6 KB** (teto 250; +1,5 KB das correções do provedor do chat). Pedaços: conversa 30,9 kB · emoji 11,7 kB · figurinhas 7,8/4,5/5,9 kB · gravador 2,2+4,5 kB · visualizador 3,0 kB · dados do grupo 7,3 kB · chamada 154 kB (só ao ligar) · gravação 4,8 kB · mensagem de chamada 1,3 kB.
- **Portas (×100, mediana):** abertura 30,6 ms · lista 27,9 ms · mensagens 6,1 ms · enviar 5,6 ms · lida 1,4 ms · reagir 2,1 ms · **busca geral 2.596 → 204 ms (pior caso)**, palavra rara 1,7 ms · mídia 1,0 ms · favoritas 5,1 ms · figurinhas 1,5 ms.
- **Requisições:** abrir o app 1 · abrir o chat 0 · abrir uma conversa 1 (+1 de links só com mídia) · reagir 1 · dados do grupo 1 · ligar 1.
- **Realtime:** ≈ 2,7 → ≈ 1,6 milhão de mensagens/mês (plano: 2 milhões). Canais por pessoa: 2 fixos, 4 com uma conversa aberta.
- **Banco em 1 ano:** ~165 MB no uso realista (40 mensagens/pessoa/dia); ~800 MB no pesado (200/dia) — o banco já está em 232 de 500 MB (§9).
- **Memória (vitrine):** 60 aberturas de conversa + seletor de emoji: +4 MB sem coleta de lixo, número de elementos da página igual (433 → 428).
- Dívidas novas registradas em [[PLT - Lei de Desempenho - Dividas e Andamento 4]] (busca no pior caso, mensagem duplicada no websocket, índices sem `concurrently`, 4 idas para mandar foto).

## 8. O cofre

Notas novas: a demanda, o diário, a nota de auditoria, este handoff, D-486 a D-489. Tocadas: [[Memoria - Chat 2.0 (noite de 01-12-2026)]] (E-382 a E-385, A-294), [[Banco - Chat 2.0]] (bloco da SESSAO-67), [[PLT - Lei de Desempenho - Dividas e Andamento 4]], o handoff consolidado (§8), [[MOC - Meu Painel Chat e Automacoes]], [[000 - ORDEM DAS SESSOES]]. Verificador: ver o reporte da fila (resumo colado lá ao fim).

## 9. Ficou pendente

- **Quem sai do grupo continua na chamada em curso** (até o fim dela): tirar da sala exige a API de administração do serviço de chamadas, com a conta de verdade — fica para a validação com o dono.
- **Reaplicar sozinha uma atualização do meio** desliga tipos de mensagem: escrito como regra (as 12 sobem uma vez, na ordem).
- Detalhes ⏸️ com o porquê na nota de auditoria (§3): conferir o conteúdo do arquivo no servidor, "Tentar de novo" nas listas que deram erro, painel "Dados do grupo" aberto que não atualiza sozinho, botão "↓" que pode cobrir a última mensagem (como no WhatsApp), o aviso do serviço de chamadas sem prazo.

### Aguardando decisão do dono

- **Tamanho do banco:** no uso pesado o chat enche o plano gratuito em ~5 meses. Saídas: manter as mensagens só por N meses (hoje a regra é "para sempre"), ou o plano pago (US$ 25/mês).
- Reagir, votar e "Li e estou ciente" continuam valendo em **grupo arquivado** — pode ou não?
- As 4 provisórias acima (a D-487 é permissão no banco).

### Próximo passo sugerido

Validar com o dono pelo roteiro do consolidado + o §3 daqui; depois ligar na ordem (1–12), com as funções e o site no mesmo momento. Sugestão de recurso (não feito): **avisar quem escreveu quando alguém reage** à mensagem dele (o WhatsApp avisa).
