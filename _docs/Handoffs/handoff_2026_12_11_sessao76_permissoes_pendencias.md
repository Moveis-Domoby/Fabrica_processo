---
titulo: Handoff — 2026-12-11 — SESSAO-76 (permissões, parte 3, etapa 1)
tipo: handoff
data: 2026-12-11
atualizado: 2026-12-11
tags: [handoff, sessao, permissoes, espiao, testes]
---

# 📋 Handoff — 2026-12-11 — SESSAO-76

> **NÃO SUBA AINDA — aguarda as etapas 76a, 76b e 76c.** Esta é a etapa 1 de 3. A 76c (o juiz) publica 74 + 75 + 76 juntas, só entre 22h e 5h, com tudo verde ([[D-585 - A publicacao das permissoes sobe sozinha so de madrugada quando tudo estiver verde|D-585]]). O detalhe técnico: [[SESSAO-76]] (diário).

## 1. O que o dono pediu

Fechar o que a 75 deixou antes de subir (a parte do modo espião que protege a produção: as ações raras que gravam), cobrir os botões que ainda apareciam para quem não pode, e montar o ambiente para dois agentes testarem cada permissão no navegador ao mesmo tempo ([[SESSAO-76 - Permissoes Pendencias e Ambiente de Teste]]). As respostas de 11/12 (04:58) viraram decisões vigentes.

## 2. O que foi feito

- **Dentro de um teste, nada real muda — nem pelas ações raras.** As 105 portas que gravam e estavam fora do filtro passaram pelo gerador: de fora, o que é do teste não existe para elas; de dentro, o real é só para olhar. As que mexem em configuração, no cadastro de uma pessoa, na presença, no tempo, no estoque ou no Tiny **recusam** de dentro do teste com a frase de sempre ([[D-586 - O que cada porta que grava faz dentro do teste|D-586]]). O que o navegador grava direto nas tabelas sem marca (setores, etapas, Meu Perfil…) também recusa ([[D-587 - O navegador nao grava direto nas tabelas sem marca de dentro do teste|D-587]]).
- **A prova nova, a varredura de escrita:** chama as 198 portas que gravam de dentro de um teste com os ids reais e confere que **nenhuma linha real mudou em 122 tabelas**; chama de fora com os ids do teste e confere que nada do teste mudou. Sem a correção, ela falha (6 falhas). Ela achou 11 portas de configuração que nem estavam na lista da dívida.
- **Os números do estoque** não contam o teste (prova a cada passo); **os 8 sinais ao vivo** têm prova um por um (dentro não sai; fora sai).
- **Os botões:** Chat, Sugestões, Configurações e Modo espião perguntam a permissão; um teste da tela reprova ação do catálogo sem pergunta (as exceções têm motivo; 39 da operação ficam como dívida — [[D-589 - O guarda dos botoes e as excecoes da operacao|D-589]]).
- **O ambiente de teste:** `npm run teste:permissoes` sobe em ~20 s o banco local, um servidor que imita a Supabase (com a função de login de verdade e a Interleads falsa), 13 pessoas "TESTE" e a fábrica de mentira; duas cópias ao mesmo tempo, cada uma com o seu banco; `npm run teste:permissoes:desligar` derruba só o que a mesa subiu ([[D-588 - O ambiente de teste local das permissoes|D-588]]). A matriz de navegador (gerada do catálogo) em duas metades: A 112 linhas, B 107 — com o guia [[SESSAO-76-como-testar]].

## 3. Como testar, passo a passo

Depois que a 76c publicar (de madrugada):
1. Entre como você e abra **Super admin › Modo espião › Abrir um teste**. Aparece a faixa roxa.
2. Dentro do teste, abra **Configurações › Setores e etapas** e tente mudar o limite de um setor: aparece "No modo espião só dá para mexer no que nasceu no teste…".
3. Ainda dentro, troque o tema no Meu Perfil: aparece a mesma frase e o tema marcado volta ao que estava (o tema não muda).
4. Volte ao real: as mesmas ações funcionam normalmente.
5. Encerre o teste: tudo some.
Antes disso, quem testa é a 76a e a 76b, no ambiente local (o guia).

## 4. Critérios de aceite

- ✅ A main de hoje na mesa: faltava um commit só do cofre (`08bee01`, o modelo de teste do disparo, de 11/12 05:21) — trazido por cherry-pick na rodada 2 · geradores "igual" · "ninguém perdeu nada" verde (na bateria). ⚠️ A **SESSAO-80** foi publicada na main **depois** da revisão (11/12, ~05:42 em diante): fica para a 76c trazer e gerar as portas e o filtro de novo por cima dela.
- ✅ A dívida do espião vazia, com o guarda que proíbe nomes.
- ✅ A varredura de escrita verde e discriminante.
- ✅ O estoque igual com e sem teste; os 8 sinais com prova.
- ✅ O `<Pode>` nas telas pedidas, com o guarda do front verde (a operação fica com 39 exceções registradas).
- ✅ O comando sobe tudo, duas cópias ao mesmo tempo (provado), imprime os logins.
- ✅ As matrizes A e B na pasta da fila, com o guia.
- ✅ Uma linha de cada metade no navegador, com print (`Handoffs/imagens/sessao76/`).
- ✅ `test:banco` verde em duas rodadas completas seguidas (3.511 ✔ cada); tsc, lint, vitest (1.568) e build verdes. A medição de tempo do bloco da 79 oscila com a carga do computador (A/B: a 76 não muda o tempo).

