---
titulo: "Banco — Chat 2.0 (noite de 01/12/2026)"
tipo: esquema-dominio
dominio: chat
atualizado: 2026-12-01
tags: [supabase, banco-de-dados, esquema, dominio/chat, chat-2]
---

# 🧬 Banco - Chat 2.0

> Continuação de [[Banco - Chat Tarefas Automacoes e Configuracoes]] para o Chat 2.0 (a nota de lá estava perto do teto de tamanho). **Os nomes de tabela, coluna e função saem daqui.** ⏳ **Nada disto está no ar**: as 11 atualizações do banco (fundação → arquivos → emojis → grupos → chamadas → gravação → junção) esperam o dono validar — a ordem de ligar está no [[handoff_2026_12_01_sessao66_chat2_juncao_notificacoes|handoff da junção]].

## Ordem das atualizações (a que vale é a ÚLTIMA que recria cada porta)

| Ordem | Arquivo | Frente |
|---|---|---|
| 1 | `20261201100500_plt_chat2_fundacao_esquema.sql` | fundação (60) |
| 2 | `20261201101000_plt_chat2_fundacao_portas.sql` | fundação (60) |
| 3 | `20261201102000_plt_chat2_fundacao_abertura.sql` | fundação (60) |
| 4 | `20261201110000_plt_chat2_arquivos_e_audio.sql` | arquivos (61) |
| 5 | `20261201120000_plt_chat2_figurinhas.sql` | emojis e figurinhas (62) |
| 6 | `20261201130000_plt_chat2_grupos_esquema.sql` | grupos (65) |
| 7 | `20261201131000_plt_chat2_grupos_portas.sql` | grupos (65) |
| 8 | `20261201139000_plt_chat2_grupos_dados_existentes.sql` | grupos (65) — ⚠️ **ajuste de dados**: só com o OK do dono |
| 9 | `20261201140000_plt_chat_chamadas.sql` | chamadas (63) |
| 10 | `20261201150000_plt_chat_gravacao.sql` | gravação (64) |
| 11 | `20261201160000_plt_chat2_juncao_notificacoes.sql` | junção (66) |

Portas recriadas por mais de uma frente (a junção conferiu): `plt_fn_chat_mensagens_v2` (fundação → arquivos → grupos → **junção junta o "ouvido" do áudio e a enquete/ciência/visto, + a resposta da chamada**); `plt_fn_chat_conversas_v2` e `plt_fn_chat_enviar_v2` (fundação → grupos, a dos grupos já parte da fundação); os validadores `fn_chat_validar_<tipo>` (cada frente troca o seu; o da `chamada` é da junção); `fn_chat_pode_fixar_mensagem`, `fn_chat_pode_mencionar_todos`, `fn_chat_validar_texto` (fundação → grupos).

## SESSAO-66 · a junção (20261201160000)

