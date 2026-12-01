---
titulo: Handoff — 2026-12-01 · SESSAO-65 Chat 2.0 · grupos, canais de avisos e enquetes
tipo: handoff
data: 2026-12-01
atualizado: 2026-12-01
tags: [handoff, sessao, sessao-65, chat, area/chat]
---

# 📋 Handoff — 01/12/2026 · SESSAO-65: Chat 2.0 · grupos completos, canais de avisos e enquetes

Demanda: [[SESSAO-65 - Chat 2.0 - Grupos Canais de Avisos e Enquetes]] · diário: [[SESSAO-65]] · pacote: [[SESSAO-65 - pacote do cofre]] · fundação: [[handoff_2026_12_01_sessao60_chat2_fundacao]]. Fila do Escritório, branch `sessao-65-chat-grupos-e-canais` (nasce de `sessao-59-chat-base`). **Nada publicado.**

## 1. O que o dono pediu

Grupos com adicionar/remover gente também depois de criados, descrição e foto, só admins enviam, privados e abertos "e coisas do tipo"; canais de avisos para a empresa toda. A noite acrescentou enquetes, menções e a "ciência" dos avisos (guia §2.5).

## 2. O que foi feito

- **Grupos:** novo grupo em 2 passos (pessoas → nome, foto, descrição, aberto/privado, só admins enviam); painel "Dados do grupo" (foto grande, nome e descrição editáveis, regras, pessoas com busca e menu — mandar mensagem, tornar/deixar de ser administrador, remover —, adicionar, favoritas desta conversa, silenciar, sair, arquivar); "Explorar grupos" e entrar; último admin passa a vez ao mais antigo; mensagens de sistema de cada ação, com a frase montada na tela.
- **Canais de avisos:** vários (o administrador cria pelo "+"), público empresa toda ou setores (entra/sai sozinho pelo cadastro e pelo setor), obrigatório (não sai, silencia até 8 h) ou opcional (sai e volta pelo "Explorar canais"), quem publica, reações sem respostas, "visto por N", **"Pedir ciência"** com "Li e estou ciente", "Confirmaram N · Faltam M" e "Lembrar quem falta".
- **Enquetes:** única ou múltipla, 2 a 12 opções, mudar o voto, encerrar, resultado ao vivo, quem votou em quê.
- **Menções:** "@" abre a lista das pessoas da conversa; "@todos" para quem pode; destaque na bolha; o filtro "Menções" já as conta.
- **Configurações → Chat:** quem pode criar grupos.

## 3. Como testar, passo a passo

Antes: subir o banco desta frente (§6) junto com o site. Sem banco: a vitrine (`npx vite --config vite.vitrine65.config.ts --port 5165`; `?papel=admin` para ver como administrador).

1. Chat → **+** → **Novo grupo** → marque 2 pessoas → **Seguir** → nome, foto, "Aberto" → **Criar grupo**: aparece "Você criou o grupo … e adicionou 2 pessoas".
2. Toque no nome do grupo → **Dados do grupo**: troque a descrição, ligue "Só administradores enviam mensagens": na conversa surge "Você mudou: só administradores enviam mensagens"; na conta de um membro, o campo vira "Só administradores podem enviar mensagens".
3. No painel, ⋮ de uma pessoa → **Tornar administrador** / **Remover do grupo**; **Adicionar pessoas**; **Sair do grupo** (sendo o único admin, o mais antigo vira admin).
4. Com outra conta: **+** → **Explorar grupos e canais** → o grupo aberto aparece → **Entrar**. Um grupo privado não aparece.
5. Administrador: **+** → **Novo canal de avisos** → foto, setores, "Obrigatório", quem publica. Quem é do setor recebe; mude alguém de setor em Gestão da equipe: entra/sai do canal sozinho.
6. No canal, quem publica liga **Pedir ciência** e envia. Quem lê vê o aviso destacado e o botão **Li e estou ciente** (vira "Você confirmou"). Quem publicou toca em "N confirmaram · ver quem falta" → **Lembrar quem falta**.
7. Canal obrigatório: ⋮ → Silenciar mostra só "8 horas"; não há "Sair".
8. Num grupo, botão do gráfico → **Nova enquete** → opções → enviar; toque numa opção, troque; "Ver votos"; **Encerrar**.
9. Escreva "@" e parte de um nome → Enter escolhe; envie: o nome aparece destacado e a pessoa vê a conversa em **Menções**.
10. Administrador: Configurações → **Chat** → "Todas as pessoas" libera criar grupo para todos.

