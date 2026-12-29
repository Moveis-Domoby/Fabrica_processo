---
titulo: "SESSAO-93 — Fábrica › Produtos: o sistema puxa do FACTORY os 69 móveis completos (3D e peças)"
tipo: demanda
status: entregue no ramo
data: 2026-12-23
atualizado: 2026-12-23
tags: [plataforma, demanda, produtos, factory, 3d, pecas, area/produtos]
---

> Gravada pela fila do Escritório em 23/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-93-produtos-puxar-do-factory-prompt-claude-code.md`), copiado aqui sem reescrever. Diário: [[SESSAO-93]] · handoff: [[handoff_2026_12_23_sessao93_produtos_puxar_do_factory]] · mapa: [[MOC - Produtos]] · contrato: [[PLT - Pacote do Movel (contrato com o Factory)]].

# 🎯 SESSAO-93 — Produtos: o sistema puxa do FACTORY os 69 móveis completos (3D e peças)

**Origem:** a conversa do dono com o Cowork em 23/12/2026, das 22h25 às 22h35.
**Número:** 93. A 91 está rodando e há outra 91 e uma 92 pedidas em outras conversas. Se o 93 estiver ocupado na Ordem ou na fila, use o próximo livre e diga no reporte.
**Frente:** `sessao-93-produtos-puxar-do-factory`. Nasce da **main mais nova** (`origin/main`; em 23/12 às 22h05 era `55833fe`, a da 90).
**Anexos:** os da 88 continuam valendo:
- `_escritorio/handoffs/sessao-88-anexos/catalogo-domoby.json` liga o arquivo de cada móvel ao código de 8 letras dele no sistema;
- `_escritorio/handoffs/sessao-88-anexos/formato-forma3d-do-factory.md` explica a forma 3D.

**A demanda não existe no cofre: este pedido é a demanda inteira.**
- Grave-a em `_docs/Plataforma/Demandas/SESSAO-93 - Produtos - Puxar do Factory.md`.
- Acrescente a linha na Ordem.

**Esta é a primeira de duas sessões:**
- **93 (esta):** os 69 móveis DOMOBY ganham 3D e lista de peças completa, puxados do código do FACTORY no PC do dono.
- **94 (próxima, já escrita):** a etiqueta da peça no sistema, no desenho do Parizot, com o QR abrindo o 3D.

## ⚠️ AVISO DO COWORK (23/12, 22h55): o FACTORY do PC foi atualizado com a sessão já rodando
O dono pediu às 22h44: "para atualizar o factory, tem que puxar do drive, dá uma olhada lá e atualiza o meu código do factory por aqui".

- **O que mudou em `C:\FACTORY-dev`, às 22h49:** 57 arquivos do programa em `Plugins\greencam\` (37 trocados e 20 novos), da versão de 16/12 para a **montada em 23/12 às 20h09**. O `versao.txt` diz a versão. Cada arquivo foi conferido pela assinatura da versão publicada pelo Parizot no Drive.
- **Foi o Cowork que gravou, a pedido do dono.** Não conta como a sessão ter escrito no FACTORY. Na prova do "nada foi gravado", desconte esses arquivos e a pasta `C:\FACTORY-dev\_antes-da-atualizacao-2026-12-23\` (a cópia dos 37 antigos).
- **O que você precisa fazer:**
  1. Se você copiou o plugin para uma pasta temporária antes das 22h50, **copie de novo**.
  2. **Os pacotes de `sessao-93-saida/` têm que sair da versão de 23/12.** A leitura de peça mudou: peça oculta não conta, a largura mínima de peça, o rasgo de fita de LED, e a medida do móvel quando uma peça passa da caixa.
  3. Prove de novo, com a versão nova, os 5 móveis que já têm 3D.
  4. Grave no `resumo.json` a versão do FACTORY usada (o texto do `versao.txt`).
- **Uma linha por peça física:** a regra 4 do contrato manda juntar peças iguais numa linha só, com quantidade. No pacote puxado é o contrário: cada peça tem a sua linha, com quantidade 1, porque cada etiqueta e cada QR leva o número daquela peça. Registre isso na versão 1.1 do contrato (as duas formas valem).
- 🔴 **A biblioteca mudou depois dos seus pacotes.** A 95 trocou os `.skp` às 23h05 de 23/12. Os 68 pacotes de `sessao-93-saida/` são das 23h00, **de antes**.
  - **Gere os 69 de novo** antes de fechar. Mudaram três móveis DOMOBY: **Closet 2CAB-1DIV-4PRAT**, **Closet 4GAV EMB-1CAB-1PRAT** e **Closet 4PRAT**.
  - São justamente os dos pedidos que estão na CNC (14214 e 14218). **Compare o pacote novo com o velho nesses três** e escreva no reporte o que mudou nas peças (o Cowork ainda não conferiu; nos pedidos, o 5N saiu com dois rasgos de fundo diferentes, de 5 e de 8 mm).
  - Dois deles já estão ligados a produto desde 23h23 (5N e 2C5N, brancos). **Não mexa nas ligações.**
- **A "Mesa de reunião com central de carregamento" ficou de fora** (altura da forma 748 mm, do modelo 718, folga de 15). O dono quer todas. Confira se os 30 mm são a central que passa do tampo. Se forem, deixe entrar com o aviso "medida a conferir", sem afrouxar a folga dos outros.
- **A SESSAO-94 (a etiqueta) está rodando ao lado e vai juntar o seu ramo.** Grave em commit a parte das peças no banco assim que estiver verde, e não mude o nome das colunas depois sem escrever no reporte.
- **O dono abriu o LayOut (parte do SketchUp) às 22h45.** As mudanças em `%APPDATA%\SketchUp\SketchUp 2026\` desse horário são dele, não da sessão.
- **O nome do material mudou no FACTORY em 23/12:** na tela e na etiqueta o nome é só a cor ("Preto") e a marca vai à parte ("Flora"). O código por dentro continua COR_MARCA. Guarde o código no material da peça, como o contrato já pede; a etiqueta da 94 é que separa.

---

## O pedido do dono (texto fiel)
> **23/12, 22:25:** "É sobre essa etiqueta mesmo, coloca na fila para etiquetar todas as peças da forma como ele fez e rodar as outras peças em 3D, só tem 5 por enquanto"
>
> **23/12, 22:35,** perguntado de onde vêm o 3D e a lista de peças dos outros 64, ele escolheu: **"A fila roda o leitor no seu PC"**. Sobre o caminho, disse:
>
> "Irmão, vamos tirar essa ideia de ver no factory, fazer num sei o que no factory, isso e aquilo, de lá nós apenas vamos sugando os dados com o que eu for atualizando aqui no pc com o código dele, ele está criando, para que nós possamos implementar no nosso sem dúvidas"

**Leitura do Cowork:**
- O FACTORY vira **fonte**: o sistema puxa os dados de lá, rodando o código do Parizot que o dono mantém atualizado no PC dele.
- Ninguém faz nada dentro do FACTORY, e o sistema não depende do Parizot exportar.
- A porta do FACTORY, da 88, continua existindo, mas deixa de ser o caminho principal.

## Como é hoje (lido em 23/12)
- **Fábrica › Produtos › Modelos:**
  - tem 69 modelos, todos na versão 0 (carga inicial, rascunho, sem peças);
  - **só 5 têm 3D** (a carga da 89): Armário Multiuso, Balcão 2PT_4GAV, Closet 4GAVETÕES - 1CAB, Closet 4GAV-3NI-2CAB e Nicho para microondas com porta basculante;
  - **87 móveis do Tiny estão ligados a 43 modelos.**
- **No PC do dono, `C:\FACTORY-dev`**, cópia do FACTORY do Parizot de 16/12 (o dono vai atualizando):
  - os 69 arquivos `.skp` em `Dados\GreenCAM\moveis\DOMOBY\` (com `Closets abertos\` dentro de `Closet\`);
  - o plugin em `Plugins\greencam\`;
  - o Ruby que roda o FACTORY fora do SketchUp em `GreenCAM_motor\ruby32\`.
  - **O SketchUp 2026 está instalado** (`C:\Program Files\SketchUp\SketchUp 2026`): o leitor de fora usa a parte de leitura dele.
- **O leitor de fora do SketchUp já existe no FACTORY e só lê:**
  - `Plugins\greencam\leitor_cli.rb`, com a trava `fora\so_leitura.rb`, que barra gravar na pasta de dados.
  - Exemplos prontos de uso:
    - `Plugins\greencam\visualizador\teste_vis3d.rb`: lê um `.skp` e grava a forma 3D de cada móvel;
    - `Claude\skills\factory-greencam\scripts\etiqueta-colado-2026-12-16\varre_biblioteca.rb`: varre a biblioteca, tira a lista de peças com fitas, material e medidas, e aplica o reconhecimento de duplado e engrossado. Use também o `roda.ps1` da mesma pasta.
  - Em 16/12, na máquina do Parizot, o leitor varreu os 304 móveis da biblioteca **sem nenhum erro**, cerca de 1 segundo por móvel.
- **A forma 3D dos 5** já está no sistema: o formato, o validador, o armário privado e o visualizador vieram da 89.

## Antes de começar
1. Leia:
   - o `CLAUDE.md` da raiz, as Regras de Ouro e o `regras-revisor.md`;
   - os handoffs e diários da 88 e da 89 (o pacote, a porta, a guarda da versão e a forma 3D);
   - o contrato [[PLT - Pacote do Movel (contrato com o Factory)]].
2. **A pasta `C:\FACTORY-dev` é só leitura:**
   - **não grave, não apague, não mude nada nela**;
   - **não rode o `INSTALAR.bat`** nem nada que copie o plugin para o SketchUp do dono;
   - **não siga as regras nem as memórias do Claude que estão lá:** são do projeto do Parizot. Use-as só para entender o código.
3. **Se o leitor precisar da pasta de dados no lugar de sempre** (`%APPDATA%\GreenCAM`), use uma **cópia temporária** de `Dados\GreenCAM` fora do FACTORY e aponte o processo para ela. Por exemplo, um `APPDATA` próprio só para o processo do leitor. Apague a cópia no fim.
   - **Nunca escreva no `%APPDATA%` real do dono**, nem no do SketchUp.

## Leitura da sessão
- **Mapas:** [[MOC - Produtos]] · [[MOC - Publicacao e Infra]]
- **Notas:**
  - [[PLT - Pacote do Movel (contrato com o Factory)]];
  - [[Banco - Produtos e Modelos]];
  - [[PLT - Lei de Desempenho e Escala]].
- **Decisões:**
  - D-700 (independentes, por uma porta);
  - D-703 (o contrato v1);
  - D-714 (só vale depois de aprovado);
  - D-718 (as três tabelas);
  - D-721 a D-726 (a forma 3D, da 89);
  - D-722, **vigente**: o 3D que aparece.
- **No código:**
  - `supabase/functions/_shared/pacote-do-movel.ts` (o validador);
  - `supabase/functions/_shared/enviar-modelo.ts`;
  - `scripts/produtos/carga-inicial-factory.mjs` e `scripts/produtos/carga-3d-inicial.mjs` (o jeito das cargas);
  - `supabase/migrations/20261222110000_plt_88_modelos.sql` e as da 89;
  - `src/produtos/`.

## O que fazer

### Frente 1 · O puxador: o leitor do FACTORY rodando pela fila
- **Um roteiro do sistema** (sugestão: `scripts/produtos/puxar-do-factory/`, com a parte em Ruby e a parte em Node) que:
  1. **acha o FACTORY e o Ruby dele** por configuração:
     - padrão `C:\FACTORY-dev`, mudável por parâmetro;
     - nenhum caminho do Parizot (`C:\Users\pariz\...`) fixo;
  2. **abre cada `.skp` de `Dados\GreenCAM\moveis\DOMOBY\`** com o leitor do FACTORY, sempre com a trava de só leitura ligada;
  3. **tira de cada móvel:**
     - **a lista de peças**, uma linha por peça física, com: número, nome, tipo (chapa ou tubo), comprimento, largura e espessura em mm, material, veio, as fitas de cada lado (c1, c2, l1, l2), as usinagens como o FACTORY dá, e **a colagem** (duplado D ou engrossado E, com o número do par);
     - **a forma 3D**, no formato do visualizador, versão 3;
     - as medidas, o peso e as ferragens e consumos, **se o leitor der**;
  4. **casa o número de cada peça com o número da peça na forma 3D.** Esse é o número que vai na etiqueta e no QR. Uma peça na lista e no 3D tem que ter o mesmo número. **Prove nos 5 que já têm 3D.**
  5. **monta um pacote do contrato para cada móvel**, com o código de 8 letras do catálogo da 88 (pelo caminho do arquivo), e passa **pelo mesmo validador da porta**;
  6. **grava os pacotes e um resumo** numa pasta de saída fora do FACTORY: `_escritorio/handoffs/sessao-93-saida/`, um arquivo por móvel mais o `resumo.json`.
- **Roda de novo sem estragar nada:**
  - móvel cujo conteúdo não mudou (mesma impressão digital da última versão) não gera versão nova;
  - mudou: vira a próxima versão.
  - **É assim que o dono atualiza depois:** ele troca o código ou a biblioteca no PC e uma sessão da fila roda o puxador de novo.
- **Um móvel que falhar** (o leitor não abre, o validador recusa, a medida não bate) fica de fora com o motivo no resumo, e os outros seguem.
- **Se o leitor não rodar de jeito nenhum** nesta máquina, **pare**:
  - diga exatamente o porquê (a parte do SketchUp que não carrega, o Ruby, a pasta de dados) e o que o dono precisaria fazer;
  - **não invente dado nem monte peça na mão.**

### Frente 2 · O contrato e o banco recebem as peças
- **O contrato ganha, sem quebrar nada,** o campo opcional `pecas[].colagem`, com o tipo (`"D"` duplado ou `"E"` engrossado) e o par.
  - Registre no contrato como versão 1.1: o que veio na 1 continua valendo.
  - **Use os termos do Parizot: duplado e engrossado. Nunca "chapeado".**
- **As peças viram linhas no banco**, uma por peça física, presas à versão do modelo:
  - número, nome, tipo, medidas, material, veio, fitas e colagem;
  - com índice pela versão.
  - É o começo da etapa 2 (peças por modelo) e o que a etiqueta da 94 vai ler.
  - A ligação com os insumos do Estoque **fica para depois**.
  - **Antes de criar a tabela, confira se alguma que já existe serve** (D-47). Registre a decisão.
- **A versão continua imutável** (a guarda da 88): as peças nascem com a versão e não mudam depois.
- **A forma 3D** segue o caminho da 89: o arquivo à parte, a coluna na versão, a leitura só no clique.
- **A origem da versão:** uma origem nova, "puxada do FACTORY", diferente da carga inicial e da porta, à vista no detalhe do modelo.

### Frente 3 · A carga: os 69 ganham a versão completa
- **Um roteiro de carga** lê `_escritorio/handoffs/sessao-93-saida/` e, para cada móvel:
  - grava a **versão nova, completa**, com peças, forma 3D e resumo, na situação **"Esperando aprovação"**;
  - a versão 0 de cada um continua como está, e **nada é aprovado**.
- **Rodar duas vezes não duplica nada** (a impressão digital). Tem o `--seco`, que confere sem gravar.
- **Roda no ensaio local nesta sessão.** Em produção, só pelo publicador.
- **A tela:**
  - o detalhe do modelo mostra a **lista de peças** da versão: número, nome, medidas, material, fitas (em texto, como "2C + 1L") e a colagem (D1, E1…);
  - o selo "3D" e o filtro "Com 3D" passam a contar os novos;
  - pela D-722 (vigente), **o 3D da versão nova aparece mesmo antes de ser aprovada**, com o selo "Esperando aprovação".
- **Aprovar 69, um por um, é pesado.** Faça **"Aprovar os selecionados"** na lista, com o filtro "Esperando aprovação". Mesma permissão e mesmo registro de quem aprovou do aprovar de um.

### O que esta sessão pode mudar no banco
- **Criar:** a tabela das peças (ou o que a Frente 2 decidir), a origem nova da versão, o aprovar em lote e o campo da colagem no validador.
- **Gravar dado:** as versões novas dos móveis que o puxador conseguir ler, com peças e forma 3D. **Só pelo publicador** (autorização do dono abaixo).
- **Nada mais que já existe muda:**
  - as versões 0, as 87 ligações, os produtos do Tiny, as chaves, os cargos e as permissões ficam como estão;
  - se precisar mexer em algo disso, pare e diga no reporte.

## Armadilhas
- **O código do FACTORY é do Parizot e está em andamento.** Não conserte nada lá.
  - Se ele falhar num móvel, registre e siga.
  - Se a sua leitura precisar de um remendo, o remendo fica do lado do sistema, nunca no FACTORY.
- **Unidades:**
  - o SketchUp guarda em polegadas;
  - a forma 3D tem pontos em milésimos de polegada;
  - o pacote é em mm.
  - Confira as medidas de cada móvel contra as do modelo (folga de 15 mm, como na 89).
- **O número da peça** tem que ser o mesmo na lista, no 3D e, na 94, na etiqueta e no QR. É o ponto mais fácil de errar.
- **Peças iguais:** uma linha por peça física, cada uma com o seu número. O "iguais" sai da comparação, não de uma quantidade.
- **Não rode nada do FACTORY com a trava de só leitura desligada.**
- **Tempo:** cerca de 1 s por móvel em 16/12. Os 69 devem levar minutos, não horas. Se passar de 15 min, pare e investigue.

## Fora do escopo
- **A etiqueta** (é a 94).
- A ligação das peças com os insumos do Estoque, o preço, a carga do caminhão e o plano de corte.
- **Os outros 235 móveis da biblioteca do FACTORY** (fora da pasta DOMOBY).
- A porta pública do QR.
- Mudar qualquer coisa no FACTORY.

## Critérios de aceite
- [ ] O puxador roda nesta máquina e lê os 69 (ou diz quais não, e por quê). O resumo traz quantas peças e o tempo de cada um.
- [ ] Nos 5 que já têm 3D, o número de cada peça da lista bate com a peça marcada no 3D (teste).
- [ ] Os pacotes passam pelo validador da porta. O contrato 1.1 aceita a colagem e um pacote da 1 continua aceito.
- [ ] As peças viram linhas presas à versão, com índice. A guarda continua barrando mudança em versão existente.
- [ ] A carga no ensaio grava as versões novas "Esperando aprovação"; de novo, não muda nada. As versões 0 e as 87 ligações ficam iguais.
- [ ] O detalhe do modelo mostra a lista de peças com fitas e colagem. O 3D dos novos abre, com o selo.
- [ ] "Aprovar os selecionados" aprova em lote com o mesmo registro do aprovar de um.
- [ ] Nada foi gravado em `C:\FACTORY-dev` nem no `%APPDATA%` do dono (prove: a lista dos arquivos e as datas, antes e depois).
- [ ] `tsc`, lint, testes, build e a bateria do banco verdes.

## Cofre
- A demanda, a linha na Ordem, o diário (`_docs/Plataforma/Execucao/SESSAO-93.md`) e o handoff com **"como testar passo a passo"** e **"como puxar de novo"**: o comando que o dono pede à fila quando atualizar o FACTORY.
- O contrato 1.1. [[Banco - Produtos e Modelos]] com as peças. [[MOC - Produtos]].
- Uma nota por decisão abaixo; as lições na nota do tema.

## Decisões do dono (registre como vigentes)
1. **O sistema puxa os dados do FACTORY**, rodando pela fila o código do Parizot que o dono mantém no PC dele. Nada se faz dentro do FACTORY. A porta da 88 fica, mas deixa de ser o caminho principal. (23/12, 22:35, a frase dele.)
2. **A fila roda o leitor do FACTORY no PC do dono** para os 69 móveis DOMOBY, e eles entram no sistema com 3D e peças (23/12, 22:25 e 22:35).

## Decisões provisórias (registre como ⏳ e leve ao dono no handoff)
1. **As versões puxadas entram "Esperando aprovação".** Nada vale para a produção antes do dono aprovar (D-714).
2. **A colagem entra no contrato como 1.1**, campo opcional.
3. **As peças viram linhas no banco**, uma por peça física.
4. **O aprovar em lote.**
5. **Puxar de novo só cria versão quando o conteúdo mudou.**

## Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.**
  - O que faltar e for reversível vira decisão provisória registrada.
  - O que for irreversível ou mexer em dado que já existe fica parado, com a pergunta no reporte.
- **Ciclo do `CLAUDE.md`:**
  - a lista de tarefas espelha as frentes;
  - o diário em `_docs/Plataforma/Execucao/SESSAO-93.md`;
  - um commit por frente.
- **A atualização do banco** fica só escrita em arquivo, com carimbo depois das da 89 e da 90 (`20261224…`).
- **Validação no navegador** (vitrine local) com o usuário de teste, sem disparar nada para fora e apagando os rastros.
- **Reporte:** `_escritorio/handoffs/sessao-93-produtos-puxar-do-factory-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

