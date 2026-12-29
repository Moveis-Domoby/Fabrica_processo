---
titulo: Handoff — 2026-12-28 — SESSAO-98 · Dashboards em três telas
tipo: handoff
data: 2026-12-28
atualizado: 2026-12-28
tags: [handoff, sessao, sessao-98, area/tempos-paineis, area/interface]
---

# 📋 Handoff — 28/12/2026 — SESSAO-98 · Dashboards em três telas

Demanda: [[SESSAO-98 - Dashboards em Tres Telas]] · diário: [[SESSAO-98]] · mapas: [[MOC - Tempos e Paineis]] · [[MOC - Interface e Navegacao]]. Feita pela fila no ramo `sessao-98-dashboards-em-tres-telas` (da main `2ffb292`). **Só site. Nenhuma mudança no banco, nenhuma função, nada publicado.**

## 1. O que o dono pediu

17/12, 15:57: "as dashs possuem muitas telas inúteis". 28/12, 21:28: "Ajuste os 3 pontos ai" — um deles, os Dashboards de 7 telas para 3, pelo mapa "depois" aprovado.

## 2. O que foi feito

- **Menu Dashboards:** só Visão do dia, Tempos de produção e Motivos, nessa ordem.
- **Tempos de produção** ganhou as abas **Presença** (tudo o que "Tempos por pessoa" mostrava, com o período de antes e o detalhe no toque) e **Execuções** (a lista detalhada de "Pessoas", com as visualizações salvas, o período, o setor e a paginação de antes). O quadro "Peças atendidas por pessoa" e as metas saíram dali (as metas estão no Meu painel). A aba "Montadores/Pessoas" (o tempo de cada um por móvel) ficou como estava.
- **Meus afazeres** ganhou as abas **Afazeres** (a de sempre) e **Meu desempenho** (o painel particular de antes; só a pessoa vê).
- **Qualidade** saiu do menu; o endereço antigo leva a Motivos e rola até "Onde a peça sai com problema".
- **Cada aba segue a permissão de onde veio** e some para quem não a tem. Quem só via "Tempos por pessoa" (os operadores, o João Lucas) continua vendo "Tempos de produção" no menu e abre direto na Presença. Quem só via "Pessoas" continua chegando nas Execuções.
- **Cada aba nova faz uma leitura só, quando abre**, e é um pedaço próprio do site (o pacote inicial até diminuiu).
- **Endereços antigos** levam à aba certa; a **Auditoria** mantém os nomes antigos e mostra os novos ("Tempos de produção › Presença", "› Execuções", "Meus afazeres › Meu desempenho").
- **O Modo TV, o tablet e o Comercial › Dashboard não mudaram.** Nenhuma permissão saiu do catálogo.

## 3. Como testar, passo a passo

Antes: o publicador sobe o site (seção 6). Nada no banco.

1. Abra o menu › **Dashboards**: aparecem só **Visão do dia, Tempos de produção e Motivos**.
2. Toque em **Tempos de produção**: as abas Dia, Período, Móveis, Montadores, **Presença**, **Execuções** (e Conferir, para quem confere).
3. Toque em **Presença**: um cartão por pessoa, com em produção, ausente e fora de setor; mude o período (Hoje, 7, 30, 90 dias); toque num cartão e o detalhe abre. Compare com o que "Tempos por pessoa" mostrava: os números são os mesmos.
4. Toque em **Execuções**: a lista com peça, setor, quem, início, fim e tempo útil; troque o período e o setor; use "Mais antigas" e "Mais recentes".
5. Menu › Início › **Meus afazeres**: as abas **Afazeres** e **Meu desempenho**. Na segunda, os seus números e o tempo em afazeres; o botão "Nova tarefa" aparece só na primeira.
6. Digite os endereços antigos: `/dashboards/tempos-por-pessoa` (cai na Presença), `/dashboards/pessoas` (Execuções), `/dashboards/meu-desempenho` (Meus afazeres › Meu desempenho), `/dashboards/qualidade` (Motivos, já na parte "Onde a peça sai com problema").
7. Abra o **Modo TV** pelo botão de Tempos de produção (ou pelo endereço): abre igual.
8. Em Configurações › Equipe, use **"Ver como esta pessoa vê"** num operador e no João Lucas: no menu, "Tempos de produção" abre direto na Presença, só com os próprios tempos; sem as outras abas.

Prints em `Handoffs/imagens/sessao98/`: `00-antes-*` (site publicado) e `01`…`11` (depois, a 1440 e a 375).

## 4. Critérios de aceite

- ✅ O menu Dashboards mostra só Visão do dia, Tempos de produção e Motivos, nessa ordem (print 01 e 11; teste do menu).
- ✅ Presença e Execuções com os mesmos números de antes: o mesmo usuário (o de testes, Admin) e o mesmo período (7 dias) — antes no site publicado, depois no ramo, o banco é um só. Presença: Anderson 14h 12min / 3h 28min, Francisco 14h 21min / 4h 53min, Franklin 20h 38min / 6h 16min… iguais (prints 00 e 02). Execuções: "1–20 de 165" e as mesmas linhas (prints 00 e 03).
- ✅ Meus afazeres › Meu desempenho com os mesmos números (0 execuções · 0s · 1 tarefa com 43s · 0 pareceres; prints 00 e 04).
- ✅ Operador e João Lucas: quem tem só a própria presença vê "Tempos de produção" e abre direto na Presença; o Admin vê a de todos; quem não tem a permissão da aba não a vê — **provado por teste automático** (menu e abas por permissão). ⏳ Na tela, só com o usuário de testes (Admin): conferir com "Ver como esta pessoa vê" (passo 8).
- ✅ Os quatro endereços antigos redirecionam para a aba certa, um teste por endereço (e quatro no roteador), e no navegador.
- ✅ Cada aba nova faz só a leitura dela, ao abrir (aba Rede): Presença = só a porta da presença; clique em Execuções = só a porta de abertura das execuções; Meu desempenho = só a dele. Junto vai o registro da navegação (escrita, fogo-e-esquece). Teste automático conta as portas.
- ✅ O Modo TV abre igual (print 07).
- ✅ Tipos, lint, testes (216 arquivos, 1977 testes), build dentro do teto (pacote inicial 208,7 → 208,3 KB), bateria do banco (seção 7: uma prova de tempo da Programação reprova igual na main — não é desta sessão), verificador do cofre sem erro (no reporte).
- ✅ Prints: o menu; Tempos com Presença e com Execuções; Meus afazeres com Meu desempenho; a 1440 e a 375.

