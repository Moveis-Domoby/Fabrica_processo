---
titulo: "SESSAO-100 — A bolinha do setor nos cards de entrega e a \"Outra opção\" no \"Não entregue\""
tipo: demanda
status: entregue no ramo
data: 2026-12-29
atualizado: 2026-12-29
tags: [plataforma, demanda, area/logistica-rotas, area/kanban-producao]
---

> Gravada pela fila do Escritório em 29/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-100-bolinha-do-setor-e-outra-opcao-prompt-claude-code.md`), copiado aqui sem reescrever (os títulos rebaixados um nível). Diário: [[SESSAO-100]] · handoff: [[handoff_2026_12_29_sessao100_bolinha_do_setor_e_outra_opcao]] · mapa: [[MOC - Logistica e ROTAS]] · decisões: [[D-860 - Cada setor tem uma cor de referencia|D-860]] … [[D-868 - Escolher a cor de outro setor troca as duas|D-868]].

# 🎯 SESSAO-100 — A bolinha do setor nos cards de entrega e a "Outra opção" no "Não entregue"

**Origem:** pedido do dono no chat, em 23/12/2026, às 21:51, a pedido do suporte.
**Ordem de mandar para a fila:** o dono, em 28/12/2026, às 21:32: "Mande novamente, precisamos subir hj".
**Número:** 100. Nasceu como 91 em 23/12, mas esse número ficou com o "Não avisar" só com motivo, no ar desde 24/12; a 97, a 98 e a 99 entraram na fila em 28/12, entre 21:31 e 21:35. Se o 100 estiver ocupado, use o próximo livre e diga no reporte.
**Frente:** `sessao-100-bolinha-do-setor-e-outra-opcao`. Nasce da **main mais nova**.
**Situação:** 🔨 na fila do Escritório em 28/12/2026. As cores da Frente 1 estão aprovadas, e a gravação delas está autorizada (veja "Para o publicador").

**A demanda não existe no cofre: este pedido é a demanda inteira.**
- Grave-a em `_docs/Plataforma/Demandas/SESSAO-100 - Bolinha do Setor e Outra Opcao no Nao Entregue.md`.
- Acrescente a linha na Ordem.

### ⏰ Precisa subir nesta noite (28 para 29/12)
O dono precisa disto no ar hoje. A publicação só pode acontecer entre 22h e 5h, e precisa **começar até as 4h**.
- **A ordem:** Frente 3 ("Outra opção"), depois a 1 (as cores), depois a 2 (a bolinha). Um commit por frente.
- **Duas atualizações do banco separadas:** uma só da "Outra opção", outra das cores e da bolinha. Assim uma parte pode subir sem a outra, se só uma for aprovada.
- **Não aumente o escopo.** Dúvida reversível vira decisão provisória, e o trabalho segue.
- **Antes de entregar, junte a main mais nova** e rode o portão já com ela. A 97 (banco), a 98 (telas dos Dashboards) e a 99 (os menos comprados) rodam ao mesmo tempo e podem subir antes. O publicador não resolve conflito que não seja trivial.
- **Rode os quatro roteiros da bateria do banco um a um.** O `npm run test:banco` para no primeiro que falha. Prova de tempo ou de relógio de outra sessão que já cai sem esta frente não segura a entrega: diga qual foi e o número dela na main.

### O pedido do dono (texto fiel)
> **23/12, 21:51** — "Claude, na parte das telas de entrega, vamos alterar algumas coisas a pedido de suporte.
> - Nos cards das telas de entrega coloca uma bolinha para que quem estiver montando a rota consiga ver em qual setor e etapa está o pedido, a partir de agora cada setor passa a ter uma "cor referencia' e essa bolinha reflete justamente isso, aparecendo o nome do setor quando coloca o mouse em cima dela
> - Quando selecionar não entregue, colocar o botão de outra opção, clicar nesse botão, obrigatoriamente ele deve digitar o motivo de nao ter sido entregue"

### O que é
- **Quem monta a rota** vê no próprio card em que setor e etapa cada peça do pedido está, sem abrir outra tela.
- **Quem marca "não entregue"** por um motivo fora da lista escreve o motivo. Hoje ele é obrigado a escolher um que não é verdade.

### Como é hoje (main `2ffb292` e banco vivo em 28/12, às 21h30; as contas de pedidos e de movimentos são de 23/12; confira antes de escrever)

**Os cards.** O pedido diz só "Pronto", "Em produção · N de M prontas" ou "Ainda no PCP" (`SeloEstado`). O setor não aparece em nenhuma tela de entrega. São quatro lugares:

| Tela | Componente | Porta |
|---|---|---|
| Programação › Programar (a lista e o bloco "Rota programada") | `CartaoPedido`, em `AbaProgramar.tsx` | `plt_fn_programacao_candidatos` (jsonb) |
| Programação › Já programadas | `CartaoPedido`, em `AbaJaProgramadas.tsx` | `plt_fn_programadas` (tabela) |
| Entregas › A entregar | o card escrito em `paginas/Rotas.tsx` | `plt_fn_rotas` (tabela) |
| Entregas › Entregas do dia | `CartaoEntrega`, em `EntregasDoDia.tsx` | `plt_fn_entregas_do_dia` (jsonb) |

**Um pedido pode estar em mais de um setor.** Dos 38 pedidos vivos em 23/12, 2 tinham peças em dois setores (uma pronta, a outra ainda na produção) e 1 tinha peças em duas etapas do mesmo setor. Uma bolinha só, por pedido, mentiria nesses casos.

**Onde a peça está:** `plt_cards` com `tipo = 'unidade'`, `setor_atual_id` e `etapa_atual_id`. A conta do selo mora em `plt_privado.vw_pedido_prontidao`.

**A cor do setor:**
- `plt_setores.cor` já existe ("token do design system, opcional"). Está **vazia nos 11 setores** e nada a lê.
- `buscarSetores` não a traz. Desde a 90 ela mora em `src/kanban/setores.ts`, que o menu carrega na abertura. `atualizarSetor` grava direto na tabela, sem registro na trilha.
- Em Já programadas, o cabeçalho do caminhão **já usa uma bolinha**, na cor do caminhão. No calendário, a cor do caminhão é um quadradinho.

**Ao vivo:** as quatro telas ouvem o sinal `rotas`. `fn_avisar_eventos` só o manda quando mexem na entrega, na programação ou na ROTAS. **A peça que anda entre setores de produção não avisa essas telas.** Em dia de trabalho são de 34 a 151 movimentos de peça de pedido.

**"Não entregue":**
- `ModalMotivoEntrega` mostra os motivos da lista e um detalhe opcional. Sem motivo da lista, não confirma, e `plt_fn_entrega_nao_realizada` também exige o `p_motivo_id`.
- "Outro", com texto obrigatório, já é padrão em pausar, sair do setor, stand-by, Mover, conferência, recusa de vaga e, desde 24/12, no "Não avisar" (a 91). Só as janelas da entrega ficaram de fora. O modelo é `ModalMoverParaFila.tsx`, de 3 a 200 letras. O "Não avisar" pede de 5 a 300: não mexa nele.
- Quem lê o fato já aceita motivo sem número: o selo da lista, o calendário, a ficha, a devolução e o painel de motivos, que o agrupa em "Outro (escrito na hora)". Desde 23/12, o Painel do vendedor também mostra esse texto ("Não entregue: …"), e aceita do mesmo jeito.

### Leitura da sessão
- **Mapas:** [[MOC - Logistica e ROTAS]]
- **Banco:** [[Banco - Logistica ROTAS e Entregas 3]] · [[Banco - Setores Etapas e Execucao]]
- **Design:** [[Design - Logistica ROTAS e Pedidos]]
- **Decisões:** D-116 (os motivos do "não entregue") · D-575 (a data combinada)
- **Lições:** E-17 (porta que muda o retorno) · E-65 (função pequena em porta quente) · E-237 (chave nova só quando há o que dizer) · E-475 (recriar porta que está na trava) · M-12 (nunca só por cor)
- **No código:** os quatro componentes da tabela, `rotas/ModaisEntrega.tsx`, `rotas/dataCombinada.ts`, `logistica/lugar.ts` (`nomeDoLugar`), `paginas/Estrutura.tsx`, `kanban/setores.ts`, `lib/aoVivo.ts` e `estilos/tokens.css`

### O que fazer

#### Frente 1 · Cada setor com a sua cor de referência
**A tabela de cores** (o nome do token vai na coluna `cor`, nunca o hexadecimal):

| Setor | Cor | Temas claros | Temas escuros |
|---|---|---|---|
| PCP | cinza | `#858388` | `#a3a1a5` |
| SECC | marinho | `#1e3a8a` | `#4f6bd6` |
| CNC | roxo | `#6d28d9` | `#c4b5fd` |
| FITAMENTO | rosa | `#be185d` | `#e0438f` |
| FURAÇÃO | ciano | `#06b6d4` | `#a5f3fc` |
| MONTAGEM | marrom | `#78350f` | `#a0693d` |
| LIMPEZA E EMBALAGEM | azul | `#3b82f6` | `#60a5fa` |
| PEDIDOS EM AGUARDO (na tela, Expedição) | verde | `#16a34a` | `#22c55e` |
| ROTAS | petroleo | `#115e59` | `#2dd4bf` |
| ESTOQUE | grafite | `#1c1b1e` | `#f7f7f8` |
| EM DECISÃO PÓS DEVOLUÇÃO | laranja | `#ea580c` | `#fb923c` |
| *(livre, para o próximo setor)* | oliva | `#3f6212` | `#a3e635` |