## 5. Decisões

Vigentes (do dono, 11/12): [[D-580 - A copia do teste e um card avulso ligado a peca real|D-580]], [[D-563 - O teste esquecido se apaga sozinho depois de 24 horas sem gravacao|D-563]], [[D-581 - Os sinais ao vivo de dentro do teste nao saem|D-581]] (por enquanto), [[D-583 - Os arquivos do teste nao tem pasta propria a limpeza apaga todos|D-583]], [[D-584 - O corte das duas frases no arquivo de regras do projeto|D-584]], [[D-585 - A publicacao das permissoes sobe sozinha so de madrugada quando tudo estiver verde|D-585]].
Provisórias: D-586 (o que cada porta que grava faz no teste), D-587 (o navegador não grava direto), D-588 (o ambiente local), D-589 (o guarda dos botões e a dívida da operação).

## 6. O que está no ar e o que não está

Nada no ar. **Ordem de ligar (para a 76c, depois das 12 da 74/75, na ordem dos nomes):**
1. `20261211320000_plt_espiao_portas.sql` (já era da 75; **regerada**: só `fn_estoque_contar` e `fn_estoque_por_produto` mudam para "só o real"). Antes: a trava de impressão digital confere sozinha. Depois: `select count(*) from pg_proc where prosrc like '%fn_espiao_atual%'` cresce.
2. `20261211360000_plt_espiao_estoque.sql`. Antes/depois (leitura): `select livres, prontas_pedido from plt_estoque_numeros order by produto_tiny_id limit 20` — **igual** antes e depois (nenhuma peça de teste existe em produção).
3. `20261211370000_plt_espiao_portas_escrita.sql` (gerada, com trava). Depois: `select count(*) from pg_proc p where p.prosrc like '%SESSAO-76:%'` ≈ 77.
4. `20261211380000_plt_espiao_so_o_real.sql`. Depois: `select count(*) from pg_trigger where tgname = 'plt_espiao_so_o_real'` = 12; e entrar com uma conta e mudar o tema (fora de teste) continua funcionando.
- **Nenhuma das 3 grava, muda ou apaga dado existente** (só função e gatilho). Funções do servidor: nenhuma mudou nesta etapa. O site: sobe junto (o build da mesma branch).

## 7. Desempenho

Nenhuma porta de tela nova. As portas que gravam ganharam o filtro (o banco achata a subconsulta; o mesmo índice parcial da 75). O gatilho novo do navegador custa uma leitura de `plt_usuarios` por gravação direta do papel logado. A medição do bloco da 79 oscila com a carga do computador (189–605 ms; teto 300); o A/B na mesma bateria deu 194 ms sem a 76 e 189 ms com ela. JS inicial 240,2 KB (teto 250).

## 8. O cofre

Verificador: ver o reporte. Notas: as 7 decisões (3 vigentes atualizadas + 6 novas), [[Memoria - Git Shell e Windows 2#E-422|E-422]], [[Memoria - Banco e SQL 2#E-423|E-423]], [[Memoria - Testes e Validacao ao Vivo#A-318|A-318]] (a varredura de escrita), [[Memoria - Testes e Validacao ao Vivo#A-319|A-319]], o bloco novo em [[Banco - Usuarios Acesso e Logs]], o esquema, [[PLT - Como Funcionam as Permissoes]].

## 9. Ficou pendente

- 39 botões da operação (janela do card, PCP, Logística, Rotas) sem pergunta na tela — a porta recusa; a matriz A confere.
- A SESSAO-80, se entrar na main, vem na 76c (gerar as portas e o filtro de novo por cima).
- O ambiente local não tem a regra de quem ouve cada canal ao vivo, nem mapa, rota, chamadas, push e Tiny.

### Aguardando decisão do dono
As provisórias D-586 a D-589.

### Próximo passo sugerido
76a e 76b (as metades da matriz), depois a 76c.

## 10. Etapa 76b (feita em 11/12, sem código)

A metade B da matriz testada no navegador local: **70 ✅ · 31 ❌ · 6 ⏭️**. O resumo dos ❌ por causa está no topo de `_escritorio/handoffs/sessao-76-matriz-B.md` (8 grupos) e o detalhe no diário ([[SESSAO-76#Etapa 76b · os testes do escritório no navegador (11/12, 11:10–12:25, fila)|etapa 76b]]). Para a 76c, os mais graves: o envio direto de dentro do modo espião para cliente real; "Encerrar e apagar" que falha com conta temporária; tarefa gravada para qualquer pessoa; o Gestor que renomeia grupo e que não consegue cadastrar; as contas de modo (Entregador, Tablet) com as permissões do chat e sem a tela. Nada a publicar.
