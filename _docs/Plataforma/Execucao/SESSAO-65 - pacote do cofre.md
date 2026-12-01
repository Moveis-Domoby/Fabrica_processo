---
titulo: "SESSAO-65 — pacote do cofre (para a junção colar)"
tipo: execucao
data: 2026-12-01
atualizado: 2026-12-01
tags: [execucao, sessao-65, chat, pacote-do-cofre, area/chat]
---

# 📦 SESSAO-65 — pacote do cofre

> Regra da noite (guia §1.5): nada nas notas compartilhadas; tudo aqui, sem número. A junção (SESSAO-66) numera e cola. Diário: [[SESSAO-65]] · handoff: [[handoff_2026_12_01_sessao65_chat2_grupos_canais]].

## 1. Decisões de produto (⏳ provisórias — o dono valida)

- **D-? · Quem cria grupo: líderes e admins; o admin libera para todos** (P2) em Configurações → Chat. Canal de avisos: só o administrador.
- **D-? · Grupo aberto x privado** (P10): aberto aparece em "Explorar grupos" e qualquer pessoa entra sozinha (vira membro, começa lida); privado só quem administra adiciona.
- **D-? · Só administradores põem, tiram, promovem e rebaixam** — mesmo com "só admins editam" desligado (aí os membros mudam só nome, descrição e foto; as regras continuam de quem administra).
- **D-? · Último admin sai → o membro mais antigo vira admin**; o último admin não se rebaixa; cadastro arquivado que era o único admin passa a vez.
- **D-? · "Apagar o grupo" = arquivar**: ninguém envia mais, o histórico fica, sem desarquivar nesta versão (guardar para sempre). Os Avisos gerais não se arquivam.
- **D-? · Vários canais de avisos; o padrão é o mais antigo (Avisos gerais), sempre obrigatório e da empresa toda** — sem marcar nada nos dados. Os parabéns seguem nele.
- **D-? · Público do canal pelo fato**: pessoa nova entra nos da empresa toda; ganhar setor põe nos daquele setor; perder o setor tira (quem publica ou administra fica). Quem saiu de um opcional por vontade não volta sozinho; do obrigatório volta.
- **D-? · Canal obrigatório** (P11): não sai, não arquiva, silencia até 8 h. **Opcional**: sai e volta pelo "Explorar canais" (que mostra só os opcionais do público da pessoa).
- **D-? · Quem publica no canal**: escritor + quem administra o canal + admin da plataforma. Os outros reagem e não respondem.
- **D-? · Pedir ciência**: só em canal de avisos, por quem publica; uma confirmação por pessoa (registro que não se apaga); quem publicou vê confirmaram/faltam (público = participantes ativos, sem tablet, sem quem publicou) e pode lembrar a cada 10 min (sinal pelo websocket; a conversa acende como não lida; o aviso não se duplica).
- **D-? · @todos** (P12): grupo com até 10 pessoas, qualquer membro; acima, só quem administra; canal, quem publica; particular não tem.
- **D-? · Enquete** (P13): 2–12 opções (até 100), pergunta até 300; voto visível; muda até quem criou encerrar; no canal, só quem publica cria; votar não vai para a trilha (gesto pessoal, como reagir).
- **D-? · Mensagem de sistema sem frase pronta no banco** (ação + alvos com o nome do momento); a frase é da tela.
- **D-? · Na tela "Grupo" e "Canal de avisos"; no banco o código segue `canal`/`avisos`.**

## 2. Memória de aprendizado

- **E-? (Git Shell e Windows)** · `sed -i` no Git Bash comeu a barra invertida de `\.(webp|jpg)` numa regra do banco (E-9 de novo). Correção: regex com barra se edita com a ferramenta de arquivo ou script `node` gravado pelo Write, e se confere com `grep`.
- **E-? (Banco e SQL)** · No PL/pgSQL, `v_lista := v_lista || 'nome'` com `text[]` lê `'nome'` como literal de vetor (`malformed array literal`). Correção: `array_append(v_lista, 'nome')`.
- **E-? (Migrations)** · Mudar a FORMA de uma porta (colunas novas) faz a migration anterior que a cria com `create or replace` falhar ao rodar de novo. Correção: `drop function if exists` antes do create na migration anterior (e regrant).
- **E-? (Testes)** · Recriar uma porta antiga "para passar pela nova" mudou o que outra bateria conta (mensagem de sistema a mais). Correção: porta antiga que outra frente testa fica como está; o site novo usa a nova.
- **A-? (Desempenho)** · "Visto por N" pelo ponteiro: ler os ponteiros UMA vez em ordem e contar com `width_bucket` (busca binária) em vez de varrer as pessoas por mensagem (71 → 50 ms com 3.168 pessoas).
- **A-? (Front)** · Menção no compositor: a menção já escolhida não reabre a lista, e o Enter espera a busca da pausa curta (senão escolhe o resultado antigo e apaga o que foi digitado). Achado só na vitrine com digitação de verdade.

