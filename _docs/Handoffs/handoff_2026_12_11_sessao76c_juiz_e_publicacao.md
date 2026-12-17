---
titulo: Handoff — 2026-12-11 — SESSAO-76c (permissões, etapa 3: o juiz e a publicação)
tipo: handoff
data: 2026-12-11
atualizado: 2026-12-11
tags: [handoff, sessao, permissoes, espiao, testes, publicacao]
---

# 📋 Handoff — 2026-12-11 — SESSAO-76c

> **Etapa 3 de 3.** Conserta o que as etapas 76a e 76b acharam no navegador, traz a main de hoje (com a SESSAO-80) e deixa a publicação de 74 + 75 + 76 + 76c pronta para o **publicador**, que liga **só entre 22h e 5h** ([[D-585 - A publicacao das permissoes sobe sozinha so de madrugada quando tudo estiver verde|D-585]]). Detalhe técnico: [[SESSAO-76c]]. Demanda: [[SESSAO-76c - Permissoes o Juiz e a Publicacao]].

## 1. O que foi feito

- **Operação (metade A):** a parada avulsa pede a permissão (o entregador perde: [[D-606 - A parada avulsa pede a permissao nao so estar na equipe da rota|D-606]]); o stand-by é de quem pode o stand-by ([[D-607 - O stand-by e de quem pode o stand-by|D-607]]); Arquivar e Trazer de volta na janela do card; "Novo card avulso" no quadro do setor; a caixa de comentar some para quem não comenta; as entregas parciais também em Rotas; a conversa e os anexos no tablet (pela pessoa do PIN); os 39 botões da operação perguntam a permissão e o guarda do front cobre as telas da operação; as frases de papel viraram "Você não tem a permissão de …".
- **Escritório (metade B), rodada 2:** a subtarefa com outro responsável segue a régua da tarefa para outra pessoa, e mudar a tarefa que se enxerga e não se pode mudar recusa com a frase.
- **Escritório (metade B):** toda gravação direta sem permissão recusa com frase em português ([[D-614 - A recusa sem permissao sempre fala em portugues|D-614]]); a leitura principal das telas recusa com a frase; tarefa para outra pessoa pede a permissão do time ([[D-615 - Tarefa para outra pessoa pede a permissao do time|D-615]]); "Novo grupo" só para quem pode criar agora; o Gestor cadastra no time e vê os setores que gere ([[D-616 - O Gestor cadastra no time com a area do cargo|D-616]]); as contas de entregador e de tablet ficam com o que a tela delas abre ([[D-608 - As contas de modo ficam com o que a tela delas abre|D-608]]); o aviso de erro das automações é só do dono e não cita o nível dele ([[D-609 - O aviso de erro das automacoes e so do dono|D-609]]); a exportação diária do Comercial (defeito antigo, não existe na versão atual) fica escondida.
- **Modo espião:** **nada sai de dentro de um teste** — nem o envio direto ao cliente real, nem o "Enviar teste agora" da véspera, nem a ligação com a Interleads, nem chamadas/gravação ([[D-613 - Nada sai de dentro de um teste nem pelas funcoes do servidor|D-613]]); **"Encerrar e apagar" leva também a conta temporária que entrou** (o registro do login dela nasce com a marca do teste).
- **Decisões que corrigiram a matriz:** o dono aparece como Admin para quem está abaixo ([[D-612 - O dono aparece como Admin e os testes seguem a decisao|D-612]]); "Ver como esta pessoa vê" acompanha a permissão de ajustar ([[D-610 - Ver como esta pessoa ve acompanha a permissao de ajustar|D-610]]); "Peça pronta na Expedição" continua dos administradores ([[D-611 - Peca pronta na Expedicao continua so dos administradores|D-611]], perguntado ao dono sem resposta).
- **A main de hoje:** a SESSAO-80 inteira trazida; a tela "Mensagens de entrega" só para quem tem a permissão nova (Admin); a rodada da véspera nunca avisa cliente/pedido do teste.
- **O ambiente de teste:** a fábrica de mentira com o dado das linhas puladas; a Interleads, as chamadas e a mensagem da véspera de mentira por trás das funções de verdade; o armário guarda arquivo; a gravação em lote.
- **O plano de volta:** `scripts/permissoes/plano-de-volta.mjs` (ver §6).

## 2. Como testar (para o dono, depois de no ar)

