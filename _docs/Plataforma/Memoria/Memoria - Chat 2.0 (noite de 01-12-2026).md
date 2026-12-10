---
titulo: "Memória de aprendizado — Chat 2.0 (noite de 01/12/2026)"
tipo: memoria-tema
tema: chat
atualizado: 2026-12-01
tags: [memoria, aprendizado, tema/chat, chat-2]
---

# 🧠 Memoria - Chat 2.0 (noite de 01-12-2026)

> As lições das 7 frentes da noite do Chat 2.0 (SESSAO-60 a 66), coladas e numeradas pela junção (SESSAO-66), + as da auditoria final (SESSAO-67) a partir dos pacotes do cofre de cada frente. Ficaram juntas numa nota própria (as notas dos temas já estavam perto do teto de tamanho); cada entrada diz o tema. Entrada nova de outro assunto continua indo para a nota do tema.

## 🔴 Erros e correções (E-NNN)

#### Banco e SQL

### E-339

- [2026-12-01] **E-339** (Claude Code, SESSAO-60, fila — tema: Banco e SQL) · (Banco e SQL) · Validação com `jsonb_typeof(x->'chave') <> 'string'` **passa calada** quando a chave falta (nulo no `if`). Correção: `coalesce(jsonb_typeof(...), '') <> 'string'`.

### E-342

- [2026-12-01] **E-342** (Claude Code, SESSAO-60, fila — tema: Banco e SQL) · (Desempenho) · A lista e a abertura gastam quase tudo contando as não lidas, e a contagem lia a mensagem (o autor) — medir lado a lado com a de hoje achou. Correção: o índice (conversa, id) com `INCLUDE (autor_id)`; contar o resto (menções) só onde faz falta.

### E-345

- [2026-12-01] **E-345** (Claude Code, SESSAO-61, fila — tema: Banco e SQL) · · Bancos de expressão regular do Postgres têm teto de repetição** (`{1,500}` passa de 255 → "invalid repetition count"). Correção: `+` e `left(…, 500)` depois. Pego na bateria.

### E-359

- [2026-12-01] **E-359** (Claude Code, SESSAO-63, fila — tema: Banco e SQL) · (Testes e Validação ao Vivo / Banco) · No PGlite da bateria não há transação aberta entre comandos: `savepoint` falha. Use `set role` + `try/finally reset role`, como os blocos antigos.

### E-365

- [2026-12-01] **E-365** (Claude Code, SESSAO-64, fila — tema: Banco e SQL) · (Banco · desempenho) · Cursor composto em junção precisa valer dos dois lados.** A lista de gravações por conversa (`chamadas ⋈ gravações`, ordem `c.id desc, g.id desc`) com o cursor só em `(g.chamada_id, g.id)` fazia o índice da conversa varrer 39 mil chamadas (47,6 ms ×100). Acrescentar `c.id <= cursor` derrubou para 0,7 ms.

### E-367

- [2026-12-01] **E-367** (Claude Code, SESSAO-65, fila — tema: Banco e SQL) · (Banco e SQL) · No PL/pgSQL, `v_lista := v_lista || 'nome'` com `text[]` lê `'nome'` como literal de vetor (`malformed array literal`). Correção: `array_append(v_lista, 'nome')`.

### E-370

- [2026-12-01] **E-370** (Claude Code, SESSAO-65, fila — tema: Banco e SQL) · (Banco e SQL) · No PL/pgSQL, `FOUND` reflete o ÚLTIMO comando: um `perform` (até `perform set_config(...)`) entre o `update` e o `if not found` liga o `FOUND` — a função dizia que tirou alguém que já tinha saído, e gravava uma mensagem "removeu" falsa (permanente). Correção: `get diagnostics v_n = row_count` logo depois do `update`.

### E-373

- [2026-12-01] **E-373** (Claude Code, SESSAO-65, fila — tema: Banco e SQL) · (Banco e SQL) — correção da rodada 2** · "Não gerar 'mudou a foto' logo depois de criar" olhando só "a última mensagem é o 'criou'" também apagava a 1ª foto posta dias depois. Correção: só no instante da criação (o "criou" de até 2 minutos). Regra que suprime histórico precisa de limite de tempo.

### E-375

