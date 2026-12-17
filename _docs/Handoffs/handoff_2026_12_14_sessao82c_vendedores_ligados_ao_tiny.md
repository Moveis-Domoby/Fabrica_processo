---
titulo: Handoff — 2026-12-14 — SESSAO-82c Vendedores ligados ao Tiny
tipo: handoff
data: 2026-12-14
atualizado: 2026-12-14
tags: [handoff, sessao, area/acesso-usuarios, area/comercial]
---

# 📋 Handoff — 14/12/2026 — SESSAO-82c · Gabriel e Géssica ligados ao Tiny; a Géssica sem o tablet

Demanda: [[SESSAO-82c - Vendedores Ligados ao Tiny]] · diário: [[SESSAO-82c]].

## 1. O que o dono pediu
Às duas perguntas da 82 ("quem liga o vendedor do Tiny" e "tiro o tablet da Géssica?"), em 14/12/2026, 22:15: **"2 - Faz voces mesmo" / "3 - Pode tirar"**.

## 2. O que foi feito
Uma atualização do banco **só de dados**: o Gabriel passa a ser o vendedor "Morais" do Tiny e a Géssica, a "Gessica" — com isso o Painel do vendedor mostra a cada um os próprios clientes abertos. A Géssica perde o acesso pessoal ao modo tablet (o resto do acesso dela não muda). As duas mudanças ficam na trilha, com a frase do dono. Detalhe no [[SESSAO-82c|diário]].

## 3. Como testar, passo a passo
Depois de ligado (abaixo): Configurações › Equipe › ficha do Gabriel → "Vendedor no Tiny" mostra "Morais"; a da Géssica mostra "Gessica". Na ficha da Géssica, as permissões não têm mais "abrir o modo tablet". Super admin › Auditoria: duas linhas da ligação ao Tiny e uma da mudança de permissão da Géssica, com o motivo.

## 4. Critérios de aceite
- ✅ Roda duas vezes sem erro; a segunda não muda nada nem grava trilha (bloco 11 das provas; e a bateria antiga aplica todas as atualizações duas vezes).
- ✅ Com duas pessoas que imitam o cadastro real: códigos ligados, só o tablet saiu, conta pronta recalculada pelo gatilho (igual à conta do motor), a trilha com as duas mudanças.
- ✅ Nome repetido, nome não achado, pessoa sem o cargo Vendedor e código já usado: falha com a frase e nada muda (4 provas).
- ✅ Bateria do banco, lint, tipos e testes — números na seção 8.
- ✅ Cofre: diário, este handoff, a Ordem das Sessões, verificador.

## 5. Decisões
Do dono (14/12, 22:15) — sem decisão nova. A [[D-626 - A pessoa ligada ao vendedor do Tiny pelo codigo|D-626]] (provisória) é a que a ligação usa. Escolha técnica: pessoa já ligada a **outro** código faz a atualização falhar (não sobrescreve).

## 6. O que está no ar e o que não está
Nada no ar: tudo no ramo. **A ordem de ligar (o publicador):**

**Condições** — só **depois da 81 e da 82 no ar** (a 82b não é condição) e só **entre 22h e 5h**. Faltou uma? Pare sem perguntar. ✅ conferido pela fila em 15/12/2026, 00:03 — 81 no ar (0), 82 no ar (1 e 9).
- 81 no ar: `select count(*) from information_schema.columns where table_schema='public' and table_name='plt_usuarios' and column_name in ('papel','modulos','super_admin','pode_auxiliar')` = **0**.
- 82 no ar: `select count(*) from information_schema.columns where table_schema='public' and table_name='plt_usuarios' and column_name='vendedor_tiny_id'` = **1** e `select array_length(permissoes,1) from plt_cargos where tipo='cargo' and chave='vendedor'` = **9**.

**Conferências de antes** (`consultar`, só leitura):
1. As duas pessoas, uma vez cada, ativas e Vendedor, sem código e a Géssica com o ajuste:
   `select u.nome, u.ativo, c.chave, u.vendedor_tiny_id, 'modos.tablet.abrir' = any(u.permissoes_extra) as tablet_extra, 'modos.tablet.abrir' = any(u.permissoes_efetivas) as tablet_conta from plt_usuarios u join plt_cargos c on c.id = u.cargo_id where translate(lower(btrim(regexp_replace(u.nome,'\s+',' ','g'))),'áéíóúâêôãõç','aeiouaeoaoc') in ('gabriel ferreira de morais','lisandra gessica')`
   → **2 linhas**, `ativo` true, `vendedor`, código vazio; a Géssica `tablet_extra` = true. (Outra coisa → pare.) ✅ 15/12/2026, 00:27 — bateu.
