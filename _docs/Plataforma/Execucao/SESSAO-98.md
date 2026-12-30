---
titulo: Diário — SESSAO-98 · Dashboards em três telas
tipo: execucao
data: 2026-12-28
atualizado: 2026-12-28
tags: [execucao, sessao-98, area/tempos-paineis, area/interface]
---

# 📓 Diário — SESSAO-98 · Dashboards em três telas

Demanda: [[SESSAO-98 - Dashboards em Tres Telas]] · handoff: [[handoff_2026_12_28_sessao98_dashboards_em_tres_telas]] · mapas: [[MOC - Tempos e Paineis]] · [[MOC - Interface e Navegacao]].
Fila do Escritório, worktree própria, ramo `sessao-98-dashboards-em-tres-telas`, nascido da `origin/main` `2ffb292` (a 91 publicada dentro). Nada aplicado, nada publicado. **Nenhuma mudança no banco.**

## Leitura
Camada 1 (CLAUDE.md + Regras de Ouro), o pedido duas vezes, [[MOC - Tempos e Paineis]], [[MOC - Interface e Navegacao]], o handoff da 87 (catálogo de telas, palavras da busca, redirecionamentos e o teste por endereço — o padrão seguido). No código: `src/permissoes/telas.ts`, `telasPalavras.ts`, `src/navegacao/pedacos.ts` e `enderecosAntigos.ts`, `src/App.tsx`, `src/auditoria/rotulos.ts`, `src/paginas/dashboards/*`, `src/paginas/Afazeres.tsx`, `src/dashboards/api.ts` e `painel.ts`, os testes do guarda dos botões, do catálogo e de "uma leitura".

## Numeração
SESSAO-98 livre (96, 97 e 99 estão com outras frentes). Decisões D-840…D-846 e a lição A-420, com folga sobre o maior número visto em todas as mesas (D-820, A-410, E-520), porque a 94 e a 97 ainda rodam.

