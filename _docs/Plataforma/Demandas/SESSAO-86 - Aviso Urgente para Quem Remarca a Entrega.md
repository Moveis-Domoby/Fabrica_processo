---
titulo: "SESSAO-86 — Aviso urgente para quem remarca a entrega: o cliente que pediu para remarcar ou quer falar com a logística"
tipo: demanda
status: entregue no ramo
data: 2026-12-18
atualizado: 2026-12-18
tags: [plataforma, demanda, logistica, area/logistica-rotas, area/meu-painel-chat, area/acesso-usuarios]
---

> Gravada pela fila do Escritório em 18/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-86-aviso-urgente-da-logistica-prompt-claude-code.md`). Diário: [[SESSAO-86]] · handoff: [[handoff_2026_12_18_sessao86_aviso_urgente]] · decisões: [[D-680 - A permissao nova Recebe e pode remarcar rota de um pedido com|D-680]]…[[D-694 - O aviso urgente nao se apaga pela tela e a trava pula|D-694]]. Nasceu da frente do limite pela média (82d), que mexe na Programação.

# 🎯 SESSAO-86 — Aviso urgente para quem remarca a entrega: o cliente que pediu para remarcar ou quer falar com a logística

**Origem:** pedido do dono no chat, em 17/12/2026 às 03:07, depois de testar a mensagem da véspera com um pedido de teste, e as respostas dele logo depois.
**Ordem de mandar para a fila:** "Manda para a fila, po" (18/12/2026, 03:36).
**Número:** 86. Se estiver ocupado, use o próximo livre e diga no reporte.
**Frente:** `sessao-86-aviso-urgente-da-logistica`. Nasce da main mais nova (`origin/main`). Em 18/12 às 03:40, era a da publicação da 84, `5e4c4e9`.

## Antes de começar (o estado da fila em 18/12, 03:40)
1. **A 82d (limite pela média) e a 72b (ligações) estão aprovadas, mas não publicadas.** As frentes delas são `sessao-82d-limite-pela-media` e `sessao-72-chat-chamadas-recursos`.
   - **Leia o reporte da 82d.** Se ela mexeu no catálogo de permissões, no de avisos ou na Programação e ainda não estiver na main, **nasça da frente dela** e diga no reporte. As suas atualizações do banco vêm depois das dela.
   - A 72b só mexe nas ligações do chat. Não a traga.
2. **A 87 (Configurações por área) rodou antes desta.** Ela mexe no menu lateral, na tela Configurações › Avisos e nos endereços de Configurações.
   - **Não traga a 87 para esta frente.** Leia o reporte dela.
   - O cartão urgente mora no topo da tela (casca do sistema), não no menu.
   - Em Configurações › Avisos, faça a mudança mínima, para a junção ser simples.
   - Se a 87 já estiver na main quando você começar, parta dela normalmente.

**A demanda não existe no cofre.** Este pedido é a demanda inteira. Grave-a em `_docs/Plataforma/Demandas/SESSAO-86 - Aviso Urgente para Quem Remarca a Entrega.md` e acrescente a linha na Ordem das Sessões.

## O pedido do dono (texto fiel)
> **17/12, 03:07** — "Testei e está bom, so achei que essa notificação ficou sem prioridade alguma, vamos colocar uma permissao que seria para logistica de "Recebe e pode remarcar rota de um pedido com entrega reagendada" e se essa permissao estiver ativa para a pessoa, ela recebe uma notificação de "urgencia" que fica no canto superior direito da tela até a pessoa confirmar que leu, mesmo que ela logue e deslogue não deve sumir a notificação"

A notificação do print era "Cliente tirado da rota de 18/12: não confirmou", do pedido de teste 900001.

**As respostas do dono às perguntas do Cowork (17/12, logo depois):**
> **Quem recebe:** "Rotas/expedição -> Apenas joao lucas e guilherme por enquanto"
>
> **Os três casos** ("Preciso remarcar", "Falar com logística" e o texto depois do lembrete): "Sim, os três"
>
> **Remarcar sem poder programar:** "É que essa permissao de rotas deve ser dividida entre pode ver a janela e as permissoes de conseguir editar cada ponto la dentro, esse remarcar é algo urgente, entao possivelmente colocaremos para que outras pessoas remarquem na ausencia de joao lucas, porem por enquanto deixe a permissao ativa apenas para joao lucas e guilherme e para mim sempre terá essa, porem com a regra de super admin eu devo ter um botao de fechar ela, mas apenas eu mesmo"

**O pedido de teste 900001** foi criado direto no banco para o teste do dono. Ele é apagado à parte, pelo Cowork, com a autorização do dono; não é trabalho desta sessão. Se ainda existir quando você rodar, não use nem mexa.

## O que é
**Hoje:** quando o cliente responde à mensagem da véspera pedindo a logística, sai um aviso comum no sino para 10 pessoas. Ele fica misturado com os outros, ninguém responde por ele e passa batido.

**Depois:** passa a existir uma permissão nova. Quem tem recebe esses avisos com **urgência**: um cartão fixo no canto superior direito de qualquer tela, que só sai quando a pessoa toca em "Li". Quem tem a permissão também consegue pôr de volta na rota o pedido que saiu dela por pedido do cliente, mesmo sem poder programar os outros pedidos.

**Quem tem:** a permissão começa só com João Lucas e Guilherme. O dono, como super admin, tem sempre, e só ele tem um "X" para fechar o cartão.

## Leitura da sessão
- **Mapas:** [[MOC - Logistica e ROTAS]] · [[MOC - Meu Painel Chat e Automacoes]] (os avisos) · [[MOC - Acesso e Usuarios]] (as permissões).
- **Notas:** [[PLT - Como Funcionam as Permissoes]] · a demanda e o handoff da SESSAO-80 (a mensagem da véspera) · o handoff da 84 (o catálogo de avisos vivo).
- **Decisões:**
  - [[D-202 - OS AVISOS QUE CADA UM RECEBE ESCOLHIDOS EM CONFIGURACOES|D-202]];
  - a D-198, o card esquecido como notificação de urgência (SESSAO-41).

## Como é hoje (lido na main `5e4c4e9` e no banco vivo em 17/12)

### Os três avisos
`plt_fn_aviso_entrega_responder` chama `fn_avisar_publico('cliente_aviso_entrega', 'logistica', …)` em três casos:
- **"Preciso remarcar":** sai um aviso por pedido tirado da rota: "Cliente tirado da rota de dd/mm: não confirmou".
- **"Falar com logística":** sai um aviso por mensagem da véspera: "Cliente quer falar com a logística…".
- **O texto depois do lembrete:** também um aviso por mensagem: "Cliente respondeu por mensagem…".

### Quem recebe
- **O público `logistica`** é a permissão `avisos.logistica`, conferida por `fn_aviso_publico_de`.
- **Hoje são 10 pessoas:** os 6 Admins (contando o usuário Testes), João Lucas, Andson, Vinícius e o dono.
- **O super admin passa em qualquer permissão** (`fn_usuario_pode`).

### O catálogo de avisos
- **O vivo é o da 84** (`20261217100000_plt_84_aviso_domingo.sql`). O catálogo é recriado inteiro a cada mudança (`fn_avisos_catalogo`).
- **`cliente_aviso_entrega`** está no grupo "Expedição e estoque", com público `logistica`, e não é obrigatório.
- **Cada pessoa desliga o que quiser** em Configurações › Avisos (`fn_aviso_ligado`, pelo gatilho `fn_aviso_filtrar`).

### O aviso não tem prioridade
- **`plt_notificacoes` não tem campo de urgência.** "Urgente" hoje é só texto no título: o card esquecido e o pedido de troca de senha.
- **O precedente é o card esquecido (D-198):** abre uma janela no meio da tela (`AlertaCardEsquecido.tsx`, montado em `Layout.tsx`). Não fica no canto e não exige confirmação.

### Ler, marcar e apagar são gravações diretas da tela
- **As funções** `marcarAvisoLido`, `marcarTodosLidos` e `apagarLidas` ficam em `src/notificacoes/api.ts` e são protegidas só pelo RLS.
- **Hoje nada impede o "Marcar todas como lidas" de ler um aviso urgente.** A trava tem de morar no banco.

### Ao vivo
- **Cada aviso novo sai pelo canal da pessoa** (`fn_aviso_transmitir` → `fn_chat_sinal`, evento `aviso`).
- **O sino e o card esquecido já escutam esse canal,** sem relógio.

### O toque no aviso
- **Hoje ele leva a "Já programadas":** para `cliente_aviso_entrega`, `src/notificacoes/api.ts` abre `/fabrica/rotas/programacao?aba=programadas`.
- **Isso está errado para o "Preciso remarcar":** o pedido saiu da rota, então está em "Programar".

### Programar
- **A porta `plt_fn_programar_entrega`** aceita quem tem `rotas.programacao.programar` ou `rotas.rota.montar`.
- **A lista "sem programação" já mostra o selo** do cliente que saiu da rota pela mensagem, até o pedido ser programado de novo ou entregue:
  - `aviso_cliente` em `plt_fn_programacao_candidatos`;
  - `SeloClienteRemovido` em `CartaoPedido.tsx`.
- **O critério do selo:** a mensagem tem `removido_da_rota_em` preenchido, `reprogramado_em` vazio e não é amostra.

### A conversa
`LinkConversa`, em `src/rotas/avisoEntrega/AvisosDaRota.tsx`, já abre a conversa na Interleads pelo `conversa_id` da mensagem.

### Permissões
- **O catálogo** está em `src/permissoes/catalogo.ts`. O espelho no banco sai de `node scripts/permissoes/gerar.mjs`, e um teste reprova se os dois divergirem.
- **A Programação já é separada em "ver" e "editar":**
  - ver é `rotas.programacao.ver`;
  - editar é um ponto por ação: programar, desprogramar, montar a ordem, equipe, lançar, paradas e mapa.
- **Existe ajuste por pessoa** ("a mais" e "a menos"). A conta pronta, `permissoes_efetivas`, é recalculada por gatilho.

## O que fazer

### Frente 1 · A permissão nova
- **Onde fica:** em Rotas › Programação, como mais um ponto de edição, com o nome do dono: **"Recebe e pode remarcar rota de um pedido com entrega reagendada"**.
  - **Descrição sugerida:** "Recebe com urgência o cliente que respondeu à mensagem da entrega e põe de volta na rota o pedido que saiu por pedido dele."
  - Siga a árvore Área › Tela › Ação do catálogo.
  - Para usar o "Remarcar", a pessoa também precisa ver a Programação, como em qualquer ponto de edição.
- **Nível mínimo: Operador** *(provisória: para poder dar a quem cobre o João)*. Não é só do super admin.
- **A permissão nasce só para João Lucas e Guilherme,** por ajuste de pessoa ("a mais"), não pelo cargo. Dar pelo cargo Admin daria a todos os Admins.
  - O super admin tem sempre, pela regra de hoje.
  - É a única mudança em dado autorizada (veja "Para o publicador").
- **`avisos.logistica` deixa de cobrir estes três casos:** tire "e o cliente que respondeu à mensagem da entrega" da descrição.

### Frente 2 · Remarcar sem poder programar os outros pedidos
- **A porta de programar passa a aceitar também a permissão nova,** **só** para o pedido que saiu da rota pela resposta do cliente e ainda não voltou.
  - O critério é o mesmo do selo `aviso_cliente`.
  - Para os outros pedidos, nada muda.
- **Na lista "sem programação",** quem tem só a permissão nova vê o botão de programar nesse pedido e em nenhum outro.
- **Valem as regras de hoje da programação:** capacidade, vaga, ordem da rota e modo espião. Nada de porta paralela: é a mesma porta, com uma condição a mais.

### Frente 3 · O aviso urgente

**Urgência e quem recebe**
- **A urgência é do tipo do aviso:** fica no catálogo de avisos, numa coluna nova, e é copiada no aviso gravado.
  - Só `cliente_aviso_entrega` nasce urgente.
  - Fica pronta para outros tipos no futuro. O card esquecido e a troca de senha não mudam agora.
- **Quem recebe é um público novo,** ligado à permissão nova, no lugar de `logistica`. A função que decide o público ganha esse caso.
  - Vale para os três casos: "Preciso remarcar", "Falar com logística" e o texto depois do lembrete.
- **Quem tem a permissão não consegue desligar o aviso** em Configurações › Avisos: ele é obrigatório. A tela explica por quê *(provisória)*.

**Onde aparece**
- **Fixo no canto superior direito,** por cima do conteúdo, em todas as telas da plataforma. O modo tablet já não recebe aviso e continua assim.
- **Vários avisos empilham,** com o mais novo em cima. A partir de 4, aparecem os 3 mais novos e "mais N" *(provisória)*.
- **No celular,** o cartão ocupa a largura da tela, no topo.

**O cartão**
- **Mostra:** o título e o corpo de hoje, a hora e o selo "Urgente".
- **Botão "Remarcar":** só no "Preciso remarcar", e só enquanto o pedido estiver fora da rota.
  - Abre Rotas › Programação › Programar já no pedido, buscado pelo número.
- **Botão "Abrir a conversa":** aparece quando o aviso tem a conversa da Interleads. Reaproveite `LinkConversa`.
- **Botão "Li":** confirma a leitura. Só aí o cartão sai.
- **Botão "X" (fechar):** só para o super admin.
  - Fecha só para ele e não conta como "Li" *(provisória)*.
  - Quem confere é a porta do servidor; a tela só esconde.
- **Depois que alguém remarcou:** o cartão de quem ainda não leu mostra, ao vivo, "Remarcado para dd/mm por Fulano" no lugar do "Remarcar", e continua lá até o "Li" *(provisória)*.

**O cartão não some sozinho**
- **Sair e entrar, recarregar ou trocar de aparelho:** o cartão volta enquanto não houver "Li".
- **A lista vem do banco** na mesma consulta do sino, sem pedido a mais (Lei §3).
- **O aviso novo chega pelo canal ao vivo da pessoa,** sem relógio.
- **O "Li" tira o cartão de todos os aparelhos dela, ao vivo,** e não tira o dos outros.

**Ler e apagar só pela porta**
- **"Marcar todas como lidas" e "Apagar lidas" não levam os avisos urgentes.**
- **A trava é do banco:** ninguém marca um urgente como lido nem o apaga por gravação direta. Só a porta do "Li" ou o "X" do super admin fazem isso.
- **No sino,** o urgente aparece com o selo, e tocar nele leva ao cartão.

**Registro e conserto do link**
- **Registro:** quem leu e quando, e quem fechou e quando, vão para o registro de atividades (Auditoria), que não se apaga.
- **Conserto do link de hoje:** o toque no aviso do sino do "Preciso remarcar" passa a abrir "Programar" no pedido.

### O que esta sessão pode mudar no banco
- **Estruturas e portas:**
  - a permissão nova, no catálogo e no espelho;
  - o público novo;
  - a coluna de urgência no catálogo de avisos e no aviso;
  - a porta do "Li" e a do "X";
  - a trava contra ler ou apagar urgente fora da porta;
  - a porta de programar aceitando a permissão nova só para esses pedidos;
  - o envio dos três casos para o público novo;
  - um índice, se precisar.
- **O único dado que muda:** a permissão nova para João Lucas e Guilherme, por ajuste de pessoa, com autorização do dono em 17/12.
  - Os avisos já gravados não mudam e continuam comuns.
  - Qualquer outra mudança em dado: pare e diga no reporte.

## Armadilhas
1. **O catálogo de avisos é recriado inteiro.** Parta do corpo vivo (o da 84, ou o da 82d se você nascer dela) e acrescente só o que é desta sessão. Nenhum aviso pode sumir.
2. **`plt_fn_aviso_entrega_responder` e `plt_fn_programar_entrega`:** parta do corpo vivo no banco, não das migrações antigas. A 80, a 82b e a 84 mexeram perto.
3. **O super admin passa em toda permissão:** entra no público novo sem ajuste. O "X" confere `nivel = 'super_admin'` no servidor.
4. **A trava do "lido" vale também para a gravação direta da tela** (RLS ou gatilho), não só no botão. O mesmo vale para "Apagar lidas".
5. **Modo espião:** nada sai de dentro de um teste. O urgente de um teste fica no mundo do teste e some com ele.
6. **Ninguém com a permissão:** se só o super admin tiver, o aviso chega a ele e não se perde. Cubra com teste.
7. **As portas novas são de quem está logado** e conferem a pessoa pelo servidor (`fn_usuario_atual()`), nunca pelo `auth.uid()` direto. Nada executável por visitante.

## Fora do escopo
- Mudar o card esquecido e a troca de senha.
- Os outros avisos da logística (devolução, pedido cancelado com móveis) e o aviso do domingo da 84: continuam comuns.
- Notificação no celular (push), som e e-mail.
- Remarcar pelo próprio cartão, numa janela de dia, caminhão e rota: o "Remarcar" leva à Programação.
- Dar a permissão a mais alguém além de João Lucas e Guilherme.
- Mandar qualquer WhatsApp de verdade, ligar a mensagem da véspera em produção ou usar o "Enviar teste agora".
- **O ClickUp:** o dono não usa mais (17/12). Não abra, não crie e não mova tarefa.

## Critérios de aceite
- [ ] A permissão aparece em Rotas › Programação com o nome do dono. João e Guilherme têm; Andson, Vinícius e os outros Admins não.
- [ ] Os três casos geram aviso urgente só para João, Guilherme e o super admin. As outras 7 pessoas não recebem nada desses três.
- [ ] O cartão fica no canto superior direito em todas as telas. Recarregar, sair e entrar ou abrir em outro aparelho: continua até o "Li".
- [ ] "Marcar todas como lidas" e "Apagar lidas" não tiram o urgente. Uma gravação direta pela API também não: prova na bateria do banco.
- [ ] O "Li" tira o cartão de todos os aparelhos da pessoa, ao vivo, e não tira o dos outros.
- [ ] O "X" só aparece para o super admin, e a porta recusa o "X" de quem não é.
- [ ] O "Remarcar" abre Programar no pedido.
- [ ] Quem tem só a permissão nova, sem "Pode programar um pedido", programa esse pedido e não consegue programar outro: prova na porta.
- [ ] Depois de remarcado, o cartão de quem ainda não leu mostra quem remarcou e para que dia, ao vivo.
- [ ] Configurações › Avisos mostra o aviso como obrigatório para quem tem a permissão.
- [ ] O toque no aviso do sino do "Preciso remarcar" abre Programar no pedido.
- [ ] O catálogo de avisos tem todos os avisos de antes, e nenhum some.
- [ ] Modo espião: nada sai, e o urgente do teste some com o teste.
- [ ] Tudo com a Interleads falsa. Nenhum WhatsApp de verdade.
- [ ] tsc, lint, testes, build e a bateria do banco (permissões, espião e varredura de escrita) verdes. Verificador do cofre com zero erro.
- [ ] Prints:
  - o cartão no computador, a 768 e a 375;
  - dois cartões empilhados;
  - o cartão do super admin com o "X";
  - a tela de cargos com a permissão nova.

## Cofre
- A demanda, a linha na Ordem, o diário e o handoff com "como testar passo a passo".
- Uma nota por decisão abaixo: as do dono e as provisórias.
- [[PLT - Como Funcionam as Permissoes]] com a permissão nova e a regra "só esses pedidos".
- A nota dos avisos (D-202) com a urgência.

## Decisões do dono (17/12 — registre como vigentes)
1. **A permissão nova é "Recebe e pode remarcar rota de um pedido com entrega reagendada",** um ponto de edição dentro da Programação. Ver a tela é uma permissão; editar cada ponto lá dentro, outras.
2. **Por enquanto, só João Lucas e Guilherme têm a permissão.** O super admin tem sempre.
3. **Quem tem recebe o aviso de urgência** no canto superior direito até confirmar que leu. Ele não some ao sair e entrar.
4. **Vale para os três casos:** "Preciso remarcar", "Falar com logística" e o texto depois do lembrete.
5. **O super admin tem um botão de fechar o aviso,** e só ele.

## Decisões provisórias (registre como ⏳)
1. **Remarcar sem programar os outros:** quem tem a permissão nova remarca o pedido que saiu da rota pela resposta do cliente, mesmo sem poder programar os outros pedidos. O dono indicou que outras pessoas vão remarcar quando o João não estiver.
2. **Os outros saem do aviso:** quem hoje recebe os avisos da logística deixa de receber estes três.
3. **Não se desliga:** o aviso urgente não pode ser desligado em Configurações.
4. **Depois de remarcado:** o cartão dos outros mostra quem remarcou e quando, e continua até o "Li".
5. **Empilhados:** o mais novo em cima, três visíveis e "mais N".
6. **O "X" do super admin** fecha só para ele e não conta como "Li".
7. **O nível mínimo da permissão** é Operador.
8. **A urgência mora no catálogo de avisos,** pronta para outros tipos.

## Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.** O que faltar e for reversível vira decisão provisória registrada. O que for irreversível ou mexer em dado fica parado, com a pergunta no reporte.
- **Ciclo do `CLAUDE.md`:**
  - a lista de tarefas espelha as frentes;
  - o diário fica em `_docs/Plataforma/Execucao/SESSAO-86.md`;
  - um commit por frente.
- **As atualizações do banco** ficam só escritas em arquivo, com carimbo depois da última da main (a da 84 é `20261217100000_`; confira), ou da 82d se nascer dela, e depois da 87 se ela já estiver na main.
- **Reporte:** `_escritorio/handoffs/sessao-86-aviso-urgente-da-logistica-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

