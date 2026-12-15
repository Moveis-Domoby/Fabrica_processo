---
titulo: "SESSAO-82c — diário de execução"
tipo: execucao
data: 2026-12-14
atualizado: 2026-12-14
tags: [execucao, sessao, area/acesso-usuarios, area/comercial]
---

# 📓 SESSAO-82c — diário (fila do Escritório, 14/12/2026)

Demanda: [[SESSAO-82c - Vendedores Ligados ao Tiny]] · Handoff: [[handoff_2026_12_14_sessao82c_vendedores_ligados_ao_tiny]].
Ramo `sessao-82c-vendedores-ligados-ao-tiny`, nascido da 82 (`9c09147`). Modo fila. A mudança de dado está autorizada pelo dono (14/12, 22:15) no próprio pedido.

## O arquivo
`supabase/migrations/20261214230000_plt_82c_vendedores_tiny.sql` — um bloco só (`do`), sem estrutura:
- **Acha** cada pessoa por nome normalizado (minúscula, sem acento, espaço único) + `cargo_id` do cargo `vendedor` + `ativo`. Confere **tudo antes de mudar**: 0 → "Não achei … Nada foi mudado."; >1 → "Há N pessoas … não sei qual ligar."; código em outra pessoa → "O vendedor do Tiny … já está ligado a …"; a pessoa já ligada a OUTRO código → falha também (não sobrescreve).
- **Liga** `plt_usuarios.vendedor_tiny_id` só onde está vazio e grava a trilha como a porta da Equipe (`plt_fn_pessoa_vendedor_tiny_definir`): `acao = 'usuario_vendedor_tiny'`, `contexto {alvo_id, alvo, antes, depois, motivo, por_sistema}`, `usuario_id` nulo (sistema).
- **Tira** `modos.tablet.abrir` de `permissoes_extra` da Géssica com `array_remove` (a ordem dos outros ajustes fica), com `plt.permissoes_motivo` = a frase do dono — o mesmo caminho da SESSAO-81: o gatilho `plt_usuarios_permissoes` recalcula `permissoes_efetivas`; `plt_usuarios_permissoes_trilha` grava `permissoes_da_pessoa` com antes, depois e motivo.
- **Banco sem nenhum Vendedor ativo** (o banco vazio da bateria antiga): só o aviso, nada a fazer. Em produção há Vendedores, então "nome não achado" falha.

## A prova
`supabase/testes/permissoes/provas.mjs`, **bloco 11** (a atualização fica fora da montagem e roda no bloco, para provar o antes e o depois): o antes; 4 casos que falham sem mudar nada (nome repetido com acento e espaço a mais, nome trocado, pessoa sem o cargo Vendedor, código já do Augusto); a rodada de verdade (códigos, só o tablet saiu, conta pronta = a conta do motor, `fn_usuario_pode` = não, a trilha das duas mudanças com a frase, nenhuma outra pessoa mudou); a segunda rodada sem mudar nada nem gravar trilha.
- O retrato do teste (`retrato.mjs`) ganhou o **nome real** das duas pessoas (`nome` opcional; o login continua o mesmo); as três provas que montam o retrato (`provas`, `espiao`, `espiao-escrita`) gravam `r.nome ?? r.usuario`.

## Resultados
- `npm run test:banco`: TUDO VERDE · PERMISSÕES VERDES 207 (+12) / 6227 chamadas · ESPIÃO VERDE 109 · VARREDURA DE ESCRITA VERDE 38.
- `npm run lint` verde · `npm test` 1634 verdes (195 arquivos) · `npm run build` verde.
- As consultas do handoff rodadas no banco local: todas executam.
- Verificador: zero erro, 20 avisos antigos.
- Revisão r1: o resumo dos resultados faltava no handoff (só apontava para o reporte da fila) — corrigido; as consultas do handoff passaram a juntar espaço repetido, como a atualização.

## Erros e correções
- O primeiro rascunho reordenava os extras da Géssica (`array(... order by x)`); trocado por `array_remove`, para "nenhum outro ajuste muda" valer até na ordem.
