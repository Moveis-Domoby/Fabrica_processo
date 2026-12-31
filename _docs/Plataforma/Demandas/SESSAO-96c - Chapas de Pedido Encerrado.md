---
titulo: "SESSAO-96c — Chapas: o projeto de pedido encerrado sai da lista \"a cortar\""
tipo: demanda
status: entregue no ramo
data: 2026-12-30
atualizado: 2026-12-30
tags: [plataforma, demanda, factory, corte, area/kanban-producao, area/tablet-tv, area/produtos]
---

> Gravada pela fila do Escritório em 30/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-96c-chapas-de-pedido-encerrado-prompt-claude-code.md`), copiado aqui sem reescrever. Diário: [[SESSAO-96c]] · handoff: [[handoff_2026_12_30_sessao96c_chapas_de_pedido_encerrado]] · decisão: [[D-890 - O projeto de corte se encerra quando todos os pedidos dele se encerram|D-890]] ⏳ · banco: [[Banco - Cortes do FACTORY]] · mapas: [[MOC - Kanban e Producao]] · [[MOC - Tablet e TV]] · [[MOC - Produtos]] · a sessão de origem: [[SESSAO-96 - Corte no Card]].

# 🎯 SESSAO-96c — Chapas: pedido encerrado sai da lista "a cortar"

**Origem:** falha achada pelo Cowork em 30/12/2026, com o corte no card já no ar e ainda sem nenhum projeto.
**Número:** 96c (a 96b está guardada para a etiqueta do corte).
**Frente:** `sessao-96c-chapas-de-pedido-encerrado`. Nasce da main mais nova (`origin/main`).
**A demanda não existe no cofre.** Este pedido é a demanda inteira. Grave-a em `_docs/Plataforma/Demandas/SESSAO-96c - Chapas de Pedido Encerrado.md` e acrescente a linha na Ordem.

## O pedido do dono
O Cowork explicou a falha, propôs a regra abaixo e perguntou: "Posso mandar para a fila o conserto da tela 'Chapas', para subir antes de ligar os projetos do Factory?"
> **30/12, 19:25** — "cONTINUE"

## A falha
A tela "Chapas" chama de "a cortar" toda chapa que ninguém marcou, **sem olhar o pedido** (`plt_fn_chapas_lista`: a lista, a próxima página e a ocupação). Quando o n8n for ligado, a primeira rodada manda todos os projetos do Drive, e a maioria já foi produzida:

| Projeto | Pedido | Situação em 30/12 | Peças |
|---|---|---|---|
| 0068 | 14214 | Entregue | 3 concluídas e arquivadas |
| 0069 | 14218 | Entregue | 1 arquivada **sem** conclusão |
| 0074 | 14231 e 14242 | Entregues | 11 concluídas e arquivadas |
| 0081 | 14248 | Preparando envio, liberado por completo | 2 concluídas, não arquivadas |
| 0071 | 14025 | Preparando envio | nenhuma ainda (só o card do PCP) |

A CNC e a SECC veriam trabalho que não existe, e a ocupação da máquina sairia inflada. Só o 14025 está de fato por cortar.

## Leitura da sessão
- **Mapas:** [[MOC - Kanban e Producao]] · [[MOC - Tablet e TV]] · [[MOC - Produtos]]
- **Notas:** [[SESSAO-96 - Corte no Card]] · [[Banco - Cortes do FACTORY]] · [[PLT - Lei de Desempenho e Escala]] · o handoff da 96
- **No código:** `supabase/migrations/20261224170000_plt_96_cortes.sql` · `src/kanban/corte/` (`PainelChapas.tsx`, `BlocoCorteDoCard.tsx`, `api.ts`, `corte.ts`) · `supabase/testes/blocos/sessao-96-cortes.mjs` · `vitrine-s96/`

## O que fazer

### Frente 1 · A regra: quando o projeto está encerrado
Um projeto de pedido está **encerrado** quando **todos** os pedidos ligados a ele estão encerrados. Um pedido, nesta ordem:
1. **tem peça viva** (card de unidade não concluído, não cancelado e não arquivado) → **aberto**, mesmo entregue. É o caso da troca e da reposição: a peça nova precisa de corte;
2. está **Entregue** ou **Cancelado** → encerrado;
3. foi **liberado por completo** no PCP e não tem peça viva → encerrado (a produção acabou);
4. qualquer outro caso → **aberto**. É o do pedido que ainda está no PCP e o do **liberado em parte**: as peças liberadas já saíram, mas falta liberar o resto, e a chapa dele ainda vai ser cortada. Em 30/12 há um pedido real assim.

- **Projeto de pedido sem nenhum pedido ligado** (alguém desligou): aberto.
- **Minimarcenaria:** nunca encerra sozinha, porque não tem pedido no sistema.
- **A regra mora num lugar só** no banco. A lista, a próxima página, a ocupação e o detalhe usam a mesma.
- **Peça do modo espião** não abre nem fecha projeto real, e o contrário também.
- **Confira no banco vivo, só lendo,** como a peça cancelada e a peça de troca ficam guardadas hoje, e ajuste a leitura de "viva" se preciso. O sentido da regra não muda.

### Frente 2 · A tela
- **Projeto encerrado sai** da lista "a cortar", da ocupação e da conta das chapas da máquina.
- **Continua achável:** o filtro de hoje, "Mostrar também os já cortados", passa a "Mostrar também os já cortados e os de pedido encerrado". O cartão traz um selo com o motivo: "Pedido entregue", "Pedido cancelado" ou "Produção concluída".
- **Nada é marcado como cortado sozinho.** Chapa sem marca em projeto encerrado aparece como **"sem registro de corte"**, na tela e no bloco "Corte" da janela do card, no lugar de "a cortar". Não invente quem cortou nem quando.
- Marcar e desfazer continuam funcionando no encerrado, para quem quiser acertar a história.
- **A mesma quantidade de requisições de hoje.** Nenhum aviso ao vivo novo: a lista relê ao abrir e nos avisos que já existem.

## Fora do escopo
- A etiqueta do corte (96b), a carga dos projetos, o n8n e a chave.
- Marcar todas as chapas de uma vez (Minimarcenaria antiga).
- Ler o histórico de cortes da CNC.
- Mover card sozinho.

## Critérios de aceite
- [ ] Na bateria, os cinco casos da tabela: só o do 14025 fica "a cortar".
- [ ] Pedido entregue com peça de troca viva: o projeto **volta** para "a cortar".
- [ ] Pedido liberado em parte, com as peças liberadas já concluídas: continua "a cortar".
- [ ] Projeto com dois pedidos, um entregue e um em produção: "a cortar".
- [ ] Pedido cancelado: sai, com o selo certo.
- [ ] Minimarcenaria e projeto sem pedido ligado: iguais a hoje.
- [ ] A ocupação é igual à soma da lista inteira, página por página, com encerrados no meio. Nenhuma página vem curta ou pula projeto.
- [ ] Com o filtro ligado, todos aparecem, e a chapa sem marca do encerrado diz "sem registro de corte".
- [ ] Nenhuma chapa e nenhum fato gravado pela atualização do banco.
- [ ] Ensaio ×100 (900 projetos, 5.400 chapas, metade com pedido encerrado): a lista dentro do teto, sem varredura inteira.
- [ ] Prints na vitrine a 1280, 1024×768 (tablet) e 390, com o filtro ligado e desligado.
- [ ] tsc, lint, testes, build e a bateria do banco verdes. Verificador do cofre com zero erro.

## Cofre
- A demanda, a linha na Ordem, o diário e o handoff com "como testar passo a passo".
- Uma decisão **provisória**: quando o projeto de corte se encerra (a regra da Frente 1).
- Uma lição: lista "a fazer" alimentada por fonte de fora precisa olhar o que já terminou antes da primeira carga.

## Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.** O que faltar e for reversível vira decisão provisória registrada.
- **A atualização do banco** fica só escrita em arquivo, com carimbo depois da última da main **e** das frentes 100 (bolinha do setor) e 101 (Comercial sem cancelados), que estão publicando agora.
- **Bateria do banco: uma por vez no PC.** Ela leva uns 24 minutos, e duas juntas reprovam os testes de velocidade. Antes de rodar, veja se há outra no ar (processo do node com `testar-migrations`) e espere acabar. A 101 e a 100 estão publicando e têm a preferência.
- **Como esperar:** rode em segundo plano, gravando em arquivo com uma linha de fim, e espere **em primeiro plano**, com comandos de no máximo 9 minutos. Nunca encerre o turno dizendo que está esperando.
- **Reprovou só velocidade, em teste que esta frente não toca:** não repita a bateria inteira. Rode o bloco com `so-bloco.mjs`, com o PC livre, e registre.
- **Reporte:** `_escritorio/handoffs/sessao-96c-chapas-de-pedido-encerrado-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.
- **ClickUp:** não se usa mais.
- Texto para o dono sempre em português de gente, sem códigos.

## Para o publicador
- **Quando:** de dia ou de noite, liberado pelo dono em 29/12, às 17:01. **Nada no banco entre 18h e 18h40** (a mensagem da véspera).
- **Ordem:** banco → site. Nenhuma função do servidor, nenhum n8n.
- **Antes de aplicar (só leitura):** o corpo vivo das funções que a frente troca é o mesmo de origem. Se for diferente, pare. Anote quantos projetos e chapas existem (em 30/12, às 19:15: zero).
- **Depois:** a lista das duas máquinas abre; as contagens de projetos, chapas e marcas são as mesmas de antes.
- **Dados:** nenhum é gravado, mudado ou apagado. Se o reporte disser outra coisa, pare e pergunte.
- **Não rode a carga dos projetos.** Ela fica para depois, pelo n8n, com o dono.
