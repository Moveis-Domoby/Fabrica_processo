---
titulo: "SESSAO-84 — Variável de data nas mensagens: D (Hoje), D+1 (Amanhã), D+2…, com aviso à logística quando cai no domingo"
tipo: demanda
status: entregue no ramo
data: 2026-12-17
atualizado: 2026-12-17
tags: [plataforma, demanda, comercial, area/comercial, area/logistica]
---

> Gravada pela fila do Escritório em 17/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-84-variavel-de-data-prompt-claude-code.md`). Diário: [[SESSAO-84]] · handoff: [[handoff_2026_12_17_sessao84_variavel_de_data]] · decisões: [[D-633 - D e o dia em que cada mensagem sai para o cliente|D-633]]…[[D-640 - A linha do domingo e a da meia-noite no Iniciar Disparo|D-640]].

# 🎯 SESSAO-84 — Variável de data nas mensagens


**Origem:** pedido do dono no chat, em 15/12/2026 às 08:58, e as respostas dele às 17:24.
**Estado:** 🔨 gravada na fila do Escritório em 17/12/2026, de madrugada.
**Número:** 84 (a 83 está reservada para Meus clientes e Meus resultados, parada). Se estiver ocupado, use o próximo livre e diga no reporte.
**Frente:** `sessao-84-variavel-de-data`. Nasce da main mais nova (`origin/main`; em 17/12 à 01h era a da publicação da 82c).
**A demanda não existe no cofre.** Este pedido é a demanda inteira. Grave-a em `_docs/Plataforma/Demandas/SESSAO-84 - Variavel de Data nas Mensagens.md` e acrescente a linha na Ordem das Sessões.

## O pedido do dono (texto fiel)
> **15/12, 08:58** — "dentro das variaveis de sistema utilizadas nas mensagens, coloque uma variavel de data, onde eu posso selecionar a data no seguinte formato -> D (Hoje), D + 1(Amanhã) e assim por diante..."
>
> **15/12, 17:24** — "1 - O hoje é contado no dia que a mensagem sai par ao cliente / 2 - Okay / * Quando for D+1 para cair no domingo deve gerar um aviso para a logistica"

O "1" e o "2" respondem às perguntas do Cowork: de quando se conta o "hoje", e se o cliente pode ler "quarta-feira (16/12)".

## O que é
Uma opção nova na lista de variáveis do modelo do WhatsApp. Quem monta a mensagem escolhe "Data" e depois o dia, contado a partir do envio. O sistema escreve a data certa na hora de mandar, sem ninguém digitar nem corrigir a cada disparo.

## Leitura da sessão
- **Mapas:** [[MOC - Comercial]] · [[MOC - Logistica e ROTAS]] (só a parte da mensagem da véspera)
- **Notas:** [[PLT - Comercial - Integracao Interleads]] · [[ILD - WhatsApp Oficial - Modelos e Envio]]
- **Decisões:** [[D-559 - O ultimo pedido do cliente no disparo e o mais recente em qualquer situacao|D-559]] · [[D-561 - Falta o dado da variavel a mensagem nao sai|D-561]] · [[D-603 - Os dois nomes no sistema e na Interleads|D-603]]
- **Handoffs:** o da 78 e o da 80
- **Para o aviso no sino:** [[D-202 - OS AVISOS QUE CADA UM RECEBE ESCOLHIDOS EM CONFIGURACOES|D-202]] e a nota do banco do Comercial em `Supabase-fabrica/Banco/`

## Como é hoje (lido na main e no banco vivo em 15/12 e conferido de novo em 17/12)
- **Dois lugares escolhem variável**, com o mesmo catálogo de nomes:
  - Comercial › Listas de disparo › "Mensagem e atendimento" (`MensagemAtendimentoModal.tsx`, opções em `FONTES`, `_shared/interleads-puro.ts`);
  - Configurações › Mensagens de entrega (`ConfigMensagensEntrega.tsx`, opções em `FONTES_VESPERA`, `_shared/aviso-entrega-puro.ts`).
- **Nenhum dos dois tem data contada do envio.** O disparo tem a data e a previsão do último pedido; a véspera tem a data da entrega. Para dizer "até amanhã", hoje só com "Texto fixo", digitado à mão.
- **A escolha é gravada** como `{ fonte, valor? }` por variável, em `listas_disparo.modelo` e em `plt_avisos_entrega_config.modelo`. O banco não confere a lista de fontes: a variável em si não pede atualização do banco. **Quem pede é o aviso do domingo** (Frente 5).
- **Domingo não tem entrega:** nenhuma programação de caminhão gravada desde 20/10 é de domingo.
- **O sino da logística já existe:** o catálogo é `plt_privado.fn_avisos_catalogo()` (a versão viva é a da 82b, com 42 avisos) e quem manda é `plt_privado.fn_avisar_publico(tipo, 'logistica', …)`. Cada pessoa desliga o que não quer em Configurações › Avisos.
- **Nada em uso agora:** nenhuma lista tem modelo gravado, nenhum disparo está rodando e a mensagem da véspera está desligada e sem modelo.
- **A fila do disparo** manda no máximo 1 mensagem por minuto por lista e não para à noite. 400 clientes começando às 18h terminam por volta de 00h40: o disparo **atravessa a meia-noite**.

## O que fazer

### Frente 1 · A variável
- **Opção nova "Data (a partir do dia do envio)"** nas duas listas, logo antes de "Texto fixo".
- **Ao escolher, aparece ao lado o campo "Qual dia"** (no mesmo lugar do campo do "Texto fixo"), com o dia já calculado em cada opção. Exemplo, aberto em 15/12:
  - D (Hoje) · ter 15/12
  - D+1 (Amanhã) · qua 16/12
  - D+2 (Depois de amanhã) · qui 17/12
  - D+3 · sex 18/12 … até **D+30** *(provisória)*
- **Nasce sem dia escolhido.** Salvar sem escolher mostra "Escolha o dia.", como as outras variáveis.
- **Dias corridos** *(provisória)*: D+1 no sábado é domingo. A data não pula para segunda: sai domingo, e a logística é avisada (Frente 5).
- **Embaixo do campo, uma linha de ajuda:** "Contada a partir do dia em que a mensagem sai para cada cliente."
- **Várias variáveis de data** no mesmo modelo podem usar dias diferentes.

### Frente 2 · O que o cliente lê
- **Formato único: "quarta-feira (16/12)"** (confirmado pelo dono), o mesmo da data da entrega na mensagem da véspera. Reaproveite `dataPorExtenso`.
- **Sai sempre a data, nunca a palavra "hoje" ou "amanhã".** O cliente pode abrir a mensagem no dia seguinte, e "amanhã" passaria a apontar para o dia errado.

### Frente 3 · A conta do dia
- **D é o dia em que a mensagem sai para aquele cliente** (confirmado pelo dono), no fuso de Natal. Vale para a fila, para o botão "Enviar" de um cliente só, para a mensagem da véspera e para o "Enviar teste agora".
- **A conta mora num lugar só**, usado pela tela (a prévia) e pelo servidor (o envio). O relógio entra por parâmetro, para o teste poder fixar a hora. `enviarModelo` já recebe `agoraMs`; o envio da véspera ainda não recebe a hora.
- `hojeNaFabrica` (`src/rotas/diaDaEntrega.ts`) já faz a conta no fuso certo: leve-a para o arquivo comum em vez de escrever outra.

### Frente 4 · A prévia e os avisos
- **As três prévias do disparo** (a janela, o cartão da lista e o "Iniciar Disparo") **e a da véspera** mostram a data como sairia hoje.
- **Lista sem ninguém aguardando envio, ou encerrada:** no lugar da data, a prévia mostra "D+1 do dia do envio". Mostrar a data de hoje ali seria dizer que o cliente recebeu algo que não recebeu.
- **"Iniciar Disparo" que passa da meia-noite:** se o modelo usa a variável de data e o fim estimado cai em outro dia, mostre, sem bloquear: "Este disparo deve passar da meia-noite. Quem receber depois disso vai ler a data contada do dia seguinte." Na conta, use o ritmo real: o maior entre o intervalo escolhido e 1 minuto.
- **Conserto junto, na mesma conta:** a prévia da véspera sem rota programada calcula "amanhã" pelo fuso errado. Depois das 21h ela mostra depois de amanhã (provado: às 21h30 de 15/12 dá 17/12). Passe a usar a conta da Frente 3.

### Frente 5 · A data caiu no domingo: a logística é avisada
- **O aviso no sino**, para o público da logística, sai quando a **primeira mensagem** com data de domingo sai de verdade para um cliente.
  - O dono falou em D+1 (mensagem no sábado). Vale também para D+2 na sexta, D+3 na quinta e assim por diante, porque o problema é o mesmo *(provisória)*. **D (Hoje) não conta.**
- **Um aviso só** por lista e por domingo, nunca um por cliente: uma lista de 400 não pode gerar 400 avisos. Na mensagem da véspera, um por dia de envio.
- **O texto** diz o que a logística precisa para agir. Exemplo: título "Mensagem com data de domingo (20/12)"; corpo "Lista Recompra dezembro · modelo Entrega amanhã · começou a sair às 14h10 · 120 clientes na fila. Domingo não costuma ter rota: confira o que foi prometido."
- **O toque no aviso** abre Rotas › Programação.
- **Tipo novo no catálogo**, no grupo "Expedição e estoque", nome "Mensagem com data de domingo". Dá para desligar, como os outros.
- **Não avisa:** o teste e a amostra da véspera, a prévia, a lista do modo espião e a mensagem que falhou.
- **O aviso nunca atrapalha o envio:** é mandado depois que a mensagem saiu. Se ele falhar, registra e segue; o cliente não volta para a fila por causa disso.
- **Antes de disparar, quem dispara também vê:** no "Iniciar Disparo", se a data de algum dia previsto de envio der domingo, aparece, sem bloquear: "Parte dos clientes vai ler domingo (20/12). A logística será avisada." Se forem todos, "Os clientes vão ler domingo (20/12). A logística será avisada." *(provisória)* Use o mesmo ritmo real da Frente 4.
- **Fica no histórico** (da lista ou do aviso da véspera), e é por ele que se sabe que já avisou. Não confira pelos avisos gravados no sino: se todos tiverem desligado esse tipo, não sobra nenhum, e a conta se repetiria a cada mensagem. Use trava no banco, porque a fila e o botão "Enviar" podem sair juntos.

### O que esta sessão pode mudar no banco
Só o que a Frente 5 precisa: a linha nova no catálogo de avisos, a porta do servidor que avisa, o registro no histórico e, se preciso, um índice. O dono pediu o aviso (15/12, 17:24) e foi informado no mesmo dia de que ele mexe no banco. **Nenhum dado existente muda.** Qualquer mudança além disso → pare e diga no reporte.

## Armadilhas (as duas primeiras foram provadas rodando o código de hoje)
1. **O servidor antigo recusa a variável nova.** `lerModelo` e `lerModeloVespera` devolvem nulo para fonte que não conhecem, e o disparo para com "O modelo desta lista está incompleto". Por isso as **funções sobem antes do site**.
2. **`lerModeloVespera` remonta cada variável e joga fora campo extra.** Se o dia for um campo novo (ex.: `{ fonte: 'data_envio', dias: 1 }`), ele some na leitura da véspera. Trate nas duas leituras.
3. **Leitura desconfiada:** o dia precisa ser número inteiro de 0 a 30. Fora disso, o modelo é inválido, como hoje no texto vazio.
4. **Nova tentativa depois da meia-noite:** o texto muda de um dia para o outro. A trava contra envio repetido reconhece a mensagem pelo texto **ou** pelo nome do modelo: mantenha as duas e cubra com teste.
5. **A hora na tela** é lida uma vez ao abrir, fora do desenho, como a tela da véspera já faz.
6. **O tipo do histórico da lista é uma lista fechada no banco** (enum). Um valor novo não pode ser usado na mesma transação que o cria: separe em dois arquivos, ou reaproveite um tipo que existe com a etapa no conteúdo.
7. **O catálogo de avisos é recriado inteiro.** Parta do corpo vivo (o da 82b) e acrescente só a linha nova; partir de uma versão antiga apagaria os avisos das vagas.
8. **A porta nova do aviso é só do servidor:** sem execução para quem está logado nem para visitante.

## Fora do escopo
- Trocar domingo por segunda sozinho, bloquear o disparo por causa do domingo, e avisar sobre feriado.
- Avisar quando a data de domingo veio de outra variável (data da entrega, previsão do pedido) ou do "Texto fixo".
- Dias úteis, dias para trás (D-1), hora, escolher o formato da data, e data fixa no calendário (para prazo fixo continua o "Texto fixo").
- As respostas automáticas da véspera ("Quando confirma", "Lembrete" e as outras): continuam com {Data}, que é a data da entrega.
- A fila do disparo, o intervalo, as travas e as outras variáveis.
- Criar ou editar modelo na Meta ou na Interleads.
- Mudança em dado que já existe.
- Permissão nova: quem já pode escolher a mensagem pode usar a variável.
- Mandar qualquer WhatsApp de verdade, ligar a mensagem da véspera ou iniciar um disparo, nem para testar.

## Critérios de aceite
- [ ] "Data (a partir do dia do envio)" aparece nas duas telas, com D a D+30 e a data ao lado de cada opção.
- [ ] Salvar sem escolher o dia é recusado, com a explicação. Salvar, fechar e abrir de novo mantém o dia escolhido, **nas duas telas**.
- [ ] Com o relógio fixo em 15/12/2026, 10h: D → "terça-feira (15/12)", D+1 → "quarta-feira (16/12)", D+30 → "quinta-feira (14/01)".
- [ ] Às 23h59 de 15/12 em Natal, D é 15/12; às 00h01 de 16/12, D é 16/12. Às 21h30, quando o UTC já virou o dia, D continua no dia de Natal.
- [ ] Virada de mês e de ano, e 29/02 num ano bissexto.
- [ ] A prévia e o envio dão o mesmo texto para a mesma hora.
- [ ] Nova tentativa depois da meia-noite não manda a mensagem duas vezes.
- [ ] Lista encerrada mostra "D+1 do dia do envio"; o aviso da meia-noite aparece só quando o modelo usa a data e o fim estimado passa do dia.
- [ ] A prévia da véspera às 21h30, sem rota, mostra o dia de amanhã.
- [ ] Modelo com as variáveis de antes manda o mesmo texto de antes, e não gera aviso nenhum.
- [ ] **Domingo** (relógio fixo): lista com D+1 enviada no sábado 19/12 → um aviso só para a logística, com 1 ou com 50 clientes, pela fila ou pelo botão "Enviar". D+2 na sexta 18/12 também avisa. D+1 na sexta e D no domingo não avisam.
- [ ] Dois envios ao mesmo tempo geram um aviso só. Parar e retomar a mesma lista no mesmo sábado não repete.
- [ ] Mensagem que falhou, teste, amostra e lista do modo espião não avisam.
- [ ] O aviso falhando não devolve o cliente à fila nem manda a mensagem de novo.
- [ ] Quem desligou o aviso em Configurações › Avisos não recebe; quem é da logística, com tudo ligado, recebe.
- [ ] "Iniciar Disparo" mostra a linha do domingo só quando a data de algum dia previsto cai nele.
- [ ] O catálogo continua com os 42 avisos de antes, mais um.
- [ ] Tudo com a Interleads falsa. Nenhum WhatsApp de verdade.
- [ ] tsc, lint, testes, build e a bateria do banco (permissões, espião e varredura de escrita) verdes. Verificador do cofre com zero erro.
- [ ] Prints das duas telas no computador, a 768 e a 375.

## Cofre
- A demanda, a linha na Ordem, o diário e o handoff com "como testar passo a passo".
- Uma nota por decisão abaixo, as do dono e as provisórias.
- A linha das variáveis em [[PLT - Comercial - Integracao Interleads]] e o formato gravado na nota do banco do Comercial.

## Decisões do dono (15/12, 17:24 — registre como vigentes)
1. **D é o dia em que cada mensagem sai** para o cliente, não o dia em que o disparo começou.
2. **O cliente lê "quarta-feira (16/12)".**
3. **D+1 que cai no domingo gera aviso para a logística.**

## Decisões provisórias (registre como ⏳)
1. **Dias corridos**, de D a D+30.
2. **Vale nos dois lugares:** o disparo do Comercial e a mensagem da véspera.
3. **O aviso do domingo vale para qualquer dia à frente** (D+1, D+2…), não só D+1. O dono foi informado em 15/12 e não respondeu a este ponto.
4. **Um aviso por lista e por domingo**, na primeira mensagem que sai; a data não muda e o disparo não é bloqueado.
5. **A linha do domingo no "Iniciar Disparo"**, para quem dispara ver antes.

## Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.** O que faltar e for reversível vira decisão provisória registrada; o que for irreversível ou mexer em dado fica parado, com a pergunta no reporte.
- **Ciclo do `CLAUDE.md`:** task list espelhando as frentes, diário em `_docs/Plataforma/Execucao/SESSAO-84.md`, um commit por frente.
- **Atualizações do banco** ficam só escritas em arquivo, com carimbo depois da última da main (a da 82c é `20261214230000_`; confira).
- **Reporte:** `_escritorio/handoffs/sessao-84-variavel-de-data-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

