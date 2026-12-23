---
titulo: "SESSAO-83 — diário: Painel do vendedor, Meus clientes e Meus resultados"
tipo: execucao
data: 2026-12-23
atualizado: 2026-12-23
tags: [execucao, sessao, area/comercial, painel-do-vendedor]
---

# SESSAO-83 · diário

Demanda: [[SESSAO-83 - Painel do Vendedor - Clientes e Resultados]] · handoff: [[handoff_2026_12_23_sessao83_painel_do_vendedor_clientes_e_resultados]] · decisões [[D-728 - O dado do Painel do vendedor mora em tabelas proprias|D-728]]…[[D-732 - Os detalhes de Meus resultados e o ao vivo de Meus clientes|D-732]].

Modo fila (Escritório, 23/12/2026, manhã): sem o dono na conversa; o entendimento e as dúvidas foram para o reporte e as escolhas viraram provisórias. Frente nasceu da main da publicação da 88 (`3b4805f`). Número 83 livre (conferido em todas as mesas; D-728…D-732 livres).

## Leitura
Camada 1 (CLAUDE.md + Regras de Ouro), o pedido duas vezes, os anexos (design 1–3, a fonte do design, a conferência — **nada dos anexos entrou no git**), MOC Comercial, Dicionário de Métricas, Banco - Comercial, handoffs 82, 82b, 82c, 82d, Como Funcionam as Permissões. No banco (pelas migrations): `fn_vagas_quem`, `fn_vendedor_do_pedido`, `fn_data_entrega`, `fn_eh_retirada`, `vw_pedidos_vivos(_regra)`, `vw_pedido_prontidao`, `vw_endereco_entrega`, `vw_entregue_em_parte`, `vw_itens_producao`, `fn_comercial_vendas_de`, os gatilhos do Comercial, `plt_cards.entrega_em`, o fato `entrega_nao_realizada` (motivo, data_combinada), `fn_aviso_pode_ouvir`.

## Decisões técnicas
- **O derivado em 4 tabelas próprias com gatilhos próprios** (D-728): os gatilhos do Comercial não ouvem situação, marcadores, vendedor nem documento — recriá-los mexeria no que "não pode mudar". Tabela por pedido + vendedor × pessoa + vendedor × dia: as portas leem o mesmo tanto qualquer que seja o volume.
- **A pessoa é opaca** (md5 da chave): o documento e o telefone não vão no endereço da janela.
- **O grupo** se calcula para todos os vivos do vendedor sem a prontidão (a conta cara), que só entra para a retirada (decide o grupo 5) e para as 50 linhas da página (a frase).
- **Cursor**: "Pedido em aberto" pela chave (grupo, previsto, data, número); "sem comprar" por (total, pessoa); "todos" por (última compra, pessoa) — índices batendo com a ordem (duas consultas, uma por ordem, para o índice servir).
- **Ao vivo**: os canais `plt-aviso:painel` e `plt-aviso:vagas` que já existem (o vendedor já ouve os dois), sem relógio; tipo `AreaAoVivo` ganhou `'vagas'`.
- **O seletor "Ver como"** mora no Painel (estado comum às três abas); a Programação recebe por propriedade e mantém o "Todos".
- **As duas abas em pedaços próprios** (`lazy`): MeusClientes 3,9 KB e MeusResultados 3,0 KB comprimidos; o Painel 11,1 KB.

## Arquivos
- `supabase/migrations/20261223200000_plt_83_vendedor_clientes_resultados.sql`
- `supabase/testes/blocos/sessao-83-painel-vendedor-clientes.mjs` (+ a chamada em `testar-migrations.mjs`; as 4 tabelas na lista de "outras frentes" de `permissoes/espiao.mjs`)
- `src/comercial/vendedor/{api.ts, api.test.ts, MeusClientes.tsx, JanelaDoCliente.tsx, MeusResultados.tsx}`, `src/comercial/paginas/PainelVendedor.tsx`, `src/comercial/vagas/ProgramacaoDaRota.tsx` (o seletor por propriedade), `src/lib/aoVivo.ts` (`'vagas'`)
- Vitrine: `vite.vitrine83.config.ts`, `vitrine-s83/` (PGlite com todas as migrations e dados **inventados**)