- **`plt_fn_chat_mensagens_v2`** recriada com as duas frentes juntas + `minha_resposta` na mensagem de chamada (o que EU fiz: atendeu, recusou, perdeu — pela chave de `plt_chat_chamada_participantes`).
- **`plt_privado.fn_chat_validar_chamada`**: dados = `{chamada_id, video, situacao, duracao_s?}`, nada além. A porta de envio continua recusando o tipo (só a maquinaria grava).
- Índice **`plt_chat_mensagens_chamada_idx`** (parcial, só `tipo = 'chamada'`) em `((dados->>'chamada_id')::bigint)`.
- Gatilho **`plt_chat_chamadas_na_conversa`** (depois de inserir / mudar a situação em `plt_chat_chamadas`) → `fn_chat_chamada_na_conversa`: grava a mensagem `chamada` pela `fn_chat_inserir` (autor = quem ligou) e atualiza os dados pela maquinaria do chat quando a chamada anda.
- Gatilho **`plt_chat_gravacoes_na_conversa`** (situação → `concluida`) → `fn_chat_gravacao_na_conversa`: mensagem `sistema` com `dados = {acao: 'gravou_chamada', video, destino (só o padrão da empresa), duracao_s}`, texto de reserva "gravou a chamada".
- Tabela **`plt_chat_push_assinaturas`** (id, `usuario_id → plt_usuarios` em cascata, `endpoint` único, só de serviço de push conhecido (fcm.googleapis.com, push.services.mozilla.com, push.apple.com, notify.windows.com — revisão r1), `p256dh`, `auth`, `aparelho`, `criada_em`, `usada_em`); índice da pessoa; RLS ligada, nenhum grant — só pelas portas. ~60 linhas para 30 pessoas.
- Tabela **`plt_chat_push_config`** (uma linha: `url`, `segredo`, `ligado` = **false** ao nascer, `atualizado_em`); RLS, nenhum grant.
- Gatilho **`plt_chat_mensagens_push`** (depois de inserir mensagem) e gatilho adiado **`plt_chat_chamadas_push`** (constraint trigger, fim da transação) → `fn_chat_push_chamar` (pg_net, cabeçalho `X-Segredo`), só se ligado e se alguém tem aparelho assinado.
- Portas do navegador (logado): `plt_fn_chat_push_assinar(endpoint, p256dh, auth, aparelho)`, `plt_fn_chat_push_cancelar(endpoint | id)`, `plt_fn_chat_push_meus()` (até 10; nunca devolve o endereço inteiro nem as chaves). Trilha: `chat_push_ligado` / `chat_push_desligado`.
- Portas da função `chat-push` (só a chave de serviço, conferindo o segredo): `plt_fn_chat_push_mensagem(segredo, mensagem_id)`, `plt_fn_chat_push_chamada(segredo, chamada_id, evento)`, `plt_fn_chat_push_resultado(segredo, ok[], mortas[])`.

## O que cada frente trouxe (copiado dos pacotes)

### SESSAO-60 · 3. Esquema do banco (para a nota [[Banco - Chat Tarefas Automacoes e Configuracoes]] — bloco novo no fim)

- `plt_chat_mensagens`: + `dados jsonb` (validado por tipo), `resposta_a bigint → plt_chat_mensagens` (índice parcial), `encaminhada boolean not null default false`, `cliente_id uuid` (único por autor, parcial). Tipos: texto, aniversario, mencao, **sistema, anexo, audio, figurinha, enquete, chamada**. Gatilhos: `plt_chat_mensagens_validar` (novo), `_imutavel` e `_transmitir` (recriados). Índice `plt_chat_mensagens_busca_idx` (GIN parcial, português sem acento).
- `plt_chat_participantes`: + `fixada_em`, `arquivada_ate` (id da última na hora de arquivar), `silenciada_ate`, `marcada_nao_lida`. Leitura pela API **por coluna** (as preferências ficam fora).
- Novas: `plt_chat_reacoes` (PK mensagem+pessoa, índice pessoa), `plt_chat_favoritas` (PK pessoa+mensagem, índice mensagem), `plt_chat_fixadas` (PK mensagem, índices conversa+hora e quem fixou). RLS ligada, nenhum grant: só pelas portas.
- Portas novas: `plt_fn_chat_enviar_v2`, `_encaminhar`, `_reagir`, `_reacoes`, `_favoritar`, `_favoritas`, `_fixar_mensagem`, `_preferir`, `_conversas_v2`, `_mensagens_v2`, `_leitores`, `_buscar`. Recriadas (mesma forma): `plt_fn_chat_enviar`, `plt_fn_chat_marcar_lida`, `plt_fn_abertura`.
- Internas (`plt_privado`): `fn_chat_inserir` (a única que grava mensagem), `fn_chat_validar_dados` + `fn_chat_validar_<tipo>`, `fn_chat_previa_dados`, `fn_chat_mensagem_json`, `fn_chat_min_lida`, `fn_chat_avisar_min_lida`, `fn_chat_sinal_conversa`, `fn_chat_pode_mencionar_todos`, `fn_chat_pode_fixar_mensagem`, `fn_chat_sem_acento`, `fn_chat_consulta_busca`, `fn_chat_pode_transmitir`.
- Websocket: tópicos `plt-chat-u:{pessoa}`, `plt-chat-c:{conversa}` (só o banco escreve), **`plt-chat-e:{conversa}`** (efêmeros — o participante escreve) e **`plt-chat-online`** (presença). Políticas `plt_chat_transmitir` (insert) e `plt_chat_online_ouvir` (select).