1. **Modo espião:** Super admin › Modo espião › Abrir um teste (faixa roxa). Dentro, abra uma lista de disparo: no alto aparece a faixa "No teste, isto não sai do sistema: dentro do modo espião, 'Enviar' e 'Disparar' ficam desligados." e os botões "Enviar" e "Disparar" ficam apagados — nada vai para o WhatsApp. Crie uma "Conta temporária", entre com ela numa aba anônima, abra o quadro; volte e clique "Encerrar e apagar tudo": a confirmação lista a conta e os registros dela, e o teste some.
2. **Os cargos:** Configurações › Cargos. O Entregador não tem mais o chat; o Tablet do setor não tem chat nem sugestões; o Gestor de Produção não tem o stand-by.
3. **A Equipe:** como Admin, você aparece na lista como "Admin", só com "Ver". Como Gestor (o Daniel), a ficha de quem é do time mostra "Setores (os que você gere)" e o "Novo usuário" cadastra no setor dele.
4. **O Vendedor no Comercial (Gabriel Morais, Géssica):** abre Listas de disparo, escolhe o modelo, envia para um cliente; o botão "Auditoria Diária" não aparece (a exportação não existe nesta versão).
5. **O Daniel no time dele:** cria uma tarefa para alguém do time (passa); para alguém de fora do time aparece "Você não tem a permissão de criar tarefa para outra pessoa".
6. **Recusas:** quem não tem uma tela e digita o endereço volta para a casa; quem tenta pelo banco recebe "Você não tem a permissão de …" — nunca em inglês, nunca calado.

## 3. Critérios de aceite

Ver o reporte da fila (a contagem final das matrizes, as baterias e o ×100). As matrizes finais: `Plataforma/Execucao/dados/SESSAO-76-matriz-A.md` e `-B.md` (com "76c:" na frente do resultado novo).

## 4. Para o publicador — a ordem de ligar (só 22h–5h)

> **Ligado pela fila em 14/12/2026** (2ª tentativa, com a trava das duas regras de programar ajustada — OK do dono 14/12 03:22, [[D-617 - A trava das portas aceita as duas regras de programar sem comentario|D-617]]):
> - ✅ antes: ninguém perdeu nada (26 do retrato iguais; só o Raphael novo, pela regra de reserva); plano de volta gerado do banco real em `.tmp-volta/plano-de-volta-20261214-0325.sql` (não aplicado); ninguém usando (0 registros em 10 min) — 03:25–03:38
> - ✅ banco: as 16 atualizações, na ordem, ligadas pela fila em 14/12 03:39–03:41 (conferências de depois: funções 606 → 669; ativos sem nível/cargo/área = 0; super admin só o Wallace; Gabriel Morais e Géssica Vendedor; 4 gatilhos em 14 tabelas; a pergunta "pode sair?" existe)
> - ✅ funções do servidor: autenticacao, interleads, aviso-entrega, disparar-membro-individual e enviar-proximo-disparo, ligadas pela fila em 14/12 03:42
> - ✅ medição no banco real (como a conta de teste): abertura ~40 ms (103 ms a frio), lista do chat ~39 ms
> - ✅ site: no ar em 14/12 (03:45), com a main da publicação (registrado pela SESSAO-81)

**Antes, tudo só leitura:**
1. "Ninguém perdeu nada" no banco real (a consulta do reporte da 74): pessoas ativas, papéis, módulos, setores e a marca de líder contra o retrato da conversão; pessoa nova ou mudada cai na regra de reserva — liste quem.
2. **O plano de volta:** `node scripts/permissoes/plano-de-volta.mjs --consulta > .tmp-volta/consulta.sql`; rode a consulta (só leitura) no banco real e guarde a resposta (coluna `plano`) como `.tmp-volta/plano-de-volta-AAAAMMDD-HHMM.sql` na mesa. **Não aplique.**
3. Ninguém usando: `select count(*) from plt_logs_atividade where criado_em > now() - interval '10 minutes'` (até 3 esperas de 15 min).