- [2026-12-01] **E-375** (Claude Code, SESSAO-66, fila — tema: Banco e SQL) · (Banco e SQL) · **Gatilho novo numa tabela que a bateria enche com volume ×100** (200 mil chamadas) virou 200 mil mensagens e a bateria não terminava. **Correção:** desligar só os gatilhos da junção na carga sintética (os de guarda continuam) e registrar no bloco por quê.

### E-376

- [2026-12-01] **E-376** (Claude Code, SESSAO-66, fila — tema: Banco e SQL) · (Banco e SQL) · **Gatilho adiado (constraint trigger `deferrable initially deferred`) deixa evento pendente** e o `alter table … disable trigger` na mesma transação falha ("pending trigger events"). **Correção:** `set constraints all immediate;` antes do `alter table`.

### E-377

- [2026-12-01] **E-377** (Claude Code, SESSAO-66, fila — tema: Banco e SQL) · (Banco e SQL) · **Mensagem de sistema com texto vazio** viola a regra do texto (só anexo, áudio, figurinha e chamada podem ser vazios). **Correção:** gravar uma frase de reserva ("gravou a chamada"); a tela monta a frase pelos dados.

#### Desempenho e tempo real

### E-337

- [2026-12-01] **E-337** (Claude Code, SESSAO-60, fila — tema: Desempenho e tempo real) · (Publicação/medição) · Medir o pacote inicial numa cópia **sem `.env.local`** dá um número falso e menor (151,9 × 233,2 KB): `src/lib/supabase.ts` lança erro sem as variáveis e a montagem joga fora o cliente do banco. Correção: arquivo de ambiente com valores falsos só para medir.

### E-340

- [2026-12-01] **E-340** (Claude Code, SESSAO-60, fila — tema: Desempenho e tempo real) · (Desempenho e Tempo Real) · O Realtime confere a escrita do navegador **na entrada do canal**, sem olhar o evento: política de insert por nome de evento não segura nada. Correção: tópico separado para o que o navegador pode escrever (`plt-chat-e:`), o dos dados fica só do banco.

### E-348

- [2026-12-01] **E-348** (Claude Code, SESSAO-61, fila — tema: Desempenho e tempo real) · · Pedaços preguiçosos diferentes chegam em tempos diferentes**: as bolhas de anexo e de áudio em pedaços separados faziam 2 idas ao armário para os links da mesma página. Correção: os dois corpos num pedaço só + janela de 16 ms no lote.

### E-361

- [2026-12-01] **E-361** (Claude Code, SESSAO-63, fila — tema: Desempenho e tempo real) · (Front Telas e React) · `vi.mock` não pegou o `import()` preguiçoso de um pedaço (React `lazy`) no Vitest: a tela de verdade rodou. **Correção:** o provedor aceita o componente por propriedade só para teste (como já aceita o serviço).

#### Front, telas e React

### E-338

- [2026-12-01] **E-338** (Claude Code, SESSAO-60, fila — tema: Front, telas e React) · (Front Telas e React) · `.toque-seguro` põe `position: relative` e **anula** o `absolute` de um botão (o ⋮ da lista virou um vão de 44 px). Correção: em botão posicionado, tamanho próprio de 44 px (`size-11`), sem `toque-seguro`.

### E-346

- [2026-12-01] **E-346** (Claude Code, SESSAO-61, fila — tema: Front, telas e React) · · `toque-seguro` põe `position: relative`** — botão com `absolute` + `toque-seguro` perde a posição (as setas do visualizador se empilharam). Correção: o `absolute` vai num invólucro.

### E-347

- [2026-12-01] **E-347** (Claude Code, SESSAO-61, fila — tema: Front, telas e React) · · `setPointerCapture` lança erro** com ponteiro que não está ativo (evento sintético, ponteiro já solto) e mata o gesto inteiro. Correção: `try/catch` em volta.

### E-349

- [2026-12-01] **E-349** (Claude Code, SESSAO-61, fila — tema: Front, telas e React) · · O reprodutor em sequência reaproveitava o "próximo" do 1º áudio** (repetia o 2º para sempre). Correção: o "próximo" recebe a faixa que acabou.

### E-350

- [2026-12-01] **E-350** (Claude Code, SESSAO-61, fila — tema: Front, telas e React) · · Limite de tempo no quadro de animação congela com a aba escondida** (o `requestAnimationFrame` para; o `MediaRecorder` não): o teto de 15 min do áudio passava. Correção: o teto mora no próprio gravador, num temporizador armado para o que falta (revisão r1). Regra: prazo que importa nunca depende de quadro de animação.