- **Como foram escolhidas:** medidas par a par, com visão normal e com daltonismo simulado. MONTAGEM, LIMPEZA E EMBALAGEM e Expedição, que concentram os pedidos, ficaram com três cores bem distantes entre si. O par mais parecido é FURAÇÃO e LIMPEZA E EMBALAGEM: com 11 setores, a cor sozinha não basta, e por isso o nome aparece no balão e na legenda. Verde continua sendo "pronto" e laranja continua sendo "atenção".
- **Os tokens** `--dm-setor-<cor>` entram em `tokens.css`, nas duas famílias de tema. A coluna `cor` ganha a trava dos nomes permitidos.
- **O preenchimento dos 11 setores** é a única gravação em dado existente desta sessão. Só preenche a cor vazia; nunca troca a que alguém já tenha posto.
- **Em Configurações › Setores e etapas:**
  - a bolinha ao lado do nome de cada setor;
  - o controle "Cor de referência", com as 12 cores e o nome de cada uma, para quem já tem "Pode criar e editar setores" (nenhuma permissão nova);
  - a cor em uso mostra de quem é. Escolher uma dessas pergunta "Esta cor é do CNC. Trocar as duas?" e troca no mesmo gesto.
- **A troca passa por porta própria,** com a permissão conferida no banco, a recusa no modo espião e o registro na trilha (quem, de que cor, para que cor). O modelo é `plt_fn_setor_qualidade_definir`.
- **Setor novo** nasce com a primeira cor livre. Sem cor livre, fica sem cor, e a bolinha aparece vazada, com o nome no balão.

