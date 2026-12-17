---
titulo: "SESSAO-85 — Ligações: a janela que volta sozinha e a câmera e o microfone que não ligam"
tipo: demanda
status: entregue no ramo
data: 2026-12-17
atualizado: 2026-12-17
tags: [plataforma, demanda, chat, chamadas, area/painel-chat-automacoes]
---

> Gravada pela fila do Escritório em 17/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-85-ligacoes-janela-e-camera-prompt-claude-code.md`), copiado aqui sem reescrever. Diário: [[SESSAO-85]] · handoff: [[handoff_2026_12_17_sessao85_ligacoes_janela_e_camera]].

# 🎯 SESSAO-85 — Ligações: a janela que volta sozinha e a câmera e o microfone que não ligam

**Origem:** pedido do dono no chat, em 17/12/2026 à 01:04, com o print que o João Lucas mandou em 15/12 às 17:38.
**Estado:** 🔨 gravada na fila do Escritório em 17/12/2026, de madrugada.
**Número:** 85. Se estiver ocupado, use o próximo livre e diga no reporte.
**Frente:** `sessao-85-ligacoes-janela-e-camera`. Nasce da main mais nova (`origin/main`; em 17/12 à 01h era a da publicação da 82c).
**⚠️ Adendo de 17/12, 01:40 (depois de a fila começar):** o dono contou que o computador do Guilherme é um **Mac**, com câmera e microfone. Vale para a Frente 3, os critérios e o roteiro, marcado com 🍎. Se você já tinha lido o pedido, confira só esses pontos. O ClickUp saiu deste pedido: o dono não usa mais.
**A demanda não existe no cofre.** Este pedido é a demanda inteira. Grave-a em `_docs/Plataforma/Demandas/SESSAO-85 - Ligacoes - Janela Fantasma e Camera e Microfone.md` e acrescente a linha na Ordem das Sessões.

## O pedido do dono (texto fiel)
> "está acontecendo alguns bugs com a parte de ligações dentro do sistema:
> * Quando guilherme ligou para lucas, as permissoes do google dele nao apareceram o pop up e ele nao conseguia nem mostrar a camera, nem falar nada
> * Para joao lucas, apareceu, porem quando ele ligava a camera, nada acontecia
> * Quando finalizaram a ligação, ainda ficou aparecendo a mensagem de como se estivessem se ligando, veja na imagem a cima. isso está bugado até hoje, mesmo sem eles ligarem"

O print: a janela "Guilherme · Chamada de vídeo" com Recusar, Só voz e Atender, por cima do quadro da produção, seis horas depois da última ligação.

## O que é
Dois consertos na ligação. A janela "está ligando" só aparece quando alguém está ligando de verdade. E a câmera e o microfone ou ligam, ou a tela diz por que não ligaram e o que fazer.

## Leitura da sessão
- **Mapas:** [[MOC - Meu Painel Chat e Automacoes]]
- **Decisões:** [[D-446 - Chamadas de voz e video pelo LiveKit, nada de midia na Supab|D-446]] · [[D-449 - Perdida em 45 s|D-449]] · [[D-499 - O tablet so toca em chamada de grupo|D-499]] · [[D-500 - Chamada em espera|D-500]]
- **Handoffs:** o da 63 (chamadas) e o da 68 (espera)
- **Lições:** [[Memoria - Chat 2.0 (continuacao)]] · [[Memoria - Desempenho e Tempo Real]]
- **Código:** `src/chat/canais.ts` · `src/chat/chamadas/` (`ProvedorLigado.tsx`, `sala.ts`, `TelaChamada.tsx`, `JanelaRecebendo.tsx`, `servico.ts`)

## O que aconteceu (banco e registros, lidos em 17/12)
Horário de Brasília. As quatro ligações são da mesma conversa, e no banco **todas terminaram certo**: nenhuma ficou aberta.

| Ligação | De → para | O que houve |
|---|---|---|
| 3 | Guilherme → João Lucas, 15/12 11:42:58 | recusada às 11:43:12 |
| 4 | Guilherme → João Lucas, 15/12 11:43:18 | atendida; acabou às 11:44:08 porque o Guilherme **recarregou a página** no meio |
| 5 | Guilherme → João Lucas, 15/12 11:44:12 | atendida; encerrada às 11:44:37 |
| 6 | João Lucas → Guilherme, 16/12 09:03:59 | ninguém atendeu; cancelada em 8 s |

**A prova da janela fantasma, em 16/12:** o Guilherme abriu o sistema às 07:32 e não recarregou mais. Às 14:39:04 um Chrome igual ao dele reconectou. Às 14:39:53 ele tocou em **Recusar** na ligação 6, que tinha acabado às 09:04. A janela reabriu na reconexão.

## A causa 1: a janela que volta (PROVADA, com os avisos reais, em teste)
São dois defeitos que se somam:
1. **A reprise vale para sempre.** `abertura.ts` pede ao canal da pessoa a reprise dos avisos desde a abertura da página. `canais.ts` usa isso "uma vez, na 1ª conexão", mas a biblioteca guarda o pedido de entrada e o **repete em toda reconexão**. Testado com a versão instalada (2.112.4): três entradas, as três com o mesmo `since`. Cada queda de internet traz de volta até 25 avisos antigos, com o "tocar" das ligações que já acabaram.
2. **O "encerrar" é ignorado quando chega colado no "tocar".** Em `ProvedorLigado.tsx`, o ouvinte decide pelos espelhos (`recebendoRef` e os outros), que só se atualizam depois de a tela desenhar. Na reprise tudo chega de uma vez: o "tocar" abre a janela, e o "encerrar" seguinte ainda vê "nenhuma janela aberta" e não faz nada. Com os 11 avisos reais do João Lucas: **um a um, a janela fecha; em rajada, fica aberta** com "Guilherme · Chamada de vídeo", igual ao print.

O relógio de 50 s fecha a janela, mas a próxima reconexão abre de novo. Por isso parece que nunca acaba.

## A causa 2: a câmera e o microfone (o defeito da tela está PROVADO; o que houve em cada PC, não)
Em `sala.ts`, testado com a biblioteca de verdade (livekit-client 2.26.0) e a conexão simulada:

| Situação | O que a tela faz hoje |
|---|---|
| A pergunta do navegador não aparece, ou aparece e fica sem resposta | **Nada. Nenhum aviso.** A câmera nem é pedida, porque espera a resposta do microfone |
| A pessoa clica em Câmera ou Microfone enquanto isso | **Nada.** A biblioteca espera 10 s e desiste sem erro. O microfone fica marcado como "ok" **desligado** |
| Bloqueado no navegador | Avisa (certo) |
| Sem câmera ou microfone no PC | Avisa (certo). O navegador não pergunta nada nesse caso |
| Qualquer outra falha (a câmera demorou a começar) | Diz "o navegador bloqueou", o que é **falso** |

A primeira e a segunda linhas são exatamente o que os dois relataram. **Não dá para saber de longe** se no PC do Guilherme a pergunta foi silenciada, se estava bloqueada ou se falta aparelho: hoje o sistema não registra isso (Frente 4). O João Lucas usava o **Firefox** em 16/12; em 15/12 não há registro do navegador de nenhum dos dois. 🍎 O dono diz que o Guilherme usa um Mac, mas em 16/12 todos os acessos da conta dele vieram de um **Windows com Chrome**: ele pode usar dois computadores. Trate os dois sistemas.

## O que fazer

### Frente 1 · A janela só toca de verdade
- **Decidir na hora, na ordem em que os avisos chegam.** O estado que o ouvinte consulta muda junto com o aviso, não depois do desenho. Vale para os três: a ligação ativa, a que está tocando e a em espera.
- **Ligação que acabou não toca mais.** Guarde os números das que terminaram nesta aba. "Tocar" de uma delas é ignorado.
- **"Tocar" vindo de reprise nunca abre a janela direto.** Espere a rajada acabar. Se sobrar um "tocar" sem "encerrar", pergunte **uma vez** ao banco se aquela ligação ainda está tocando para mim. A porta já existe: `plt_fn_chat_minhas_chamadas`, limite 1, devolve a situação e a hora em que começou. Só abre se ainda estiver tocando e tiver menos de 45 s, e toca só o tempo que falta.
- **Sem resposta do banco, não abre.**
- **Reprise não gera aviso de canto.** "Chamada perdida de Fulano" de horas atrás não aparece; a conversa já mostra "Chamada perdida".
- **O botão "Entrar na chamada"** segue a mesma regra: nunca aparece para ligação encerrada.

### Frente 2 · A reprise só do que faltou
- **Em `canais.ts`, a reconexão pede só o que saiu depois do último aviso recebido**, nunca desde a abertura da página. A biblioteca tem como trocar o pedido da próxima entrada (`updateJoinPayload`): confira que a configuração inteira continua indo junto (privado, reprise e credencial).
- **Passe adiante a marca de reprise.** A biblioteca declara `meta.replayed` em cada mensagem. **Confirme com uma mensagem real** que o servidor manda a marca. Se não mandar, trate como reprise tudo o que chegar logo após entrar no canal.
- **O canal é de todos:** sino, perfil, troca de senha, chat, quadros e Comercial ouvem por ele. Nenhum aviso pode se perder. Para cada ouvinte, prove que a queda e a volta da internet não perdem nem repetem nada na tela.
- **Use a hora do servidor**, como a abertura já faz, e mantenha a folga de alguns segundos. Aviso repetido é inofensivo; perdido, não.

### Frente 3 · A câmera e o microfone
- **Perguntar no clique.** Ao tocar em Ligar ou em Atender, o navegador já pergunta, sem esperar a ligação conectar. A ligação segue enquanto isso *(provisória)*.
- **Uma pergunta só** para microfone e câmera na ligação de vídeo. Se a câmera falhar, o microfone é pedido sozinho: ninguém fica mudo por falta de câmera. "Só voz" nunca pede a câmera.
- **Sem resposta em 2 segundos, a tela diz**, no meio da ligação e bem visível: "O navegador está pedindo para usar o microfone e a câmera. Toque em **Permitir**, no alto da janela." Com o caminho para quem não vê a pergunta, **no nome do navegador da pessoa** (Chrome, Edge, Opera, Firefox): onde fica o ícone ao lado do endereço. Confira cada texto no navegador de verdade.
- **O botão sempre responde.** Enquanto espera: "Esperando você permitir". Nunca fica parado sem dizer nada, e nunca marca "ok" com o aparelho desligado.
- **O motivo certo:**
  - bloqueado no navegador → onde liberar;
  - bloqueado pelo Windows → Configurações do Windows, Privacidade, Câmera ou Microfone;
  - 🍎 bloqueado pelo Mac → Ajustes do Sistema, Privacidade e Segurança, Câmera ou Microfone, ligar o navegador da pessoa e abrir o navegador de novo;
  - sem aparelho → "Nenhum microfone encontrado neste computador";
  - em uso por outro programa → feche o outro programa;
  - qualquer outro → "A câmera não ligou. Tente de novo." Nunca "o navegador bloqueou".
- **Liberou, ligou.** Quando a pessoa libera no navegador ou conecta um aparelho, a câmera ou o microfone liga sozinho, sem sair da ligação nem recarregar. Só liga o que ela tinha pedido: quem desligou de propósito continua desligado.
- **🍎 O texto segue o computador da pessoa.** Quem está no Mac nunca lê "Configurações do Windows", nem o contrário. No Mac, inclua o Safari na lista dos navegadores.
- **Nada aceso depois:** cancelar, recusar, não atender ou sair antes de conectar solta a câmera e o microfone na hora.

### Frente 4 · O registro
- **Guardar por que não ligou**, no registro de atividade que já existe (`registrarAtividade`): a ligação, microfone ou câmera, o motivo (bloqueado no navegador, bloqueado pelo sistema, sem aparelho, em uso, sem resposta, outro) e o navegador com o sistema (Windows, Mac). Um registro por ligação, por aparelho e por motivo.
- **Nada de mídia nem do nome do aparelho da pessoa.**

### Esta sessão não mexe no banco
Nem nas funções do servidor, nem em dado. Tudo acima cabe no site, com portas que já existem. Se descobrir que precisa, pare e diga no reporte.

## Armadilhas
1. **Teste um aviso por vez não pega o defeito.** Os testes de hoje passam porque cada aviso é entregue separado. Os novos precisam entregar **vários no mesmo instante**.
2. **Duas abas abertas** (o Guilherme deixa o Modo TV numa): atender ou recusar numa fecha na outra, como hoje.
3. **Queda curta durante o toque:** a internet cai 5 s e volta com a ligação ainda tocando. A janela continua ou reabre, e toca só o resto do tempo.
4. **A pergunta da câmera muda conforme o navegador.** No Firefox, quem não marca "lembrar" é perguntado de novo em cada ligação.
5. **Aba em segundo plano:** o navegador pode segurar a pergunta até a pessoa voltar à aba. O aviso precisa estar lá quando ela voltar.
6. **O tempo de 45 s** usa a hora do servidor, não a do computador, que pode estar errada.
7. **Pacote inicial no teto:** `canais.ts` está nele. Meça antes e depois; o resto fica nos pedaços da chamada.

## ⚠️ A sessão 72 está parada e mexe nos mesmos arquivos
A 72 (chat, reações e mão levantada dentro da ligação) parou em 06/12 com um ajuste pendente e **não está na main**. Não traga nada dela e não mexa na frente dela. No handoff, liste os trechos que as duas tocam, para quem juntar depois.

## Fora do escopo
- Os recursos da 72, a gravação e o compartilhamento de tela.
- Tela para testar câmera e microfone antes da ligação.
- A ligação 6 aparecer como "não atendida" em vez de "cancelada": o aviso do servidor de chamadas chegou antes do cancelamento. Não atrapalha ninguém.
- Ligar, desligar ou trocar chave, segredo ou conta externa.
- Apagar ou mudar ligação, mensagem ou registro que já existe.

## Critérios de aceite
- [ ] Os 11 avisos de 15/12 (a tabela acima, na ordem), **entregues no mesmo instante**: nenhuma janela, nenhum som, nenhum aviso de canto. O mesmo teste falha no código de hoje.
- [ ] Derrubar e voltar a conexão 5 vezes depois de ligações encerradas: a janela não aparece nenhuma vez.
- [ ] Reconexão com ligação tocando há 10 s: a janela abre e toca só o que falta. Há mais de 45 s: não abre.
- [ ] Banco sem responder na conferência: não abre e não quebra a tela.
- [ ] Ligação normal continua igual: tocar, atender, recusar, cancelar, não atender, espera, grupo, tablet e duas abas.
- [ ] Reconexão: o segundo pedido de entrada leva a hora do último aviso, não a da abertura. Com a internet fora por 1 minuto, mensagem, aviso do sino e mudança de quadro desse intervalo aparecem na volta.
- [ ] Pergunta do navegador **sem resposta**: em até 2 s a tela explica. Clicar em Câmera e em Microfone mostra "Esperando você permitir", e nenhum dos dois é marcado como ligado.
- [ ] Permitir depois de 30 s: os dois ligam sozinhos, e a outra pessoa vê e ouve.
- [ ] Bloqueado, sem aparelho, em uso, bloqueado pelo Windows, 🍎 bloqueado pelo Mac e outra falha: cada um com o seu texto. O do Mac pode ser provado simulando o navegador do Mac; diga no reporte que falta o Mac de verdade.
- [ ] PC sem câmera numa ligação de vídeo: a pessoa fala e ouve.
- [ ] "Só voz" não pede a câmera.
- [ ] Cancelar, recusar e sair com a pergunta aberta: nenhuma câmera ou microfone fica ligado, nem se a pessoa permitir depois.
- [ ] O motivo aparece no registro de atividade, uma vez por ligação.
- [ ] **No navegador de verdade, Chrome e Firefox,** com o servidor de chamadas local (como a 63 e a 72 fizeram) e **sem** a opção que aceita a pergunta sozinha. Se o Firefox não der na mesa, diga no reporte o que ficou sem prova.
- [ ] tsc, lint, testes e build verdes, com o pacote inicial dentro do teto. Verificador do cofre com zero erro.
- [ ] Prints da ligação esperando a permissão, bloqueada e sem aparelho: computador, 768 e 375.

## Cofre
- A demanda, a linha na Ordem, o diário e o handoff com "como testar passo a passo".
- Uma nota por decisão provisória abaixo.
- **Duas lições:** a reprise do canal se repete em toda reconexão; espelho atualizado depois do desenho não serve para decidir aviso em rajada.
- Corrija o comentário de `canais.ts` que diz "usado uma vez".

## Decisões provisórias (registre como ⏳)
1. **A ligação começa a tocar sem esperar a permissão.** A pergunta aparece junto.
2. **Ligação com mais de 45 s nunca toca**, o mesmo tempo que hoje vira "perdida".
3. **Ligação perdida enquanto a internet estava fora não gera aviso de canto.** Fica na conversa.
4. **O motivo da câmera e do microfone vai para o registro de atividade**, com o navegador, sem mídia nem nome do aparelho.

## Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.** O que faltar e for reversível vira decisão provisória registrada; o que for irreversível ou mexer em dado fica parado, com a pergunta no reporte.
- **Ciclo do `CLAUDE.md`:** task list espelhando as frentes, diário em `_docs/Plataforma/Execucao/SESSAO-85.md`, um commit por frente.
- **Não ligue para ninguém de verdade** e não abra ligação no sistema real: todos os testes na vitrine local. Nada de login real nem de dado de produção.
- **Reporte:** `_escritorio/handoffs/sessao-85-ligacoes-janela-e-camera-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

## Para o publicador
- **Só entre 22h e 5h.** Fora disso, pare e diga "fora da janela".
- **Só o site.** Nenhuma atualização do banco e nenhuma função do servidor nesta entrega. Se a frente trouxer alguma, **pare**.
- **Antes:** nenhuma ligação em curso (`select count(*) from plt_chat_chamadas where situacao in ('tocando','em_andamento')` → **0**).
- **Depois, no ar:** entrar com o usuário de teste, abrir o chat, derrubar e voltar a conexão da aba, e conferir que nenhuma janela de ligação aparece e que o console está sem erro. **Não ligue para ninguém.**
- **O teste de verdade é do dono:** o Guilherme e o João Lucas, cada um no seu computador. Ponha o roteiro no handoff e no reporte, com o passo de conferir se cada PC tem câmera e microfone.

Texto para o dono sempre em português de gente, sem códigos.
