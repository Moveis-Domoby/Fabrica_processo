---
titulo: "SESSAO-74 — diário: permissões por nível, área e cargo"
tipo: execucao
data: 2026-12-09
tags: [execucao, sessao-74, permissoes, area/acesso-usuarios]
---

# 📓 SESSAO-74 — o diário

Demanda: [[SESSAO-74 - Permissoes por Nivel Area e Cargo]] · Handoff: [[handoff_2026_12_09_sessao74_permissoes]] · Inventário: [[SESSAO-74-inventario]] · Como usar: [[PLT - Como Funcionam as Permissoes]].

Feita pela fila do Escritório (sem o dono na conversa), na mesa `sessao-74-permissoes-niveis-areas-cargos`, nascida da main do GitHub (`c30abce`; conferido: `origin/main` é ancestral e nada de 72/73 na mesa). Numeração conferida nas branches de 72, 73 e 77 (elas usam até D-536, E-408, A-305): esta sessão usa **D-540 a D-558, E-410 a E-412, A-310 e A-311**.

## Linha do tempo

1. **Leitura** — camada 1, a demanda duas vezes, a investigação de uso (26 contas), o mapa de Acesso, a nota do banco. A bateria de antes: **3.046 verdes** (7 min).
2. **Frente 0 · o retrato do banco** — montei o banco local final (todas as migrations, PGlite, 8 s) e extraí as 993 funções, 76 políticas e os gatilhos (`.s74/` no rascunho, apagado no fim). As regras espalhadas: `fn_pode_ver_expedicao` em 103 funções, `fn_eh_admin` em 89, `papel` em 84 (das quais ~40 são o papel NA CONVERSA do chat ou NO TRECHO de tempo, não o nível).
3. **Frente 2 · o catálogo** — `src/permissoes/catalogo.ts`: 184 permissões em 12 grupos (Produção, PCP e Pedidos, Logística, Rotas, Comercial, Dashboards, Chat, Afazeres e sugestões, Configurações, Avisos, Modos de tela, Reservado ao dono). Cada uma com `hoje` = a regra antiga que a dava (admin, super, líder, fila, logística, executor, pessoa, todos, fábrica, comercial, entregas, auxiliar, pcp, tv, nível logística, nível linha de produção, tablet, só TV, só entregas) — é daí que sai a conversão de reserva e o teste "ninguém perdeu nada".
4. **Frente 1 · o motor** (`20261209100000`) — a tabela `plt_cargos` (a única nova; `tipo='area'` guarda as áreas para elas serem editáveis sem segunda tabela), as colunas novas em `plt_usuarios`, a conta pronta por gatilho, o motor em `plt_privado` (ver o quadro em [[PLT - Como Funcionam as Permissoes]]), a hierarquia (`fn_usuario_alcanca`, `fn_eh_do_meu_time`, `fn_permissoes_que_posso_dar`, `fn_ultimo_que_administra`) e a trilha `permissoes_da_pessoa`.
5. **Frente 3 · as portas** — em vez de recriar ~330 funções à mão, um **gerador** (`scripts/permissoes/gerar.mjs`) lê a versão viva de cada função no banco local de ANTES da troca, aplica as trocas do mapa (`scripts/permissoes/mapa-portas.mjs`: a permissão de cada porta e, onde a regra era composta, a troca exata) e grava a atualização `…120000` com uma **trava de impressão digital**: se a função no banco real não for a versão de onde partiu (nem a nova), a atualização para e pede para gerar de novo. Toda troca tem que casar com o texto vivo, ou o gerador para. Os ajudantes antigos viraram **cascas** do motor (obsoletas, o guarda reprova quem as chamar); três portas saíram (entregador, Modo TV e "pode ajudar" no cadastro). As políticas, o armário e o fechamento das colunas: `…130000`.
6. **Frente 7 · a conversão** (`…190000`, o único arquivo que grava dados) — as 8 áreas, 14 cargos padrão e as 26 pessoas pelo id, com os ajustes da investigação; o resto cai na regra de reserva. Só converte quem ainda não tem cargo (rodar de novo não muda nada).
7. **A bateria antiga provando o motor novo** — `supabase/testes/permissoes/ponte.mjs`: só no teste, cada mudança de papel/módulo/setor reconverte a pessoa pela reserva no modo EXATO; depois das migrations antigas reaplicadas pelos blocos, a troca volta por cima (E-412). Primeira rodada: 808 verdes e 21 vermelhas — quase todas frases ("só do super admin" virou "Você não tem acesso…") e chamadas sem pessoa (que agora passam, D-554). **Uma era erro meu de verdade (E-410):** sem PIN, a logística passava pela trava de executar. Depois dos ajustes: **3.039 verdes, 0 vermelhas** (os 7 testes a menos eram das três portas que saíram).
8. **Frente 8 · as provas** (`supabase/testes/permissoes/provas.mjs`, roda no `npm run test:banco`) — 188 conferências: o guarda (1.046 funções, 84 políticas, 18 regras do armário), o catálogo (184 = 184, 174 códigos citados no banco existem), **"ninguém perdeu nada"** (as funções antigas de verdade rodando no banco de antes × o motor novo: 26 contas × 184 = **4.784 comparações**; arquivados sem acesso; conversão idempotente; trilha de cada pessoa; a reserva cobrindo 245 misturas de nível, módulo, setor e liderança), os públicos de aviso iguais, os 7 casos da investigação, **a matriz** (cada permissão × 4 níveis + o dono, pelo cargo, como extra e como tirada, chamando a porta de verdade: ~5.600 chamadas; o que a chamada genérica não prova vira caso em `cenarios.mjs`), o alcance, os modos de tela, a hierarquia (36 provas) e o dono invisível (11 colunas × 3 níveis lidas direto = erro; **todas as portas** chamadas como admin, gestor e operador: nenhuma devolve "super").
9. **Frentes 4, 5, 6 · as telas** — `src/permissoes/` (motor, telas, `usePermissao`, `<Pode>`, a árvore, a API); um guarda só para todas as rotas, gerado da lista de telas; o menu sai da lista (o grupo vazio some); as conferências de nível espalhadas trocadas por permissão em ~45 arquivos; os botões de ação de Rotas, Programação, Expedição, Estoque, Danificados, PCP e Entregas do dia com `<Pode>`; **Configurações › Cargos e permissões** (nova) e a **Gestão da equipe** refeita (cargo, nível, áreas, setores, "personalizado", última atividade, filtros; a ficha com Cadastro, Permissões e "Ver como esta pessoa vê"); a função `autenticacao` pergunta ao motor (`plt_fn_equipe_autorizar`, só a chave de serviço chama).
10. **Vitrine** (`vitrine-s74`, banco de mentira) — prints em `Handoffs/imagens/sessao74/` (1280, 768, 390/375, como dono, admin, gestor e operador). Sem rolagem lateral no celular.