| | |
|---|---|
| ![[imagens/sessao65-01-grupo-enquete-sistema-mencoes-1280.png]] | ![[imagens/sessao65-02-enquetes-1280.png]] |
| ![[imagens/sessao65-04-dados-do-grupo-1280.png]] | ![[imagens/sessao65-06-menu-do-membro-1280.png]] |
| ![[imagens/sessao65-07-canal-avisos-leitor-ciencia-1280.png]] | ![[imagens/sessao65-09-avisos-publicador-pedir-ciencia-1280.png]] |
| ![[imagens/sessao65-10-quem-confirmou-quem-falta-1280.png]] | ![[imagens/sessao65-11-mencao-lista-1280.png]] |
| ![[imagens/sessao65-13-nova-enquete-1280.png]] | ![[imagens/sessao65-16-novo-grupo-passo2-1280.png]] |
| ![[imagens/sessao65-20-so-admins-enviam-375.png]] | ![[imagens/sessao65-21-grupo-arquivado-375.png]] |
| ![[imagens/sessao65-23-dados-do-grupo-375.png]] | ![[imagens/sessao65-24-explorar-grupos-375.png]] |
| ![[imagens/sessao65-26-silenciar-obrigatorio-375.png]] | ![[imagens/sessao65-30-novo-canal-avisos-768.png]] |
| ![[imagens/sessao65-31-configuracoes-chat-768.png]] | ![[imagens/sessao65-r2-novo-canal-avisos-375.png]] |
| ![[imagens/sessao65-r2-explorar-entrou-375.png]] | ![[imagens/sessao65-r2-dados-sem-rede-375.png]] |
| ![[imagens/sessao65-r2-membros-50-nome-comprido-768.png]] | ![[imagens/sessao65-r2-quem-falta-vazio-768.png]] |
| ![[imagens/sessao65-r2-balao-dados-do-grupo-1280.png]] | |

Rodada 2: 108 prints `r2-*` na pasta da sala (36 cenas × 375/768/1280, com carregando, erro, sem internet, vazio, 1 e 50 itens, nome comprido e o balão).

## 4. Critérios de aceite

- ✅ Criar grupo (quem pode), dados, regras, adicionar/remover, promover/rebaixar, sair, último admin, arquivar — bateria + vitrine.
- ✅ Explorar/entrar no aberto; privado invisível para quem é de fora — bateria.
- ✅ Vários canais, público por setor (gatilho), obrigatório/opcional, quem publica, reações sem respostas, visto por N, ciência, quem falta, lembrete — bateria + vitrine.
- ✅ Avisos gerais e grupos de setembro seguem; parabéns com data forjada vão para os Avisos gerais; ajuste de dados existentes separado (§6).
- ✅ Menções e @todos com o filtro "Menções" — bateria + vitrine (digitando de verdade).
- ✅ Enquetes (única, múltipla, mudar, encerrar, ao vivo) — bateria + vitrine.
- ✅ Mensagens de sistema de cada ação.
- ✅ Prints em 375/768/1280 de cada tela nova e dos estados (rodada 2).

## 5. Decisões

Provisórias, no pacote §1: quem cria grupo, aberto x privado, só admin põe/tira, último admin, arquivar = apagar, canal padrão = o mais antigo, público pelo fato, obrigatório x opcional, quem publica, ciência e lembrete, @todos, enquetes, sistema sem frase no banco, "grupo" na tela com `canal` no banco.

## 6. A ordem de ligar (quando o dono mandar)

