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

## SESSAO-68 · as decisões do dono (20261202100000 + o ajuste 20261202109000)

A 13ª e a 14ª atualizações do chat novo. Funções recriadas a partir da vigente (anotada em cada bloco); duas trocas no lugar em arquivos que ainda não estão no ar: a regra do texto da `20261201100500` e a da enquete da `20261201130000` aceitam a apagada sem texto (a reaplicação em ordem não quebra), e a semente de `plt_chat_config.criar_grupos` nasce `'todos'`.

- **Apagar de verdade** ([[D-491 - Apagar mensagem apaga de verdade|D-491]]): `plt_privado.fn_chat_apagar_conteudo(mensagem)` → `text[]` (a única que tira conteúdo: `texto = ''`, `dados = null`, apaga versões, reações, favoritas, fixada, votos, ouvidos, ciências — a guarda da ciência deixa só com a marca `plt.chat_apagando` — e as linhas de `plt_chat_arquivos`; devolve os caminhos que ficaram sem uso). Porta nova **`plt_fn_chat_apagar_v2(p_mensagem_id)` → `{mensagem_id, caminhos}`** (autor; texto, menção, anexo, áudio, figurinha, enquete); a de setembro `plt_fn_chat_apagar` (mesma forma, `void`) chama a nova. Trilha `chat_mensagem_apagada` (sem conteúdo). `plt_chat_mensagens_texto_ck`/`_enquete_ck` aceitam `apagada_em is not null`; `fn_chat_validar_mensagem` deixa passar a apagada sem dados.
- **Grupos** ([[D-492 - Quem criou o grupo e administrador para sempre|D-492]], [[D-493 - Funcionarios tambem criam grupos|D-493]], [[D-494 - Arquivar e so pessoal e a conversa fica arquivada|D-494]]): `plt_chat_conversas` + **`criada_por uuid → plt_usuarios`** (índice parcial `plt_chat_conversas_criada_por_idx`); `plt_fn_chat_criar_grupo` grava; `definir_papel` e `remover_membro` recusam o criador; `fn_chat_por_na_conversa` devolve o criador como administrador. **Sai `plt_fn_chat_arquivar_conversa`**; `arquivada_em` fica SEM USO (nenhuma regra a lê). `plt_chat_config.criar_grupos` padrão `'todos'`.
- **Arquivar pessoal fica**: "arquivada" = `plt_chat_participantes.arquivada_ate is not null` (em `plt_fn_chat_preferir`, no sinal de `fn_chat_transmitir_mensagem` e na lista); `plt_fn_chat_push_mensagem` não manda para quem arquivou.
- **Páginas** ([[D-497 - Paginas do chat 10 mensagens e 7 conversas no banco|D-497]]): `plt_fn_chat_mensagens_v2` padrão e teto **10** (o "ir até" recusa a mais de 100); `plt_fn_chat_conversas_v2` padrão e teto **7** (+ fixadas) — forma nova (drop + create): sai `conversa_arquivada`, entram **`arquivadas_nao_lidas`, `chamadas`, `pode_ligar`**; o `total_nao_lidas` não soma as arquivadas. `plt_fn_abertura`: 7 conversas e **`chat_recursos`**.
- **Figurinhas** ([[D-495 - Figurinhas so dentro da plataforma|D-495]], [[D-496 - Limpeza das figurinhas sem dono aos sabados|D-496]]): balde `plt-figurinhas` **privado** + política `plt_figurinhas_ler` (`plt_privado.fn_chat_figurinha_pode_ler(name)` = quem vê a figurinha); agendamento `plt-chat-figurinhas-limpar` em **`40 4 * * 6`** (sábado, 01:40 de Brasília).
- **Chamadas** ([[D-499 - O tablet so toca em chamada de grupo|D-499]], [[D-501 - Chamadas no grupo todos so administradores ou desligadas|D-501]]): `plt_chat_conversas.chamadas` (`todos`·`admins`·`desligadas`, padrão `todos`, check); `plt_fn_chat_editar_conversa` aceita `chamadas` (quem administra); `plt_privado.fn_chat_pode_ligar(conversa, pessoa)` e `fn_chat_pode_entrar_chamada`; `plt_fn_chat_chamada_iniciar`/`_entrar` recriadas (chave da empresa, configuração do grupo, tablet nunca em particular; sai a regra "começar segue a regra de escrever"); `fn_chat_avisar_permissoes` e o sinal `permissao` levam `pode_ligar`; `plt_fn_chat_dados_conversa` + `chamadas`, `criada_por`, `eu.criador`, `eu.pode_ligar`.
- **Código da gravação** ([[D-502 - Gravar para e-mail de fora pede codigo de confirmacao|D-502]]): tabela **`plt_chat_gravacao_codigos`** (`usuario_id`, `chamada_id`, `email`, `resumo` sha-256, `criado_em`, `expira_em`, `erros` 0–5, `confirmado_em`; índices `(usuario_id, criado_em desc)` e `(chamada_id)`; RLS, nenhum grant). `plt_privado.fn_chat_codigo_limite(pessoa)` / `fn_chat_codigo_estado` (a régua: desde a meia-noite de Brasília ou a última confirmação; janela = 30 + 30 × ⌊falhas/2⌋ s; 2 pedidos por janela); `fn_chat_email_externo`. Portas só da chave de serviço: `plt_fn_chat_gravacao_codigo_pedir(p_auth, chamada, email, resumo)`, `_conferir(…)`, `_estado(p_auth)`. `plt_fn_chat_gravacao_iniciar` exige o código confirmado (o `p_confirmou_externo` fica na forma, sem valer). ~120 B por código; os de mais de 2 dias da pessoa saem quando ela pede outro.
- **As chaves** ([[D-503 - O que depende de conta externa fica escondido ate ligar|D-503]]): `plt_chat_config` + `chamadas_ligadas`, `gravacao_ligada` (padrão `false`); os avisos são `plt_chat_push_config.ligado`. `plt_privado.fn_chat_recursos()` (grant para quem tem login — a abertura é *invoker*); `plt_fn_chat_recurso_ligar(p_auth, recurso)` só da chave de serviço (a função do servidor que conferiu a conta); `plt_fn_chat_recurso_desligar(recurso)` o admin; `plt_fn_chat_config` + `recursos`.
- **O ajuste de dados** (`20261202109000`, autorizado pelo dono 02/12 04:03): as já apagadas passam pela `fn_chat_apagar_conteudo`. Conferência no cabeçalho do arquivo.
- Bateria: bloco `supabase/testes/blocos/sessao-68-decisoes.mjs`; a bateria reaplica a 13ª depois dos blocos que reaplicam as das chamadas e da gravação ([[Memoria - Migrations Aplicador e Ensaio 1#E-81|E-81]]).

## 03/12/2026 · o Chat 2.0 inteiro NO AR (as 14 atualizações, pela fila)

✅ Aplicadas pela fila em 03/12/2026, 02:21–02:26, na ordem (`20261201100500` … `20261202109000`), depois do "pode publicar" do dono (03/12 01:24). Conferências de antes e depois do [[handoff_2026_12_02_sessao68_chat2_decisoes_do_dono]] (§6) todas bateram:

- Estado vivo: `plt_chat_config` = chamadas e gravação **desligadas**, `criar_grupos = todos`; `plt_chat_push_config.ligado = false`; armários `plt-chat` e `plt-figurinhas` **privados**; agendamentos `plt-chat-orfaos` (`40 6 * * *`) e `plt-chat-figurinhas-limpar` (`40 4 * * 6`); a leitura direta de `plt_chat_mensagens` pelo papel `authenticated` saiu.
- Dados: **nenhuma linha existente mudou** — 21 mensagens antes e depois, 0 apagadas (o ajuste `20261202109000` rodou em zero linhas).
- A conferência dos grupos sem administrador achou 1 (o grupo de teste antigo, vazio): **não foi mexido** (o dono, 02/12).
- **Pendente (dono):** a linha da limpeza das figurinhas em `plt_webhooks` (evento `figurinhas_limpar`) não está em arquivo de atualização; sem ela o relógio de sábado roda e não chama a função.
- As portas das figurinhas no ar são 7 (as 6 de tela + `plt_fn_chat_figurinhas_orfas_tirar`, da limpeza).

## SESSAO-69 · a permissão da leitura das figurinhas (20261203100000)

- **O incidente** ([[Memoria - Acesso Seguranca e Credenciais#E-391|E-391]]): a `20261202100000` tirou o `execute` de `plt_privado.fn_chat_figurinha_pode_ler(text)` de `authenticated`, e a regra `plt_figurinhas_ler` de `storage.objects` usa essa função → de 02:21 a ~03:01 de 03/12 nenhuma leitura de arquivo privado por quem está logado funcionou (`plt-chat`, `plt-anexos`, `plt-sugestoes`; o link assinado voltava 400). Os envios seguiram gravando.
- **O conserto:** `grant execute on function plt_privado.fn_chat_figurinha_pode_ler(text) to authenticated` — ✅ **já aplicado em produção** pelo orquestrador às ~03:01 de 03/12, com o OK do dono ("Pode aplicar agora"); a `20261203100000` só registra (idempotente; guardada por `to_regprocedure`). Nenhum dado.
- ⚠️ **Nunca reaplicar sozinha a `20261202100000`** depois desta: ela tem o `revoke` e a leitura do armário cairia de novo (se reaplicar, reaplicar esta logo depois).
- **Conferência obrigatória depois de qualquer atualização do banco** (só leitura): a varredura das funções de regra sem `execute` para `authenticated` = 0 linhas (a consulta está em `supabase/testes/blocos/sessao-69-permissoes.mjs`, `VARREDURA`).
- Bateria: bloco `supabase/testes/blocos/sessao-69-permissoes.mjs` — a varredura no banco principal e num banco irmão com o esquema `storage`; a leitura de `storage.objects` como `authenticated` nos 4 armários privados; e a prova de que pega (sem o grant: a varredura acha a função e o chat e os anexos dão "permission denied").
## SESSAO-70 · contato e evento no clipe (20261203110000 — ✅ ligada pela fila em 03/12/2026 ~05:44)

A 15ª atualização do chat novo (a 14ª é a `20261203100000` da SESSAO-69, só a permissão das figurinhas). Nenhuma tabela, nenhuma coluna; **não grava, não muda e não apaga dado existente**.

- `plt_chat_mensagens.tipo` + **`contato`**, **`evento`** (`plt_chat_mensagens_tipo_ck`); `_autor_ck` (os dois com autor); `_texto_ck` (o contato pode ter texto vazio); nova **`plt_chat_mensagens_contato_evento_ck`** (evento: nome 1–80 no texto; contato: o da plataforma sem texto, o de fora com o nome ≤ 80).
- `dados` do **contato**: `{usuario_id}` (da plataforma — pessoa ativa, não tablet) **ou** `{telefone?, email?, empresa?}` (de fora — pelo menos telefone ou e-mail; telefone `^[1-9][0-9]{7,14}$`; empresa ≤ 80). `dados` do **evento**: `{inicio, fim?, dia_inteiro, local? | link? (https://, ≤ 500), descricao? (≤ 1.000), cancelado?: true}` — horas ISO com fuso. Nada de marcação de página (`plt_privado.fn_chat_sem_marcacao`).
- Validadores `plt_privado.fn_chat_validar_contato` / `fn_chat_validar_evento` + os dois ramos na despachante `fn_chat_validar_dados` (exceção autorizada pelo orquestrador nesta sessão).
- Ajudantes (`plt_privado`, sem permissão para ninguém de fora): `fn_chat_evento_termina(dados)` (fim · sem fim = começo · dia inteiro = meia-noite de Brasília depois do último dia), `fn_chat_evento_nome`, `fn_chat_evento_resumo` (a versão legível para `plt_chat_versoes`), `fn_chat_pode_mexer_evento(conversa, autor, eu)`, `fn_chat_contato_cartao(usuario)` (`{usuario_id, nome, foto_caminho, ativo, funcao}` — setor ou papel), `fn_chat_extras_do_tipo(id, tipo, dados, eu)` (`contato` = o cartão; evento = `enquete` = `fn_chat_resultado_enquete(id, 3, eu)`).
- `fn_chat_previa_dados` agora **`stable`** (lê o nome do contato da plataforma); evento cancelado → `{situacao: 'cancelado'}`.
- **Respostas do evento em `plt_chat_votos`** (opção 0 Vou · 1 Talvez · 2 Não vou, uma por pessoa). Portas novas: **`plt_fn_chat_responder_evento(p_mensagem_id, p_resposta smallint)`** (nulo tira; evento `voto` ao vivo), **`plt_fn_chat_editar_evento(p_mensagem_id, p_nome, p_dados)`** (versão em `plt_chat_versoes`, `editada_em`, trilha `chat_evento_editado`), **`plt_fn_chat_cancelar_evento(p_mensagem_id)`** (trilha `chat_evento_cancelado`).
- Recriadas da vigente: `plt_fn_chat_enviar_v2` (+ contato e evento), `plt_fn_chat_encaminhar` (+ contato; evento não), `plt_fn_chat_apagar_v2` (+ os dois), `plt_fn_chat_votos` (+ evento), `plt_fn_chat_mensagens_v2` (+ cartão e respostas), `fn_chat_transmitir_mensagem` (a mensagem nova ao vivo leva o cartão e a contagem).
- Bateria: `supabase/testes/blocos/sessao-70-contato-evento.mjs` (reaplica por cima, [[Memoria - Migrations Aplicador e Ensaio 1#E-81|E-81]]). ×100: a maior porta de tela 10,9 ms (página com 10 eventos); responder 2,0 ms; editar 6,4 ms. Peso: 138 B por resposta → ~400 kB/ano.

## SESSAO-71 · excluir grupo e a pasta "Grupos excluídos" (20261203120000 — ✅ ligada pela fila em 04/12/2026 ~05:50)

✅ No ar — vem **depois** da `20261203110000` (contato e evento, SESSAO-70) e não recria nenhuma função dela. Só estrutura e funções: nenhuma linha existente muda.

- **`plt_chat_conversas.arquivada_em`** (sem uso desde a SESSAO-68) passa a ser **"excluída em"**; + **`excluida_por uuid → plt_usuarios`** (em `set null`, índice parcial `plt_chat_conversas_excluida_por_idx`). [[D-519 - Excluir grupo so quem criou a marca e a lista de cada um|D-519]]
- **`plt_chat_participantes.excluida_na_lista boolean not null default false`** — a pessoa estava no grupo quando ele foi excluído e ainda o tem na lista; fora da API. Índice parcial `plt_chat_participantes_excluida_na_lista_idx (usuario_id, conversa_id) where excluida_na_lista` (o "vazio" usa a chave conversa+pessoa).
- Gatilho **`plt_chat_mensagens_em_excluida`** (antes de inserir) → `plt_privado.fn_chat_mensagem_em_excluida`: nenhuma mensagem entra numa conversa excluída (nem pela chave de serviço).
- Regras (`plt_privado`): **`fn_chat_participa`** recriada (da 20260927180000) — + a marca de transação `plt.chat_vazia_leitura` (só as portas do super admin ligam); **`fn_chat_vazia(conversa)`** (ninguém participa e ninguém tem na lista; o Avisos gerais nunca); **`fn_chat_pode_excluir(conversa, pessoa)`**; **`fn_chat_vazia_abrir_leitura(conversa)`**; **`fn_chat_por_na_conversa`** recriada (da 20261202100000) — grupo excluído não recebe ninguém; **`fn_chat_pode_ler_arquivo`** recriada (da 20261201110000) — + o super admin lê o arquivo de um vazio (grant para `authenticated` mantido; a varredura dá zero).
- Portas novas (logado): **`plt_fn_chat_excluir_grupo(p_conversa_id)` → `{conversa_id, excluida_em, excluida_por_nome, pessoas}`** (só quem criou; encerra a chamada aberta; todos saem com `excluida_na_lista`; sinal `conversa_alterada` por pessoa + `membros` na conversa; trilha `chat_grupo_excluido`); **`plt_fn_chat_apagar_da_lista(p_conversa_id)`** (sinal `saiu`; trilha `chat_grupo_apagado_da_lista` com `vazio`); **`plt_fn_chat_vazia_mensagens(p_conversa_id, p_antes_id, p_limite)`** e **`plt_fn_chat_vazia_midia(…)`** (envelopes da porta comum, só super admin e só vazio; a 1ª página grava `chat_grupo_vazio_aberto`); **`plt_fn_chat_vazia_dados(p_conversa_id)`** (quem criou, quem excluiu, membros até 50).
- Recriadas: **`plt_fn_chat_conversas_v2`** (drop + create — + `excluida_em`, `excluida_por_nome`, `so_leitura`; filtro **`excluidos`** só do super admin; o excluído na lista sem prévia, contagem nem foto); **`plt_fn_chat_dados_conversa`** (+ `eu.pode_excluir`; `eu.criador` também no canal de avisos); **`plt_fn_chat_criar_canal_avisos`** (+ `criada_por`).
- Bateria: bloco `supabase/testes/blocos/sessao-71-excluir-grupo.mjs` (papel `authenticated` simulado, 100+ verificações) · bancada `supabase/testes/bancada-s71-excluir.mjs` (×100, todas ≤ 50 ms).
- Peso: 2 colunas pequenas (nulas/falsas não ocupam nada nas linhas que já existem); a trilha ganha ~3 linhas por grupo excluído e uma por abertura do super admin.

## SESSAO-72 / 72b · chamadas: moderar e gravar o tipo certo (20261217210000)

✅ **Ligada no banco real pela fila em 18/12/2026 04:1x** (as duas portas existem, só a chave de serviço executa, varredura de permissão 0 linhas) — **carimbo novo na 72b (17/12): `20261217210000`**, depois da 84 (`20261217100000`) e da 82d (`20261217200000`); a `20261204100000` nunca foi ligada e saiu do ramo. Só funções: nenhuma tabela, coluna ou índice novo; nenhuma linha existente muda. As duas portas são **só da chave de serviço** (as funções do servidor chamam; quem está logado não executa); nenhuma é usada em regra (a varredura de permissão continua zero).

- **`plt_fn_chat_chamada_moderar(p_auth, p_chamada_id, p_acao, p_alvo default null)` → `{sala, alvos}`** — `p_acao`: `silenciar` · `silenciar_todos` · `remover`. Confere: a pessoa dentro da chamada viva (`plt_chat_chamada_participantes`, a chave primária serve), `fn_chat_administra` (só grupo e canal), o alvo dentro e não é ela; quem criou o grupo (`criada_por`) não é tirado. Trilha `chat_chamada_silenciar|silenciar_todos|remover` com `{chamada_id, conversa_id, alvos}`. Quem fala com o LiveKit é a `chat-chamada`. [[D-525 - Moderar a chamada so quem administra o grupo|D-525]]
- **`plt_fn_chat_gravacao_iniciar_v2(p_auth, p_chamada_id, p_destino default null, p_video default null)`** — a porta VIVA de iniciar a gravação (20261202100000 §7.4) + `p_video` (vídeo quando o navegador diz que há câmera; sem dizer, o tipo da chamada): linha, trilha e aviso `gravacao` saem com o tipo certo. Nome novo para não criar duas funções com o mesmo nome (E-398); a `plt_fn_chat_gravacao_iniciar` antiga fica (a função do servidor de antes continua funcionando) e sai numa limpeza futura. [[D-523 - Gravar video quando alguma camera esta ligada|D-523]]
- Bateria: bloco `supabase/testes/blocos/sessao-72-recursos.mjs` (moderar: admin sim, membro/de fora/fora da chamada/particular não, criador não sai, trilha; vídeo pela porta nova; varredura zero; EXPLAIN ×100 ≤ 0,2 ms e a porta inteira ~1,5 ms).
- Peso: nada novo guardado além da trilha (uma linha por ação de moderação).
- **72b (a junção com as permissões e o modo espião):** os corpos partem da versão viva (a de gravar, da 20261211120000 — confere `chat.gravar`); quem age é `fn_chat_chamada_pessoa(p_auth)` (nunca `auth.uid()`); "administra" = `fn_chat_administra` viva (papel de administrador ou `chat.grupos.administrar`); as duas recusam de dentro de um teste do modo espião (`fn_espiao_de(p_auth)` → "No teste, isto não sai do sistema."); a leitura de `plt_chat_conversas` e `plt_chat_participantes` leva o filtro do espião. O bloco da bateria prova tudo isso.