#### Frente 2 · A bolinha nos cards de entrega
**A regra:** uma bolinha para **cada setor em que o pedido ainda tem peça a entregar**, na ordem do galpão (`plt_setores.ordem`). Tudo no mesmo setor, uma bolinha.
- **O que conta** segue a mesma regra do selo (`vw_pedido_prontidao`). A soma das peças das bolinhas é sempre o que falta entregar (`a_entregar`).
- **Peça ainda não liberada** conta no PCP.
- **Entregue em parte:** só o resto.
- **Pedido só com frete ou serviço:** nenhuma bolinha.

**O balão**, ao passar o mouse:

| Caso | Texto |
|---|---|
| Uma peça | "LIMPEZA E EMBALAGEM · A LIMPAR" |
| Várias na mesma etapa | "FITAMENTO · A FITAR · 4 peças" |
| Duas etapas no mesmo setor | "LIMPEZA E EMBALAGEM · 2 em A LIMPAR, 1 em EXPEDIÇÃO" |
| O pedido está em mais de um setor | "CNC · A USINAR · 1 de 2 peças" |
| Pronta | "Expedição · pronta" |
| Não liberada | "PCP · ainda sem liberar" |

- **Aparece na hora** (o `title` do navegador demora e não existe no toque). Também abre com o **toque** e com o teclado, porque no celular e no tablet não há mouse. Fecha no ESC e ao tocar fora.
- **Não é cortado** pela borda do card, pela lista que rola nem pela borda da tela em 375.
- **Tocar na bolinha não marca o pedido** nem começa o arrasto. Em Programar o card inteiro é a caixa de marcar: faça como os botões "Acertar o ponto no mapa" e "Editar endereço".