## Erros e como foram resolvidos
- `gin_trgm_ops` não existe sem esquema → `extensions.gin_trgm_ops` (como a migration 86 do Comercial).
- `select array_agg(...) into record` dá nomes de campo imprevisíveis → três variáveis de array.
- `order by case … end` não usa índice → um ramo por ordem.
- Prova: o regex de "rastro do B" pegava "5555" num telefone da A → rastro só com valores exclusivos do B.
- Bloco sozinho verde, bateria inteira vermelha: a pessoa criada sem recalcular a conta de permissões (outro bloco mexe no cargo antes) → o `update` de cargo/extra/tirada depois do insert, como o bloco da 82d ([[Memoria - Front Telas e React 2#E-472|E-472]]).
- A vitrine: o cliente falso da Supabase sem `getChannels` (o canal ao vivo pede) → acrescentado.
- Tablet (768): o telefone com o ícone invadia a coluna do pedido → larguras fixas iguais em todos os grupos e o telefone menor abaixo de 1024.

## Comandos
`node supabase/testes/so-bloco.mjs sessao-83-painel-vendedor-clientes.mjs` (verde) · `npm run test:banco` · `npm run lint` · `npm run build` · `npm test` (211 arquivos, 1894 testes) · `npx vite --config vite.vitrine83.config.ts --port 5183`.

## Ensaio (bloco, banco local; 60 mil pedidos e 30 mil pessoas de um vendedor direto no derivado)
Pedidos em aberto p95 44,5 ms · sem comprar 22 ms · todos (3ª página) 21,7 ms · busca pelo nome 28,2 ms · janela 12,9 ms · resultados 37 ms. EXPLAIN: sem comprar e o período do vendedor pelos índices. **Falta** o ×100 com o EXPLAIN no banco real (a fila não toca o banco) — fica para o publicador.

## Rodada 2 (revisão r1, 23/12/2026)
- **O mês fechado comparava com o anterior cortado no tamanho do mês escolhido** (novembro × 1 a 30 de outubro): `v_ate_a` usava "os mesmos dias" também no mês fechado. Corrigido: no mês fechado, o "antes" é o mês anterior inteiro. A prova nova acha um mês de 30 dias depois de um de 31, grava um pedido no dia 31 e confere o período e os números de "antes" contra a consulta direta. Vitrine: "1 a 30 de novembro, comparado com 1 a 31 de outubro".
- **A dívida de "Pedido em aberto"** (p95 44–77 ms no ensaio local; a regra do pedido vivo) registrada em [[PLT - Lei de Desempenho - Dividas e Andamento 4]]. A pergunta ao dono (subir com a dívida ou esperar) foi feita pelo chat da sala e ficou sem resposta; o handoff manda o publicador parar antes do site se passar de 50 ms no real.
- Bateria inteira verde de novo (pedidos em aberto 57 ms nesta rodada).

## Rodada 3 (o ajuste do dono, 23/12/2026 — "sobe", 08:11)
- **A resposta que faltava:** acima de 50 ms no real, o publicador **sobe assim mesmo** e a dívida fica para acelerar depois (o dono mandou continuar às 17:14 com essa recomendação). O handoff e a dívida dizem isso; o bloqueio saiu.
- **O caminhão programado para depois da data prevista** ([[D-729 - A ordem dos grupos dos pedidos em aberto e a frase da situacao|D-729]], ↪️ 23/12): o grupo já ficava certo (previsto hoje/futuro + programado depois → Próximos dias; atrasado + programado → Atrasados). Mudou na própria atualização da 83 (ainda não ligada): `fn_vv_situacao` ganhou o 3º parâmetro `p_prevista` (as duas chamadas passam a prevista que a tela mostra, `fn_data_entrega`) e, quando o programado é depois de uma prevista que ainda não passou, a frase é "Previsto para hoje, sai em dd/mm" / "Previsto para dd/mm, sai em dd/mm", com destaque; a chave do cursor ganhou um caractere depois do grupo (0 = esse caso dentro de Próximos dias; 1 = o resto) — a ordem e o "Ver mais" andam juntos. A janela do cliente não repete "Previsto …" quando a frase já começa com ele.
- **"Todos" pela última compra com o próprio vendedor** ([[D-727 - Em Todos a ultima compra e a feita com o proprio vendedor|D-727]]): a ordem, o cursor, a data e os dias mostrados vêm de `ultima_com_ele`; o índice de "Todos" passou a ser `(vendedor, coalesce(ultima_com_ele) desc, pessoa)`. "Sem comprar" segue em `ultima_loja`.
- **Julho de 2026:** o dono confirmou (23/12, 08:05) que as vendas estão certas — todas da Géssica, o Gabriel estava de férias. A pendência saiu do handoff.
- **Provas novas no bloco:** os 4 casos (grupo, frase, destaque), os casos 1 e 2 primeiro em Próximos dias, o cursor de 1 em 1 na mesma ordem da lista inteira, "Todos" com a última compra com A (há 100 dias) e com B (há 10), o EXPLAIN de "Todos" pelo índice novo. O mês fechado contra o anterior inteiro e a prova A × B seguem verdes (89 respostas).
- **Portão:** lint e build ok; 211 arquivos e 1894 testes do site; `test:banco` inteira: TUDO VERDE, PERMISSÕES VERDES (207 conferências, 6916 chamadas), ESPIÃO VERDE (109), VARREDURA DE ESCRITA VERDE (38). Ensaio: pedidos em aberto 59,6 ms no bloco sozinho e 80,7 ms na bateria inteira (a dívida, subir assim mesmo); sem comprar 32, todos 33, busca 34, janela 12, resultados 53.
- **Vitrine:** dois pedidos novos (casos 1 e 2). Prints r3-01…r3-04 (computador, janela, celular, Todos).
- Arquivos: a atualização da 83, o bloco de provas, `JanelaDoCliente.tsx`, `vitrine-s83/bancoLocal.mjs`.
- Tropeços: a bateria inteira em segundo plano parou no tempo padrão de 10 min da ferramenta → rodada de novo com prazo maior; um texto com aspas simples dentro de `node -e '…'` quebrou o comando → o roteiro foi para um arquivo; um `cd` escapou numa busca do cofre (sem efeito, a pasta voltou sozinha) — reincidência da regra do `cd`, sem lição nova (a regra já existe).

## Rodada 4 (revisão r1 do ajuste, 23/12/2026)
- **A main com a 89 dentro do ramo:** merge de `origin/main` (`0c7bfd4`, o 3D no ar). Conflitos: `testar-migrations.mjs` (as duas linhas, a 89 antes), `supabase-fabrica-schema.sql` (os dois blocos; a 83 virou o item 64), a nota de lições de telas (as duas lições de cada lado) e os índices gerados (tomados da main e gerados de novo).
- **O carimbo:** a atualização desta sessão era `20261223100000`, o mesmo da 89 (já no banco real) → `20261223200000_plt_83_vendedor_clientes_resultados.sql`, citado no bloco de provas, na nota do banco, no esquema e no handoff (a busca pelo nome antigo no repositório não acha nada).
- **Os números:** a 89 publicou D-719…D-726, E-471 e A-372 antes de a 83 entrar → as decisões da 83 viraram [[D-728 - O dado do Painel do vendedor mora em tabelas proprias|D-728]]…[[D-732 - Os detalhes de Meus resultados e o ao vivo de Meus clientes|D-732]] (a ordem antiga: 719→728, 720→729, 721→730, 722→731, 723→732; a D-727 já era livre e ficou) e as lições [[Memoria - Front Telas e React 2#E-472|E-472]] e [[Memoria - Front Telas e React 2#A-373|A-373]]. Onde este diário diz "D-728…D-732 livres" na leitura, o número é o de hoje (na manhã eram 719…723).
- **Portão com as duas atualizações:** lint, build, 1924 testes do site, `test:banco` inteira verde (PERMISSÕES 207/6933, ESPIÃO 109, VARREDURA 38); ensaio: pedidos em aberto 68,4 ms. Vitrine (aplica todas as atualizações, a 89 inclusive): prints r4-01 e r4-02.
- Lição já registrada vale aqui (conferir a numeração em todas as mesas **e na main**, que anda enquanto a fila trabalha): a 83 nasceu antes da 89 subir.