## 5. Decisões

Do dono (vigente): [[D-840 - Os Dashboards ficam com tres telas|D-840]] — três telas; o que servia nas outras virou aba.

Provisórias ⏳: [[D-841 - O nome Presenca para a aba que era Tempos por pessoa|D-841]] o nome "Presença" · [[D-842 - Meu desempenho mora em Meus afazeres|D-842]] Meu desempenho em Meus afazeres · [[D-843 - Qualidade fora do menu com a permissao parada|D-843]] Qualidade fora, a permissão parada · [[D-844 - O ranking Pecas atendidas por pessoa sai|D-844]] o ranking fora · [[D-845 - Tempos de producao abre com a permissao de qualquer parte|D-845]] a tela abre com qualquer parte (inclusive a do painel de pessoas) e a aba padrão por permissão · [[D-846 - Abrir a aba que veio de outra tela grava a navegacao com a aba|D-846]] a aba grava a navegação, para a Auditoria.

## 6. A ordem do publicador

**Só o site. Nenhuma atualização do banco, nenhuma função. Nenhum dado é gravado, mudado ou apagado.**

- **Quando:** só entre 22h e 5h. Fora disso, pare e diga "fora da janela".
- **Antes:** trazer a main mais nova para o ramo e rodar o portão de novo (`npx tsc -b`, `npm run lint`, `npm test`, `npm run build`, `npm run medir:inicial`). Junções prováveis: `src/App.tsx`, `src/permissoes/telas.ts`, `src/auditoria/rotulos.ts`, a Ordem e os mapas. Conflito que não seja trivial: pare e diga onde.
- **Conferência antes (só leitura, no site no ar):** abrir `/dashboards/tempos-por-pessoa` e anotar os números de 7 dias de duas pessoas.
- **Subir:** o ramo para a main. ✅ ligado pela fila em 28/12/2026 22:52 (site; banco e funções: nada a ligar).
- **Conferência no ar, depois:** o menu Dashboards com as três telas; Tempos de produção abrindo nas abas Presença e Execuções (os números anotados batem); `/dashboards/tempos-por-pessoa` levando à Presença; `/dashboards/meu-desempenho` levando a Meus afazeres › Meu desempenho; o Modo TV abrindo.
- **Voltar, se precisar:** reverter o commit do ramo na main (o banco não mudou).

## 7. Desempenho

- Abertura do app: igual (a casca não ganhou leitura). Pacote inicial **208,7 → 208,3 KB** (teto 250, aviso 225).
- Cada aba nova num pedaço: Presença 2,9 KB · Execuções 1,9 KB · Meu desempenho 2,6 KB (gzip); Tempos de produção 7,8 KB; Meus afazeres 3,8 KB.
- Cada aba: 1 leitura ao abrir; o detalhe da pessoa e as páginas seguintes, no clique (como antes). Nenhum relógio, nenhum `postgres_changes`. Nas abas de fora, o ao vivo do setor fica desligado.
- Portas: as mesmas de antes (nenhuma nova, nenhuma tocada). A de Execuções é a abertura de Pessoas sem as metas — ela ainda calcula o ranking, que a tela não usa (custo pequeno, sem dívida nova).
- Bateria do banco (`npm run test:banco`, sem migration nova): migrations 3763 conferências verdes e **1 reprovada que não é desta sessão** — o tempo da lista "sem programação" da Programação (364 ms contra o teto de 300 no banco de teste); a mesma prova já reprova na main e nas sessões 91, 97 e 99 (330–406 ms), e esta sessão não mudou nada no banco. As três que vêm depois, rodadas à parte: permissões 207 verdes (6950 chamadas da matriz), espião 109 verdes, varredura de escrita 38 verdes.

## 8. O cofre

Notas tocadas: a demanda, a Ordem, este handoff, o diário, 7 decisões, a lição [[Memoria - Front Telas e React 2#A-420|A-420]], [[MOC - Tempos e Paineis]] (o quadro das três telas), [[MOC - Interface e Navegacao]] (o mapa das telas), [[MOC - Sessoes e Handoffs]]. Resumo do verificador: no reporte da fila.

## 9. Ficou pendente

- **A permissão de Qualidade** ficou sem tela: o dono decide se sai do catálogo (e dos cargos).
- **Os textos das permissões no catálogo** ainda dizem "Tempos por pessoa" (a da presença) e "painel de pessoas": não mexi para não tocar no catálogo; trocar o texto é uma linha cada, quando o dono quiser.
- A conferência na tela da visão do operador e do João Lucas com "Ver como esta pessoa vê" (passo 8).

### Aguardando decisão do dono
As provisórias D-841…D-846 e a permissão de Qualidade.

### Próximo passo sugerido
O terceiro dos "3 pontos" do mapa "depois", se ainda não tiver frente própria.
