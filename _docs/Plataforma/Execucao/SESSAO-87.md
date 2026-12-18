---
titulo: "SESSAO-87 — diário: Configurações por área e Integrações"
tipo: execucao
data: 2026-12-18
atualizado: 2026-12-18
tags: [execucao, sessao, area/interface]
---

# SESSAO-87 · diário (fila do Escritório, 18/12/2026, madrugada)

Demanda: [[SESSAO-87 - Configuracoes por Area e Integracoes]] · handoff: [[handoff_2026_12_18_sessao87_configuracoes_por_area]].

## Antes de começar

- Mesa nascida de `origin/main` = `5e4c4e9` (a publicação da 84). Número 87 livre (a 86 reservada, sem frente nem job ainda).
- 82d (`sessao-82d-limite-pela-media`) e 72b (`sessao-72-chat-chamadas-recursos`) lidas: nenhum arquivo de código em comum com esta frente, fora `supabase/testes/testar-migrations.mjs` (as três acrescentam uma linha no fim — junção trivial). Carimbos: 82d `20261217200000`, 72b `20261217210000`, esta `20261218100000` (depois das duas).
- 86: só o pedido existe; ela mexe no menu (o cartão de urgência é montado no `Layout.tsx`), nos avisos e em Configurações › Avisos. Esta frente não tocou em Avisos nem nos alertas do `Layout`; a junção é no `Layout.tsx` (a 87 mudou a montagem do menu; a 86 acrescentará um alerta perto de `AlertaCardEsquecido`).
- Numeração reservada para não bater com a 86: decisões D-660…D-673, lições E-450 e A-350.

## O que foi feito, por frente

**Banco (commit `0aa2834`).** `20261218100000_plt_87_integracoes_abrir.sql`: a porta `plt_fn_integracoes_abrir()` (o detalhe no bloco de 18/12 de [[Banco - Chat Tarefas Automacoes e Configuracoes]]). Os corpos lidos das últimas migrations que recriaram cada porta de leitura de hoje (`plt_fn_tiny_estoque_situacao`, `plt_fn_tiny_entrega_situacao`, `plt_fn_tiny_carga_painel`, `plt_fn_aviso_entrega_config`, `plt_fn_chat_config`, `plt_fn_chat_gravacao_config`, `plt_fn_estoque_reposicao_situacao`) — a nova devolve só os estados e as contagens. Bloco de provas `supabase/testes/blocos/sessao-87-integracoes.mjs`.

**Integrações (commit `9dbb34b`).** `src/paginas/Integracoes.tsx` + `src/integracoes/` (api, blocos, a linha "estado + Mudar em Integrações", o estado das chaves do estoque, e os pedaços movidos: `FormGravacao` ← ConfigChamadas, `PainelOutrosProgramas` ← AdminApi, `PainelEspaco` ← EspacoArquivos). ConfigChat e ConfigInterleads apagadas (a lógica e os textos foram para as linhas do chat e do WhatsApp). A situação da véspera: `SituacaoAtual` e `ModalTeste` movidos para `src/rotas/avisoEntrega/SituacaoDaVespera.tsx`, os textos para `situacao.ts`. `CartaoEntregaTiny` virou a linha sem botão (Caminhões) + `ParadosEntregaTiny` (no clique, em Integrações). Carga do Tiny: o botão da consulta virou o link. Avisos do sino: `estoque_tiny_parado` → `?aba=tiny`, `webhook_falhou` → `?aba=outros`. "Chamadas desligadas" no chat aponta para Integrações.

**Mínimos e reposição (commit `737e2aa`).** `AdminEstoque.tsx` → `src/logistica/componentes/EstoqueAdmin.tsx` (`CartaoTopXCorte` e `QuadroTinyEstoque`); a aba do Estoque `?aba=minimos` (o `configuracoes`/`sugestao` antigo segue valendo).

**Configurações por área (commit `8ab25eb`).** `telas.ts` (áreas, `menuPede`, `abre`, a página principal, `areasDeConfiguracoes`), `telasPalavras.ts`, `Configuracoes.tsx`, `buscaConfiguracoes.ts`, `enderecosAntigos.ts`, `Layout.tsx` (Ver tudo, áreas que abrem e fecham só em Configurações, sem o grupo Super admin), `App.tsx`, `pedacos.ts`, `rotulos.ts`, Utilitários → `Cadastros.tsx` (`ConfigMotivos`, `ConfigEtiquetasCampos`).

## Decisões técnicas

- **Ver × mudar por linha** ([[D-673 - Em Integracoes cada linha segue a permissao de ver e de mudar de hoje|D-673]]): ver = a tela de onde a chave saiu. Por isso "entregue vai ao Tiny" aparece (sem botão) para quem cuida dos caminhões, e o Admin não vê a consulta de hora em hora nem o acesso da fábrica (só o dono).
- **A véspera lê a configuração inteira só no toque** (a tela abre só com a situação): o toque em Desligada/Teste/Produção busca a configuração (a mesma leitura de Mensagens de entrega), roda as travas de hoje (`problemasParaLigar`) e abre a janela de hoje. Gravar usa a configuração salva + a situação nova (nada das edições não salvas de outra tela).
- **Toda chave pergunta antes** (o `useChave` + `ModalConfirmacao`), inclusive as que hoje não perguntavam (as três do chat, a consulta de hora em hora, ligar/desligar aviso para outro programa, revogar chave). Textos de hoje reaproveitados; os novos, no mesmo tom.
- **Ao vivo**: o aviso `tiny` do canal do estoque relê a porta (sem relógio). As outras chaves mudam só por gesto aqui (relê depois do gesto).
- **O que vai para a tela no clique**: o quadro do Tiny (parados, fila, reservas presas), os pedidos parados da entrega, a lista de outros programas, a medida do espaço, o formulário da gravação. Quando o endereço pede o bloco (`?aba=tiny|outros|espaco`, os avisos do sino e os endereços antigos), o que fica no clique já abre.
- **As palavras da busca fora do pacote inicial** ([[Memoria - Desempenho e Tempo Real#A-350|A-350]]).
- **Guarda dos botões**: a pasta `src/integracoes/` entrou na cobertura; os dois painéis que gravam perguntam a permissão (`usePermissao`). Saíram da lista de exceções ConfigChamadas, ConfigChat e Utilitários.

## Erros e como foram resolvidos

- O dono de teste da bateria nasceu com o nível acertado pelo gatilho: o bloco usa o super admin que a base de teste já tem.
- O primeiro commit levou junto as renomeações já no índice ([[Memoria - Git Shell e Windows 2#E-450|E-450]]): refeito.
- `node -e` com crase e `\s` no Git Bash ([[Memoria - Git Shell e Windows 2#E-450|E-450]]): trocado pela ferramenta de escrita.

## Números

- Bateria do banco (migrations): TUDO VERDE; bloco 87: abertura de Integrações mediana 8,1 ms, p95 9,5 ms com 5 mil avisos + 5 mil chaves.
- Pacote inicial (gzip, nível 9, mesmo jeito nas duas): main `5e4c4e9` 248,2 KB → ramo 248,9 KB (teto 250). Pedaço de Integrações 13,4 KB; Configurações separado.
- Vitrine `vite.vitrine87.config.ts` (servidor de mentira): Integrações abre com 1 leitura + 1 conferência da Interleads.