2. Ninguém com os dois códigos: `select count(*) from plt_usuarios where vendedor_tiny_id in ('968751856','1041888907')` = **0**. ✅ 0.
3. Guardar a foto das **outras** pessoas e da trilha: `select count(*) as outras, md5(string_agg(id::text||'/'||coalesce(vendedor_tiny_id,'')||'/'||array_to_string(permissoes_extra,',')||'/'||array_to_string(permissoes_efetivas,','), '|' order by id)) as impressao from plt_usuarios where translate(lower(btrim(regexp_replace(nome,'\s+',' ','g'))),'áéíóúâêôãõç','aeiouaeoaoc') not in ('gabriel ferreira de morais','lisandra gessica')`; `select count(vendedor_tiny_id) as ligados from plt_usuarios`; `select acao, count(*) from plt_logs_atividade where acao in ('usuario_vendedor_tiny','permissoes_da_pessoa') group by 1`. ✅ outras 25, impressão 89d8114d…1fb, ligados 0, trilha: permissoes_da_pessoa 34, usuario_vendedor_tiny nenhuma.

**Banco** — com `--so 20261214230000_plt_82c_vendedores_tiny.sql --dados-autorizados` citando "o pedido da SESSAO-82c, seção 'A autorização do dono' (14/12/2026, 22:15: '2 - Faz voces mesmo' / '3 - Pode tirar')". **Muda dado:** grava o código do Tiny em duas pessoas, tira um ajuste de uma e grava 3 linhas na trilha. Nenhuma estrutura. ✅ ligado pela fila em 15/12/2026, 00:30 (só esta atualização; integração do Tiny intacta).
- Se falhar com "Não achei…", "Há N pessoas…" ou "…já está ligado a…": **nada mudou**; pare e relate a frase.

**Conferências de depois:**
1. A consulta 1 de novo: Gabriel `968751856`, Géssica `1041888907`, `tablet_extra` = false **e** `tablet_conta` = false.
2. As consultas 3 de novo: `outras` e `impressao` **iguais**; `ligados` subiu 2; na trilha, `usuario_vendedor_tiny` +2 e `permissoes_da_pessoa` +1. ✅ 15/12/2026, 00:31 — bateu: Gabriel 968751856, Géssica 1041888907, os dois sem o tablet no extra e na conta; outras 25 com a impressão igual; ligados 2; trilha 35 (+1) e 2 (+2).
3. Não precisa rodar de novo: a idempotência está provada na bateria (uma 2ª rodada não muda nada nem grava trilha).

**Funções do servidor:** nenhuma. **Site:** nenhum (só o cofre, que não publica). ✅ 15/12/2026: nenhuma função; o cofre subiu com a main.
**Plano de volta:** na Equipe, tirar o "Vendedor no Tiny" das duas fichas; nas permissões da Géssica, dar de novo "abrir o modo tablet" (tudo pela tela, com trilha).

## 7. Desempenho
Sem tela nem porta nova. A atualização toca 2 linhas pela chave do cargo e pelo nome (tabela de ~30 pessoas), com `lock_timeout` de 5 s.

## 8. O cofre
Demanda, diário, este handoff, a linha em [[MOC - Sessoes e Handoffs]], a Ordem das Sessões e o bloco do banco em [[Banco - Usuarios Acesso e Logs]]. 

**Resultados (14/12):**
- `npm run test:banco` **verde**: TUDO VERDE (as atualizações duas vezes, integração intacta) · PERMISSÕES VERDES 207 conferências e 6227 chamadas da matriz (eram 195; +12 do bloco 11) · ESPIÃO VERDE 109 · VARREDURA DE ESCRITA VERDE 38.
- `npm run lint` verde · `npm test` 195 arquivos, 1634 testes verdes · `npm run build` (com os tipos) verde.
- As consultas de antes e depois deste handoff rodadas no banco local: todas executam.
- Verificador: **zero erro** (20 avisos antigos; a nota do banco de usuários já estava acima do teto).
- Na revisão, a bateria antiga deu 2 falhas sensíveis à carga da máquina (o tempo da lista da Programação e a ordem das conversas fixadas do chat), fora do que esta frente toca; aqui, com a máquina livre, ela deu verde. **O publicador roda `npm run test:banco` de novo com a máquina livre antes de ligar.**

## 9. Ficou pendente
Nada desta demanda.

### Aguardando decisão do dono
Nenhuma.

### Próximo passo sugerido
Ligar junto com a 82 (na mesma madrugada, logo depois dela).
