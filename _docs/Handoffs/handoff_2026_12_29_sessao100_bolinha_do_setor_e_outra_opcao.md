---
titulo: Handoff — 2026-12-29 — SESSAO-100 · A bolinha do setor e a "Outra opção" no "Não entregue"
tipo: handoff
data: 2026-12-29
atualizado: 2026-12-29
tags: [handoff, sessao, sessao-100, area/logistica-rotas, area/kanban-producao]
---

# 📋 Handoff — 29/12/2026 — SESSAO-100 · A bolinha do setor e a "Outra opção"

Demanda: [[SESSAO-100 - Bolinha do Setor e Outra Opcao no Nao Entregue]] · diário: [[SESSAO-100]] · mapa: [[MOC - Logistica e ROTAS]]. Fila, ramo `sessao-100-bolinha-do-setor-e-outra-opcao` (da main `3c95c82`). **✅ Banco ligado pela fila em 30/12/2026 20:14; o site sobe em seguida.**

## 1. O que o dono pediu
23/12, 21:51 (a pedido do suporte): uma bolinha nos cards das telas de entrega com o setor e a etapa do pedido, cada setor com uma cor de referência, o nome ao passar o mouse; e, no "Não entregue", o botão "Outra opção" com o motivo obrigatoriamente digitado. Ordem de subir: 28/12, 21:32 ("Mande novamente, precisamos subir hj").

## 2. O que foi feito
- **Frente 3 — "Outra opção":** o último botão da janela "Não entregue" (no celular do entregador e em Entregas); o campo vira "Qual foi o motivo?" (cursor dentro, até 200); "Marcar não entregue" travado sem 3 letras ou números; voltar a um motivo da lista devolve o "Detalhe (opcional)" com o texto; data combinada opcional; "Já colocar na rota" igual. O banco aceita o motivo da lista vazio **só** com o texto (mesma assinatura), e o texto vira o motivo do fato. Configurações › Motivos explica a "Outra opção".
- **Frente 1 — as cores:** os 12 tokens nos temas claros e escuros; a bolinha ao lado do nome de cada setor em Configurações › Setores e etapas e o controle "Cor de referência" (12 cores com o nome; a cor em uso diz de quem é e pergunta "Esta cor é do X. Trocar as duas?"), só para quem cria e edita setores; a porta própria com a Auditoria; setor novo com a cor livre; a gravação direta da cor recusada.
- **Frente 2 — a bolinha:** nos quatro lugares (Programar — lista e "Rota programada" —, Já programadas, A entregar, Entregas do dia só para a logística), uma por setor em que o pedido ainda tem peça, na ordem do galpão; balão na hora (mouse, toque, teclado), sem corte, sem marcar o pedido; legenda no "?"; o caminhão de Já programadas com o quadradinho; ao vivo pelo sinal próprio "setores" (juntado em ~2 s; o entregador não relê).

![Configurações › Setores e etapas, o controle "Cor de referência" (o banco de produção ainda sem as cores: bolinhas vazadas)](imagens/sessao100/06-configuracoes-setores-cor-de-referencia.png)

Os prints dos cards (com nomes de clientes reais) ficaram só na sala, fora do repositório.

## 3. Como testar, passo a passo (depois do banco e do site no ar)
1. **Configurações › Setores e etapas:** cada setor com a bolinha colorida ao lado do nome. Abra o CNC → "Cor de referência" → toque em **Oliva** (livre): a bolinha do CNC fica oliva. Toque em **Marinho**: aparece "Esta cor é do SECC. Trocar as duas?" → **Trocar as duas**: CNC marinho, SECC oliva. **Desfaça:** CNC → Roxo; SECC → Marinho. Em Configurações › Auditoria aparecem as trocas.
2. **Programação › Programar:** cada pedido com bolinhas logo depois de "Pedido N". Passe o mouse (ou toque) numa bolinha: o balão diz o setor e a etapa (ex.: "MONTAGEM · A MONTAR", "Expedição · pronta", "PCP · ainda sem liberar"). Tocar na bolinha **não** marca o pedido. O "?" do topo mostra a legenda.
3. **Já programadas:** as bolinhas nos cards; o caminhão agora tem um quadradinho colorido ao lado do nome.
4. **Entregas › A entregar** e **Entregas do dia** (como logística): as bolinhas. No celular do entregador, a tela do dia não muda.
5. **Ao vivo:** com a Programação aberta, mova uma peça de um pedido no quadro do setor (num pedido de teste): em até uns 3 segundos a bolinha muda sozinha.
6. **"Não entregue":** em Entregas, toque "Não entregue" num pedido → o último botão é **"Outra opção"** → o campo vira "Qual foi o motivo?" e "Marcar não entregue" fica cinza até escrever 3 letras. **Não confirme num pedido real** — feche com "Cancelar".

