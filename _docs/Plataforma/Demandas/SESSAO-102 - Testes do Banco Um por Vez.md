---
titulo: "SESSAO-102 — Testes do banco: um por vez, sem repetir à toa"
tipo: demanda
status: entregue no ramo
data: 2026-12-30
atualizado: 2026-12-30
tags: [plataforma, demanda, area/processo, testes, bateria]
---

> Gravada pela fila do Escritório em 30/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-102-testes-do-banco-um-por-vez-prompt-claude-code.md`), copiado aqui sem reescrever. Diário: [[SESSAO-102]] · handoff: [[handoff_2026_12_30_sessao102_testes_do_banco_um_por_vez]] · mapas: [[MOC - Processo de Trabalho]] · [[MOC - Publicacao e Infra]].

# SESSAO-102 — Testes do banco: um por vez, sem repetir à toa

**Origem:** pedido do dono em 30/12/2026.
**Número:** 102. Se estiver ocupado na Ordem ou na fila, use o próximo livre e diga no reporte.
**Frente:** `sessao-102-testes-do-banco-um-por-vez`. Nasce da main mais nova (`origin/main`), **depois** de a 96 (corte no card), a 100 (bolinha do setor) e a 101 (Comercial sem cancelados) estarem nela.
**A demanda não existe no cofre.** Este pedido é a demanda inteira. Grave-a em `_docs/Plataforma/Demandas/SESSAO-102 - Testes do Banco Um por Vez.md` e acrescente a linha na Ordem.

## O pedido do dono (texto fiel)
> **30/12, 18:42** — "Porque todos estão demorando tanto assim?"

O Cowork mediu, explicou e propôs três consertos:
1. rodar uma bateria por vez no PC;
2. se só a velocidade reprovar, repetir só aquele teste;
3. o publicador não repetir o que a revisão acabou de aprovar, se nada mudou.

> **30/12, 18:45** — "Mande"

O escopo é esse. O que passar dele não entra.

## Por quê (medido nos registros da fila)
Bateria = `npm run test:banco` (quatro programas em sequência, quase 4 mil conferências só no primeiro).

| Quem | Começou | Terminou | Resultado |
|---|---|---|---|
| 96, execução A | 17:22 | 17:47 | reprovou 2, só velocidade |
| 101, execução | 17:22 | 17:47 | reprovou 2, só velocidade |
| 96, execução B | 17:47 | 18:12 | verde |
| 101, execução (de novo) | 17:48 | 18:12 | verde |
| 96, execução A (de novo) | 18:08 | 18:31 | reprovou 1, só velocidade |
| 101, revisão | ~18:14 | 18:42 | reprovou 1, só velocidade |

- Outras duas (as revisões da 96) estavam rodando às 18:45. **Oito baterias em 85 minutos, para duas entregas prontas desde a véspera.**
- **O ruído é o PC dividido, não o código:** o mesmo teste das etiquetas (100 cards, 3.000 etiquetas) deu mediana de 122 ms numa rodada e 323 ms em outra. A lista da logística deu 52 ms contra o teto de 50.
- Em 29/12, a publicação da 96 rodou a bateria às 22:31 e às 22:54 (velocidade reprovou nas duas), começou a terceira às 23:24, e o PC desligou às 23:36.
- **Dois cortes de tempo da fila:** um comando é cortado aos 10 minutos, e a sessão que encerra o turno com tarefa em segundo plano pode ser morta minutos depois. A bateria leva mais que isso, e cada sessão inventa um jeito de esperar.

## Leitura da sessão
- **Mapas:** [[MOC - Processo de Trabalho]] · [[MOC - Publicacao e Infra]]
- **Lições:** [[Memoria - Git Shell e Windows 1]] · [[Memoria - Git Shell e Windows 2]] · [[Memoria - Processo de Sessao Cofre e Dono]]
- [[PLT - Lei de Desempenho e Escala]] (os tetos dos testes vêm dela)
- **No código:** `package.json` (`test:banco`) · `supabase/testes/testar-migrations.mjs` (o `conferir`, os blocos e o fim) · `supabase/testes/blocos/*` · `supabase/testes/bloco-s61.mjs` e `bloco-s62-figurinhas.mjs` · `supabase/testes/permissoes/{provas,espiao,espiao-escrita,montar-banco,ponte}.mjs` · `supabase/testes/so-bloco.mjs`

## O que fazer

### Frente 1 · Uma bateria por vez no PC
Um programa condutor passa a ser o `npm run test:banco`. Ele chama os quatro programas de hoje, na mesma ordem, com a mesma saída na tela.
- **A vez é do PC inteiro, não da mesa.** A trava mora numa pasta do usuário do Windows, fora de qualquer worktree, igual para todas as mesas. Pegar a vez é atômico.
- **Fila por ordem de chegada.** Quem espera imprime, a cada minuto, quem está rodando, há quanto tempo e a sua posição.
- **Trava de processo morto não prende ninguém.** Use um sinal de vida que o dono da vez renova (a cada 10 s, por exemplo) e que vence. **Não confie só no número do processo:** o Windows reaproveita, e isso já criou trabalho fantasma na fila em 29 e 30/12. PC que desliga, processo morto à força e suspensão têm de se resolver sozinhos.
- **PC que dormiu e acordou:** o dono da vez que perdeu o sinal confere se a vez ainda é dele antes de continuar. Se outro pegou, ele volta para a fila; nunca duas ao mesmo tempo.

### Frente 2 · Velocidade reprovou, repete só ela
- Um ajudante único para todo teste de velocidade. Ele mede e, se passar do teto, **mede de novo ali mesmo**, no mesmo ponto do banco de teste, até 3 vezes, com pausas crescentes. Vale a melhor medida; as três saem na tela.
- **Nenhum teto muda.** Nem um milésimo.
- Reprovou nas 3, com a vez garantida: é lentidão de verdade e a bateria reprova, dizendo no fim, em separado, "velocidade: N" e "funcionamento: N".
- **Converta todos** os testes de velocidade da bateria: os dois arquivos soltos, o arquivo grande e os blocos, inclusive os que a 96, a 100 e a 101 trouxeram. Procure por `performance.now`, por tempo de `EXPLAIN` e por teto em ms.
- **Onde a mesma conferência mistura velocidade e funcionamento** ("usa o índice **e** leva até 50 ms"; "3.000 etiquetas **e** p50 no teto"), separe em duas. O funcionamento não ganha segunda chance.
- **Medição que grava** (as quatro escritas das chamadas, reprogramar a rota) só repete se repetir não mudar o resultado das conferências seguintes. Desfaça a tentativa ou prepare outra igual. Se não der, deixe como está e liste no reporte.
- Uma trava para o futuro: teste novo que mede tempo por fora do ajudante é apontado na própria bateria.

### Frente 3 · Não repetir o que já passou, se nada mudou
- Bateria verde deixa um **carimbo** na mesma pasta do usuário: a impressão digital de tudo o que a bateria lê, a hora, a mesa e o resultado.
- Pedir a bateria com a **mesma impressão digital** responde na hora: "verde às HH:MM, na mesa X, com os mesmos arquivos", e sai como verde. É o que o publicador vai encontrar depois da revisão.
- **A impressão digital é do conteúdo, não do commit.** Só documentação mudou: vale. Juntou a main e entrou código ou banco novo: não vale, e a bateria roda. Arquivo mudado e ainda sem commit também conta.
- **O que ela cobre, no mínimo:** `supabase/` inteira, `src/` inteira (as provas de permissão leem as telas), `scripts/produtos/`, o esquema em `_docs/Supabase-fabrica/`, `package.json`, o arquivo de versões travadas e a versão do Node. **Levante as leituras de verdade, não confie nesta lista.** Na dúvida, inclua.
- **Vale por 12 horas**, porque há teste que usa a data de hoje. Virou o dia em Brasília, vence também.
- **Só o verde completo vira carimbo.** Nunca o parcial, o interrompido, nem o rodado com variável de ambiente especial.
- **Quem estava na fila confere o carimbo ao pegar a vez.** Se a bateria que acabou era do mesmo conteúdo, ele sai na hora, sem rodar.
- `--de-novo` ignora o carimbo e roda.

### Frente 4 · Começar e esperar sem gambiarra
Só o necessário para as três acima funcionarem dentro dos cortes de tempo da fila:
- **começar:** solta a bateria separada da sessão e volta na hora;
- **esperar:** aguarda no máximo 8 minutos e volta dizendo "verde", "reprovou" (com as reprovações) ou "ainda rodando" (com o tempo e a posição). Cada resposta com um código de saída próprio;
- a bateria solta **sobrevive ao fim do turno e ao corte de um comando**. Prove no Windows desta mesa;
- `npm run test:banco`, sem nada, continua rodando e esperando até o fim.

No fim, a bateria imprime os 10 blocos mais demorados. Só imprime: acelerar a bateria é outra conversa.

### Frente 5 · As regras
- **`CLAUDE.md`** (curto, dentro do teto): bateria do banco se roda com "começar" e "esperar"; nunca duas; velocidade reprovada já foi repetida, não rode tudo de novo por causa dela.
- **Texto pronto para as regras do revisor**, num anexo do handoff (o arquivo mora fora do git, e o Cowork troca depois da publicação):
  - se a frente mexe em `supabase/` ou nas permissões, o revisor roda a própria bateria com `--de-novo`;
  - se não mexe, aceita o carimbo;
  - o publicador sempre aceita o carimbo que valer.
- A regra do revisor é **decisão provisória** (uma nota nova): ela mantém uma conferência independente onde há risco.

## Armadilhas
1. **Os roteiros de permissão leem o texto do arquivo grande** até uma frase exata (`montar-banco.mjs`). Mudou o começo do arquivo, confira que eles ainda montam.
2. **Os blocos recebem `{ bd, conferir, titulo, MIGRATIONS }`.** O ajudante entra como mais um item, e `so-bloco.mjs` passa o mesmo.
3. **Vários blocos rodam dentro de uma transação aberta.** A pausa entre medidas não pode fechá-la.
4. **Teste o condutor com uma bateria de mentira** (programas de poucos segundos), nunca gastando a bateria de verdade para provar a fila.
5. **Outra mesa pode estar com o `test:banco` antigo**, sem a trava. Isso acaba sozinho quando as frentes juntarem a main. Não tente resolver.

## Fora do escopo
- O programa do Escritório (a sala, as vagas, o trabalho fantasma, os cliques repetidos). Ele não mora neste repositório.
- Mudar teto, apagar teste, dividir a bateria em pedaços paralelos ou acelerá-la.
- Rodar a bateria na nuvem.
- Banco de produção, funções do servidor, n8n e telas: **nada muda**.

## Critérios de aceite
- [ ] Duas mesas pedem a bateria ao mesmo tempo: a segunda espera e só começa quando a primeira termina (prova com a de mentira, em processos separados).
- [ ] Três na fila entram na ordem de chegada.
- [ ] Dono da vez morto à força: o próximo assume sozinho em até 2 minutos, **inclusive** com o número do processo reaproveitado por outro programa.
- [ ] Dono da vez congelado além do prazo e depois retomado: nunca duas rodando.
- [ ] Teste de velocidade que passa na 2ª medida: verde, com as medidas na tela. Que reprova nas 3: bateria reprovada, contada como velocidade.
- [ ] Teste de funcionamento reprovado: reprova na primeira, sem repetir.
- [ ] Nenhum teto mudou: a lista de todos, antes e depois, no diário.
- [ ] O número de conferências não caiu (as separadas em duas somam).
- [ ] Mesmo conteúdo: a segunda chamada sai verde em segundos. Um caractere mudado em `supabase/` ou `src/`: roda. Só `_docs/` de texto mudou: vale o carimbo.
- [ ] Carimbo vencido, parcial ou de outra versão do Node: roda.
- [ ] "Começar" volta em segundos, e a bateria continua depois de o comando que a soltou terminar. "Esperar" nunca passa de 8 minutos.
- [ ] **Uma** bateria de verdade, inteira e verde, pelo condutor novo, com o tempo total no reporte ao lado dos 24 minutos de hoje.
- [ ] tsc, lint, testes e build verdes. Verificador do cofre com zero erro.

## Cofre
- A demanda, a linha na Ordem, o diário e o handoff com "como testar passo a passo".
- Notas de decisão, provisórias: a validade de 12 horas do carimbo; as 3 medidas; quando o revisor roda a própria bateria.
- Uma lição na nota do tema: teto de velocidade com o PC dividido reprova código bom; o remédio é a vez, não o teto.

## Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.** O que faltar e for reversível vira decisão provisória registrada.
- **Esta sessão ainda usa a bateria antiga** até o condutor existir. Rode em segundo plano, gravando em arquivo com uma linha de fim, e espere **em primeiro plano**, com comandos de no máximo 9 minutos. Nunca encerre o turno dizendo que está esperando. Antes de rodar, confira se outra mesa está com uma bateria no ar e espere a dela.
- **Se a bateria reprovar só em velocidade**, não repita inteira: rode o bloco com `so-bloco.mjs`, com o PC livre, e registre.
- **Reporte:** `_escritorio/handoffs/sessao-102-testes-do-banco-um-por-vez-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.
- **ClickUp:** não se usa mais.
- Texto para o dono sempre em português de gente, sem códigos.

## Para o publicador
- **Quando:** de dia ou de noite. O dono liberou publicar de dia em 29/12, às 17:01 ("nao vamos trabalhar apenas a noite").
- **Ordem:** só o site (juntar na main). **Nenhuma** atualização do banco, nenhuma função do servidor, nenhum n8n. Se a frente trouxer qualquer uma delas, **pare** e pergunte.
- **Antes:** confira que a frente só mexe em testes, `package.json`, `CLAUDE.md` e cofre. Arquivo de tela mudado: pare.
- **Portão:** use o condutor novo da própria frente. Se o carimbo da revisão valer, ele responde na hora; é o primeiro uso de verdade.
- **Depois:** o site abre como antes. Nada muda para quem usa o sistema.