**O desenho:** 14 px, logo depois de "Pedido N" e antes do selo de estado, com a área de toque de 44 px (`toque-seguro`). Um contorno fino garante contraste de 3:1 em todos os temas, porque a cor sozinha não chega lá em alguns (ciano nos claros; marinho, marrom e rosa em grafite e ardósia). O nome acessível diz o mesmo que o balão.

**Onde aparece:** nos quatro lugares da tabela. Em Entregas do dia, só para quem vê como logística; a tela do entregador não muda.

**A legenda:** no "?" de Programação e de Entregas, a lista dos setores com as cores. Sem requisição nova na abertura: use o que já estiver na memória ou busque só quando o "?" abrir.

**Bolinha é setor, quadradinho é caminhão.** Em Já programadas, a marca do caminhão ao lado do nome vira o quadradinho que o calendário já usa. As cores dos caminhões não mudam.

**Uma leitura só:** o dado vem na mesma resposta de cada porta, só para as linhas da página, com a regra escrita **uma vez** no banco. Nas portas jsonb, a chave só nasce quando há peça.

**Ao vivo:** quando a peça muda de setor ou de etapa, é liberada, volta ao PCP ou é cancelada, a bolinha muda sozinha na tela aberta.
- Use um **evento próprio** no canal `rotas` (`fn_avisar_evento` já existe), ouvido só pelas telas que mostram a bolinha. Assim o celular do entregador não relê a cada peça que anda no galpão.
- Junte as rajadas (cerca de 2 s). Nada de relógio.

#### Frente 3 · "Outra opção" no "Não entregue"
**Na janela** (a mesma no celular do entregador e em Entregas):
- **"Outra opção" é o último botão da lista,** fixo na tela. Não é linha de Configurações: ninguém o desliga nem renomeia.
- Ao tocar nele, o campo de baixo vira **"Qual foi o motivo?"**, obrigatório, já com o cursor dentro, com até 200 letras. O que a pessoa já tinha escrito no detalhe continua lá.
- **"Marcar não entregue" fica travado** até haver pelo menos 3 letras ou números. Espaço, ponto e traço não contam.
- Voltar para um motivo da lista devolve o "Detalhe (opcional)", com o texto mantido.
- A data combinada continua **opcional**, e o "Já colocar na rota" continua igual.

**No banco:** `plt_fn_entrega_nao_realizada`, com a **mesma assinatura**, passa a aceitar `p_motivo_id` nulo **só com texto**.
- Sem texto válido, recusa: "Escreva o motivo de não ter entregue."
- O texto digitado **é** o motivo do fato (`dados.motivo` e a observação do evento), sem `motivo_id` e sem repetir em `dados.observacao`. É assim que a pausa e o Mover já gravam.

**Em Configurações › Motivos,** a explicação da lista "Não entregue" ganha: "A opção "Outra opção", escrita na hora, sempre aparece junto."

#### Frente 4 · Cofre
A demanda, a linha na Ordem, o diário, o handoff com **"como testar passo a passo"**, uma nota por decisão, a nota do banco (Setores e Logística) e a do design (a bolinha, o balão, a tabela de cores, "bolinha é setor, quadradinho é caminhão").

