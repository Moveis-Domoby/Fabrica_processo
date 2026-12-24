---
titulo: "SESSAO-91 — \"Não avisar\" só com motivo"
tipo: demanda
status: entregue no ramo
data: 2026-12-23
atualizado: 2026-12-23
tags: [plataforma, demanda, area/logistica-rotas, mensagem-da-vespera]
---

> Gravada pela fila do Escritório em 23/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-91-nao-avisar-com-motivo-prompt-claude-code.md`), copiado aqui sem reescrever (os títulos rebaixados um nível). Diário: [[SESSAO-91]] · handoff: [[handoff_2026_12_23_sessao91_nao_avisar_com_motivo]] · mapa: [[MOC - Logistica e ROTAS]] · decisões: [[D-736 - Marcar Nao avisar exige o motivo|D-736]] … [[D-742 - O motivo vai junto para o Nao avisado da vespera|D-742]].

# 🎯 SESSAO-91 — "Não avisar" só com motivo

**Origem:** pedido do dono no chat, em 23/12/2026 às 21:58, e as respostas dele logo depois.
**Ordem de mandar para a fila:** dada pelo dono na mesma conversa, em 23/12/2026, depois das 22h.
**Número:** 91. Se estiver ocupado, use o próximo livre e diga no reporte.
**Frente:** `sessao-91-nao-avisar-com-motivo`. Nasce da main mais nova (`origin/main`). Em 23/12 às 22h, a main era a da publicação da 89 (`0c7bfd4`). A 83 e a 90 estavam publicando nessa hora: se já estiverem na main, ótimo.

**A demanda não existe no cofre.** Este pedido é a demanda inteira. Grave-a em `_docs/Plataforma/Demandas/SESSAO-91 - Nao Avisar So com Motivo.md` e acrescente a linha na Ordem das Sessões.

## O pedido do dono (texto fiel)
> **23/12, 21:58** — "Preciso de uma opção que quando seja marcado nao avisar, seja informado o motivo de forma obrigatoria"
>
> **Resposta à pergunta do Cowork sobre o formato:** "Lista + Outro". Os motivos prontos sugeridos foram: cliente pediu para não receber; entrega já combinada com o cliente; número sem WhatsApp ou errado; Outro (escreve).

## O que é
**Hoje:** em Rotas › Programação › Já programadas, quem programa toca em "Não avisar", e a mensagem da véspera não sai para aquele pedido. Ninguém diz por quê.

**Depois:** marcar "Não avisar" pede o motivo, numa lista com "Outro". Sem motivo, não marca. O motivo aparece onde a marca aparece e fica na Auditoria.

**Por que importa agora:**
- A mensagem da véspera está em **Produção** (conferido no banco em 23/12).
- Em 23/12 havia **12 pedidos marcados "Não avisar"**, todos para os próximos dias, e nenhum tem motivo.

## Leitura da sessão
- **Mapas:** [[MOC - Logistica e ROTAS]] (a parte da mensagem da véspera).
- **Notas:** a demanda e o handoff da SESSAO-80 (a mensagem da véspera) · o handoff da 86 (o aviso urgente, que mexeu perto) · [[PLT - Como Funcionam as Permissoes]].

## Como é hoje (lido na main `0c7bfd4` e no banco vivo em 23/12)

### Na tela
- **O botão:** `SeloAvisoEntrega`, em `src/rotas/avisoEntrega/AvisosDaRota.tsx`, usado por `AbaJaProgramadas.tsx`. Mostra o selo da mensagem da véspera e o botão "Não avisar" / "Avisar o cliente".
- **Quem vê o botão:** quem tem `rotas.programacao.programar`.
- **Quando o botão aparece:** só do dia de amanhã em diante e antes de a mensagem sair (aviso agendado ou pendente, ou já marcado).
- **O clique** chama `marcarNaoAvisar` (`src/rotas/avisoEntrega/api.ts`). O selo de quem não foi avisado diz "Não avisado: não avisar".

### No banco
- **A porta** é `plt_fn_programacao_nao_avisar(p_card_id, p_nao_avisar)`:
  - confere a permissão de programar e o modo espião;
  - grava `plt_programacoes.nao_avisar`;
  - registra na Auditoria `aviso_entrega_nao_avisar` ou `aviso_entrega_avisar`, com o card e o dia, sem motivo.
- **A mensagem da véspera:**
  - `fn_aviso_entrega_alvos` lê a marca;
  - `plt_fn_aviso_entrega_preparar` cria, para o pedido marcado, um aviso "não avisado" com motivo `nao_avisar` e o fato `nao_avisado`.
- **Desprogramar apaga a linha da programação,** e a marca vai junto. Programar de novo começa sem marca.

## O que fazer

### Frente 1 · Marcar pede o motivo
- **Tocar em "Não avisar" abre uma janelinha:** "Por que não avisar o cliente?", com quatro opções:
  1. Cliente pediu para não receber mensagem
  2. Entrega já combinada direto com o cliente
  3. Número sem WhatsApp ou errado
  4. Outro
- **"Outro" pede um texto:** obrigatório, com pelo menos 5 letras e no máximo 300 *(provisória)*.
- **O botão "Confirmar" só libera com o motivo escolhido** (e o texto, no "Outro"). "Cancelar" não marca nada.
- **A porta do banco também recusa sem motivo:** a trava não pode estar só na tela.
  - Ela aceita só um dos quatro códigos.
  - Para "Outro", exige o texto.
  - A versão antiga da porta, de dois parâmetros, não pode mais marcar sem motivo. Se ela ficar, só desmarca.
- **"Avisar o cliente" (desmarcar) não pede motivo** *(provisória)*. A marca e o motivo saem juntos, e a Auditoria registra.
- **Trocar o motivo:** quem pode marcar toca no selo e muda o motivo pela mesma janelinha, já preenchida *(provisória)*.

### Frente 2 · O motivo aparece onde a marca aparece
- **No selo do pedido**, em Já programadas: "Não avisar · Cliente pediu" (o rótulo curto). Ao passar o mouse ou tocar, mostra o texto inteiro, quem marcou e quando.
- **No resultado da mensagem da véspera**, onde hoje está "Não avisado: não avisar": "Não avisado: <motivo>".
  - O motivo vai junto para o aviso "não avisado" e para o fato dele.
  - Assim ele fica guardado mesmo depois de o pedido sair da rota.
- **Na Auditoria:** "Marcou um pedido para não avisar o cliente · motivo: <motivo>". No "Outro", com o texto.
- **Os motivos ficam gravados com o código** (cliente pediu, já combinado, sem WhatsApp, outro), para poderem ser contados depois.

### Frente 3 · Os 12 que já estão marcados
- **Continuam marcados.** Nunca desmarque sozinho: desmarcar manda a mensagem para quem alguém decidiu não avisar.
- **O selo deles mostra "Não avisar · motivo não informado"**, e quem pode marcar toca e informa o motivo pela janelinha *(provisória)*.
- **Nenhum dado antigo muda.**

### O que esta sessão pode mudar no banco
- O motivo na programação: código, texto, quem marcou e quando.
- A porta com o motivo obrigatório.
- O motivo levado para o aviso e o fato "não avisado".
- O registro da Auditoria com o motivo.
- **Nenhum dado existente muda.** Qualquer outra mudança: pare e diga no reporte.

## Armadilhas
1. **`fn_aviso_entrega_alvos` e `plt_fn_aviso_entrega_preparar`:** parta do corpo vivo no banco. A 84 e a 86 mexeram perto. A véspera está em Produção, então não quebre o envio das 18h15.
2. **Mudar o retorno de `fn_aviso_entrega_alvos`** (uma coluna a mais) exige recriar quem o usa na mesma atualização. Confira todos os que chamam.
3. **O modo espião continua valendo na porta,** do mesmo jeito de hoje.
4. **A Auditoria tem o rótulo em `src/auditoria/rotulos.ts`:** mostre o motivo no detalhe.
5. **A porta confere a pessoa pelo servidor** (`fn_usuario_atual()`). Nada executável por visitante.

## Fora do escopo
- Um painel que conte os motivos (os códigos ficam prontos para isso).
- Mexer em "Sem celular", que também vira "não avisado".
- Mudar quando o botão aparece ou quem pode marcar.
- Mandar qualquer WhatsApp de verdade. A véspera está em Produção: os testes usam a Interleads falsa e o modo espião.

## Critérios de aceite
- [ ] Tocar em "Não avisar" abre a janelinha com as quatro opções. Sem escolher, não confirma. "Outro" sem texto (ou com menos de 5 letras) não confirma.
- [ ] Chamar a porta direto, sem motivo ou com código inválido, é recusado: prova na bateria do banco.
- [ ] Marcado com motivo: o selo mostra o rótulo curto, e o detalhe mostra o texto, quem marcou e quando.
- [ ] Desmarcar não pede motivo, limpa o motivo e registra na Auditoria.
- [ ] Trocar o motivo funciona e registra na Auditoria.
- [ ] A rodada da véspera (com o relógio e a Interleads falsos) gera o "não avisado" com o motivo, e o resultado mostra "Não avisado: <motivo>".
- [ ] Os 12 já marcados continuam marcados e mostram "motivo não informado". Nenhum é desmarcado.
- [ ] A Auditoria mostra o motivo.
- [ ] Modo espião: marcar dentro de um teste não mexe no mundo real.
- [ ] tsc, lint, testes, build e a bateria do banco (permissões, espião e varredura de escrita) verdes. Verificador do cofre com zero erro.
- [ ] Prints: a janelinha, o selo com motivo e o "motivo não informado", no computador, a 768 e a 375.

## Cofre
- A demanda, a linha na Ordem, o diário e o handoff com "como testar passo a passo".
- Uma nota por decisão abaixo.
- A linha do "Não avisar" na nota da mensagem da véspera.

## Decisões do dono (23/12 — registre como vigentes)
1. **Marcar "Não avisar" exige o motivo.**
2. **O motivo é escolhido numa lista com "Outro":** cliente pediu para não receber; entrega já combinada com o cliente; número sem WhatsApp ou errado; Outro, com texto.

## Decisões provisórias (registre como ⏳)
1. **O texto do "Outro"** tem de 5 a 300 letras.
2. **Desmarcar não pede motivo.**
3. **O motivo pode ser trocado** pela mesma janelinha.
4. **Os 12 já marcados continuam marcados,** com "motivo não informado", até alguém informar.
5. **O motivo vai junto para o "não avisado" da véspera,** para ficar guardado depois que o pedido sai da rota.

## Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.** O que faltar e for reversível vira decisão provisória registrada. O que for irreversível ou mexer em dado fica parado, com a pergunta no reporte.
- **Ciclo do `CLAUDE.md`:**
  - a task list espelha as frentes;
  - o diário fica em `_docs/Plataforma/Execucao/SESSAO-91.md`;
  - um commit por frente.
- **As atualizações do banco** ficam só escritas em arquivo, com carimbo depois da última da main (confira: a da 83, se já tiver subido, é `20261223200000_`).
- **Reporte:** `_escritorio/handoffs/sessao-91-nao-avisar-com-motivo-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

## Para o publicador
- **Quando:** só entre 22h e 5h. Fora disso, pare e diga "fora da janela".
- **A véspera roda às 18h15:** nunca publique entre 18h e 18h40. A janela das 22h já evita isso.
- **Ordem:** banco → funções (se alguma mudar) → site.
- **Banco, antes:** confira que as funções da véspera vivas são iguais às de origem. Se forem diferentes, pare.
- **Banco, depois:**
  - a porta recusa marcar sem motivo;
  - os 12 marcados continuam marcados;
  - nenhum dado mudou;
  - nada é executável por visitante.
- **Por último, o site.**
- **Conferência no ar, sem mudar nada de verdade:** abrir Já programadas, ver os selos com "motivo não informado", abrir a janelinha e **cancelar**.

## Tarefa no ClickUp (lista PRODUÇÃO do DPTO TI)
- **"Rotas - Não avisar só com motivo".** O Cowork não conseguiu criar: crie você.
  - É uma tarefa, nunca subtarefa, com texto humanizado e o dono como responsável.
  - Mova para "fazendo" ao começar e nunca conclua.

Texto para o dono sempre em português de gente, sem códigos.