### E-351

- [2026-12-01] **E-351** (Claude Code, SESSAO-61, fila — tema: Front, telas e React) · · "É imagem" não é "o navegador mostra"**: `image/heic`, `image/svg+xml`, `image/tiff`, `video/x-matroska` passaram pela checagem de "mídia" e viraram mosaico vazio. Correção: uma regra só (`ehMidia` na tela = `fn_chat_eh_midia` no banco), e tudo o que não é mostrável vai como documento (revisão r1).

### E-352

- [2026-12-01] **E-352** (Claude Code, SESSAO-61, fila — tema: Front, telas e React) · (reincidência) · `$` numa substituição de texto vira `---

### E-354

- [2026-12-01] **E-354** (Claude Code, SESSAO-62, fila — tema: Front, telas e React) · · Função de atualizar o estado que muda algo de fora** (`splice` dentro do `setState(fn)`) quebra no modo estrito (a função roda 2×). Tirar o dado antes.

### E-355

- [2026-12-01] **E-355** (Claude Code, SESSAO-62, fila — tema: Front, telas e React) · · Medir o pacote em cópia com `node_modules` por junção** dá outro agrupamento (147 × 229 KB). Medir a base na própria pasta.

### E-357

- [2026-12-01] **E-357** (Claude Code, SESSAO-62, fila — tema: Front, telas e React) · · Id sequencial + porta que só confere "existe"** abre o conteúdo de todos (pegar figurinha alheia pelo número, mesmo com o arquivo de nome imprevisível). Correção: uma regra única de "quem vê" (criou, tem, pacote da empresa/dela, mensagem numa conversa em que está, ou importou o mesmo conteúdo) em toda porta que pega o item para si e no envio.

### E-360

- [2026-12-01] **E-360** (Claude Code, SESSAO-63, fila — tema: Front, telas e React) · (Front Telas e React) · **Atalho que entra numa chamada tem de fechar o que está tocando**: com a janela "chamada entrando" aberta, o "Entrar na chamada" do cabeçalho entrava mas a janela seguia tocando (o aviso "atendida" que volta é da mesma aba). **Correção:** todo caminho de entrar (cabeçalho, 📞 na particular) passa pelo mesmo "atender" quando há toque daquela chamada.

### E-363

- [2026-12-01] **E-363** (Claude Code, SESSAO-64, fila — tema: Front, telas e React) · (Front · mídia) · O navegador diz que grava um formato e falha no 1º quadro.** `MediaRecorder.isTypeSupported('video/mp4;codecs=avc1…')` = verdadeiro no Chromium sem codificador H.264, e o gravador dá "encoder configuration is not supported" ao começar. **Correção:** testar de verdade (~0,4 s num canvas e num silêncio, sem câmera/microfone) cada formato aceito, na ordem de preferência, e guardar o vencedor para a página. Nunca confiar só no `isTypeSupported`.

### E-364

- [2026-12-01] **E-364** (Claude Code, SESSAO-64, fila — tema: Front, telas e React) · (Front · mídia) · Destino de `AudioContext` sem fonte não gera dado** — o `MediaRecorder` fica parado (0 bytes) e o MP4/WebM nunca sai. **Correção:** um "silêncio vivo" (oscilador em volume zero) ligado ao destino. Vale para o teste do formato e para o misturador da chamada (todos com o microfone bloqueado).

#### Git, shell e Windows

### E-335

- [2026-12-01] **E-335** (Claude Code, SESSAO-60, fila — tema: Git, shell e Windows) · (Git Shell e Windows) · `git worktree remove --force` numa cópia com uma **junção** para o `node_modules` de outra pasta **apaga o conteúdo do alvo** (seguiu a junção). Correção: desfazer a junção antes (`(Get-Item <junção>).Delete()` ou `rmdir` sem `/s`) e só então remover a cópia; se aconteceu, `npm ci`.

### E-336

- [2026-12-01] **E-336** (Claude Code, SESSAO-60, fila — tema: Git, shell e Windows) · (Git Shell e Windows) · Dois `cd` no começo da sessão ([[Memoria - Git Shell e Windows 1#E-74|E-74]], 6ª e 7ª vez), um deles num comando de teste rápido em `/tmp`. Correção: nem para arquivo de rascunho — caminho absoluto sempre.

### E-343

- [2026-12-01] **E-343** (Claude Code, SESSAO-60, fila — tema: Git, shell e Windows) · (Git Shell e Windows) · `String.replace(a, b)` com `$$` no texto novo (SQL com `do $$`) vira `$` — usar `replace(a, () => b)` ou `split/join`.

### E-353

- [2026-12-01] **E-353** (Claude Code, SESSAO-62, fila — tema: Git, shell e Windows) · · Seletor de terceiros com estilo em linha** (frimousse põe `font-family` no botão): a pilha de fontes da casa não vale ali → bandeiras como letras no Windows. Conferir no navegador real; tirar o estilo em linha.

### E-362

- [2026-12-01] **E-362** (Claude Code, SESSAO-64, fila — tema: Git, shell e Windows) · (Processo · frentes em paralelo) · Formatador rodado num arquivo de outra frente vira conflito na junção.** O `prettier --write` em `TelaChamada.tsx` (das chamadas) reescreveu 266 linhas para um ajuste de 13. **Correção:** em arquivo alheio, só as linhas funcionais; o formatador roda só nos arquivos próprios da frente.

### E-366

- [2026-12-01] **E-366** (Claude Code, SESSAO-65, fila — tema: Git, shell e Windows) · (Git Shell e Windows) · `sed -i` no Git Bash comeu a barra invertida de `\.(webp|jpg)` numa regra do banco ([[Memoria - Git Shell e Windows 1#E-9|E-9]] de novo). Correção: regex com barra se edita com a ferramenta de arquivo ou script `node` gravado pelo Write, e se confere com `grep`.

### E-368

- [2026-12-01] **E-368** (Claude Code, SESSAO-65, fila — tema: Git, shell e Windows) · (Migrations) · Mudar a FORMA de uma porta (colunas novas) faz a migration anterior que a cria com `create or replace` falhar ao rodar de novo. Correção: `drop function if exists` antes do create na migration anterior (e regrant).

### E-372

- [2026-12-01] **E-372** (Claude Code, SESSAO-65, fila — tema: Git, shell e Windows) · (Front) · Consulta do React Query sem rede fica PAUSADA (`fetchStatus = 'paused'`), não com erro: a tela que só olha `isPending` mostra "Carregando…" para sempre. Correção: o texto de espera olha o `fetchStatus`.

### E-378

- [2026-12-01] **E-378** (Claude Code, SESSAO-66, fila — tema: Git, shell e Windows) · (Git Shell e Windows) · **Resolvedor de conflito que falhou + `git add -A` + continuar** comitou os marcadores de conflito num índice gerado (`SUPA - Esquema do Banco`, nome com espaço — o laço de shell partiu o caminho). **Correção:** parar o laço quando o resolvedor falha e conferir `git grep -n "^<<<<<<< "` antes de cada `--continue`; o índice gerado se refaz com o verificador.

### E-379

- [2026-12-01] **E-379** (Claude Code, SESSAO-66, fila — tema: Git, shell e Windows) · (Git Shell e Windows) · **O `cd` escapou mais duas vezes** ([[Memoria - Git Shell e Windows 1#E-74|E-74]]/E-334) num laço de leitura de arquivos do cofre e num `for` de migrations. **Correção:** `"$W/…"` absoluto até em laço de leitura.

#### Migrations e bateria

### E-341

- [2026-12-01] **E-341** (Claude Code, SESSAO-60, fila — tema: Migrations e bateria) · (Migrations) · **Número de migration repetido com a main** (revisão r1): a frente usou o começo da faixa (`20261201100000`) sem conferir a main, e a troca de peças (SESSAO-59, em paralelo) já tinha ligado essa versão. Correção: renumerar dentro da faixa (`…100500`) e, antes de gravar a 1ª migration, `git fetch` + conferir as versões da faixa na main.

### E-344

- [2026-12-01] **E-344** (Claude Code, SESSAO-60, fila — tema: Migrations e bateria) · (Migrations) · [[Memoria - Migrations Aplicador e Ensaio 1#E-81|E-81]] de novo: o bloco do chat de setembro na bateria reexecuta a migration 38 inteira; o bloco da 60 reaplica as suas primeiro (e a porta de mensagens vigente) antes de provar.

### E-356

- [2026-12-01] **E-356** (Claude Code, SESSAO-62, fila — tema: Migrations e bateria) · · Bloco da bateria usando a conversa de outro bloco** quebra quando o outro tira gente dela: cada bloco cria a sua.

### E-369

- [2026-12-01] **E-369** (Claude Code, SESSAO-65, fila — tema: Migrations e bateria) · (Testes) · Recriar uma porta antiga "para passar pela nova" mudou o que outra bateria conta (mensagem de sistema a mais). Correção: porta antiga que outra frente testa fica como está; o site novo usa a nova.

### E-374

- [2026-12-01] **E-374** (Claude Code, SESSAO-66, fila — tema: Migrations e bateria) · (Migrations) · **Duas frentes recriaram a mesma porta a partir da base** (a página de mensagens: a de arquivos pôs o "ouvido", a de grupos a enquete) — a que roda depois apagava a mudança da outra, e a bateria de cada uma passava porque cada bloco reaplica a sua. **Correção:** na junção, listar toda função recriada por mais de uma migration (`create or replace function` × arquivo) e comparar os corpos com a base; a junção recria a versão com as duas mudanças.

#### Testes e validação

### E-358

- [2026-12-01] **E-358** (Claude Code, SESSAO-63, fila — tema: Testes e validação) · (Testes e Validação ao Vivo) · O navegador da mesa usa a **câmera e o microfone de verdade** do computador do dono: um `getUserMedia` de teste ligou os dois por um instante. **Correção:** a vitrine troca `getUserMedia`/`getDisplayMedia`/`enumerateDevices` por mídia falsa (quadro desenhado + tom) antes de qualquer coisa — e mede o "nada ficou ligado" contando as faixas falsas vivas.

### E-371

- [2026-12-01] **E-371** (Claude Code, SESSAO-65, fila — tema: Testes e validação) · (Testes) · Verificação que depende de empate de horário: quem cria o grupo e os primeiros membros entram no MESMO `now()`; "o mais antigo" se desfaz pelo id, que muda a cada rodada — a verificação passava ou falhava por sorte. Correção: o cenário fixa a ordem.

#### Front, telas e React (revisão r1 da junção)

### E-380

- [2026-12-01] **E-380** (Claude Code, SESSAO-66 r1, fila — tema: Front, telas e React) · **Parâmetro lido depois de apagado:** o "atender pela notificação" limpava o endereço (`q.delete('tc')`) e só depois lia `q.get('tc')` — a chamada de grupo entrava como particular. **Correção:** ler TUDO o que se usa antes de limpar; teste que abre pelo endereço e confere o tipo.

### E-381

- [2026-12-01] **E-381** (Claude Code, SESSAO-66 r1, fila — tema: Front, telas e React) · **Desligar só no banco deixa o navegador mentindo:** "Desligar" na lista de aparelhos apagava a linha do próprio aparelho sem cancelar a assinatura no navegador; a tela seguia "ligado" e, como a página não mostra aviso quando há assinatura (o push avisaria), o aparelho ficava sem aviso nenhum. **Correção:** a lista marca "este aparelho" (fim do endereço) e desligá-lo cancela no navegador e apaga no banco.

#### A auditoria final (SESSAO-67)

### E-382

- [2026-12-01] **E-382** (Claude Code, SESSAO-67, fila — tema: Segurança) · (Acesso Segurança e Credenciais) · **Id vindo do navegador repassado a uma automação que usa a credencial da EMPRESA** = o navegador age em nome da empresa sobre qualquer recurso: a gravação mandava ao n8n o id do arquivo do Drive que o navegador "recebeu", e o n8n compartilhava esse arquivo com o e-mail que a pessoa escolheu. Correção: o recurso criado pelo servidor (a sessão de envio) fica **ligado** ao registro no banco (resumo sha-256) e o servidor só aceita a mesma sessão; o id do navegador é ignorado (o n8n acha o arquivo pela sessão).

### E-383

- [2026-12-01] **E-383** (Claude Code, SESSAO-67, fila — tema: Banco e SQL) · (Banco e SQL) · **Limpeza "o que não está referenciado é órfão" num armário que duas frentes usam**: a limpeza dos anexos considerava órfão tudo fora da lista de anexos de mensagem, e a frente de grupos gravou a FOTO do grupo no mesmo armário (referência numa coluna da conversa) — toda foto sumiria na madrugada seguinte. Cada revisor de frente aprovou a sua; só a auditoria do conjunto viu. Correção: a limpeza lista TODAS as referências do armário (`not exists … foto_caminho`), e a bateria prova com um armário simulado.

### E-384

- [2026-12-01] **E-384** (Claude Code, SESSAO-67, fila — tema: Desempenho) · (Desempenho e Tempo Real) · `websearch_to_tsquery` transforma "guarda-roupa" e texto entre aspas em **frase** (`<->`); frase não sai do índice GIN e o banco recalcula o texto de CADA mensagem achada: 2,6 s com 36 mil mensagens. Correção: trocar `<->`/`<N>` por `&` antes do prefixo (204 ms no pior caso; 2 ms no normal).

### E-385

- [2026-12-01] **E-385** (Claude Code, SESSAO-67, fila — tema: Git, shell e Windows) · (Git Shell e Windows) · `String.replace(a, b)` do Node com `b` contendo `$'` (a expressão regular do SQL `'^[0-9a-f]{64}$'`) **insere o resto do arquivo** no lugar: a atualização da gravação foi de 585 para 1.826 linhas. Correção: sempre `s.replace(a, () => b)` (função não interpreta `$`) e conferir `git diff --stat` depois de editar por roteiro.