## 4. Critérios de aceite
| Critério | Situação |
|---|---|
| 11 setores com a cor; trocar e inverter; trilha; quem não edita não vê e o banco recusa | ✅ na bateria; na tela, o controle visto (o banco de produção ainda sem as cores) |
| Setor novo com a cor livre; sem cor, vazada | ✅ bateria |
| Os sete casos (um setor, dois, duas etapas, PCP, pronto, entregue em parte, só frete) | ✅ bateria (seis casos montados; "entregue em parte" pela regra: a peça entregue sai das vivas e do que falta entregar — não montado) |
| Soma = o que falta entregar; prontas = as do selo | ✅ bateria |
| Balão no mouse, toque e teclado, 375/computador, sem corte, sem marcar | ✅ testes da tela + navegador (cards com bolinhas injetadas na resposta — o banco de produção ainda não as manda); 768 não fotografado |
| Visível nos 10 temas | ⚠️ contorno da cor do texto em todos; prints só no tema claro (trocar o tema grava preferência no banco real) |
| Peça movida muda a bolinha em ≤ 3 s; o entregador não relê | ✅ bateria (o sinal sai e a regra lê o setor novo); na tela só depois de subir |
| Nenhuma requisição a mais na abertura; portas sem piora acima de 10% | ✅ abertura (a cor vem na busca dos setores que já existe; a legenda usa o cache); medida: ver §7 |
| "Outra opção" último, pede o texto, trava; banco recusa sem texto | ✅ testes + navegador (sem confirmar) + bateria |
| Texto no selo, calendário, ficha, painel, Painel do vendedor | ✅ selo na bateria; os outros já liam `dados.motivo` (sem mudança) |
| Motivos da lista, data combinada, "Já colocar na rota" iguais | ✅ bateria + testes antigos |
| tsc, lint, testes, build, test:banco, pacote | ver §7 e o reporte |
| Verificador do cofre zero erro | ver §8 |

## 5. Decisões
Do dono: [[D-860 - Cada setor tem uma cor de referencia|D-860]] · [[D-861 - A bolinha mostra o setor e a etapa do pedido nos cards de entrega|D-861]] · [[D-862 - Outra opcao no Nao entregue com o motivo escrito|D-862]]. ⏳ Provisórias (para o dono): [[D-863 - Uma bolinha por setor quando o pedido esta em mais de um|D-863]] · [[D-864 - A peca nao liberada conta no PCP|D-864]] · [[D-865 - O entregador nao ve a bolinha|D-865]] · [[D-866 - A marca do caminhao em Ja programadas vira quadradinho|D-866]] · [[D-867 - O motivo escrito tem de 3 a 200 letras|D-867]] · [[D-868 - Escolher a cor de outro setor troca as duas|D-868]].

## 6. Para o publicador — a ordem de ligar
**Horário (vale por cima de qualquer "22h–5h"):** de dia também — autorizado pelo dono em 29/12/2026, às 17:01 ("Volte agora, nao vamos trabalhar apenas a noite, pode ligar as sessoes agora novamente"). **Só não aplicar banco entre 18h e 18h40** (a mensagem da véspera sai às 18h15). A fábrica pode estar trabalhando: tempo de espera curto; trava que não sai, esperar e tentar de novo. Uma publicação por vez. Nenhuma função do servidor.

**0. A main já está junta** (29/12, 18:44 — com a 93, a 97 e a 99; conflitos resolvidos: a bateria com as quatro linhas 93 → 97 → 99 → 100, a Ordem e os três índices gerados). Os carimbos das duas atualizações (`20261228210000`, `20261228220000`) são maiores que os da 97 (`20261228100000`) e da 99 (`20261228200000`), e nenhuma das três mexe nas portas, nos setores nem no sinal ao vivo desta sessão. O portão foi rodado de novo depois da junção (ver o reporte da rodada "mais 2"). Se a main andar de novo antes de subir, juntar e rodar o portão outra vez.

**1. Banco, `20261228210000_plt_100_outra_opcao.sql`** (só estrutura: a porta do "não entregue"). ✅ ligado pela fila em 30/12/2026 20:14 (antes e depois bateram).
- Antes (leitura): `select pg_get_function_identity_arguments('public.plt_fn_entrega_nao_realizada'::regproc), has_function_privilege('anon','public.plt_fn_entrega_nao_realizada(bigint,bigint,text,date,boolean)','execute');` → os 5 parâmetros, `false`.
- Aplicar com `--so 20261228210000_plt_100_outra_opcao.sql`.
- Depois: o mesmo (igual) + `select prosrc ~ 'SESSAO-100' from pg_proc where oid = 'public.plt_fn_entrega_nao_realizada(bigint,bigint,text,date,boolean)'::regprocedure;` → `true`.

