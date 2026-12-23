---
titulo: "SESSAO-83 — diário: Painel do vendedor, Meus clientes e Meus resultados"
tipo: execucao
data: 2026-12-23
atualizado: 2026-12-23
tags: [execucao, sessao, area/comercial, painel-do-vendedor]
---

# SESSAO-83 · diário

Demanda: [[SESSAO-83 - Painel do Vendedor - Clientes e Resultados]] · handoff: [[handoff_2026_12_23_sessao83_painel_do_vendedor_clientes_e_resultados]] · decisões [[D-719 - O dado do Painel do vendedor mora em tabelas proprias|D-719]]…[[D-723 - Os detalhes de Meus resultados e o ao vivo de Meus clientes|D-723]].

Modo fila (Escritório, 23/12/2026, manhã): sem o dono na conversa; o entendimento e as dúvidas foram para o reporte e as escolhas viraram provisórias. Frente nasceu da main da publicação da 88 (`3b4805f`). Número 83 livre (conferido em todas as mesas; D-719…D-723 livres).

## Leitura
Camada 1 (CLAUDE.md + Regras de Ouro), o pedido duas vezes, os anexos (design 1–3, a fonte do design, a conferência — **nada dos anexos entrou no git**), MOC Comercial, Dicionário de Métricas, Banco - Comercial, handoffs 82, 82b, 82c, 82d, Como Funcionam as Permissões. No banco (pelas migrations): `fn_vagas_quem`, `fn_vendedor_do_pedido`, `fn_data_entrega`, `fn_eh_retirada`, `vw_pedidos_vivos(_regra)`, `vw_pedido_prontidao`, `vw_endereco_entrega`, `vw_entregue_em_parte`, `vw_itens_producao`, `fn_comercial_vendas_de`, os gatilhos do Comercial, `plt_cards.entrega_em`, o fato `entrega_nao_realizada` (motivo, data_combinada), `fn_aviso_pode_ouvir`.

## Decisões técnicas
- **O derivado em 4 tabelas próprias com gatilhos próprios** (D-719): os gatilhos do Comercial não ouvem situação, marcadores, vendedor nem documento — recriá-los mexeria no que "não pode mudar". Tabela por pedido + vendedor × pessoa + vendedor × dia: as portas leem o mesmo tanto qualquer que seja o volume.
- **A pessoa é opaca** (md5 da chave): o documento e o telefone não vão no endereço da janela.
- **O grupo** se calcula para todos os vivos do vendedor sem a prontidão (a conta cara), que só entra para a retirada (decide o grupo 5) e para as 50 linhas da página (a frase).
- **Cursor**: "Pedido em aberto" pela chave (grupo, previsto, data, número); "sem comprar" por (total, pessoa); "todos" por (última compra, pessoa) — índices batendo com a ordem (duas consultas, uma por ordem, para o índice servir).
- **Ao vivo**: os canais `plt-aviso:painel` e `plt-aviso:vagas` que já existem (o vendedor já ouve os dois), sem relógio; tipo `AreaAoVivo` ganhou `'vagas'`.
- **O seletor "Ver como"** mora no Painel (estado comum às três abas); a Programação recebe por propriedade e mantém o "Todos".
- **As duas abas em pedaços próprios** (`lazy`): MeusClientes 3,9 KB e MeusResultados 3,0 KB comprimidos; o Painel 11,1 KB.

## Arquivos
- `supabase/migrations/20261223100000_plt_83_vendedor_clientes_resultados.sql`
- `supabase/testes/blocos/sessao-83-painel-vendedor-clientes.mjs` (+ a chamada em `testar-migrations.mjs`; as 4 tabelas na lista de "outras frentes" de `permissoes/espiao.mjs`)
- `src/comercial/vendedor/{api.ts, api.test.ts, MeusClientes.tsx, JanelaDoCliente.tsx, MeusResultados.tsx}`, `src/comercial/paginas/PainelVendedor.tsx`, `src/comercial/vagas/ProgramacaoDaRota.tsx` (o seletor por propriedade), `src/lib/aoVivo.ts` (`'vagas'`)
- Vitrine: `vite.vitrine83.config.ts`, `vitrine-s83/` (PGlite com todas as migrations e dados **inventados**)

## Erros e como foram resolvidos
- `gin_trgm_ops` não existe sem esquema → `extensions.gin_trgm_ops` (como a migration 86 do Comercial).
- `select array_agg(...) into record` dá nomes de campo imprevisíveis → três variáveis de array.
- `order by case … end` não usa índice → um ramo por ordem.
- Prova: o regex de "rastro do B" pegava "5555" num telefone da A → rastro só com valores exclusivos do B.
- Bloco sozinho verde, bateria inteira vermelha: a pessoa criada sem recalcular a conta de permissões (outro bloco mexe no cargo antes) → o `update` de cargo/extra/tirada depois do insert, como o bloco da 82d ([[Memoria - Front Telas e React 2#E-471|E-471]]).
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