## 🟢 Acertos que viraram padrão (A-NNN)

#### Banco e SQL

### A-271

- [2026-12-01] **A-271** (Claude Code, SESSAO-60, fila — tema: Banco e SQL) · (Banco e SQL) · "Volta sozinha quando chega mensagem" sem escrita no envio: guardar o id da última mensagem na hora do gesto (`arquivada_ate`) e comparar na leitura.

### A-277

- [2026-12-01] **A-277** (Claude Code, SESSAO-61, fila — tema: Banco e SQL) · · O armário confere no gatilho da mensagem, não no validador**: o validador por tipo da fundação é puro (só a forma dos dados); a conferência do arquivo no armário (existe, é da pessoa, tamanho e tipo) é um gatilho próprio, depois de gravar — erro desfaz a mensagem.

### A-278

- [2026-12-01] **A-278** (Claude Code, SESSAO-62, fila — tema: Banco e SQL) · · Dado escrito pelo banco no gatilho** (`dados` da figurinha completados pelo id): quem envia não consegue mentir e a tela não precisa de ida a mais.

### A-282

- [2026-12-01] **A-282** (Claude Code, SESSAO-63, fila — tema: Banco e SQL) · (Testes e Validação ao Vivo) · **Chamada de verdade sem conta nenhuma**: servidor LiveKit oficial em modo dev (`--dev`, chave pública `devkey/secret`) + vitrine com o banco/função falsos entre abas (BroadcastChannel + localStorage) + mídia falsa → 1:1, grupo, tela compartilhada e economia de dados provados com a mídia passando pelo servidor de verdade.

