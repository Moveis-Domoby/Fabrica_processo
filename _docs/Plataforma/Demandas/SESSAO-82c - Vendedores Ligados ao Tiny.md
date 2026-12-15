---
titulo: "SESSAO-82c — Gabriel e Géssica ligados ao vendedor do Tiny, e a Géssica sem o acesso pessoal ao modo tablet"
tipo: demanda
status: entregue no ramo
data: 2026-12-14
atualizado: 2026-12-14
tags: [plataforma, demanda, permissoes, comercial, area/acesso-usuarios, area/comercial]
---

> Gravada pela fila do Escritório em 14/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-82c-vendedores-ligados-ao-tiny-prompt-claude-code.md`). Nasce da [[SESSAO-82 - Painel do Vendedor - Programacao da Rota]].

# 🎯 SESSAO-82c — Os dois vendedores ligados ao Tiny e a Géssica sem o tablet

**Origem:** as duas perguntas abertas no reporte da 82. O dono respondeu ao Cowork no chat em **14/12/2026, 22:15**.

## A autorização do dono (texto fiel)
O Cowork perguntou: "Ligar Gabriel ao 'Morais' e Géssica à 'Gessica' do Tiny: autorizo o publicador a fazer ou você faz na Equipe?" e "A Géssica tem um acesso pessoal ao modo tablet que não vem do cargo e ficou com ela. Tiro?". O dono: **"2 - Faz voces mesmo" / "3 - Pode tirar"**.

## O que fazer
Uma atualização do banco **só de dados**, idempotente, depois das da 82b (a partir de `20261214230000`):
1. Ligar **Gabriel Ferreira de Morais** → `968751856` ("Morais") e **Lisandra Gessica** → `1041888907` ("Gessica - vendedora", "Gessica"), achando cada uma pelo cadastro (nome, cargo Vendedor, ativa) — **exatamente uma**; zero, mais de uma ou o código já em outra pessoa → falha com frase em português e nada muda.
2. Tirar da Géssica **só** o ajuste pessoal "abrir o modo tablet"; a conta pronta recalculada pelo caminho da casa (o gatilho), nunca à mão.
3. As duas mudanças na trilha, com a frase do dono como motivo.

**Fora:** qualquer outra pessoa (o Felipe saiu), os cargos, capacidade, caminhões, telas, o Tiny.

## Critérios de aceite
- Roda duas vezes sem erro e sem mudar nada na segunda.
- No teste, com duas pessoas que imitam o cadastro real: códigos ligados, a Géssica perde só o tablet, a conta pronta recalculada, a trilha com as duas mudanças.
- Nome repetido ou código já usado: falha clara, nada muda.
- Bateria do banco verde (permissões, espião, varredura de escrita), lint, tipos, testes.
- Cofre: diário curto, handoff com as conferências de antes e depois, a linha na Ordem das Sessões, verificador com zero erro.

## Para o publicador
Só depois da 81 e da 82 no ar (a 82b não é condição); só entre 22h e 5h; mudança de dado autorizada pela seção acima. As conferências: [[handoff_2026_12_14_sessao82c_vendedores_ligados_ao_tiny]].