## 3. Esquema do banco (para a nota do domínio Chat)

Bloco novo: colunas de `plt_chat_conversas` (descricao, foto_caminho, so_admins_enviam, so_admins_editam, visibilidade, obrigatorio, publico_setores, arquivada_em) com checks; sai `plt_chat_conversas_avisos_uq`, entram `plt_chat_conversas_avisos_idx` e `plt_chat_conversas_abertas_idx`; tabelas `plt_chat_config`, `plt_chat_votos`, `plt_chat_ciencias`; check `plt_chat_mensagens_enquete_ck`; gatilhos `plt_chat_participantes_obrigatorio`, `plt_usuario_setores_chat_publico`, `plt_usuarios_chat_arquivado`, `plt_chat_ciencias_imutavel`; políticas do armário `plt_chat_grupo_foto_gravar/ler`; as portas listadas no cabeçalho da `20261201131000`. `supabase-fabrica-schema.sql` não muda (só a integração mora lá).

## 4. Lei de desempenho — dívidas

- **Dívida ?** · Página do canal de avisos com ~3.000 pessoas no PGlite ×100: 50,4 ms (no limite). A conta da ciência por mensagem (`count` por aviso) é a parte que sobra; se crescer, guardar a contagem numa projeção por gatilho.
- **Dívida ?** · Mudar o público de um canal percorre todas as pessoas ativas (gesto raro do admin; ~3.000 no ×100).
- **Dívida ?** · "Lembrar quem falta" manda um sinal por pessoa (até o público inteiro).

## 5. Modelo de sistema / Design

Painel "Dados do grupo" (lateral ≥ 640 px, tela inteira no celular e no balão), "Explorar" com abas, menu "+" da lista (novo grupo, explorar, novo canal de avisos), compositor com "Pedir ciência" e o botão da enquete, bolha da enquete com barras, aviso com o botão grande "Li e estou ciente".

## 6. Para outras frentes

- **Arquivos (61) / junção (66):** `EncaixeMidiaDaConversa` (mídia, links e documentos no painel) está vazio; o botão da enquete pode entrar no menu do clipe; a política do balde `plt-chat` desta frente cobre só a pasta `grupo/` — juntar com as do 61.
- **Junção (66):** `plt_fn_chat_mensagens_v2`, `plt_fn_chat_enviar_v2` e `plt_fn_chat_conversas_v2` foram recriadas aqui — juntar com o que 61/62 mudarem (ordem de produção: fundação → frentes → junção). Notificação para `ciencia_lembrete`, menção e voto. Tirar a conta do tablet do público da presença (já fora da ciência e do "visto").

## 7. Rodada 2 (revisão r1) — lições novas

- **E-? (Banco e SQL)** · No PL/pgSQL, `FOUND` reflete o ÚLTIMO comando: um `perform` (até `perform set_config(...)`) entre o `update` e o `if not found` liga o `FOUND` — a função dizia que tirou alguém que já tinha saído, e gravava uma mensagem "removeu" falsa (permanente). Correção: `get diagnostics v_n = row_count` logo depois do `update`.
- **E-? (Testes)** · Verificação que depende de empate de horário: quem cria o grupo e os primeiros membros entram no MESMO `now()`; "o mais antigo" se desfaz pelo id, que muda a cada rodada — a verificação passava ou falhava por sorte. Correção: o cenário fixa a ordem.
- **E-? (Front)** · Consulta do React Query sem rede fica PAUSADA (`fetchStatus = 'paused'`), não com erro: a tela que só olha `isPending` mostra "Carregando…" para sempre. Correção: o texto de espera olha o `fetchStatus`.
- **A-? (Testes)** · Suíte inteira em paralelo numa máquina carregada: espera do findBy de 4 s e `testTimeout` de 15 s no projeto; teste longo de propósito com tempo próprio e o motivo em comentário.

## 8. Rodada 3 (revisão r2) — dívida a mais

- **Dívida ?** · Busca de membros pelo nome num grupo de 3.000 pessoas (×100, PGlite): mediana de 40 a 59 ms entre as rodadas (pior ~61 ms) — acima dos 50 ms de porta de tela. Motivo: o filtro tira o acento do nome de cada pessoa do grupo na hora (`fn_chat_sem_acento(u.nome) like …`), sem índice. Caminho se o uso crescer: guardar o nome sem acento numa coluna gerada de `plt_usuarios` com índice de trigramas (`pg_trgm`, já usado na casa) e buscar por ela; ou limitar a busca a partir de 2 letras. No tamanho real (30 pessoas) a busca é instantânea.
- **E-? (Banco e SQL) — correção da rodada 2** · "Não gerar 'mudou a foto' logo depois de criar" olhando só "a última mensagem é o 'criou'" também apagava a 1ª foto posta dias depois. Correção: só no instante da criação (o "criou" de até 2 minutos). Regra que suprime histórico precisa de limite de tempo.

