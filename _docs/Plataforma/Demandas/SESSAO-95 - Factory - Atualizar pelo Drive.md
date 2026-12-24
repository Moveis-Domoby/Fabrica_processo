---
titulo: "SESSAO-95 — O FACTORY do PC se atualiza pelo Drive (código e biblioteca)"
tipo: demanda
status: entregue no ramo
data: 2026-12-23
atualizado: 2026-12-23
tags: [plataforma, demanda, factory, produtos, area/produtos, area/processo]
---

> Gravada pela fila do Escritório em 23/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-95-factory-atualizar-pelo-drive-prompt-claude-code.md`), copiado aqui sem reescrever. Diário: [[SESSAO-95]] · handoff: [[handoff_2026_12_23_sessao95_factory_atualizar_pelo_drive]] · nota de uso: [[PLT - FACTORY - Atualizar pelo Drive e puxar de novo]] · mapas: [[MOC - Produtos]] · [[MOC - Processo de Trabalho]].

# 🎯 SESSAO-95 — O FACTORY do PC se atualiza pelo Drive (código e biblioteca)

**Origem:** a conversa do dono com o Cowork em 23/12/2026, das 22h44 às 22h55.
**Número:** 95. A 93 está rodando, a 94 está escrita e há uma 92 pedida em outra conversa. Se o 95 estiver ocupado, use o próximo livre e diga no reporte.
**Frente:** `sessao-95-factory-atualizar-pelo-drive`. Nasce da **main mais nova** (`origin/main`).
**É pequena e tem pressa:** a 93 está rodando e o puxador dela lê `C:\FACTORY-dev`. Quanto antes a biblioteca nova chegar lá, menos versão repetida.

**A demanda não existe no cofre: este pedido é a demanda inteira.**
- Grave-a em `_docs/Plataforma/Demandas/SESSAO-95 - Factory - Atualizar pelo Drive.md`.
- Acrescente a linha na Ordem.

## O pedido do dono (texto fiel)
> **23/12, 22:44:** "Ele falou que para atualizar o factory, tem que puxar do drive, da uma olhada la e atualiza o meu codigo do factory por aqui, pode pedir acesso as pastas que eu libero"
>
> **23/12, 22:55:** "Pronto, baixei e loguei no drive desktop"

"Ele" é o Parizot, que faz o FACTORY e publica as versões na pasta FACTORY do Google Drive.

## Como é hoje (lido em 23/12, 22h56)
- **No PC do dono, o Google Drive para computador está ligado.** A pasta é `G:\Meu Drive\FACTORY`.
- **`C:\FACTORY-dev`** é a cópia do FACTORY que o sistema lê:
  - **o código** (`Plugins\greencam\`) já está na versão de 23/12, 20h09: o Cowork trocou 57 arquivos às 22h49;
  - **a biblioteca** (`Dados\GreenCAM\`) ainda é a de 16/12.
- **O que o Parizot publica no Drive:**
  - **`Programa\versao.json` + `Programa\arq\<assinatura>`**: o código. O `versao.json` traz `id`, `carimbo` e `arquivos`, com o tamanho e a assinatura (SHA-1) de cada um. Cada arquivo está em `arq\` com o nome da própria assinatura.
  - **`Instalar\FACTORY.rbz`** (925 MB, de 23/12 às 13h58): é um zip, com o plugin e a biblioteca inteira. A biblioteca fica em `greencam/biblioteca/`, com nomes curtos (`00001`, `00002`…), e o `greencam/biblioteca/indice.json` diz o que é cada um: `n` (o nome curto), `para` (o caminho dentro da pasta de dados), `tam`, e às vezes `copia` e `raiz`.
- **Os modelos de como fazer** estão no próprio FACTORY (só para entender, não copie):
  - `C:\FACTORY-dev\Plugins\greencam\atualiza.rb` (o código);
  - `C:\FACTORY-dev\Plugins\greencam\biblioteca_inicial.rb` e `instalador\montar.ps1` (a biblioteca).

## ⛔ A pasta do Drive é só leitura
- **Não grave, não apague, não renomeie nada em `G:\`.** É a pasta de verdade, compartilhada com o Parizot e com os computadores da fábrica (a CNC e a seccionadora). O login do Drive neste PC **tem permissão de escrita**: um erro ali para a produção.
- **Não abra e não leia** `Projetos\`, `Producao\`, `CNC\` e `Seccionadora\`: são o trabalho vivo da fábrica e esta sessão não precisa deles.
- **Não rode nada de lá:** nem o `Instalar tudo.bat`, nem o `Instalar FACTORY PCP.exe`, nem o `instalar_tudo.ps1`.

## O que fazer

### Frente 1 · O atualizador
Um roteiro do sistema (sugestão: `scripts/factory/atualizar-do-drive/`), com um comando só, que:
1. **Confere antes:**
   - a pasta do Drive e a do FACTORY existem. O caminho das duas é configurável, com o padrão acima;
   - há espaço em disco (no mínimo 4 GB livres);
   - o Drive entregou o arquivo inteiro (o tamanho bate e o zip abre).
2. **Sabe se há novidade sem baixar tudo:**
   - código: o `id` do `versao.json`;
   - biblioteca: o tamanho e a data do `FACTORY.rbz`;
   - guarda isso num arquivo de estado em `C:\FACTORY-dev\atualizacao-do-drive.json`. Sem novidade: termina em segundos e não escreve nada.
3. **Atualiza o código** (`Plugins\greencam\`):
   - traz só o que mudou, confere a assinatura de cada um e **só troca depois de ter tudo**;
   - arquivo que saiu do programa vai para a cópia de segurança.
4. **Atualiza a biblioteca** (`Dados\GreenCAM\`):
   - lê o `indice.json` de dentro do `FACTORY.rbz` e traz **só** as pastas `moveis`, `moveis_variacoes`, `ferragens`, `ferragens_variacoes`, `materiais`, `componentes`, `construcao`, `organico` e `usinagens`, mais o `catalogo.json` e o `metalon_precos.json`;
   - **não traz** projetos, sobras, etiquetas, consumo, opções nem nada da pasta `pcp`;
   - compara por conteúdo e troca só o que mudou;
   - o que existe aqui, nessas pastas, e não existe mais no pacote vai para a cópia de segurança. Não vão: `cache`, `lixeira` e `copia-antes-…`;
   - recusa caminho com `..`, absoluto ou com `:`.
5. **Cópia de segurança sempre:** tudo o que for trocado ou tirado vai antes para `C:\FACTORY-dev\_antes-da-atualizacao-<data e hora>\`, com um `LEIA.txt` dizendo de qual versão para qual e como voltar. Guarde as 3 últimas; mais velha que isso, avise na saída, **sem apagar**.
6. **Diz o que mudou:** quantos arquivos do código, e na biblioteca os móveis **DOMOBY** novos, mudados e retirados, **pelo nome**. Grave também em `_escritorio/handoffs/sessao-95-saida/resumo.json`.
7. Tem o `--seco`, que mostra tudo isso sem gravar.

**Se parar no meio** (o Drive caiu, faltou espaço), o FACTORY do PC continua como estava.

### Frente 2 · Rodar de verdade neste PC
- **Autorizado pelo dono** (as frases acima). Primeiro `--seco`; se o resultado fizer sentido, rode.
- **A 93 está rodando.** O puxador dela copia o `C:\FACTORY-dev` para uma pasta temporária (`%TEMP%\domoby-puxar-…`) no começo de cada leitura. Se houver uma cópia dessas em andamento, espere terminar antes de trocar os arquivos.
- **Não toque na pasta de trabalho da 93.**
- **O código já está em dia.** O esperado é "código sem novidade", e a biblioteca com o que mudou de 16/12 para 23/12 (pode ser nada).
- Rode uma segunda vez: tem que dizer "sem novidade" e não gravar nada.

### Frente 3 · O "como puxar de novo"
- **No cofre, uma nota curta de uso** com a ordem certa: **atualizar pelo Drive → puxar → conferir → carga pelo publicador**. É o que a fila faz quando o dono disser "atualiza o FACTORY".
- Se a 93 já estiver na main quando você terminar, ligue os dois: o puxador ganha a opção de atualizar antes de ler. Se não estiver, deixe escrito no reporte.

## Fora do escopo
- Rodar sozinho em horário marcado: por enquanto só quando a fila roda.
- Banco, site, funções do servidor e a carga dos móveis (é a 93).
- Os projetos, a produção e os arquivos das máquinas no Drive.
- Instalar o FACTORY no SketchUp do dono.
- Mudar qualquer coisa no código do Parizot.

## Critérios de aceite
- [ ] O `--seco` e a rodada de verdade aconteceram neste PC. O resumo diz o que mudou na biblioteca, com os nomes dos móveis DOMOBY.
- [ ] Depois da rodada, o código bate com o `versao.json` (todas as assinaturas) e a biblioteca bate com o `indice.json` do pacote.
- [ ] A segunda rodada diz "sem novidade" em segundos e não grava nada.
- [ ] Nada mudou em `G:\Meu Drive\FACTORY` (a lista de arquivos com tamanho e data, antes e depois, **sem abrir as quatro pastas proibidas**).
- [ ] Testes com pastas de mentira: versão nova, arquivo cortado, assinatura errada, caminho malicioso no índice, falta de espaço, parada no meio (nada trocado) e volta pela cópia de segurança.
- [ ] A cópia de segurança existe e tem o `LEIA.txt`.
- [ ] `tsc`, lint, testes e build verdes. Nenhuma dependência nova pesada.

## Leitura da sessão
- **Mapas:** [[MOC - Produtos]] · [[MOC - Processo de Trabalho]]
- **Notas:** o `CLAUDE.md` da raiz, as Regras de Ouro, o `regras-revisor.md` e o pedido da 93 (`_escritorio/handoffs/sessao-93-produtos-puxar-do-factory-prompt-claude-code.md`).

## Cofre
- A demanda, a linha na Ordem, o diário (`_docs/Plataforma/Execucao/SESSAO-95.md`), o handoff com "como testar passo a passo" e a nota de uso da Frente 3, apontada no [[MOC - Produtos]].

## Decisões do dono (registre como vigentes)
1. **O FACTORY do PC se atualiza pela pasta do Google Drive** onde o Parizot publica (23/12, 22:44 e 22:55).

## Decisões provisórias (registre como ⏳ e leve ao dono no handoff)
1. **Atualiza só quando a fila roda**, não em horário marcado.
2. **A biblioteca do PC vira espelho da publicada:** o que saiu do pacote sai daqui, para a cópia de segurança.
3. **Guardar as 3 últimas cópias de segurança**, e só avisar das mais velhas.

## Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.** O que for reversível vira decisão provisória; o que for irreversível fica parado, com a pergunta no reporte.
- **Ciclo do `CLAUDE.md`:** a lista de tarefas espelha as frentes, o diário e um commit por frente.
- **Reporte:** `_escritorio/handoffs/sessao-95-factory-atualizar-pelo-drive-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**. Logo abaixo: a lista dos móveis DOMOBY que mudaram.

## Para o publicador
- **Só entre 22h e 5h.** Fora disso, pare e diga "fora da janela".
- **Não há nada para ligar no banco nem nas funções.** É só juntar o roteiro e o cofre ao código. O site sai igual.
- **Antes:** traga a main mais nova e rode o portão de novo. Se a 93 estiver esperando, ela vai primeiro.
- **Conferência no ar** (sem login): o site abre na tela de entrar, sem erro no console.

Texto para o dono sempre em português de gente, sem códigos.