**O banco, na ordem, uma por vez — pelo aplicador da casa (`node supabase/aplicar-migrations.mjs --so <nome do arquivo>`), pelo NOME do arquivo.** Atenção: a atualização da mensagem da véspera (já no ar) e a primeira das permissões têm o MESMO carimbo (`20261211100000_…`); a ferramenta oficial da Supabase, que anota pelo carimbo, recusaria a segunda — não use. **E:** a leitura das listas de disparo passa a recusar com a frase quem não pode; se depois de ligar alguma tela que junta as listas (busca, painel) der erro para quem não tem o Comercial, a causa é esta. (cada uma com a trava de impressão digital onde há; trava parou = **pare**):
`20261211100000_plt_permissoes_motor` → `110000_catalogo` → `120000_portas` → `130000_politicas` → `140000_dono_e_servidor` → `190000_conversao` → `300000_espiao` → `310000_nada_sai` → `320000_espiao_portas` → `330000_nada_conta` → `340000_sinais` → `350000_copiar` → `360000_estoque` → `370000_portas_escrita` → `380000_so_o_real` → **`400000_plt_76c_juiz`**.
- Depois de cada uma: `select count(*) from pg_proc where pronamespace = 'plt_privado'::regnamespace` cresce ou fica; nenhuma exceção.
- Depois da 190000: `select count(*) from plt_usuarios where ativo and (nivel is null or cargo_id is null)` = 0; `select nome from plt_usuarios where nivel = 'super_admin'` = só o Wallace.
- Depois da 400000: `select count(*) from pg_trigger where tgname in ('plt_recusa_em_portugues','plt_tarefas_para_outros','plt_espiao_chamada_nao_sai','plt_espiao_marca_da_conta')` = 14; `select to_regprocedure('public.plt_fn_servidor_pode_sair(uuid,text[])') is not null` = true.
- **Dados que mudam (autorizados pelo dono):** a conversão das pessoas (08/12 *"Pode converter cada uma…"* e 10/12 *"Pode tirar tudo"*), os cargos padrão, o cargo Vendedor de Gabriel Morais e Géssica (10/12). As atualizações da 76c (400000) **não gravam, mudam nem apagam dado** (só funções, gatilhos e regras). As edições da 76c nas atualizações ainda não aplicadas (130000, 190000, 300000) também só mudam regra/cargo padrão — os cargos padrão já eram autorizados.

**As funções do servidor** (as que mudaram): `autenticacao` (da 74/75), `interleads`, `aviso-entrega`, `disparar-membro-individual` (todas com `_shared/quem-chamou.ts` e `_shared/nada-sai.ts`).

**O site:** por último (o build desta branch).

**Depois, só leitura:** com o usuário de teste, abrir a casa, o quadro de um setor, o PCP, a programação, o Comercial e o chat (abrem, sem "super" em tela nenhuma); `select count(*) from plt_usuarios where ativo and (nivel is null or cargo_id is null or areas is null)` = 0; o Wallace super admin e ninguém mais; Gabriel Morais e Géssica com o cargo Vendedor; `EXPLAIN ANALYZE` de `plt_fn_abertura()` e de `plt_fn_chat_conversas_v2()` no banco real (os números no relatório). **Não abrir modo espião, não criar conta, não mexer.** Falhou algo depois de ligar: **pare**, status `parado`, com o que entrou, o que falhou e o caminho do plano de volta.

## 5. Desempenho

Ver o reporte (o ×100 das portas quentes antes e depois, no banco local). Novas leituras: nenhuma; a recusa no começo das leituras principais é uma pergunta ao motor (o mesmo índice); o gatilho da recusa em português lê o motor só na gravação direta do navegador.

## 6. O plano de volta

`node scripts/permissoes/plano-de-volta.mjs --lista` (o que muda: ~600 funções, 75 regras, 66 gatilhos) · `--consulta` (a consulta só de leitura que, no banco real, devolve o arquivo de volta) · `--testar` (no banco local: antes → consulta → liga tudo → volta → **igual ao antes** → liga de novo → igual). Não desfaz dados (a conversão, os cargos) nem colunas novas — elas ficam sem uso.

## 7. O cofre

Decisões novas (provisórias): D-606 a D-616. Lições: [[Memoria - Git Shell e Windows 2#E-429|E-429]], [[Memoria - Testes e Validacao ao Vivo#A-323|A-323]]. As lições das etapas 76a, 76b e da 80 renumeradas (colidiram).

## 8. Ficou pendente

- A resposta do dono sobre "Peça pronta na Expedição" (D-611 provisória).
- O que ficou de fora no tablet: prioridade, etiquetas, descrição e responsáveis (as portas não aceitam a pessoa do PIN).
- `pcp.producao.definir_id` sem tela (nenhum botão a esconder).