### A-283

- [2026-12-01] **A-283** (Claude Code, SESSAO-63, fila — tema: Banco e SQL) · (Banco e SQL) · Bloco da bateria em **arquivo próprio** (`supabase/testes/blocos/`) chamado por uma linha: frentes paralelas não brigam no arquivo de 27 mil linhas.

#### Desempenho e tempo real

### A-273

- [2026-12-01] **A-273** (Claude Code, SESSAO-60, fila — tema: Desempenho e tempo real) · (Front Telas e React) · O que só aparece quando o usuário abre (o painel do balão) vira pedaço sob demanda: o pacote inicial caiu 4,4 KB mesmo com o chat 2.0 inteiro.

### A-284

- [2026-12-01] **A-284** (Claude Code, SESSAO-63, fila — tema: Desempenho e tempo real) · (Desempenho e Tempo Real) · Evento novo no canal pessoal que já existe (`fn_chat_sinal(pessoa, 'chamada', …)`) em vez de canal novo: zero política, zero assinatura a mais.

### A-288

- [2026-12-01] **A-288** (Claude Code, SESSAO-65, fila — tema: Desempenho e tempo real) · (Desempenho) · "Visto por N" pelo ponteiro: ler os ponteiros UMA vez em ordem e contar com `width_bucket` (busca binária) em vez de varrer as pessoas por mensagem (71 → 50 ms com 3.168 pessoas).