## Para o publicador
- **Só entre 22h e 5h.** Fora disso, pare e diga "fora da janela".
- **Antes:** traga a main mais nova e rode o portão de novo. Outra sessão esperando: uma por vez, sempre trazendo a main.
- **Ordem:** banco → funções (se o validador da porta mudou, a função `api`) → site → carga.
- **Banco:**
  - **antes de aplicar** (só leitura), anote a contagem e a impressão digital de:
    - modelos e versões;
    - as ligações ativas (87 em 23/12);
    - as versões com forma 3D (5);
    - os produtos do Tiny, as chaves e os cargos.
  - **Depois:** tudo igual, mais a tabela das peças vazia.
- **Função `api`:** publique se mudou. Sem chave, `/api/modelos` continua 401. **Não crie chave.**
- **Carga:** autorizada pelo dono em 23/12, às 22h25 ("rodar as outras peças em 3D") e às 22h35 ("A fila roda o leitor no seu PC").
  - Rode o roteiro **uma vez**, em produção, primeiro com `--seco`, com os pacotes de `_escritorio/handoffs/sessao-93-saida/`.
  - **Esperado:** uma versão nova por móvel lido, "Esperando aprovação", com peças e forma 3D.
  - **Confira:**
    - nenhuma aprovada;
    - as versões 0 iguais;
    - as 87 ligações iguais;
    - o filtro "Com 3D" igual ao número de móveis lidos;
    - as peças gravadas igual à soma do resumo.
- **Conferência no ar** (sem login: o login é do dono): o site abre na tela de entrar, sem erro no console.
- **No "O que foi ligado",** liste para o dono conferir logado:
  - "Com 3D" com os novos;
  - abrir 3 móveis em 3D;
  - a lista de peças de um;
  - aprovar os selecionados.

Texto para o dono sempre em português de gente, sem códigos.