## Para o publicador
- **Só entre 22h e 5h.** Fora disso, pare e diga "fora da janela".
- **Ordem:** banco → funções → site.
- **Banco:** só o aviso novo no catálogo, a porta que avisa e o registro no histórico. Nenhum dado existente muda. Antes, confira que o catálogo vivo é igual ao de origem; diferente → pare. Depois, confira que ele tem os 42 avisos de antes mais um, e que a porta nova não é executável por quem está logado.
- **Antes das funções:** nenhuma lista disparando (`select count(*) from listas_disparo where status = 'disparando'` → **0**). Se não der, pare com "esperando o disparo terminar".
- **Funções antes do site**, com o `_shared/` inteiro e a conferência de token de cada uma como está hoje: `enviar-proximo-disparo`, `disparar-membro-individual`, `aviso-entrega`, `webhook-interleads` e `interleads`. Não mexa nos segredos.
- **Por último, o site.**
- **Conferência no ar, sem enviar nada:** abrir uma lista e a tela Mensagens de entrega, ver a opção nova e os dias certos, e fechar **sem salvar**.
- **O teste de verdade é do dono:** uma lista só com o número dele e um modelo aprovado que tenha variável de data. Se ele testar num sábado com D+1, a logística recebe o aviso: diga isso no handoff.

## Tarefa no ClickUp (lista PRODUÇÃO do DPTO TI)
- [Comercial - Variável de data nas mensagens (hoje, amanhã, D+2…)](https://app.clickup.com/t/17tya518d7a) (mova para "fazendo" ao começar; nunca conclua)

Texto para o dono sempre em português de gente, sem códigos.