### SESSAO-61 · 3. Esquema do banco (bloco novo para [[Banco - Chat Tarefas Automacoes e Configuracoes]])

**SESSAO-61 (20261201110000 — Chat 2.0, arquivos e áudio):**
- `plt_chat_arquivos (caminho, conversa_id → conversas, mensagem_id → mensagens, classe midia|documento|audio|miniatura, ordem 0–9)`, chave `(caminho, conversa_id)`; índices `(conversa_id, classe, mensagem_id desc, ordem)` e `(mensagem_id)`. RLS ligada, sem leitura pela API. Escrita só pelo gatilho `plt_chat_mensagens_arquivos` (depois de inserir anexo/áudio).
- `plt_chat_ouvidos (mensagem_id, usuario_id, ouvido_em)`, chave `(mensagem_id, usuario_id)`, índice `(usuario_id)`. RLS ligada, sem leitura pela API.
- Índice parcial `plt_chat_mensagens_links_idx (conversa_id, id desc) where texto ~* 'https?://' and apagada_em is null`.
- `plt_privado.fn_chat_eh_midia(mime)` (revisão r1): o que vai para o mosaico/aba Mídia; o resto é documento.
- Validadores `plt_privado.fn_chat_validar_anexo` / `_audio` (substituem os que recusavam); ajudantes `fn_chat_arquivo_bloqueado`, `fn_chat_caminho_valido`; gatilho `fn_chat_arquivos_conferir`.
- Armário `plt-chat` (privado, 25 MB) com 3 regras: enviar (`fn_chat_pode_enviar_arquivo`), ler (`fn_chat_pode_ler_arquivo`), apagar só o não usado (`fn_chat_pode_apagar_arquivo`).
- Portas: `plt_fn_chat_marcar_ouvido`, `plt_fn_chat_ouvintes`, `plt_fn_chat_midia`, `plt_fn_chat_espaco` (admin), `plt_fn_chat_orfaos` + `plt_fn_chat_orfaos_registrar` (só chave de serviço). `plt_fn_chat_mensagens_v2` recriada da vigente (+ `ouvido`).
- Agendamento `plt-chat-orfaos` (`40 6 * * *`) → função do servidor `chat-limpar-orfaos`.

### SESSAO-62 · Esquema do Banco (nota do chat — bloco novo no fim)

`plt_chat_figurinhas` (id, sha256 único, animada, tamanho, largura, altura, criada_por, criada_em) · `plt_chat_minhas_figurinhas` (usuario_id+figurinha_id, favorita, adicionada_em, usada_em; índice da lista) · `plt_chat_figurinha_pacotes` (id, nome ≤ 40, dono_id nulo = empresa) · `plt_chat_figurinha_pacote_itens` (pacote_id+figurinha_id, ordem) · índice parcial `plt_chat_mensagens_figurinha_idx`. Portas: `plt_fn_chat_figurinhas_abrir`, `_minhas`, `_do_pacote`, `plt_fn_chat_figurinha_importar`, `_acao`, `_pacote`; serviço: `plt_fn_chat_figurinhas_orfas_tirar`. Privado: `fn_chat_figurinha_completar` (gatilho), `fn_chat_validar_figurinha` (ligada), `fn_chat_figurinhas_orfas`, `fn_chat_figurinhas_limpeza_relogio` (cron `plt-chat-figurinhas-limpar`). Balde `plt-figurinhas` (público, WebP ≤ 500 kB). Tudo com RLS ligada e fora da API. Formato dos `dados` da figurinha: `{figurinha_id, sha256, animada[, pacote_id]}` (o contrato da fundação dizia `{sha256, animada, pacote_id}` — agora o id manda).

### SESSAO-63 · Esquema do banco (`Banco - Chat Tarefas Automacoes e Configuracoes`, bloco novo no fim)

