---
titulo: "Banco — Logistica ROTAS e Entregas (parte 3)"
tipo: esquema-dominio
dominio: logistica-rotas
atualizado: 2026-12-11
tags: [supabase, banco-de-dados, esquema, dominio/logistica-rotas]
---

# 🧬 Banco - Logistica ROTAS e Entregas 3

> Continuação de [[Banco - Logistica ROTAS e Entregas 2]] (que chegou ao teto). **Os nomes de tabela, coluna e função saem daqui, nunca de memória.** Mudou o banco → o bloco novo entra no fim desta nota.

- **SESSAO-80 — a mensagem da véspera (⏳ NÃO aplicada — espera o publicador; [[D-590 - A tela Mensagens de entrega e so de admin|D-590]]…[[D-605 - Falha passageira tenta de novo ate as 20h|D-605]]):**
  - **`20261211100000_plt_aviso_da_vespera.sql`** (só estrutura; a configuração nasce com UMA linha, **desligada**; nenhuma linha existente muda):
  - **`plt_avisos_entrega_config`** (`id = 1`): `situacao` (desligada · teste · producao), `horario` (time, Natal, padrão 18:15), `modelo` jsonb `{nome, idioma, categoria, texto, variaveis, botoes:[{titulo, acao}]}`, `mensagens` jsonb (vazio = os textos padrão de `_shared/aviso-entrega-puro.ts`), `janelas` jsonb `{"1": {inicio, duracao_min}, "2": …}`, `conversa` jsonb `{etiquetas_envio, logistica_time_id/_nome, loja_time_id/_nome}`, `contatos_teste` jsonb (até 3), `ultima_rodada` jsonb, `url` + `segredo` (a chamada da função `aviso-entrega` pelo banco, X-Segredo), `atualizado_em/_por`. RLS sem regra; nada para anon/authenticated.
  - **`plt_rotas_saida`** (PK `data_entrega, caminhao_id, rota`): `sai_as` time, `definido_por/_em`. Sem linha = o início da janela da configuração.
  - **`plt_programacoes.nao_avisar`** boolean not null default false. `plt_privado.fn_logar_programacao` recriada (de `20261014140000`): mudar só o `nao_avisar` não registra "entrega reprogramada" (a porta registra).
  - **`plt_avisos_entrega`** (um aviso por cliente por dia; unique `(dia_entrega, telefone_chave, modo, rodada)`): `card_ids/pedido_ids/numeros` (arrays; GIN em `card_ids` e `mensagens_com_botoes`), `telefone_chave` (o celular com o 9; `pedido:<card>` quando não há), `cliente_nome`, `endereco_curto`, `janela_inicio/_fim`, `modo` (producao · teste · amostra), `rodada` ('auto' ou 'manual-…'), `situacao` (pendente · enviando · tentar · enviado · falhou · nao_avisado), `motivo`, `tentativas`, `proxima_tentativa_em`, `contato_id/conversa_id/mensagem_id`, `botoes`, `texto_enviado`, `agente_off_ja_estava`, `agente_off_posta`, `agente_off_tirada_em`, `resposta` (confirmou · nao_confirmou · outro_assunto · loja · logistica · texto · texto_depois_lembrete), `respondido_em`, `lembrete_em`, `removido_da_rota_em`, `reprogramado_em`, `fim_fluxo_em`. **É projeção** dos fatos (gatilho `fn_aviso_entrega_projetar`); só o insert nasce na preparação.
  - **`plt_avisos_entrega_eventos`** (só acrescentados — gatilho `fn_aviso_entrega_eventos_imutaveis`): `aviso_id`, `tipo`, `mensagem_entrada_id` (unique parcial: o mesmo evento da Interleads duas vezes não grava), `dados`.
  - Gatilhos: `fn_avisar_rotas` (canal "rotas") em `plt_avisos_entrega` e `plt_rotas_saida`; `plt_eventos_aviso_entrega_fim` (`pedido_entregue`/`pedido_cancelado` com aviso aberto → chama o fim do fluxo); `plt_programacoes_aviso_reprogramado` (programado de novo → fato `reprogramado`).
  - Regras privadas: `fn_celular_valido`, `fn_celular_chave`, `fn_aviso_janela(rota, sai_as)`, `fn_aviso_entrega_alvos(dia)` (lê `vw_pedidos_para_rota` + `clientes.raw->>'celular'`/`fone`), `fn_aviso_entrega_proxima_rota`, `fn_aviso_selo(card, dia, nao_avisar)`, `fn_aviso_rota(dia, caminhão, rota)`, `fn_aviso_entrega_chamar(acao)` (pg_net), `fn_aviso_entrega_agendar` (pg_cron).
  - **Portas da tela:** `plt_fn_aviso_entrega_config()`, `plt_fn_aviso_entrega_salvar(jsonb)`, `plt_fn_aviso_entrega_clientes(busca, limite, deslocamento)` (só admin); `plt_fn_rota_sai_as(data, caminhão, rota, time)`, `plt_fn_programacao_nao_avisar(card, bool)` (`fn_pode_ver_expedicao`).
  - **Portas da máquina (só service_role):** `plt_fn_aviso_entrega_preparar(criar, manual)`, `_anotar(aviso, tipo, dados)`, `_fim_rodada()`, `_achar(conversa, telefone, respondida)`, `_responder(aviso, acao, mensagem, texto)`, `_falha_whatsapp(mensagem, motivo)`, `_para_encerrar()`.
  - **Recriadas:** `plt_fn_programadas` (drop + create de `20261118110000`: + `nao_avisar`, `aviso`, `rota_aviso`); `plt_fn_programacao_candidatos` (de `20261210110000`: + a chave `aviso_cliente`); `plt_privado.fn_avisos_catalogo` (de `20261210130000`: + `cliente_aviso_entrega`, Expedição e estoque, logística).
  - Relógios: `plt-aviso-entrega` (no horário da tela; 18h15 → `15 21 * * *` UTC), `plt-aviso-entrega-encerrar` (`55 2 * * *` = 23h55 de Natal), `plt-aviso-entrega-retentar` (`*/10 * * * *`, só enquanto há falha passageira, até 20h; sai sozinho).
  - Ensaio ×100 (20.000 avisos): achar pelo telefone 3,2 ms; "Já programadas" com os selos 13,5 ms (50 linhas). Bateria: bloco "SESSAO-80" (`supabase/testes/blocos/sessao-80-aviso-da-vespera.mjs`).