**Depende da fundação já aplicada.** Banco e site juntos, fora do expediente.

1. **Antes (só leitura):** `select count(*) from plt_chat_conversas where tipo='avisos'` → 1. `select indexname from pg_indexes where indexname='plt_chat_conversas_avisos_uq'` → 1 linha. As 3 da fundação aparecem como aplicadas.
2. **Estrutura (sem autorização de dados):** `20261201130000_plt_chat2_grupos_esquema.sql` → `20261201131000_plt_chat2_grupos_portas.sql` (aplicador com `--so`). Só colunas novas com padrão, checks (`not valid` + validar — leitura), índices (pequenos, na tabela de conversas), tabelas vazias + a linha única da configuração nova, funções, gatilhos e políticas. Nenhuma linha existente é gravada.
   - ⚠️ A `20261201101000` da fundação ganhou um `drop function if exists` antes da lista: se a fundação subir na mesma noite, aplicar a versão desta branch.
3. **⚠️ Dados — PRECISA DA AUTORIZAÇÃO DO DONO PARA MEXER EM DADOS:** `20261201139000_plt_chat2_grupos_dados_existentes.sql` — grupos que hoje estão sem administrador ativo ganham o membro mais antigo como admin + uma mensagem de sistema. A conferência antes/depois está no cabeçalho do arquivo. **Não autorizado nesta noite: o publicador não aplica.**
4. **Depois (só leitura):** `plt_chat_conversas_avisos_uq` sumiu; `select count(*) from plt_chat_config` → 1; `select proname from pg_proc where proname in ('plt_fn_chat_criar_grupo','plt_fn_chat_votar','plt_fn_chat_ciente','plt_fn_chat_explorar')` → 4; como admin, `select public.plt_fn_chat_config()` → `criar_grupos: lideres`.
5. **Armário:** o balde `plt-chat` nasce aqui se a frente de arquivos não o criou (privado, 25 MB). Conferir as políticas `plt_chat_grupo_foto_gravar/ler`.
6. **Site:** subir a branch (após a junção). Sem função de servidor, segredo ou n8n nesta frente.

## 7. Desempenho

Pacote inicial 229,2 → **230,2 KB**; pedaço do chat 20,6 → **23,1 KB**; sob demanda: dados do grupo 6,1, novos grupo/canal 3,4, enquete/votos/ciência 2,9, explorar 1,7, bolha da enquete 1,3, Configurações → Chat 1,2 KB. ×100 (PGlite): membros 15 ms, explorar 5 ms, página do canal com 3.168 pessoas **50–57 ms** entre as rodadas (acima do limite de 50 — dívida), quem falta 24 ms, lista 31 ms, abertura 34 ms. Requisições: abrir o chat 1; abrir conversa 1 (+1 de links só se houver foto de grupo na tela); painel "Dados do grupo" 1; nada por relógio, nada de `postgres_changes`; eventos novos (`voto`, `ciencia`, `membros`, `conversa_alterada`, `ciencia_lembrete`) mudam o cache no lugar.

## 8. Pendente

- Mídia, links e documentos no painel: lugar reservado para a frente de arquivos (vazio).
- O botão da enquete fica ao lado do campo; na junção pode ir para o menu do clipe.
- Notificação do lembrete de ciência e das menções: junção.
- A página do canal da empresa com ~3.000 pessoas passa de 50 ms no ×100 (dívida).

## 9. Verificador do cofre

Ver o reporte da fila (resumo do `verificar.mjs`). EXPLAIN colado: [[SESSAO-65 - explain]].

## 10. Rodada 2 (revisão r1)

Remover quem já saiu agora é recusado (antes gravava "removeu" falso); o admin da plataforma que tira o único administrador faz o mais antigo assumir; foto no novo canal de avisos; sem "adicionou 0 pessoas"; sem internet os painéis dizem o que fazer; a vitrine põe na lista o grupo em que se entrou; `npm test` inteiro verde duas vezes (961/961); bateria 2.421 ✔, 0 ✘. Detalhe: [[SESSAO-65]] §7.