#### Front, telas e React

### A-275

- [2026-12-01] **A-275** (Claude Code, SESSAO-61, fila — tema: Front, telas e React) · · Lote de links por "dataloader"**: cada bolha pede o seu caminho; o armazém junta tudo o que foi pedido no mesmo instante e sai numa ida — a página não precisa saber quem tem mídia.

### A-279

- [2026-12-01] **A-279** (Claude Code, SESSAO-62, fila — tema: Front, telas e React) · · Arquivo pelo conteúdo em balde público** = endereço calculado no navegador + cache eterno.

### A-280

- [2026-12-01] **A-280** (Claude Code, SESSAO-62, fila — tema: Front, telas e React) · · Zip no navegador sem biblioteca:** diretório central + `DecompressionStream('deflate-raw')`.

### A-281

- [2026-12-01] **A-281** (Claude Code, SESSAO-62, fila — tema: Front, telas e React) · · Marca local de transação** (`set_config(..., true)`) para uma porta passar uma permissão a outra que ela chama, sem parâmetro exposto.

### A-287

- [2026-12-01] **A-287** (Claude Code, SESSAO-64, fila — tema: Front, telas e React) · (Front) · Recurso que vive além da tela fica fora do React** (o gravador): minimizar/desmontar a tela não para nada; um estado leve com `useSyncExternalStore` alimenta o botão e o selo.

