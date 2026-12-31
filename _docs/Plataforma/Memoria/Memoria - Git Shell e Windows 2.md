---
titulo: "Memória de aprendizado — Git Shell e Windows (parte 2 de 2)"
tipo: memoria-tema
tema: git-shell
atualizado: 2026-11-25
tags: [memoria, aprendizado, tema/git-shell]
---

# 🧠 Memoria - Git Shell e Windows 2

> Lições deste tema, movidas de [[PLT - Memoria de Aprendizado]] em 18/11/2026 sem reescrever. Entrada nova entra **aqui**, na seção do tipo dela, com o id no título (`### E-NNN`); o próximo número livre está no índice.

## 🟢 Acertos que viraram padrão (A-NN)

### A-74

- [2026-10-17] **A-74** (Claude Code, SESSAO-33) · **GitHub recusado a sessão inteira (403) → cópia em pacote com o NOME da branch e o arquivo entregue ao dono na conversa.** `git bundle create <arquivo> <branch> ^main` (com `main..HEAD` o pacote sai só com "HEAD" e não restaura pelo nome — conferido); provar a restauração num clone limpo (`git fetch <arquivo> <branch>:<nome>`); enviar o arquivo ao dono (a máquina da nuvem morre e leva os commits). E nunca mandar o fluxo antigo pegar linha nova que ele não sabe montar: a separação por uma marca (`params.origem`) protege o intervalo entre subir o banco e importar o fluxo.

### A-99

- [2026-10-21] **A-99** (Claude Code, SESSAO-38 · F5) · **Ferramenta do shell da worktree isolada recusa comando que "parece" git:** heredoc com `'2-digit'` (o `toLocaleString`) ou `sed`/`grep` com variável no lugar do arquivo foram recusados ("cannot be shown not to be git"). Saída: o patch vai para um arquivo `.py` pela ferramenta de escrita (no scratchpad) e roda com `python arquivo.py <alvo>`; leitura com a ferramenta de leitura; `tar` no Windows com `--force-local` (senão `C:` vira "host remoto").

### A-134

- [2026-11-04] **A-134** (Claude Code, SESSAO-44) · **Falha antiga ou minha? Bateria de CONTROLE na main:** `git worktree add --detach <rascunho>/main_wt main` + junção do `node_modules` (`New-Item -ItemType Junction`) e `node <rascunho>/main_wt/supabase/testes/testar-migrations.mjs` — roda a bateria da main sem tocar na pasta de trabalho. O vermelho do painel de vendas ("as 7 portas novas = as antigas", `fn_dashboard_revenue_chart`) já falha na main em 04/11: não é desta sessão.

### A-149