**2. Banco, `20261228220000_plt_100_cores_e_bolinha.sql`** — ✅ ligado pela fila em 30/12/2026 20:14 (as 11 cores; a impressão digital das outras colunas igual, `e775fff6…`; os donos das quatro portas iguais) — **grava dado existente: a cor dos 11 setores, só onde está vazia. Autorizado pelo dono em 28/12/2026, às 21:32** (pergunta: "Posso mandar esse pedido para a fila do Escritório agora, já com a sua autorização para gravar as 11 cores no cadastro dos setores?" — resposta: "Mande novamente, precisamos subir hj").
- Antes: `select codigo, cor, atualizado_em from plt_setores order by ordem;` → 11 linhas, `cor` vazia em todas (se alguma já tiver cor, ela fica como está). Guardar também `select md5(string_agg(row(id,codigo,nome,papel_no_fluxo,modo_delegacao,ordem,ativo,limite_execucoes_por_pessoa,capacidade_pecas,qualidade_envio_tipos,qualidade_recebimento_tipos)::text, '|' order by id)) from plt_setores;` e `select p.proname, p.proacl from pg_proc p where p.proname in ('plt_fn_programadas','plt_fn_rotas','plt_fn_programacao_candidatos','plt_fn_entregas_do_dia');`
- Aplicar com `--so 20261228220000_plt_100_cores_e_bolinha.sql` (trava curta em `plt_setores`; as duas portas de tabela são apagadas e criadas na mesma transação).
- Depois: 11 cores diferentes (pcp cinza, secc marinho, cnc roxo, fitamento rosa, furacao ciano, montagem marrom, limpeza_embalagem azul, aguardo verde, rotas petroleo, estoque grafite, devolucao laranja); o md5 das outras colunas **igual** (só `cor` e `atualizado_em` mudam — o gatilho de sempre carimba a hora); `proacl` das quatro portas **igual ao de antes** (programadas: authenticated + service_role; as outras: authenticated); `select convalidated from pg_constraint where conname='plt_setores_cor_ck'` → `true`; `has_function_privilege('anon','public.plt_fn_setor_cor_definir(bigint,text)','execute')` → `false`, para `authenticated` → `true`.
- Conferir 3 pedidos: `select (r->>'numero'), r->'setores' from jsonb_array_elements((select plt_fn_programacao_candidatos(null,null,null,null,null,null,50))->'itens') r limit 3;` (como a logística) e comparar com `select setor_atual_id, etapa_atual_id, count(*) from plt_cards where pedido_id = … and tipo='unidade' and arquivado_em is null group by 1,2;`.

**3. Site** (a main com o ramo). ✅ enviado pela fila em 30/12/2026 (depois de juntar a main com a 94, a 96 e a 101; bateria inteira verde de novo). O site de hoje continua funcionando entre o banco e o site (nenhum parâmetro mudou; as chaves novas são ignoradas por ele). Conferência no ar só de leitura: Programação e Entregas com as bolinhas; a janela "Não entregue" com "Outra opção" e o botão travado — **não confirme nada**.

**Voltar:** a cor — `update plt_setores set cor = null` (com o OK do dono; a guarda deixa sem pessoa); as portas — reaplicar as versões de antes (os arquivos de 11/12 já trazem o drop).

## 7. Desempenho
- Abertura: nenhuma requisição nova (a cor vem na busca dos setores que a casca já faz; a legenda usa o cache; o sinal próprio entra no canal `rotas` que as telas já ouvem). JS inicial **208,5 KB** (era 208,7 em 24/12).
- Portas: as bolinhas só para as linhas da página (na lista de saída ou num `lateral` depois do limite), pelo índice das peças por pedido; nenhum índice novo. Medida local antes/depois: ver o reporte. As quatro portas já passam de 50 ms no banco real (120–190 ms) — **dívida já anotada, não segura a publicação**.
- Ao vivo: sem relógio; o sinal "setores" junta a rajada em ~2 s.
- **Medida local antes/depois** (banco de teste com 60 pedidos inventados, as versões de antes e de depois trocadas 4 vezes, alternando, mediana de 8 chamadas; a máquina estava carregada com a bateria, então o ruído é grande): Programar 245 → 227 ms · Já programadas 512 → 447 · A entregar 12,4 s → 7,1 s (o banco de teste é lento nessa porta, antes e depois) · Entregas do dia 510 → 341. **Nenhuma piora acima do ruído.** A medida no banco real fica para depois de subir.

## 7b. Testes
- `npm run lint` ✅ · `tsc` ✅ · `npm run build` ✅ · `npx vitest run` **218 arquivos, 1986 testes verdes** (9 novos).
- Bateria do banco, os quatro roteiros um a um, numa cópia do ramo **com a main de 29/12 junta**: permissões ✅ (207 conferências) · espião ✅ (109) · varredura de escrita ✅ (38) · atualizações: tudo verde menos a **prova de tempo da lista "sem programação" (a da 79)**: 321,8 ms (e 315,1 ms na rodada final) contra o teto de 300 — já caía sem esta sessão (na rodada só com a "Outra opção", que não toca essa porta: 457,8 ms, máquina carregada; o pedido registra 310–330 ms na main). Não segura a entrega.

## 8. O cofre
Demanda, a linha na Ordem, o diário, este handoff, D-860…D-868, a lição E-553, os blocos no fim das notas do banco (Logística 3 e Setores) e a seção "A bolinha do setor" no design da Logística. Verificador: ver o reporte.

## 9. Ficou pendente
### Aguardando decisão do dono
As seis provisórias (§5).
### Próximo passo sugerido
Filtrar a lista da Programação por setor (ideia, fora do escopo). A cor do setor nos quadros, no tablet, na TV e no menu já está pronta para usar.