### A-293

- [2026-12-01] **A-293** (Claude Code, SESSAO-66, fila — tema: Front, telas e React) · (Front Telas e React) · O aviso da página e o push usam a MESMA etiqueta por conversa (`c-{id}`): o aparelho mostra um só; e com o push ligado neste aparelho a página não mostra o seu.

#### Git, shell e Windows

### A-289

- [2026-12-01] **A-289** (Claude Code, SESSAO-65, fila — tema: Git, shell e Windows) · (Front) · Menção no compositor: a menção já escolhida não reabre a lista, e o Enter espera a busca da pausa curta (senão escolhe o resultado antigo e apaga o que foi digitado). Achado só na vitrine com digitação de verdade.

#### Integrações

### A-285

- [2026-12-01] **A-285** (Claude Code, SESSAO-64, fila — tema: Integrações) · (Integração · Google Drive) · Sessão de envio retomável aberta no servidor, partes mandadas pelo navegador.** O n8n (credencial) abre a sessão com o nome, a pasta e o cabeçalho `Origin` do site; o navegador manda partes de 32 × 256 kB direto ao endereço da sessão (sem credencial); queda → `Content-Range: bytes */*` diz até onde chegou. A sessão é um endereço-capacidade: não vai ao banco; a função só aceita endereço do `www.googleapis.com/upload/drive/v3`.

#### Migrations e bateria

### A-274

- [2026-12-01] **A-274** (Claude Code, SESSAO-60, fila — tema: Migrations e bateria) · (Testes) · `supabase/testes/bancada-chat.mjs`: esquema + migrations + volume ×100 em 12 s, com a versão de hoje e a nova lado a lado (mediana de 31) — para comparar versões sem rodar a bateria inteira.

#### Testes e validação

### A-272

- [2026-12-01] **A-272** (Claude Code, SESSAO-60, fila — tema: Testes e validação) · (Testes e Validação) · Vitrine com raiz numa subpasta: o Tailwind 4 só olha a raiz do Vite — `@source '../src'` num CSS da vitrine; e `server.fs.allow` com o caminho absoluto da mesa (as fontes do `node_modules`).

### A-276

- [2026-12-01] **A-276** (Claude Code, SESSAO-61, fila — tema: Testes e validação) · · Microfone de mentira para a vitrine**: `AudioContext` → `createMediaStreamDestination()` dá um fluxo de verdade para o `MediaRecorder` de verdade; dá para testar gravar/pausar/ouvir/enviar no navegador da mesa sem microfone.

### A-286

- [2026-12-01] **A-286** (Claude Code, SESSAO-64, fila — tema: Testes e validação) · (Testes) · O "Google simulado" de uma peça só** (`src/chat/chamadas/gravacao/googleSimulado.ts`) serve ao Vitest e a um servidor local de 60 linhas que grava o arquivo no disco — o mesmo protocolo nas duas pontas, com quedas programáveis (`cair(n)`, `perderResposta(n)`).