## Para o publicador
- **Se esta frente nasceu da 82d,** só publique depois da 82d no ar. Se ela não estiver como `publicado`, pare com "esperando a 82d subir".
- **Quando:** só entre 22h e 5h. Fora disso, pare e diga "fora da janela".
- **Antes:** traga a main mais nova para a frente e rode o portão de novo. Se houver conflito que não seja trivial, pare e diga onde.
- **Ordem:** banco → funções (se alguma mudar) → site.
- **Banco, antes:** confira que o catálogo de avisos vivo é igual ao de origem. Se for diferente, pare.
- **Banco, depois:**
  - os avisos de antes continuam lá;
  - a permissão nova existe;
  - só João Lucas e Guilherme a têm por ajuste de pessoa;
  - as portas novas não são executáveis por visitante.
- **Dado autorizado:** dar a permissão nova a João Lucas e Guilherme, por ajuste de pessoa.
  - O dono escreveu em 17/12: "por enquanto deixe a permissao ativa apenas para joao lucas e guilherme e para mim sempre terá essa".
  - Nenhum outro dado muda.
- **Por último, o site.**
- **Conferência no ar, sem gerar aviso de verdade:** a tela de cargos com a permissão nova, Configurações › Avisos com o aviso obrigatório e a Programação abrindo normalmente.
- **O teste de verdade é do dono,** com um pedido de teste criado pelo Cowork com o OK dele, como em 17/12. Diga isso no handoff.

Texto para o dono sempre em português de gente, sem códigos.