## Números

| O quê | Resultado |
|---|---|
| tsc · lint · build | verdes (JS inicial 165,7 KB comprimido; a tela de cargos é pedaço próprio) |
| vitest | 174 arquivos, **1.366 verdes** |
| bateria antiga (pela ponte) | **3.039 verdes** |
| provas das permissões | 188 conferências · ~5.600 chamadas da matriz · 4.784 comparações de antes e depois |
| inventário | 414 portas públicas · 82 privadas · 11 gatilhos · 84 políticas · 18 regras do armário · 4 sinais ao vivo · 8 linhas de funções do servidor · 50 telas |

| bateria final (depois do último ajuste da reserva) | 3.039 + 188 conferências, 5.577 chamadas da matriz, 4.784 comparações — verde |
| desempenho ×100 | quadro −38%/−51%, PCP −2%/−21%, programação −26%/−44%; chat +4 ms e abertura do admin +8 ms (a conferir no banco real) |

O resultado pessoa a pessoa (o que saiu por acidente, o que alguém ganhou, onde cada permissão foi provada): `Execucao/dados/SESSAO-74-conferencia.json`. Desempenho: a tabela no handoff.

## O fim

- A bateria completa reprovou uma vez em `configuracoes.tempo.decidir` / tempos por pessoa: o cadastro sem módulo nenhum era tratado como "fora da fábrica" pela regra de reserva, mas a regra antiga o deixava entrar. Correção: na reserva, sem módulo = fábrica (o padrão do cadastro).
- A medição de desempenho chamava como o navegador sem as leituras que o Supabase dá por padrão (o banco local não dá): ganhou o mesmo bloco da bateria antiga. A leitura direta do quadro pelo operador agora mostra o plano com a regra.

## Erros e como foram resolvidos

- **E-410** · comparação com valor vazio abriu a trava (corrigido com `coalesce`; quem pegou foi a bateria antiga).
- **E-411** · o PGlite perde pilha depois de milhares de recusas → `renovar()` a cada ~1.500 chamadas.
- **E-412** · blocos antigos reaplicam migrations no meio da bateria → a ponte reaplica a troca pela impressão digital.
- O shell do Windows come as barras invertidas de expressões regulares em comandos longos (E-9 de novo): as linhas com expressão regular foram escritas pela ferramenta de arquivo.
- O comando com o catálogo inteiro passou do tamanho que o shell aceita: gravado pela ferramenta de arquivo.

## Arquivos

Banco: `supabase/migrations/20261209100000_plt_permissoes_motor.sql`, `…110000_plt_permissoes_catalogo.sql` (gerado), `…120000_plt_permissoes_portas.sql` (gerado, ~1 MB), `…130000_plt_permissoes_politicas.sql`, `…190000_plt_permissoes_conversao.sql`. Geradores: `scripts/permissoes/gerar.mjs`, `mapa-portas.mjs`, `inventario.mjs`. Provas: `supabase/testes/permissoes/` (`montar-banco`, `ponte`, `retrato`, `cenarios`, `excecoes`, `provas`, `desempenho`). Servidor: `supabase/functions/autenticacao/nucleo.ts`. Tela: `src/permissoes/*`, `src/paginas/Cargos.tsx`, `src/paginas/Equipe.tsx`, `src/paginas/equipe/*`, `src/autenticacao/{tipos,guardas,ProvedorSessao,sessao-contexto}.ts(x)`, `src/componentes/Layout.tsx`, `src/App.tsx` e ~40 telas trocadas. Vitrine: `vitrine-s74/`, `vite.vitrine74.config.ts`.

## Rodada 2 (revisão)

- A revisão achou o teste de tela da Auditoria vermelho: as cinco ações novas (permissões da pessoa, cargo criado, mudado e arquivado, área salva) tinham frase, mas nenhum tipo no filtro. Entraram no grupo que passou a se chamar "Equipe, cargos e permissões" (`src/auditoria/rotulos.ts`). Conferido: o teste falha na versão anterior e passa na nova. **E-415** (o número do reporte vinha de uma rodada velha).
- Final: vitest 174 arquivos, **1.366 verdes**; lint limpo; build verde (JS inicial 165,7 KB comprimido); verificador zero erro.
