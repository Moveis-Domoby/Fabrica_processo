---
titulo: "SESSAO-71 — diário: excluir grupo, a pasta do super admin e os avisos de 5 s"
tipo: execucao
data: 2026-12-03
atualizado: 2026-12-03
tags: [execucao, sessao-71, chat, area/chat]
---

# 📓 SESSAO-71 — diário

Demanda: [[SESSAO-71 - Chat 2.0 - Excluir Grupo e Avisos de 5 Segundos]] · portão: [[SESSAO-71 - Portao de qualidade]] · handoff: [[handoff_2026_12_03_sessao71_chat_excluir_grupo_e_avisos]]. Fila do Escritório, branch `sessao-71-chat-excluir-grupo-e-avisos` (nasce da `sessao-69-chat-correcoes-do-teste`, `0c38fcb`). Mesa: worktree própria. Numeração: a SESSAO-70 (outra mesa, ainda não na main) usou D-511…517, E-393…395, A-299…300 → aqui D-518…521, E-396…397, A-301.

## Entendimento e decisões técnicas

- **Como a base separa:** `plt_chat_conversas.tipo` = `particular` · `canal` (na tela, "grupo") · `avisos` (canal de avisos). O Avisos gerais é o `avisos` mais antigo (`fn_chat_avisos_id`), sempre obrigatório; os outros têm `obrigatorio`. `criada_por` só era gravado nos grupos — agora também nos canais de avisos novos.
- **A marca:** `arquivada_em` sem uso desde a 68 — busca no código: nenhuma porta vigente grava; leem só as regras de explorar/entrar/público dos canais (que já tratam o marcado como fechado) e o índice dos abertos. Reaproveitada como "excluída em" + `excluida_por` ([[D-519 - Excluir grupo so quem criou a marca e a lista de cada um|D-519]]).
- **A lista de cada um:** sair hoje tira o grupo da lista (a lista só lê `saiu_em is null`). Para o grupo excluído ficar na lista de quem estava: `excluida_na_lista` no participante (booleano, padrão falso — sem reescrever a tabela).
- **Ninguém interage:** quem sai não participa — todas as portas (mensagens, enviar, reagir, votar, fixar, favoritar, encaminhar, membros, dados, mídia) e a regra do armário já exigem participação ativa. Faltavam: gente nova (`fn_chat_por_na_conversa`, a guarda única de "pôr na conversa") e mensagem pela maquinaria (gatilho antes de inserir).
- **O super admin lê o vazio sem recriar a porta das mensagens** (a 70 a recria e sobe antes): porta-envelope + marca de transação ([[Memoria - Banco e SQL 2#A-301|A-301]]). A regra do armário foi recriada (a 70 não a toca) com o ramo do super admin.
- **A tela:** `PainelConversa` virou um envoltório — excluído → `PainelGrupoExcluido` (nada é pedido ao banco); vazio do super admin → o painel normal em modo só leitura (sem tópico ao vivo, sem "lida", sem digitando, sem menu nas mensagens, sem caixa de escrever; leituras pelas portas dele via `soLeitura.ts`); o resto, como antes. Enquanto o resumo não chega (abrir por link), espera.
- **Os avisos:** o relógio passou a ser nosso, por aviso ([[Memoria - Front Telas e React 2#E-397|E-397]], [[D-521 - Todo aviso de canto some em 5 segundos|D-521]]). Busca por avisos "presos de propósito": o componente nunca teve botão de ação; nenhum chamador passava duração — nada para listar.

## Arquivos

- Banco: `supabase/migrations/20261203120000_plt_chat_excluir_grupo.sql` (composto a partir das versões vivas por roteiro, com cada troca conferida — fora do repositório: `C:\Users\wccau\.escritorio\tmp-s71\compor.mjs`) · bateria `supabase/testes/blocos/sessao-71-excluir-grupo.mjs` (+ a chamada em `testar-migrations.mjs`) · bancada `supabase/testes/bancada-s71-excluir.mjs`.
- Tela: `src/componentes/ui/Notificacao.tsx` (+ teste) · `src/chat/grupos/{exclusao.ts, PainelGrupoExcluido.tsx, DadosGrupoVazio.tsx, DadosDaConversa.tsx, api.ts, tipos.ts, sobDemanda.tsx}` (+ `excluirGrupo.test.tsx`) · `src/chat/{soLeitura.ts, api.ts, tipos.ts, consultas.ts, efemeros.ts, ProvedorChat.tsx}` · `src/chat/componentes/{PainelConversa.tsx, ListaConversas.tsx, acoesDaConversa.tsx}` · `src/chat/mensagem/Bolha.tsx` · `src/chat/midia/api.ts`.
- Vitrine: `vite.vitrine71.config.ts` + `vitrine-s71/` (cópia da 69 + excluir, apagar, a pasta, a leitura do vazio; `window.vitrine.excluirAoVivo(id)`, `outrosApagam(id)`; `?papel=super|admin`).

## Erros e como foram resolvidos

- A migration composta não rodava ("syntax error at or near $"): o `replace` do JavaScript come um `$` de cada `$$` ([[Memoria - Migrations Aplicador e Ensaio 2#E-396|E-396]]).
- A bateria pegou: o teste antigo "os membros saem da chave (conversa, pessoa)" passou a usar um índice parcial novo que eu tinha criado para o "vazio". O índice era dispensável (a chave já serve; grupo tem poucas pessoas) → saiu.
- A pasta dos vazios passou de 50 ms no p90 do ×100 (lia a última mensagem de todos os 900 vazios antes de cortar a página). Agora a página é cortada antes, pela hora em que ficou vazio (a exclusão ou a última saída).
- O lint recusou `setState` dentro de efeito no "sem ao vivo" das mensagens → a consulta fica habilitada direto quando não há ao vivo.
- O navegador da mesa não alcança `localhost`/`127.0.0.1` da vitrine; alcança `http://[::1]:5171`.
- A medição do peso com o roteiro próprio deu 244 KB na base: a base montada sem o `.env.local` sai sem a biblioteca do banco (a mesma armadilha da 69). Número oficial = o que a montagem imprime.