**SESSAO-63 · `20261201140000_plt_chat_chamadas.sql` (só na branch — nada aplicado):** tabelas **`plt_chat_chamadas`** (id, conversa_id → conversas, iniciada_por → usuários, `video boolean`, `situacao` tocando/em_andamento/encerrada/perdida/recusada/cancelada, criada_em, atendida_em, encerrada_em; único parcial "uma viva por conversa"; índices `(conversa_id, id desc)` e `(iniciada_por)`; gatilho `fn_chat_chamada_guardar`) e **`plt_chat_chamada_participantes`** (PK chamada+usuário, `resposta` ligou/tocando/atendeu/recusou/perdeu, entrou_em, saiu_em; índice `(usuario_id, chamada_id desc)`; gatilho `fn_chat_chamada_participante_guardar`, que deixa a exclusão de cadastro sem história levar os vínculos). RLS ligada **sem política** (o navegador não lê as tabelas). Regras em `plt_privado`: `fn_chat_chamada_permitida(tipo)`, `fn_chat_chamada_sala(id)`, `fn_chat_chamada_pessoa(auth)`, `fn_chat_chamada_dentro(id)`, `fn_chat_chamada_avisar` (evento `chamada` no canal pessoal pelo `fn_chat_sinal`), `fn_chat_chamada_fechar`, `fn_chat_chamada_saida`, `fn_chat_chamada_resposta`. Portas **só da chave de serviço** (a função `chat-chamada`): `plt_fn_chat_chamada_iniciar(auth, conversa, video, aparelho)`, `_entrar(auth, chamada, aparelho)`, `_recusar(auth, chamada)`, `_encerrar(auth, chamada, motivo)`, `_aviso(sala, evento, identidade)`. Portas de leitura (logado, cursor 30/50): `plt_fn_chat_chamadas(conversa, antes_id, limite)`, `plt_fn_chat_minhas_chamadas(antes_id, limite)`. Trilha: `chat_chamada_iniciada|entrou|recusada|encerrada`. Total: +2 tabelas `plt_`, +0 políticas.

### SESSAO-64 · Esquema do banco (bloco novo no fim de [[Banco - Chat Tarefas Automacoes e Configuracoes]])

**Gravação das chamadas (SESSAO-64, migration `20261201150000_plt_chat_gravacao.sql` — só na branch, NÃO aplicada; P17):** tabelas **`plt_chat_gravacao_config`** (uma linha: `email_padrao` [padrão `contato@domoby.com.br`], `dominio_empresa` [`domoby.com.br`], `permitir_externo` [true], `atualizado_em`, `atualizado_por` → plt_usuarios, índice da FK; semente da linha 1 com `on conflict do nothing`) e **`plt_chat_gravacoes`** (`id`, `chamada_id` → plt_chat_chamadas, `gravada_por` → plt_usuarios, `video`, `destino` [e-mail minúsculo, check], `situacao` gravando/enviando/concluida/falhou, `iniciada_em`, `parou_em`, `tamanho_bytes`, `drive_arquivo_id` [check de formato]; checks de horas e de concluída-com-arquivo; índice **único parcial** `(chamada_id) where situacao = 'gravando'`, `(chamada_id, id desc)`, `(gravada_por)`; gatilho `plt_chat_gravacoes_guardar` → `fn_chat_gravacao_guardar`: nada se apaga, situação só anda para frente). RLS ligada **sem política** e `revoke all` nas duas — só pelas portas. **Portas da função `chat-gravacao`** (só `service_role`): `plt_fn_chat_gravacao_iniciar(p_auth, p_chamada_id, p_destino, p_confirmou_externo)`, `_parar`, `_dados`, `_concluir(p_auth, id, p_tamanho_bytes, p_drive_arquivo_id)`, `_falhar`. **Do navegador** (`authenticated`): `plt_fn_chat_gravacao_config()`, `plt_fn_chat_gravacao_config_salvar(p_email_padrao, p_permitir_externo)` (só admin), `plt_fn_chat_gravacoes(p_conversa_id, p_antes_id, p_limite)` (cursor; destino só para quem gravou; link calculado). Internas: `fn_chat_gravacao_avisar` (evento `gravacao` no canal pessoal de cada participante da chamada), `_titulo`, `_minha`. Trilha: `chat_gravacao_iniciada|parada|concluida|falhou|config`. Só lê as tabelas das chamadas (SESSAO-63); não toca `plt_chat_mensagens`. ~211 B por gravação.