### A-290

- [2026-12-01] **A-290** (Claude Code, SESSAO-65, fila — tema: Testes e validação) · (Testes) · Suíte inteira em paralelo numa máquina carregada: espera do findBy de 4 s e `testTimeout` de 15 s no projeto; teste longo de propósito com tempo próprio e o motivo em comentário.

### A-291

- [2026-12-01] **A-291** (Claude Code, SESSAO-66, fila — tema: Testes e validação) · (Testes e Validação ao Vivo) · **Web Push testado de verdade sem serviço de push**: (1) a cifra e a assinatura VAPID são provadas no Vitest com um "serviço de push" simulado que confere a assinatura e DECIFRA o conteúdo com a chave do "navegador"; (2) o service worker é provado no navegador da mesa com o protocolo de depuração do Chrome (`ServiceWorker.deliverPushMessage`) — entrega a mensagem direto ao worker, sem conta no Google.

### A-292

- [2026-12-01] **A-292** (Claude Code, SESSAO-66, fila — tema: Testes e validação) · (Testes e Validação ao Vivo) · Vitrine com raiz numa subpasta não serve a pasta `public/` do site: `publicDir` apontando para ela (o service worker e o som).

#### A auditoria final (SESSAO-67)

### A-294

- [2026-12-01] **A-294** (Claude Code, SESSAO-67, fila — tema: Testes e validação) · (Testes e Validação ao Vivo) · **Auditoria hostil em frentes paralelas, só de leitura, e correção em arquivos separados**: quatro leituras ao mesmo tempo (banco com ataques de verdade num PGlite com as permissões da Supabase simuladas; rede e websocket contados no código; telas, textos e acessibilidade; funções do servidor) dão a lista com prova; depois as correções correm em paralelo com os ARQUIVOS divididos (ninguém edita o mesmo), e cada correção ganha uma verificação nova (bloco próprio na bateria, teste da função ou de componente).

#### As decisões do dono (SESSAO-68)

### E-387

- [2026-12-02] **E-387** (Claude Code, SESSAO-68, fila — tema: Migrations) · (Migrations, Aplicador e Ensaio) · **Mudar o que uma porta VIVA devolve quebra a reaplicação**: a porta de apagar de setembro (`void`) virou `jsonb` com `drop` + `create` — a 2ª rodada da bateria reaplicou a migration de setembro (`create or replace … returns void`) e caiu em "cannot change return type". **Correção:** porta nova (`plt_fn_chat_apagar_v2`) com a forma nova; a antiga continua com a mesma forma e chama a nova. Regra: em função que já está no ar, forma nova = nome novo.

### E-388

- [2026-12-02] **E-388** (Claude Code, SESSAO-68, fila — tema: Testes e validação) · (Testes e Validação ao Vivo) · **Teste que depende do relógio da máquina fica vermelho só numa hora do dia**: o "lote do banco → fluxo do n8n" da SESSAO-33 passou em 01/12 e falhou em 02/12 às 04:44 — na madrugada da fábrica o lote deixa a conta dela de fora (regra certa), e o teste esperava as duas. **Correção:** dentro da transação do bloco a regra da madrugada é fixada em "fora da varredura" (desfeita no rollback); a regra em si já tinha teste próprio. Os blocos irmãos já liam o relógio (`varredura33`) — este tinha ficado de fora.

### A-295

- [2026-12-02] **A-295** (Claude Code, SESSAO-68, fila — tema: Migrations) · (Migrations, Aplicador e Ensaio) · **Decisões do dono sobre um pacote ainda não publicado**: estrutura e portas numa atualização NOVA, recriando cada função da vigente (o diff mostra só as decisões); **troca no lugar só onde a reaplicação em ordem quebraria ou onde mudaria um dado** (a regra do texto que precisa aceitar a apagada; a semente da configuração nascendo "todos" em vez de um `update` depois); o ajuste de dados autorizado numa atualização SEPARADA com a conferência de antes/depois no cabeçalho. A bateria reaplica a nova depois de cada bloco que reaplica uma antiga ([[Memoria - Migrations Aplicador e Ensaio 1#E-81|E-81]]).


> Continua em [[Memoria - Chat 2.0 (continuacao)]] (a nota chegou ao teto).