## 🔢 Números dados pela junção (SESSAO-66)

Na ordem em que aparecem acima:

- [[D-463 - Quem cria grupo lideres e admins o admin libera para todos|D-463]] ← D-? · Quem cria grupo: líderes e admins; o admin libera para todos (P2) em Configurações → Chat. Canal de av…
- [[D-464 - Grupo aberto x privado|D-464]] ← D-? · Grupo aberto x privado (P10): aberto aparece em "Explorar grupos" e qualquer pessoa entra sozinha (vir…
- [[D-465 - So administradores poem, tiram, promovem e rebaixam|D-465]] ← D-? · Só administradores põem, tiram, promovem e rebaixam — mesmo com "só admins editam" desligado (aí os me…
- [[D-466 - Ultimo admin sai o membro mais antigo vira admin|D-466]] ← D-? · Último admin sai → o membro mais antigo vira admin; o último admin não se rebaixa; cadastro arquivado …
- [[D-467 - Apagar o grupo = arquivar|D-467]] ← D-? · "Apagar o grupo" = arquivar: ninguém envia mais, o histórico fica, sem desarquivar nesta versão (guard…
- [[D-468 - Varios canais de avisos o padrao e o mais antigo Avisos gera|D-468]] ← D-? · Vários canais de avisos; o padrão é o mais antigo (Avisos gerais), sempre obrigatório e da empresa tod…
- [[D-469 - Publico do canal pelo fato|D-469]] ← D-? · Público do canal pelo fato: pessoa nova entra nos da empresa toda; ganhar setor põe nos daquele setor;…
- [[D-470 - Canal obrigatorio|D-470]] ← D-? · Canal obrigatório (P11): não sai, não arquiva, silencia até 8 h. Opcional: sai e volta pelo "Explorar …
- [[D-471 - Quem publica no canal|D-471]] ← D-? · Quem publica no canal: escritor + quem administra o canal + admin da plataforma. Os outros reagem e nã…
- [[D-472 - Pedir ciencia|D-472]] ← D-? · Pedir ciência: só em canal de avisos, por quem publica; uma confirmação por pessoa (registro que não s…
- [[D-473 - arroba todos|D-473]] ← D-? · @todos (P12): grupo com até 10 pessoas, qualquer membro; acima, só quem administra; canal, quem public…
- [[D-474 - Enquete|D-474]] ← D-? · Enquete (P13): 2–12 opções (até 100), pergunta até 300; voto visível; muda até quem criou encerrar; no…
- [[D-475 - Mensagem de sistema sem frase pronta no banco|D-475]] ← D-? · Mensagem de sistema sem frase pronta no banco (ação + alvos com o nome do momento); a frase é da tela.…
- [[D-476 - Na tela Grupo e Canal de avisos no banco o codigo segue cana|D-476]] ← D-? · Na tela "Grupo" e "Canal de avisos"; no banco o código segue `canal`/`avisos`.…
- E-366 ← E-? (Git Shell e Windows) · `sed -i` no Git Bash comeu a barra invertida de `\.(webp|jpg)` numa regra do ban…
- E-367 ← E-? (Banco e SQL) · No PL/pgSQL, `v_lista := v_lista || 'nome'` com `text[]` lê `'nome'` como literal de vet…
- E-368 ← E-? (Migrations) · Mudar a FORMA de uma porta (colunas novas) faz a migration anterior que a cria com `creat…
- E-369 ← E-? (Testes) · Recriar uma porta antiga "para passar pela nova" mudou o que outra bateria conta (mensagem de…
- A-288 ← A-? (Desempenho) · "Visto por N" pelo ponteiro: ler os ponteiros UMA vez em ordem e contar com `width_bucket…
- A-289 ← A-? (Front) · Menção no compositor: a menção já escolhida não reabre a lista, e o Enter espera a busca da pa…
- E-370 ← E-? (Banco e SQL) · No PL/pgSQL, `FOUND` reflete o ÚLTIMO comando: um `perform` (até `perform set_config(...…
- E-371 ← E-? (Testes) · Verificação que depende de empate de horário: quem cria o grupo e os primeiros membros entram…
- E-372 ← E-? (Front) · Consulta do React Query sem rede fica PAUSADA (`fetchStatus = 'paused'`), não com erro: a tela…
- A-290 ← A-? (Testes) · Suíte inteira em paralelo numa máquina carregada: espera do findBy de 4 s e `testTimeout` de …
- E-373 ← E-? (Banco e SQL) — correção da rodada 2 · "Não gerar 'mudou a foto' logo depois de criar" olhando só "a últ…
