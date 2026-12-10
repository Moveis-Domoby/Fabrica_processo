---
titulo: "SESSAO-75 — diário: permissões, parte 2 (a 74 na main, o disparo e o modo espião)"
tipo: execucao
data: 2026-12-10
tags: [execucao, sessao-75, permissoes, espiao, comercial, area/acesso-usuarios]
---

# 📓 SESSAO-75 — o diário

Demanda: [[SESSAO-75 - Permissoes Juncao Disparo e Modo Espiao]] · Handoff: [[handoff_2026_12_10_sessao75_permissoes_parte2]] · Como usar: [[PLT - Como Funcionam as Permissoes]].

Feita pela fila do Escritório (sem o dono na conversa), na mesa `sessao-75-permissoes-juncao-disparo-espiao`, nascida da main de 10/12 (`89a9d09`; conferido: `origin/main` é ancestral e nada da mesa antes do primeiro commit). Numeração conferida no cofre da main: esta sessão usa **D-562 a D-570, E-416, E-417, A-314 e A-315** (e renumerou a E-413 da 74 para **E-415** — colidia com a da 78).

## Linha do tempo

1. **Frente 0 · a 74 na main de hoje** — os 9 commits da 74 com `git cherry-pick`, na ordem (o primeiro jeito, `--no-commit` em série, travou no primeiro conflito: [[Memoria - Git Shell e Windows 2#E-417|E-417]]). Conflitos:
   - `src/componentes/Layout.tsx`: a main (77) tinha posto "Interleads" no menu escrito à mão; a 74 troca o menu inteiro pela lista de telas. Ficou a da 74, e a Interleads entrou na lista de telas (`/configuracoes/interleads`, permissão `configuracoes.interleads.ver`).
   - `src/kanban/janela/AnexosDoCard.tsx`: a 73 refez a lista dos anexos (o "pode tirar" vem pronto do servidor); a 74 perguntava ao motor na tela. Ficou a da 73 — a pergunta foi para o servidor (`fn_anexos_do_card`, abaixo).
   - O cofre (ordem das sessões, memória de testes, índices, esquema): as duas versões juntas, nada perdido; os índices gerados de novo.
   - As 5 atualizações do banco da 74 renumeradas para `20261211100000…190000` (a primeira colidia com a `20261209100000` da 77), na mesma ordem; os roteiros (`gerar.mjs`, `inventario.mjs`, `provas.mjs`, `ponte.mjs`, `desempenho.mjs`) apontam para o corte novo.
   - `npm run permissoes:gerar` sobre a main de hoje: as portas mudadas pela 73 (`fn_pode_ler_anexo`, `plt_fn_card_janela`, `plt_fn_anexo_registrar`, `plt_fn_anexos`) tiveram a impressão digital renovada e as trocas casaram com a versão viva. O guarda apontou duas portas novas: `fn_anexos_do_card` (73) e `plt_fn_disparo_pedidos` (78) — entraram no mapa. A capa (`plt_fn_card_capa`) passou a perguntar `producao.card.capa`, que deixou de ser reservada e segue a regra de anexar ("hoje: todos").
   - A 77 não tem porta no banco (só colunas e a tabela da Interleads, fechada); as funções do servidor dela ficaram para a Frente 2.
   - Um commit só: `SESSAO-75: a 74 na main de hoje`.
2. **Frente 1 · as decisões de 10/12** — D-555, D-556 e D-558 vigentes (com a data); a lista da D-558 confere com a conversão, **menos o Vinícius**: a 74 tirava dele o modo tablet, que não está na lista aprovada → ficou como ajuste. O teste 21 (arquivado) saiu da lista. D-555 virou também gatilho (`plt_usuarios_so_o_dono_mexe_em_admin`) e o bloco 8c das provas (editar, PIN, permissões, cargo, senha, arquivar; o dono pode).
3. **Frente 2 · o Comercial e o disparo** — o catálogo botão a botão (15 permissões no Comercial, 2 na Interleads); a regra das três tabelas do disparo abre para qualquer botão e o gatilho `fn_lista_disparo_conferir` (agora em insert/update/delete das listas e dos membros) confere o de cada mudança; `plt_fn_servidor_pode` para as funções do servidor; `interleads` (catálogo = mensagem; estado = ver; ligar/desligar = ligar) e `disparar-membro-individual` (agora exige `comercial.listas.enviar_membro`, com a conferência local do login, `_shared/quem-chamou.ts`); o webhook segue sem pessoa, pelo segredo; o envio do relógio é sistema. O cargo Vendedor na conversão (Gabriel e Géssica). Os botões das listas, do painel e da Interleads perguntam ao motor; sem a permissão do custo, o disparo usa a tarifa vigente e o campo fica só para ler. Um commit para as Frentes 1 e 2 juntas (os arquivos se cruzam: a conversão e as provas).
4. **Frente 3 · o modo espião** — `20261211300000_plt_espiao.sql` (ver [[D-570 - O modo espiao a marca o guarda e a limpeza sem tabela nova|D-570]] e [[PLT - Como Funcionam as Permissoes]]). Decisões técnicas:
   - a lista das tabelas marcadas mora numa função (`fn_espiao_tabelas`) com o pai de cada uma — o guarda, a contagem e a limpeza leem dela;
   - a coluna nasce sem padrão e ganha o padrão em seguida ([[Memoria - Migrations Aplicador e Ensaio 2#A-315|A-315]]); o padrão é uma função em `public` que devolve só o teste de quem grava;
   - a limpeza em voltas, sem ordem escrita à mão ([[Memoria - Migrations Aplicador e Ensaio 2#A-314|A-314]]); antes das voltas, o que a máquina pendurou sem marca sai pelas chaves estrangeiras do catálogo;
   - as travas "não se apaga" das tabelas marcadas (eventos, logs, metas, presença, chat ×3, sugestões) ganharam a exceção só para linha marcada dentro da limpeza;
   - tabela fechada (RLS sem regra nenhuma: `plt_auxilios`, `plt_presenca_eventos`) não ganha a regra de leitura — ela continua fechada (a bateria antiga provava isso e pegou);
   - os testes abertos e os convites moram no registro de atividade (`espiao_aberto`, `espiao_convite`, `espiao_encerrado`), sem tabela;
   - encerrar só pela função do servidor (`autenticacao` → `espiao-encerrar`), que ainda apaga os logins e os arquivos; a conta temporária também (`espiao-conta`), com o login mostrado uma vez;
   - o "esquecido" (24 h) se encerra quando o dono abre a tela do Modo espião ([[D-563 - O teste esquecido se apaga sozinho depois de 24 horas sem gravacao|D-563]]).
5. **Frente 4 · as provas** — `supabase/testes/permissoes/espiao.mjs` (no `test:banco`), 76 conferências; e as provas das permissões com o Comercial, a D-555 e a lista aprovada.
6. **Frente 5 · o cofre** — esta nota, a demanda, a ordem, o handoff, as decisões, as lições, os blocos do banco, "Como funciona o modo espião", a regra no `CLAUDE.md` e no `regras-revisor.md` (pasta principal, fora do repositório).

## A medição ×100 (local)

| Porta · quem chama | Antes (ms) | Depois (ms) | Diferença | Dentro de um teste (ms) |
|---|---|---|---|---|
| o quadro do setor · admin | 63.0 | 63.7 | 1% | 164.9 |
| o quadro do setor · operador | 61.9 | 62.8 | 1% | 145.2 |
| o PCP · admin | 28.5 | 31.3 | 10% | 133.3 |
| o PCP · operador | 1.2 | 1.3 | 6% | 4.4 |
| a programação · admin | 181.6 | 203.1 | 12% | 826.4 |
| a programação · operador | 1.1 | 1.8 | 60% | 4.6 |
| o chat (a lista) · admin | 6.7 | 6.6 | -2% | 24.5 |
| o chat (a lista) · operador | 5.8 | 6.2 | 7% | 19.3 |
| a abertura · admin | 15.5 | 14.8 | -5% | 43.4 |
| a abertura · operador | 12.9 | 12.6 | -2% | 39.0 |

Fora do teste: no ruído (−5% a +12%). Dentro: 2 a 4× mais lento — dívida para a 76 (EXPLAIN no banco real).

## Erros e como foram resolvidos

- [[Memoria - Git Shell e Windows 2#E-416|E-416]] · o `$$` de uma função virou `$` ao trocar texto por roteiro → substituição como função.
- [[Memoria - Git Shell e Windows 2#E-417|E-417]] · `cherry-pick --no-commit` em série não continua depois de conflito.
- O teste do último pedido (78) esperava a frase "acesso ao módulo Comercial" — a porta nova pergunta ao motor com a mesma frase.
- A bateria antiga (bloco 95) provava que `plt_auxilios` é tabela fechada; a regra do espião a "abria" na contagem → a regra só entra onde já existe regra de leitura.
- A prova da conta temporária chamava o cargo por uma consulta feita como a chave de serviço (sem leitura em `plt_cargos`) → o id vem antes.

## O que ficou de fora (dívida, no handoff)

"Copiar para o teste"; o filtro nas 204 portas antigas que leem tabela marcada (a lista `espiao-divida.json`, que só diminui); o corte de cada gatilho que manda para fora e dos cálculos de tempo, presença e painéis para o marcado; o dono invisível na presença; os sinais ao vivo filtrados; a pasta `espiao/<id>/` nos envios de arquivo da tela; o ×100 dentro de um teste no banco real.

## Rodada 2 (10/12, a revisão pediu os furos do modo espião)

1. **Nada sai (o disparo)** — `disparar-membro-individual` recusa membro e lista do teste ("No teste, isto não sai do sistema."); `enviar-proximo-disparo` só pega lista e membro sem marca; e o banco recusa (gatilho `plt_espiao_disparo_nao_sai`) a lista do teste começar a disparar e o cliente do teste ser dado como enviado — vale para a chave de serviço também. A tela das listas, dentro do teste, desliga Enviar e Disparar com o aviso. Atualização `20261211310000_plt_espiao_nada_sai`.
2. **Nada sai (o resto)** — na mesma atualização: `fn_enfileirar_webhooks`, `fn_chat_push_mensagem`, `fn_automacoes_evento` (pulam linha marcada), `fn_chat_push_chamar`, `fn_automacoes_disparar`, `fn_tiny_pedido_enfileirar`, `fn_tiny_estoque_enfileirar` (pulam quem age num teste). Provas com a fila vazia e o controle fora do teste.
3. **Quem está fora não vê** — `scripts/permissoes/espiao-filtro.mjs` gera `20261211320000_plt_espiao_portas` (177 funções de leitura, com a trava; painéis "só o real"). A prova chama as 375 portas como três pessoas de fora, com os ids do teste (2.250 chamadas); sem a atualização ela falha em várias (abertura, avulsos, busca, janela do card, chat…). A dívida caiu de 204 para 105 (as portas que gravam). [[Memoria - Migrations Aplicador e Ensaio 2#A-317|A-317]].
4. **Nada conta** — `20261211330000_plt_espiao_nada_conta`: os gatilhos de presença (cards, eventos, auxílios, presença) e de tempo pulam a linha marcada. Os três gatilhos dos números do estoque são por comando (não por linha) e ficaram de fora (as cópias do teste são avulsas e não entram no estoque). A prova discrimina: sem a atualização, a presença do dono conta.
5. **Copiar para o teste** — `20261211350000_plt_espiao_copiar` (`plt_fn_espiao_copiar`) e o botão na janela do card ([[D-580 - A copia do teste e um card avulso ligado a peca real|D-580]]).
6. **O dono invisível** — sem "online" de dentro do teste (a tela não anuncia), sem presença (item 4), sem "visto" (item 8); os sinais ao vivo de dentro do teste não saem (`20261211340000_plt_espiao_sinais`, [[D-581 - Os sinais ao vivo de dentro do teste nao saem|D-581]]).
7. **Os arquivos** — a limpeza devolve também todo arquivo que as contas temporárias mandaram, em qualquer armário (o armário guarda quem mandou); a função `autenticacao` apaga. Os envios da tela não ganharam a pasta `espiao/<id>/`: as regras do armário dependem do caminho (o número do card é a primeira pasta), e mudar o caminho exige reescrever as 18 regras do armário.
8. **"Marcar como lida" no real** — o guarda ignora, sem erro, o "visto", o "ouvido" e o "ciente" no real de dentro do teste ([[D-582 - Marcar como lida no real de dentro do teste nao grava|D-582]]).
9. **Pequenos** — o singular na confirmação; a frase do `CLAUDE.md` (ver o reporte).
- **Erro:** a trava das portas da 74 parou a bateria quando o filtro recriou as mesmas funções ([[Memoria - Migrations Aplicador e Ensaio 2#E-420|E-420]]).

## Rodada 3 (10/12)

1. **A main andou (a SESSAO-79, no ar):** os 7 commits trazidos por `cherry-pick`, na ordem (conflitos só no cofre: juntados). `npm run permissoes:gerar` e `node scripts/permissoes/espiao-filtro.mjs` rodados de novo: as portas que a 79 recriou (`plt_fn_programacao`, `plt_fn_programacao_candidatos`, `plt_fn_quadro_setor`, `plt_fn_card_janela`, `plt_fn_rotas_calendario`, `plt_fn_dash_dia`, `plt_fn_entrega_nao_realizada`, `plt_fn_pedido_data_entrega`) partem da versão dela, com o motor e o filtro por cima; o guarda da 74 continua verde (1.083 funções) e a bateria inclui o bloco da 79. A dívida do filtro caiu para 104 (a 79 recriou `plt_fn_pedido_data_entrega` como leitura).
2. **"Copiar para o teste" pergunta ao motor:** a porta exige a permissão de ver o quadro e a mesma regra da janela do card (`fn_pode_anexar`). Prova: o Franklinildo (operador, só a MONTAGEM), convidado, não copia um card da SECC; copia o da MONTAGEM; com a permissão tirada, não copia. O card leva a marca do teste para a tela (`fn_quadro_cards`, pela troca a mais do gerador) e o botão se esconde por ela.
3. **Números:** a 79 usou D-571…D-579, E-418, E-419 e A-316 — as minhas viraram **D-580…D-582, E-420 e A-317** ([[Memoria - Migrations Aplicador e Ensaio 2#E-421|E-421]]).
4. A vitrine esquecida na porta 5191 (desta mesa) foi derrubada; os dois prints soltos na raiz da mesa, apagados.
5. **A prova da 79 ajustada:** "a outra porta da programação (só sem programação) também tira a retirada" esperava que a chamada **sem pessoa** não lesse nada (a regra antiga). Com a troca das permissões, a chamada do sistema passa pelo motor ([[D-554 - A chamada do sistema passa o visitante sem login nao|D-554]]) e lê a lista; a prova passou a conferir o que ela quer provar — a retirada fora da lista — e o resto da conferência (como a logística) ficou igual.