### Armadilhas
- **`plt_fn_programadas` e `plt_fn_rotas` devolvem tabela:** campo novo pede apagar e criar de novo, inclusive nas atualizações antigas que as criam (E-17), com quem pode executar igual a antes.
- **As quatro portas de leitura e a do "não entregue" estão na trava das permissões e do modo espião:** o corpo novo leva o comentário `-- RECRIADA DEPOIS DA TROCA (SESSAO-100): …` dentro dele, logo depois do `as $$`. Sem isso, a bateria reprova (E-475).
- **Nenhuma permissão nova, e a conta das permissões das pessoas não é refeita.** Isso grava em dado que já existe e não está autorizado: foi o que parou a publicação da 96. A porta da cor entra no mapa das portas com a permissão de criar e editar setores, que já existe.
- **As quatro portas já são lentas hoje:** no banco real, a média vai de 120 a 190 ms. E a prova de tempo da lista "sem programação" (a 79) já cai sozinha, com 310 a 330 ms contra o teto de 300. Esta sessão mexe nessa mesma porta: calcule as bolinhas só para as linhas da página, numa leitura só, e prove com a medida de antes e de depois na mesma máquina.
- **O site de hoje precisa continuar funcionando** entre a subida do banco e a do site: nenhum nome de parâmetro muda.
- **Modo espião:** o filtro em toda leitura nova de `plt_cards`, e a porta nova no catálogo.
- **Texto digitado igual a um motivo da lista:** "Entrega reagendada" escrito em "Outra opção" não pode ligar a regra da data obrigatória, e "Cliente cancelou o pedido" não pode esconder a data. A regra olha o botão, não o texto.
- **O pacote inicial (a dieta da 90):** a cor entra na busca dos setores, que já vem na abertura. A bolinha, o balão e a legenda ficam fora da casca: `npm run medir:inicial` não sobe mais que 1 KB (eram 208,7 KB em 24/12).
- **Carimbo das atualizações do banco:** únicos e maiores que o último da main (em 28/12, `20261223210000`) e que os das frentes ainda fora do ar (93, 94, 96, 97 e 99). Em 23/12 a 83 e a 89 saíram com o mesmo número.

### Fora do escopo
- "Desfazer a entrega", "Pedido devolvido" e "Entrega parcial" (esta já aceita só a observação escrita).
- A cor do setor nos quadros, no tablet, na TV, nos painéis e no menu. Esta sessão deixa a cor pronta para eles.
- O calendário, os balões do mapa e o "Ver pedidos" do mapa em tela cheia, que o dono pediu curto em 06/11.
- A bolinha em Pedidos de vaga e no Painel do vendedor. O motivo escrito aparece lá sozinho.
- Filtrar a lista por setor (fica como ideia no handoff).
- Mover peça, programar ou marcar entrega de pedido real, nem para testar.

### Critérios de aceite
- [ ] Os 11 setores com a cor da tabela. Trocar em Configurações muda a bolinha, trocar por cor em uso inverte as duas, e a trilha registra. Quem não edita setores não vê o controle, e o banco recusa.
- [ ] Setor novo nasce com a cor livre. Sem cor, bolinha vazada com o nome.
- [ ] Nos quatro lugares, com pedidos inventados: um setor; dois setores; duas etapas no mesmo setor; no PCP; pronto; entregue em parte; só frete.
- [ ] A soma das bolinhas é o que falta entregar, e as prontas são as mesmas do selo.
- [ ] O balão abre com mouse, toque e teclado, em 375, 768 e computador, sem corte. Tocar nele não marca o pedido nem arrasta.
- [ ] Bolinha visível nos 10 temas (prints no claro, no grafite e no esmeralda escuro).
- [ ] Peça movida no quadro muda a bolinha na Programação aberta em até 3 s, sem recarregar. O entregador não relê por isso.
- [ ] Nenhuma requisição a mais na abertura das quatro telas. As quatro portas não ficam mais lentas: medidas várias vezes, alternando antes e depois na mesma máquina, sem piora acima do ruído (referência: 10%). O que já passa de 50 ms hoje vira dívida anotada no handoff e não segura a publicação.
- [ ] "Outra opção" é o último botão, pede o texto e trava o confirmar. O banco recusa sem texto, mesmo chamado por fora da tela.
- [ ] O texto digitado aparece no selo da lista, no calendário, na ficha, no painel de motivos e no Painel do vendedor.
- [ ] Os motivos da lista, a data combinada e o "Já colocar na rota" iguais a antes.
- [ ] `tsc`, lint, testes, build e `test:banco` verdes, com o pacote inicial dentro do limite acima; validado no navegador com o usuário de teste, apagando os rastros.
- [ ] Verificador do cofre com zero erro.