### SESSAO-65 · 3. Esquema do banco (para a nota do domínio Chat)

Bloco novo: colunas de `plt_chat_conversas` (descricao, foto_caminho, so_admins_enviam, so_admins_editam, visibilidade, obrigatorio, publico_setores, arquivada_em) com checks; sai `plt_chat_conversas_avisos_uq`, entram `plt_chat_conversas_avisos_idx` e `plt_chat_conversas_abertas_idx`; tabelas `plt_chat_config`, `plt_chat_votos`, `plt_chat_ciencias`; check `plt_chat_mensagens_enquete_ck`; gatilhos `plt_chat_participantes_obrigatorio`, `plt_usuario_setores_chat_publico`, `plt_usuarios_chat_arquivado`, `plt_chat_ciencias_imutavel`; políticas do armário `plt_chat_grupo_foto_gravar/ler`; as portas listadas no cabeçalho da `20261201131000`. `supabase-fabrica-schema.sql` não muda (só a integração mora lá).

## SESSAO-67 · a auditoria final (correções no próprio arquivo de cada frente + 20261201170000)

Nenhuma das 11 estava no ar: as correções foram feitas **no arquivo da frente** (recriar a mesma função em dois arquivos era um dos defeitos procurados). Só a permissão que já está no ar ganhou arquivo próprio.

- **`20261201170000_plt_chat2_auditoria.sql`** (nova, a 12ª): `revoke select` de `plt_chat_mensagens` e `plt_chat_conversas` para `authenticated` (a leitura é só pelas portas; o texto apagado, o `dados` e o `cliente_id` não saem mais pela API). ⚠️ Mudança de permissão — o dono confirma ([[D-487 - A leitura direta das mensagens e conversas sai da API|D-487]]). Volta: `grant select on public.plt_chat_conversas, public.plt_chat_mensagens to authenticated`.
- `plt_chat_gravacoes` + **`sessao_resumo text`** (sha-256 da sessão de envio do Drive, `^[0-9a-f]{64}$`, liga uma vez — a guarda não deixa trocar) + porta **`plt_fn_chat_gravacao_sessao(p_auth, p_gravacao_id, p_resumo)`** (só a chave de serviço); `plt_fn_chat_gravacao_dados` devolve `sessao_resumo` (`20261201150000`).
- `plt_fn_chat_orfaos`: a foto atual de um grupo (`plt_chat_conversas.foto_caminho`) nunca é órfã (`20261201110000`).
- `fn_chat_arquivo_bloqueado`: tira `.`/espaço do fim do nome; + `hta wsf vbe jse msc reg cpl pif scf` (`20261201110000`).
- `fn_chat_transmitir_mensagem`: o sinal pessoal `mensagem` leva `arquivada` e `silenciada` de cada destinatário; a conta de tablet não recebe (`20261201100500`).
- `fn_chat_consulta_busca`: `stable`; frase (`<->`, `<N>`) vira `&` antes do prefixo. `fn_chat_validar_dados`: `stable` (`20261201100500`).
- `plt_fn_chat_chamada_iniciar`: em grupo, começar chamada exige `fn_chat_pode_escrever` (entrar na viva continua livre) ([[D-486 - Comecar chamada em grupo segue a regra de escrever|D-486]]) (`20261201140000`).
- `plt_fn_chat_enviar_v2`: `encaminhada` sempre falso por ela (só a porta de encaminhar marca) (`20261201131000`).
- `plt_fn_chat_push_assinar`: o endereço só troca de dono com as mesmas chaves (senão recusa); gatilho `plt_chat_mensagens_push` com `when (autor não nulo e tipo fora de sistema/chamada/aniversário)` (`20261201160000`).
- `set local lock_timeout = '5s'` em `20261201140000` e `20261201160000`.
- ⚠️ **Nunca reaplicar sozinha uma das 11 do meio** depois de todas aplicadas: os validadores da fundação nascem "recusando" e as portas antigas voltariam (se uma falhar, reaplicar dela até a última, em ordem).
- Bateria: bloco `supabase/testes/blocos/sessao-67-auditoria.mjs` (17 verificações).