## Decisões técnicas
1. **As telas viraram arquivos de aba, com o histórico:** `TemposPessoas.tsx` → `tempos/AbaPresenca.tsx`, `Pessoas.tsx` → `tempos/AbaExecucoes.tsx` (só a lista), `MeuDesempenho.tsx` → `paginas/afazeres/AbaMeuDesempenho.tsx` (`git mv`). O cabeçalho de cada uma saiu; o período (e o cadeado, no desempenho) desceu para uma faixa no topo da aba. `Qualidade.tsx` apagado.
2. **Tempos de produção** (`TemposProducao.tsx`): três grupos de permissão — tempos (`tempos_producao.ver`/`ver_setor`), presença (`tempos_pessoas.ver`/`ver_todos`) e execuções (`pessoas.ver`). As abas dos tempos só para quem vê os tempos; Presença e Execuções para quem tem a delas; a aba padrão segue a ordem tempos → presença → execuções. A leitura de abertura dos tempos só liga para quem vê os tempos. As abas de fora: sem a faixa de filtros de cima, sem o ao vivo do setor, sem lembrar o setor, sem o "Escolher" de pessoa/móvel. Troca de lado limpa os parâmetros dos dois lados e escreve a aba (inclusive `dia`) — [[D-845 - Tempos de producao abre com a permissao de qualquer parte|D-845]], [[Memoria - Front Telas e React 2#A-420|A-420]].
3. **A tela no catálogo** abre com as cinco permissões (as duas dos tempos, as duas da presença e a do painel de pessoas). A de pessoas entrou para quem só via "Pessoas" não perder a lista.
4. **Execuções** usa a mesma porta de abertura de Pessoas (`plt_fn_dash_pessoas_abertura`), com `p_metas: false` e `p_metas_limite: 10` (a assinatura do banco não mudou). O ranking que a porta devolve não é lido. `chaveMetasPessoas`, `acertarMetas`, `TempoPessoa`, `QualidadeSetor`, `DanificadoAberto`, `AberturaQualidade` e `abrirQualidade` saíram de `dashboards/api.ts` (sem uso). As portas do banco ficaram.
5. **Meus afazeres** (`Afazeres.tsx`): a casca com o cabeçalho e as abas; o conteúdo de antes virou `ListaDeAfazeres` (só monta na aba Afazeres — na aba do desempenho, a leitura dos afazeres não sai). Sem a permissão do desempenho, nem a barra de abas aparece.
6. **Endereços antigos** (`enderecosAntigos.ts`, `ROTAS_ANTIGAS_DE_DASHBOARDS`): tempos-por-pessoa → `?aba=presenca`; pessoas → `?aba=execucoes` com o resto do endereço (`dias`, `setor`, `v`); meu-desempenho → `/inicio/afazeres?aba=meu-desempenho`; qualidade → `/dashboards/motivos#qualidade` (com `dias`). Motivos ganhou `id="qualidade"` na parte "Onde a peça sai com problema" e rola até ela quando o endereço traz `#qualidade` e os dados chegam. O `/dashboards/tempo-por-setor` ficou com o redirecionamento dele.
7. **O pai `/dashboards`** levava ao Meu desempenho; agora leva à primeira tela de Dashboards do menu da pessoa (sem nenhuma, à casa) — componente `PrimeiraDosDashboards` no `App.tsx`. O teste do catálogo ganhou `/dashboards` na lista das rotas que só redirecionam.
8. **Visualizações salvas:** aplicar uma de "Pessoas" leva a `?aba=execucoes&v=`; uma de "Qualidade", a Motivos na parte da qualidade; "Nenhuma" mantém a aba no endereço (`painel.ts`). As chaves `pessoas` e `qualidade` continuam aceitas na leitura das visualizações já salvas.
9. **Auditoria:** abrir Presença, Execuções ou Meu desempenho grava a navegação com a aba (`navegacao/registrarAba.ts`, a porta de registro de sempre); `nomeDaTela` dá o nome da aba ("Dashboards · Tempos de produção › Presença"…) e os nomes antigos seguem — [[D-846 - Abrir a aba que veio de outra tela grava a navegacao com a aba|D-846]]. `/dashboards` virou "Dashboards".
10. **A permissão de Qualidade** ficou sem tela: entrou nas exceções do guarda dos botões, com o motivo ([[D-843 - Qualidade fora do menu com a permissao parada|D-843]]).
11. **Busca:** a única busca de telas é a de Configurações (`telasPalavras.ts` só tem telas de Configurações); a lupa procura cards. Nenhuma palavra apontava para as telas que saíram — nada a mudar.

## Arquivos
`src/App.tsx` · `src/permissoes/telas.ts` · `src/navegacao/enderecosAntigos.ts` · `src/navegacao/pedacos.ts` · `src/navegacao/registrarAba.ts` (novo) · `src/auditoria/rotulos.ts` · `src/dashboards/api.ts` · `src/dashboards/painel.ts` · `src/paginas/Afazeres.tsx` · `src/paginas/afazeres/AbaMeuDesempenho.tsx` · `src/paginas/dashboards/TemposProducao.tsx` · `tempos/AbaPresenca.tsx` · `tempos/AbaExecucoes.tsx` · `Motivos.tsx` · apagado `Qualidade.tsx`. Testes: `TemposProducao.abas.test.tsx` (novo), `AbaPresenca.test.tsx` (movido), `enderecosAntigos.test.tsx`, `umaLeitura.test.tsx`, `Pode.test.tsx`, `catalogo.test.ts`, `guardaDosBotoes.test.ts`, `rotulos.test.ts`.

## Comandos e números
- `npx tsc -b` limpo · `npm run lint` 0 erro, 0 aviso (3 avisos de exportação em `TemposProducao.tsx` corrigidos tirando o `export` das constantes) · `npm test` 216 arquivos, 1977 testes verdes.
- `npm run build` ✅ · `npm run medir:inicial`: **antes 208,7 KB → depois 208,3 KB** (teto 250, aviso 225), 15 arquivos. Pedaços (gzip 9): AbaPresenca 2,9 KB · AbaExecucoes 1,9 KB · AbaMeuDesempenho 2,6 KB · Afazeres 3,8 KB · TemposProducao 7,8 KB · Motivos 5,1 KB.
- Bateria do banco (`npm run test:banco`, sem migration nova): migrations 3763 conferências verdes e **1 reprovada que não é desta sessão** — o tempo da lista "sem programação" da Programação (364 ms contra o teto de 300 no banco de teste); a mesma prova já reprova na main e nas sessões 91, 97 e 99 (330–406 ms), e esta sessão não mudou nada no banco. As três que vêm depois, rodadas à parte: permissões 207 verdes (6950 chamadas da matriz), espião 109 verdes, varredura de escrita 38 verdes.

## Validação no navegador (app local na porta 5187, banco de produção, usuário de testes — Admin)
- "Antes" no site publicado e "depois" no app local, mesmo usuário e mesmo período (7 dias): Presença = Tempos por pessoa (Anderson 14h 12min/3h 28min, Francisco 14h 21min/4h 53min, Franklin 20h 38min/6h 16min…); Execuções = Pessoas ("1–20 de 165", as mesmas 5 primeiras linhas); Meu desempenho igual (0 · 0s · 1 tarefa com 43s · 0).
- Rede: Presença aberta = só `plt_fn_tempos_pessoas`; clique em Execuções = só `plt_fn_dash_pessoas_abertura`; Meu desempenho = só `plt_fn_meu_desempenho_abertura` (mais o registro da navegação, que é escrita fogo-e-esquece; e o `plt_fn_chat_conversas_v2` da casca, que já existia).
- Os 4 endereços antigos levaram à aba/parte certa; `/dashboards` → Visão do dia; o Modo TV abriu igual.
- Prints em `Handoffs/imagens/sessao98/` (1440 e 375).
- Não deu para entrar como operador nem como o João Lucas (o teste só entra com o usuário de testes): a visão deles está provada pelos testes automáticos (menu e abas por permissão).

## Erros e correções
- Rodei um comando com `cd` para uma pasta temporária (regra 20). O shell voltou sozinho para a mesa; nada foi afetado. Daí em diante, só caminho absoluto.
- O log da bateria do banco foi gravado ao lado da mesa (na pasta das frentes, como as outras sessões fazem); apagado no fim.