### Decisões
**Do dono (23/12, 21:51):**
1. Cada setor tem uma cor de referência.
2. A bolinha mostra o setor e a etapa, com o nome ao passar o mouse.
3. "Outra opção" no "Não entregue", com o motivo obrigatoriamente digitado.

**Provisórias (⏳, leve ao dono no handoff):**
1. Uma bolinha por setor quando o pedido está em mais de um.
2. A peça não liberada conta no PCP.
3. O entregador não vê a bolinha.
4. A marca do caminhão em Já programadas vira quadradinho.
5. O mínimo de 3 letras ou números, e o máximo de 200.
6. Escolher cor em uso troca as duas.

### Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.** O que faltar e for reversível vira decisão provisória. O irreversível fica parado, com a pergunta no reporte.
- **O repositório é público:** nenhum nome, telefone, endereço ou número de pedido real em nota, teste, commit ou print. Use dados inventados.
- **Ciclo do `CLAUDE.md`:** a lista de tarefas espelha as frentes; o diário fica em `_docs/Plataforma/Execucao/SESSAO-100.md`; um commit por frente.
- **Não use o ClickUp.**
- **Banco:** só escrito em arquivo. Leia no banco vivo, antes, as portas citadas.
- **Reporte:** `_escritorio/handoffs/sessao-100-bolinha-do-setor-e-outra-opcao-reporte.md`. Na primeira linha do "O que foi feito (para o dono)": **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

### Para o publicador
- **Suba assim que aprovar, nesta noite.** Só entre 22h e 5h, começando até as 4h. Fora disso, pare e diga "fora da janela".
- **Antes:** traga a main mais nova para a frente e rode o portão de novo. Uma publicação por vez.
- **Ordem:** banco → site. Nenhuma função do servidor é esperada; se aparecer, pare e diga.
- **Dado autorizado:** preencher a cor dos 11 setores, só onde estiver vazia. **Autorizado pelo dono em 28/12/2026, às 21:32.** Pergunta do Cowork: "Posso mandar esse pedido para a fila do Escritório agora, já com a sua autorização para gravar as 11 cores no cadastro dos setores?" Resposta dele: "Mande novamente, precisamos subir hj".
  - Antes: a cor está vazia nos 11. Depois: 11 cores diferentes, e nenhuma outra coluna de setor mudou.
- **Confira também:** quem pode executar as portas recriadas é igual a antes, e a porta da cor recusa visitante.
- **Conferência no ar, só leitura.** Se o site pedir login, não tente entrar: confira pelo banco e deixe a tela para o dono.
  - Programação e Entregas abrem com as bolinhas, e o balão diz o setor certo de três pedidos conferidos no banco;
  - a janela "Não entregue" mostra "Outra opção", e o botão fica travado sem texto. **Não confirme nada.**

Texto para o dono sempre em português de gente, sem códigos.

### Retomada (nota do Cowork, 29/12, 01:30)
O PC saiu do ar às 23:56 de 28/12, no meio da rodada 1, e o dono pediu para rodar de novo. **Não comece do zero:** o que já estava feito está nesta mesma pasta de trabalho, em commits e talvez em arquivos ainda não gravados. Leia o diário, o `git log` e o `git status`, confira o que ficou pela metade e siga dali. O pedido continua o mesmo.