- [2026-11-05] **A-149** (Claude Code, SESSAO-43) · **Juntar a main de outra frente sem reescrever o ramo já enviado:** `git merge origin/main` no ramo da sessão (nada de rebase + envio forçado); conflitos de "os dois acrescentaram" no cofre e na bateria ficam com os dois blocos, o de numeração menor primeiro ([[Memoria - Git Shell e Windows 1#E-193|E-193]]); depois tipos, lint, testes de tela, pacote e a bateria COMBINADA (as migrations das duas frentes juntas) antes de seguir.

### A-198

- [2026-11-09] **A-198** (Claude Code, SESSAO-47) · **Trabalho parado de outra sessão num ramo local (sem subir) e a demanda nova mexendo nas mesmas funções: construir POR CIMA dele, juntando por encanamento** — `git merge-tree --write-tree` + `commit-tree -p A -p B` + `update-ref <ramo> <novo> <antigo>` + `read-tree HEAD`, sem `checkout` nem tocar a pasta; antes, cópia de segurança do patch e dos arquivos. As notas soltas dessa sessão entram num commit à parte, "como a sessão deixou". Consequência que vai para o handoff: a atualização do banco dela sobe ANTES (ou junto) da nova.

### A-212

- [2026-11-11] **A-212** (Claude Code, SESSAO-48 · frente 5) · **A cascata dos nomes:** qualquer coisa que muda por commit dentro do pedaço de ENTRADA (o commit no `define`) renomeia todo pedaço que importa a entrada — 89 de 215 arquivos a cada commit, até de commit só de documentação; cada publicação virava "pedaço sumido" nas telas abertas e acendia "versão nova" sem código novo. A versão passou a ser um resumo dos nomes montados + o index.html (no `versao.json` e numa `meta` do index.html — a página lê a própria versão dali, nunca da entrada, que seria circular). **Provar montando duas vezes o mesmo código e comparando os nomes.**

## 🔴 Erros e correções (E-NN)

### E-292

- [2026-11-18] **E-292** (Claude Code, SESSAO-49) · Primo do [[Memoria - Git Shell e Windows 1#E-9|E-09]]/E-15, agora no "aqui-documento" do shell: gravei roteiros `.mjs` com `cat > arquivo <<'EOF'` pela ferramenta de shell do app e as barras invertidas chegaram ao arquivo PELA METADE (`\\` virou `\`, `\s` virou `s`, `\d` virou `d`) — uma expressão regular quebrou com erro e outra passou a casar coisa diferente SEM erro nenhum (`/^\s*(…)/` virou `/^s*(…)/`). Em outra tentativa o comando inteiro foi recusado ("unexpected EOF") por causa de aspas dentro do texto → **correção:** roteiro com barra invertida, crase ou aspas se grava pela ferramenta de arquivo (ou se edita por ela), nunca por aqui-documento; e depois de qualquer gravação por shell, conferir o trecho com `grep`. O aqui-documento serve só para texto sem barra invertida.

### E-296

- [2026-11-18] **E-296** (Claude Code, SESSAO-52) · **Script com crases, aspas e `$` em heredoc do shell quebrou** ("unexpected EOF") — reincidência. *Correção:* todo script desses vai para arquivo pela ferramenta de escrita. (Repetiu na SESSAO-53, na 55 e na 56 — ver as entradas seguintes.)

### E-298

- [2026-11-18] **E-298** (Claude Code, SESSAO-53) · **Texto com crase no shell** quebrou de novo o comando. *Correção:* texto com crase vai por arquivo.

### E-306

- [2026-11-18] **E-306** (Claude Code, SESSAO-55) · **Programa com aspas em heredoc do shell quebrou** (de novo). *Correção:* gravar em arquivo e rodar.

### E-316

- [2026-11-23] **E-316** (Claude Code, SESSAO-56) · **Script grande com aspas simples por heredoc no shell desta máquina** deu EOF inesperado. *Correção:* gravar o arquivo e rodar.

### E-320

- [2026-11-24] **E-320** (Claude Code, SESSAO-56) · **O print do navegador dos agentes caiu na raiz do repositório** (nome sem caminho) e entrou no `git status`. *Correção:* usar o caminho relativo da pasta de prints da sala.

### E-329

- [2026-11-25] **E-329** (Claude Code, subida de 25/11) · **Sexta reincidência do `cd`** ([[Memoria - Git Shell e Windows 1#E-74|E-74]]): um `cd` para a pasta temporária no meio de um comando de contagem. O app voltou a pasta da sessão (nada mexido), mas a regra é desde o 1º comando. *Correção:* variável com o caminho absoluto, sempre.

### E-331

- [2026-11-25] **E-331** (Claude Code, cofre em dia de 25/11) · **Roteiro longo passado ao Git Bash por "heredoc" quebrou** ("unexpected EOF"): o texto tinha crases, aspas e cifrão dentro de modelos de texto, e a ferramenta não entregou o bloco inteiro ao shell. *Correção:* gravar o roteiro com a ferramenta de arquivo, na pasta temporária, e chamar `node <caminho absoluto>` — primo do [[Memoria - Git Shell e Windows 1#E-9|E-9]].

### E-334

- [2026-12-01] **E-334** (Claude Code, SESSAO-59, fila) · **O `cd` escapou de novo** num `tsc -b` rodado com `cd "$W"; npx …` — a ferramenta avisou que o shell voltou para a pasta. **Correção:** `npx --prefix "<mesa>" tsc -p "<mesa>/tsconfig.app.json" --noEmit` (e `npm --prefix … run build`, que já roda o `tsc -b` certo). Regra 20 do CLAUDE.md: caminho absoluto sempre.

### E-400

- [2026-12-04] **E-400** (Claude Code, SESSAO-72) · **`git worktree remove --force` numa pasta temporária com `node_modules` em JUNÇÃO apagou o `node_modules` de VERDADE da mesa:** para medir o pacote da base, criei uma worktree temporária com uma junção para as dependências da mesa; ao removê-la, o git seguiu a junção e apagou o que estava lá (sumiu o `.bin`; o build seguinte falhou com "'tsc' não é reconhecido"). *Correção:* desfazer a junção ANTES (`cmd /c rmdir <junção>` — apaga só o atalho), depois remover a pasta; para restaurar, `npm ci` (com nenhum servidor da mesa segurando arquivo nativo — o `vite preview` prendia o `lightningcss` e o `npm ci` dava EPERM).

### E-413

- [2026-12-09] **E-413** (Claude Code, SESSAO-78, fila) · **O `\u00a0` escrito num teste virou o caractere de verdade** (o espaço invisível) e o lint recusou o arquivo ("irregular whitespace"); duas tentativas de consertar por roteiro no shell desfizeram o escape de novo — reincidência do [[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 1#E-15|E-15]]. *Correção:* no código, não escrever o escape: `String.fromCharCode(160)`. Caractere invisível em teste se constrói pelo número, nunca pelo escape.

### E-414

- [2026-12-09] **E-414** (Claude Code, SESSAO-78 rodada 2, fila) · **Depois de trazer a main, o build quebrou** ("não acha o módulo pdfjs-dist"): a main tinha ganhado uma dependência nova (a capa dos cards) e a mesa ainda tinha as antigas. O `npm ci` da correção então falhou no meio ("operation not permitted") porque um servidor da vitrine, deixado aberto na mesa, segurava um arquivo — e apagou metade das dependências **com a bateria do banco rodando**, que perdeu a validade. *Correção:* derrubar todo processo da mesa, `npm ci`, e rodar lint, build, testes e as duas baterias de novo, do zero. *Regra:* junção com a main que mexe em `package-lock.json` → `npm ci` antes de qualquer conferência, com nada da mesa aberto.

### E-416

- [2026-12-10] **E-416** (Claude Code, SESSAO-75, fila) · **O `$$` de uma função do banco virou `$`** ao editar a migration por roteiro em JavaScript: `texto.replace(a, b)` com `b` em texto trata `$$` como "um cifrão" (e `$1`, `$&` como pedaços do que casou). A migration ficou com `$;` no fim da função e só não foi adiante porque o aviso de mudança no arquivo mostrou. *Correção:* na troca, a substituição vai como função — `texto.replace(a, () => b)` — sempre que o texto novo for SQL (tem `$$`, `$1`). Conferir o arquivo depois da troca.

### E-417

- [2026-12-10] **E-417** (Claude Code, SESSAO-75, fila) · **`git cherry-pick --no-commit` com vários commits não continua depois de um conflito**: o primeiro conflito parou a série e o `--continue` recusou ("suas mudanças seriam sobrescritas"), porque o índice já tinha as mudanças dos commits anteriores sem commit. *Correção:* trazer os commits **com** commit (`git cherry-pick A B C…`, resolvendo cada conflito e `--continue`), e só no fim juntar num commit só com `git reset --soft <base>` + `git commit`.
### E-418

- [2026-12-10] **E-418** (Claude Code, SESSAO-79, fila) · **O [[Memoria - Git Shell e Windows 1#E-74|E-74]] mais uma vez**: para ler o número da última decisão rodei `cd ".../_docs" && ls …` num comando composto, e o app adotou `_docs` como pasta de trabalho pelo resto da sessão. Também: **o shell desfaz crase e cifrão dentro de `node -e "…"`** — um comentário com crase virou comando e um trecho com `${…}` sumiu (conferido e consertado na hora com a ferramenta de arquivo) → **correção:** daí em diante só caminho absoluto em variável (`R="…"; ls "$R/…"`), e texto com crase, cifrão ou `\n` vai pela ferramenta de edição ou por um roteiro em arquivo, nunca por `node -e` dentro de aspas duplas. **Lição: `cd` "só para ler" também muda a pasta; e roteiro com template de JS não cabe em aspas duplas do shell.**

### E-422

- [2026-12-11] **E-422** (Claude Code, SESSAO-76, fila) · **Matar processo pelo nome derrubou o próprio agente**: para derrubar os servidores do ambiente de teste, rodei um `Stop-Process` em todo `node.exe` cujo comando tinha "sessao-76". O processo do Escritório e o do próprio agente também tinham — o job caiu sem reporte e sem commit (05:53). **Correção, regra para sempre:** nunca derrubar processo pelo nome do programa nem por pedaço do comando (`node`, `vite`, `npm`, o nome da mesa). Quem sobe guarda o **PID** e derruba só ele; o ambiente de teste das permissões grava os seus PIDs em `.teste-permissoes/<porta>.pid` (fora do git) e tem o `npm run teste:permissoes:desligar`, que derruba só esses (com os filhos, `taskkill /PID … /T /F`). E commitar por frente assim que a bateria passa, para a queda não levar o trabalho.
### E-426

- [2026-12-11] **E-426** (Claude Code, SESSAO-80, fila) · **`cd` de novo (sexta reincidência de [[Memoria - Git Shell e Windows 1#E-74|E-74]]):** um laço de `sed` sobre as decisões começou com `cd` na pasta das decisões "para encurtar" — o app adotou a pasta como a de trabalho. Nenhum estrago (os caminhos do laço já eram absolutos). *Correção:* o laço com o caminho absoluto em cada arquivo; o `cd` não ajuda nem quando os caminhos já são absolutos — é só tirar.

### E-429

- [2026-12-11] **E-429** (Claude Code, SESSAO-76c, fila) · **O shell da fila come as barras invertidas dos roteiros escritos por heredoc**: um `/\bbegin\b/` num roteiro Node escrito com `cat <<'EOF'` virou `/<backspace>begin<backspace>/` dentro de um template literal, e `\s+` virou `s+`; o gerador parou com "sem begin" e uma troca "não casou". **Correção:** os roteiros com barra invertida (regex, `\n` dentro de template) vão pela ferramenta de escrever arquivo; conferir com `grep -c $'\x08'` que não sobrou caractere de controle. Reforça a [[Memoria - Git Shell e Windows 1#E-9|E-9]].

### E-430

- [2026-12-11] **E-430** (Claude Code, SESSAO-76c r2, fila) · **`String.replace(texto, novo)` em JavaScript come o `$$` do texto novo**: o roteiro que acrescentou uma função plpgsql à atualização gravou `as $` e `end $;` no lugar de `as $$` e `end $$;` (no texto de troca, `$$` quer dizer "um cifrão"), e o banco local parou com "syntax error at or near $". **Correção:** em troca com SQL, usar `s.split(a).join(b)` ou `replace(a, () => b)`; e conferir o número de `$$` do arquivo depois de mexer.

### E-432

- [2026-12-14] **E-432** (Claude Code, SESSAO-81, fila) · **Reincidência da [[Memoria - Git Shell e Windows 2#E-429|E-429]] (duas vezes na mesma sessão) e da [[Memoria - Git Shell e Windows 1#E-74|E-74]].** (1) Um roteiro de troca escrito por heredoc com `'\n'` e `/\r/g` gravou um caractere de volta de linha DENTRO da expressão regular da bateria ("Invalid regular expression: missing /"); antes, outra troca por heredoc falhou ao casar e o gerador rodou pela metade, reescrevendo uma atualização ligada (desfeito com `git checkout` do arquivo). (2) Um `cd` para dentro do cofre, numa consulta só de leitura, mudou a pasta da sessão. **Correção:** roteiro de troca com barra invertida vai num arquivo escrito pela ferramenta de arquivo (ou a troca pela ferramenta Edit); sempre caminho absoluto; depois de qualquer troca, `git diff --stat` antes de rodar o gerador.

### E-435

- [2026-12-14] **E-435** (Claude Code, SESSAO-82b, fila) · **Reincidência da [[Memoria - Git Shell e Windows 2#E-430|E-430]] — agora com `$'`** — e da [[Memoria - Git Shell e Windows 1#E-74|E-74]]. (1) Um roteiro que acrescentou uma função SQL à atualização usou `m.replace(marca, texto)`; o texto tinha a expressão regular `'…([0-9]+)$'`, e no texto de troca `$'` quer dizer "o resto do arquivo depois da marca": o bloco das permissões saiu duplicado e o meio da função sumiu ("syntax error at or near public"). Consertado recortando pelas posições e colando com `slice`. (2) Um `cd` na própria mesa para rodar os tipos (sem estrago). **Correção:** em troca com SQL, NUNCA `replace(a, b)` com texto — `split(a).join(b)`, `slice` ou `replace(a, () => b)`; e a bateria roda de novo depois de qualquer troca.

### E-436

- [2026-12-17] **E-436** (Claude Code, SESSAO-84, fila) · **Reincidência da [[Memoria - Git Shell e Windows 1#E-74|E-74]]: um `cd /tmp` antes de rodar um teste** (o shell voltou sozinho para a mesa; sem estrago). E um roteiro de troca com `\d` e crases num texto de JavaScript dentro de um heredoc não achou o trecho (o arquivo não foi gravado: a troca falhou antes). **Correção:** `npx --prefix <mesa> vitest run --root <mesa> …` em vez de `cd`; para trocar trecho com barra invertida ou crase, a ferramenta de edição de arquivo — e o roteiro sempre lança erro quando não acha (assim nada sai pela metade).

### E-450

- [2026-12-18] **E-450** (Claude Code, SESSAO-87, fila) · **O primeiro commit levou junto o que o `git mv`/`git rm` já tinham deixado no índice.** A sessão moveu e apagou telas com `git mv`/`git rm` (que já põem a mudança no índice) e depois fez o commit "só do banco" com `git add <3 arquivos>`: o commit saiu com as 3 + as renomeações e as exclusões das telas. Consertado com `reset --soft HEAD~1` (o commit era só local) e os commits refeitos por frente. E mais uma reincidência da [[Memoria - Git Shell e Windows 1#E-74|E-74]] (um `cd /` no meio de uma linha; sem estrago) e da [[Memoria - Git Shell e Windows 2#E-436|E-436]] (crases e `\s` dentro de `node -e` no Git Bash: o shell comeu os dois). **Correção:** antes de um commit parcial, `git status --short` e olhar a coluna da esquerda (o que JÁ está no índice); para mover/apagar no meio do trabalho, `mv`/`rm` comuns e o `git add -A <pasta>` só no commit da frente; texto com crase ou barra invertida vai por arquivo (ferramenta de escrita), nunca por `node -e`.
### E-460

- [2026-12-18] **E-460** (Claude Code, SESSAO-86, fila) · **Reincidência da [[Memoria - Git Shell e Windows 1#E-74|E-74]] — três `cd` numa sessão só:** um `cd .../supabase/migrations` para encurtar um `grep` (o app adotou a pasta de migrations como pasta de trabalho), um `cd` de volta para a mesa "para consertar" e um `cd "$R"` antes do `tsc`. → **Correção:** caminho absoluto numa variável (`M=/c/.../supabase/migrations; grep … $M/*.sql`) e `--prefix`/`git -C` sempre; para encurtar a saída, `sed "s#$M/##"` em vez de entrar na pasta.
### E-470

- [2026-12-22] **E-470** (Claude Code, SESSAO-88, fila) · **Reincidência da [[Memoria - Git Shell e Windows 1#E-74|E-74]]: um `cd "$W" &&` para rodar um `node -e` que importava um arquivo pelo caminho relativo** (montar o exemplo do pacote). Sem estrago (o shell era da própria mesa). E dois roteiros de troca com crases e `${…}` dentro de `node -e` entre aspas duplas no Bash morreram com "bad substitution" (a [[Memoria - Git Shell e Windows 2#E-436|E-436]] de novo). **Correção:** caminho absoluto no `import()` (`file:///…`) em vez de `cd`; troca com crase ou `${` vai pela ferramenta de editar ou por um roteiro num arquivo (heredoc com aspas simples), nunca dentro de `node -e "…"`.

### E-480

- [2026-12-23] **E-480** (Claude Code, SESSAO-93, fila) · **Gerar migration com `String.replace` de JavaScript come metade dos `$$`.** Montei a atualização da 93 colando as funções vivas da 88/89 num molde com `molde.replace('--@MARCA@', textoDaFuncao)`: na substituição, `$$` vira `$` (é um padrão especial do `replace`), e o PGlite recusou o `$;` no fim da função. **Correção:** colar com função (`s.replace(marca, () => texto)`) ou `split(marca).join(texto)` — e conferir a contagem de `$$` do arquivo gerado antes de rodar a bateria.

### E-490

- [2026-12-23] **E-490** (Claude Code, SESSAO-95, fila) · **Reincidência da [[Memoria - Git Shell e Windows 1#E-74|E-74]] — `cd` em quatro comandos de leitura** (na pasta do Drive para tirar a lista de arquivos, no FACTORY para contar os tipos, na própria mesa para rodar o roteiro e, por fim, no cofre: esse último fez o app adotar `_docs/` como pasta de trabalho). Sem estrago (só leitura; nada foi gravado fora da mesa e do FACTORY). E um `mk(){…}` em Bash com o texto das decisões entre aspas duplas morreu nas crases (a [[Memoria - Git Shell e Windows 2#E-436|E-436]] de novo), deixando três notas pela metade — refeitas pela ferramenta de escrita. **Correção:** `find "<pasta>" -printf` com o caminho inteiro (e `sed` para encurtar), `node <caminho absoluto>` e `git -C`; texto de nota com crase vai sempre pela ferramenta de escrita.

### A-390

- [2026-12-23] **A-390** (Claude Code, SESSAO-95, fila) · **Comparar um arquivo do disco com uma entrada de zip sem descompactar: tamanho + CRC32 do diretório central.** O pacote do FACTORY tem 925 MB e 3 mil arquivos; ler só o fim do zip (o diretório central traz nome, tamanho e CRC de cada entrada) e calcular o CRC do arquivo local (`zlib.crc32` do Node, por fluxo) diz o que mudou em ~4 s, e só o que mudou é extraído (conferindo o CRC de novo na saída). Sem dependência nova: o leitor tem 150 linhas (`scripts/factory/atualizar-do-drive/zip.mjs`). Um fluxo por entrada pelo caminho, não pelo FileHandle compartilhado (este junta ouvintes e o Node avisa de vazamento).

### E-500

- [2026-12-24] **E-500** (Claude Code, SESSAO-94, fila) · **Juntar o ramo da sessão vizinha que nasceu de uma main mais velha dá conflito em arquivos que nenhuma das duas mexeu.** A 94 nasceu da main da 83 e a 93 da main da 90: o merge da 93 conflitou no esquema, na bateria do banco e nos índices do cofre (a 83 e a 93 escreveram no mesmo fim de arquivo). Não é erro de ninguém, mas parece. **Correção:** antes do merge, `git log --oneline <base>..<ramo>` e `git merge-base` para saber de onde ele veio; nos blocos que só acrescentam (o fim do esquema, a lista de blocos da bateria, a Ordem, os mapas), ficam os dois lados; os índices gerados se refazem com `verificar.mjs --gerar` depois de resolver.

### A-400

- [2026-12-24] **A-400** (Claude Code, SESSAO-94, fila) · **Provar o QR impresso lendo a imagem com um programa, não a olho.** A etiqueta pronta (a página de impressão de verdade, no navegador da mesa) com `document.body.style.zoom = '3'` (≈ 290 pontos por polegada, perto da impressora de 203) → print de cada etiqueta → `jsQR` + `pngjs` numa pasta de rascunho fora do repositório (nenhuma dependência nova no projeto) → o texto lido é comparado com o endereço esperado (modelo, versão, peça) e o endereço é aberto na vitrine para ver a peça marcada. Sem o zoom, a 1×, o QR de 26 mm tem ~2,6 px por módulo — perto do limite do leitor.

### E-501

- [2026-12-24] **E-501** (Claude Code, SESSAO-94 r2, fila) · **Reincidência da [[Memoria - Git Shell e Windows 1#E-74|E-74]]: um `cd /tmp` (e um `cd` numa subshell) num comando que rodava a bateria em segundo plano.** Sem estrago (os caminhos eram absolutos e o app avisou que a pasta não mudou), mas a regra é nenhum `cd`. **Correção:** rodar `node <caminho absoluto>` direto — o roteiro acha a raiz pelo próprio arquivo, não pela pasta de onde foi chamado.

### A-401

- [2026-12-24] **A-401** (Claude Code, SESSAO-94 r2, fila) · **Permissão nova na bateria inteira: a pessoa criada no meio dela nasce com a chave como "tirada".** A conversão antiga (só da bateria; o banco de verdade a apagou na SESSAO-81) converte quem nasce no meio da bateria pelo retrato de "hoje" — e "hoje" não tem a chave nova. No bloco sozinho passa; na bateria inteira, a porta recusa. **Como fazer:** dar a chave pelo cargo **depois** de ligar a pessoa ao setor (o gesto roda a conversão de novo) e zerar os ajustes da pessoa de teste (`permissoes_extra`/`permissoes_tiradas`), recalculando a conta pronta com `plt_privado.fn_permissoes_calcular`. Antes de suspeitar do motor, imprima a conta da pessoa (extra, tirada, cargo) na falha.

### E-510

- [2026-12-24] **E-510** (Claude Code, SESSAO-96 · reincidência do [[Memoria - Git Shell e Windows 1#E-74|E-74]]) · Para rodar o gerador das permissões (`scripts/permissoes/gerar.mjs`), abri o comando com `cd "<mesa>" 2>/dev/null;` — o roteiro já se acha pelo próprio caminho (`import.meta.url`); o `cd` não fazia falta nenhuma e é proibido (regra 20). Nada quebrou, mas a sessão podia ter adotado outra pasta. → **Correção:** os comandos seguintes todos por caminho absoluto (`node "<mesa>/scripts/…"`, `npm --prefix`, `git -C`). **Lição:** roteiro do repositório que monta o caminho por `import.meta.url` roda de qualquer pasta — nunca precisa de `cd`.

### E-541

- [2026-12-29] **E-541** (Claude Code, SESSAO-96 mais-1, fila · reincidência da [[Memoria - Git Shell e Windows 1#E-74|E-74]] e da [[Memoria - Git Shell e Windows 2#E-510|E-510]]) · Dois `cd` de novo (regra 20): um `cd /tmp` antes de gravar o resolvedor de conflitos e um `cd "<mesa>"` num comando de conferência. Sem estrago (os caminhos eram absolutos e o app devolveu a pasta). **Correção:** os comandos seguintes por caminho absoluto; o resolvedor grava direto em `/tmp/…` sem trocar de pasta (`cat > /tmp/x.py <<EOF`).

### E-530

- [2026-12-28] **E-530** (Claude Code, SESSAO-99, fila) · **Reincidência da [[Memoria - Git Shell e Windows 1#E-74|E-74]] — `cd <a própria mesa> &&` no começo de quase todo comando do Bash** (por hábito, para usar caminho relativo). Sem estrago: a pasta era a própria mesa, nada fora dela foi tocado. **Correção:** a mesa já é a pasta de trabalho do shell; caminho absoluto ou relativo a ela, `git -C` e `npm --prefix`, sem `cd` nenhum.

### E-531

- [2026-12-28] **E-531** (Claude Code, SESSAO-99, fila) · **`texto.replace(a, b)` do JavaScript com `$$` no texto novo grava um `$` só** — os padrões especiais da troca (`$$`, `$&`, `` $` ``, `$'`) valem no segundo argumento. Um roteiro que acrescentava uma função SQL a uma atualização transformou o `as $$ … $$;` em `as $ … $;` e a atualização inteira parou de rodar ("syntax error at or near $"). **Correção:** trocar por fatias (`t.slice(0, i) + novo + t.slice(j)`) ou passar uma função (`t.replace(a, () => b)`), que não interpreta nada; depois de gerar SQL por roteiro, `grep -n 'as \$$'` antes de testar.

### E-550

- [2026-12-29] **E-550** (Claude Code, SESSAO-101, fila) · Para rodar o `vitest` de uma pasta só, abri o comando com `cd` para a pasta da mesa (a 6ª reincidência do [[Memoria - Git Shell e Windows 1#E-74|E-74]]) — sem efeito fora da mesa, mas a regra é nenhuma. **Correção:** `npm --prefix <mesa> exec -- vitest run <arquivo> --root <mesa>` roda igual, sem trocar de pasta; daí em diante, só esse jeito.

### E-551

- [2026-12-29] **E-551** (Claude Code, SESSAO-101, fila) · Um roteiro `node` passado por heredoc trocava uma linha de teste por outra com a expressão regular `/\bvendas_marketing_v26\b/g`; o `\b` chegou ao arquivo como o caractere de **retrocesso** (0x08), a troca nunca casava e o bloco antigo seguiu falhando — uma hora de bateria perdida sem erro de sintaxe nenhum (o [[Memoria - Git Shell e Windows 1#E-9|E-9]] de outro jeito). **Correção:** a regra sem barra invertida (`vendas_marketing_v26(?!v)`), escrita por `String.fromCharCode` para achar o retrocesso, e `grep -P "[\x00-\x08]"` nos arquivos tocados. **Lição: código com barra invertida não passa por heredoc + string de roteiro; escreve-se com a ferramenta de arquivo e confere-se com `cat -A`.**

### E-562

- [2026-12-30] **E-562** (Claude Code, SESSAO-102, fila) · O primeiro `grep` da sessão abriu com `cd` para a pasta dos testes da mesa (a 7ª reincidência do [[Memoria - Git Shell e Windows 1#E-74|E-74]]); e um roteiro de troca de texto passado por heredoc perdeu as barras duplas de um `\n` dentro de JSON (o [[Memoria - Git Shell e Windows 2#E-551|E-551]] de novo: a troca não casou e o roteiro parou, sem estragar nada). **Correção:** caminho absoluto em variável (`M=…; grep … $M/…`) em todo comando seguinte; trocas com barra invertida pela ferramenta de editar arquivo. **Regra:** o primeiro comando da sessão é o que mais escorrega — já começa com o caminho absoluto.

### E-564

- [2026-12-30] **E-564** (Claude Code, SESSAO-102, fila) · **O processo solto pelo WMI (`Win32_Process.Create`) nasce com uma janela de console VISÍVEL na tela do dono**: o node é programa de console e, sem console do pai, o Windows cria um novo — cada bateria solta pelo "começar" abria uma janela preta, e a prova do condutor abria várias. O dono reclamou ("um cmd de node.js toda hora abrindo aqui"), e fechar a janela matava a bateria — a "bateria encerrada de fora" das 21:38 foi isso. **Correção:** `ProcessStartupInformation` com `ShowWindow = 0` (`New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{ ShowWindow = [uint16]0 }`) e `windowsHide: true` em todo `spawn`/`execFile`. Prova pelo próprio Windows: `AttachConsole(pid)` + `GetConsoleWindow` + `IsWindowVisible` e a lista de janelas visíveis (`EnumWindows`) antes e durante. **Regra:** processo solto em segundo plano neste PC nasce escondido e a prova diz que nenhuma janela apareceu.
