---
titulo: "Memória de aprendizado — Front Telas e React (parte 2 de 2)"
tipo: memoria-tema
tema: front-react
atualizado: 2026-11-18
tags: [memoria, aprendizado, tema/front-react]
---

# 🧠 Memoria - Front Telas e React 2

> Lições deste tema, movidas de [[PLT - Memoria de Aprendizado]] em 18/11/2026 sem reescrever. Entrada nova entra **aqui**, na seção do tipo dela, com o id no título (`### E-NNN`); o próximo número livre está no índice.

## 🟢 Acertos que viraram padrão (A-NN)

### A-106

- [2026-10-22] **A-106** (Claude Code, SESSAO-39) · **"Ajustar ao maior texto" (o dois cliques do Excel) sem medir fonte:** a coluna da grade vira `max-content` por um instante — dentro de `flushSync` (o React pinta na hora, no próprio clique) —, lê-se a largura que o navegador deu (`getBoundingClientRect`) e ela vira a largura fixa da coluna. Funciona com truncamento (`truncate`/`min-w-0` só mexem no mínimo, não no máximo) e com grade de várias linhas (o mês: a trilha mede todas as células da coluna). Sem efeito (`useLayoutEffect`) — a regra `set-state-in-effect` do lint não reclama. A largura de cada coluna mora numa variável CSS (`grid-cols-(--colunas)` sob a mesma consulta de container da grade) — assim o celular, que empilha os dias, não herda as larguras.

### A-117

- [2026-10-27] **A-117** (Claude Code, SESSAO-41) · **Conferir layout de tela logada sem login:** uma vitrine TEMPORÁRIA (um `.html` de entrada + um `.tsx` com dados de mentira e os provedores da casa, servido pelo Vite) — medir pelo JS (altura da página × janela, rolagem da lista) e foto; apagar antes do commit.

### A-193

- [2026-11-06] **A-193** (Claude Code, ajuste dos cabeçalhos) · **Mudança visual em TODAS as telas = um componente + frentes paralelas por grupo de arquivos.** O `CabecalhoDaTela` nasceu primeiro (eu), depois 3 subagentes (Início/Config/Admin · Fábrica/Rotas/Pedidos · Painéis/Comercial), cada um dono só dos seus arquivos, sem commit, com o mesmo brief de regras — ~40 telas em ~7 min, `tsc`/lint/testes verdes na primeira junção. O que fez funcionar: a lista de arquivos de cada frente explícita, "arquivos meus" proibidos, e auditoria final por rota (toda tela da casca com o cabeçalho → todo voltar no lugar).

### A-195

- [2026-11-06] **A-195** (Claude Code, ajuste dos cabeçalhos) · **Ver a tela de login sem deslogar o dono:** abrir o servidor local por `http://127.0.0.1:5173/entrar` (em vez de `localhost`) numa aba nova do navegador do app — origem diferente = armazenamento diferente = sem sessão; a do dono fica intacta. Fechar a aba no fim. E: falha no ensaio do banco que não tem a ver com a mudança → rodar o ensaio de novo SEM o arquivo novo (mover para fora da pasta e voltar) antes de culpar ou de esconder — as 2 falhas de 06/11 já existiam.

### A-227

- [2026-11-12] **A-227** (Claude Code, SESSAO-50 · bloco A) · **Medir layout sem o navegador do app (ele recusa `file://`):** montar a vitrine num HTML só, abrir no Edge sem janela uma MOLDURA com iframes nas larguras exatas (375, 768, 1440) e cada iframe manda as medidas por `postMessage` (rolagem lateral, a faixa dentro do card, linhas, se cortou); o `--dump-dom` devolve as medidas e o `--screenshot` a foto de tudo de uma vez.

### A-231

- [2026-11-12] **A-231** (Claude Code, SESSAO-50 · bloco C) · **Cópias com o `node_modules` em junção dividem o estado do `tsc -b`** (`node_modules/.tmp/tsconfig.*.tsbuildinfo`): o verde de uma cópia pode ser o estado de outra. Nas cópias, `tsc -p` (confere tudo, não grava estado); na pasta principal, depois de juntar, `tsc -b --force` uma vez antes de confiar no verde.

### A-232

- [2026-11-12] **A-232** (Claude Code, SESSAO-50 · bloco C) · **Balão do Leaflet com botão no celular:** `maxWidth` menor (240) e `autoPanPaddingTopLeft` para o mapa andar até o balão sair de baixo dos controles do topo — o balão padrão (300 px) passava da borda e o título ficava embaixo do "Expandir". E o gesto que abre uma janela recolhe a tela cheia do mapa antes (senão a janela abre por baixo).

### A-233

- [2026-11-12] **A-233** (Claude Code, SESSAO-50 · bloco C) · **Botão dentro de `<label>` marca a caixa do rótulo:** no "Editar" da linha com caixa de seleção, `preventDefault` + `stopPropagation` no clique do botão.

### A-240

- [2026-11-17] **A-240** (Claude Code, SESSAO-51) · **Botão da casa com texto longo: `h-auto!`, não `h-auto`.** O `Botao` fixa a altura (`h-toque-md`) e a junção de classes (`twMerge`) não reconhece as alturas da casa — mantém as duas, e a da casa vence: o texto que quebra em duas linhas no celular vaza do botão. Com `className="h-auto! min-h-toque-md py-2 whitespace-normal"` o botão cresce junto (conferido no estilo calculado: 44 → 66 px). Só onde o texto é longo de verdade.

### E-299

- [2026-11-18] **E-299** (Claude Code, SESSAO-53) · **`shrink-0` em frase longa dentro de linha que quebra = rolagem lateral no celular.** *Correção:* tirar o `shrink-0` da frase e medir `scrollWidth` na tela inteira, não só no pedaço novo.

### A-254

- [2026-11-18] **A-254** (Claude Code, SESSAO-54) · **O título do `<Modal>` em teste:** o modal da casa repete o título numa descrição escondida para leitor de tela — procurar o título por papel (`getByRole('heading')`), não por texto.

### A-255

- [2026-11-18] **A-255** (Claude Code, SESSAO-55) · **Porta de abertura que semeia:** a porta traz os pedaços com vida própria no guardado só quando faltam, guarda com a chave e o formato de sempre e a consulta do pedaço liga só depois da porta, **com validade infinita** — quem decide renovar é a porta. Molde: `src/lib/semear.ts`.

### A-256

- [2026-11-18] **A-256** (Claude Code, SESSAO-55) · **Um retrato por tela na mesma chave:** o retrato diz para qual tela foi lido; a tela que acha o retrato de outra pede o dela (1 leitura).

### E-308

- [2026-11-18] **E-308** (Claude Code, SESSAO-55) · **Consulta semeada com validade curta relê sozinha quando a tela volta** (a porta responde do guardado; a dependente está vencida). *Correção:* validade infinita no pedaço semeado.

### E-323

- [2026-11-24] **E-323** (Claude Code, SESSAO-57) · **Conta feita "na tela" depende do que a tela tem:** reconhecer "o centro da cidade" pelos pedidos aproximados da própria lista falha quando não sobra nenhum aproximado nela (o 13840 não apareceu em "pino a conferir"). *Correção:* registrada como limite; o jeito certo é o banco dizer na leitura que já existe.

### E-325

- [2026-11-24] **E-325** (Claude Code, validação de 24/11) · **Duas portas para o mesmo cartão divergiram:** a aba Programar não mandava o ponto aproximado (a porta foi recriada numa sessão e a irmã de "Já programadas" não) — 8 pedidos no centro da cidade sem o aviso. *Correção:* toda lista que mostra o cartão traz os mesmos campos do cartão (ajuste de 24/11).

### E-389

- [2026-12-02] **E-389** (Claude Code, SESSAO-68 portão r2) · **A prévia da foto soltava o endereço local enquanto a imagem ainda estava na tela:** ao trocar a prévia pela foto enviada (e no modo estrito do React, que desmonta e monta de novo) o `URL.revokeObjectURL` rodava na hora → erro de arquivo não encontrado no console. *Correção:* soltar a prévia um pouco depois da troca (e cancelar a soltura se a mesma prévia remontar) — `src/chat/midia/envios.ts` e `TelaDeEnvio.tsx`, com teste.

### E-390

- [2026-12-02] **E-390** (Claude Code, SESSAO-68 portão r2) · **Desabilitar o grupo de opções enquanto salva tira o foco do teclado:** o `fieldset disabled` durante a gravação jogava o foco para o corpo da página e o Esc não fechava mais o painel. *Correção:* enquanto salva, a opção fica "ocupada" (ignora o clique, `aria-busy`), não desabilitada; desabilitar só por falta de permissão.

### A-296

- [2026-12-02] **A-296** (Claude Code, SESSAO-68 portão r2) · **Roteiro do navegador em fases na vitrine + contador de idas:** a vitrine expõe `window.roteiro68.fase(n)` e o falso do banco conta cada chamada (`window.__idas`); o mesmo roteiro roda em 375/768/1280 e prova "1 requisição por tela". Vitrine das chamadas por **montagem de produção** (`vite build` + `preview`) para o console sair sem os avisos do modo de desenvolvimento.

### E-392

- [2026-12-03] **E-392** (Claude Code, SESSAO-69) · **A tela dizia "gravando" antes de o som entrar — e o carregamento preguiçoso escondia o painel com o gravador já ligado:** (1) o gravador marcava "gravando" logo depois do `getUserMedia`, mas microfone que acorda devagar (fone Bluetooth trocando de modo, microfone do Windows ligando) entrega ~1 s de silêncio digital — a pessoa falava e o começo saía mudo; no celular o ponto vermelho aparecia antes até do microfone. (2) O painel vinha por `React.lazy`: na 1ª aparição o React segura o `Suspense` por ~300 ms, e o gravador já estava gravando sem a tela mostrar. (3) O evento `start` do `MediaRecorder` chega um instante DEPOIS de a captura começar. *Correção:* estado `preparando` ("Preparando o microfone…") até a trilha estar viva/sem mudo e a entrada dar o 1º sinal (até 2,5 s, [[D-509 - O microfone tem ate 2,5 s para acordar antes de gravar|D-509]]); o "gravando" logo no `start()`; o painel vem do módulo já carregado (sem `lazy`); terminar **pausa na hora** e depois para. Prova: [[Memoria - Testes e Validacao ao Vivo#A-298|A-298]].

### E-397

- [2026-12-03] **E-397** (Claude Code, SESSAO-71) · **O aviso de canto ficava preso porque o relógio era o da biblioteca, que pausa o CONJUNTO:** o "Você saiu do grupo" não sumia na tela do dono. A biblioteca dos avisos pausa todos os avisos quando o mouse passa pela área deles, quando ela ganha foco ou quando a janela perde o foco, e só retoma com o evento contrário — se o evento não vem (mouse parado ali, foco preso), o aviso fica. Não deu para reproduzir o caso exato do dono. *Correção:* o relógio passou a ser **nosso, por aviso** (5 s; pausa só com o mouse em cima DELE ou o foco dentro dele; retoma de onde parou; a biblioteca recebe duração infinita e só desenha e anuncia), com teste de relógio falso e medição no navegador (sumiu em 5,0 s; 8 s com o mouse em cima e ainda lá; ao sair, sumiu no tempo que faltava) — [[D-521 - Todo aviso de canto some em 5 segundos|D-521]].

### E-399

- [2026-12-04] **E-399** (Claude Code, SESSAO-72) · **Dois painéis "clique fora fecha" montados ao mesmo tempo (um escondido por CSS) se fecham um ao outro — e o menu que fecha no clique fora desmonta a janela aberta a partir dele:** a barra de reações estava duas vezes na tela (a do computador e a do celular, uma com `hidden`); o clique num emoji da visível era "fora" para a escondida, que fechava as duas. E no menu "Mais" da chamada, o "Gravar" abria a janela "Gravar esta chamada?" num portal: tocar em "Começar" era "fora" do menu → o menu fechava → o botão (dono da janela) desmontava → a gravação nunca começava (pego no navegador, nenhum teste de componente via). *Correção:* um painel só, posicionado para os dois tamanhos; o menu ignora o clique enquanto houver janela aberta (`[role="dialog"][data-state="open"]`) e só tira o botão de lá depois que a gravação começou de fato.

### A-303

- [2026-12-04] **A-303** (Claude Code, SESSAO-72) · **O gravador do Chrome não respeita a qualidade pedida no MP4 — medir o arquivo, não confiar na opção:** com `audioBitsPerSecond: 48000`, o MP4 (Opus) sai a 96 kbit/s fixos (o próprio gravador devolve `audioBitsPerSecond = 96000`); o WebM respeita (48 → 49 kbit/s, 32 → 33). O AAC no MP4 nem grava (0 bytes). O WebM do navegador sai SEM a duração no cabeçalho (o ffprobe mostra "Duration: N/A"); `ffmpeg -c copy -movflags +faststart` troca para MP4 com a duração e o mesmo tamanho. E o canal: `MediaStreamAudioDestinationNode` nasce com 2 canais iguais — `channelCount = 1` + `channelCountMode = 'explicit'` dá mono de verdade (conferido no arquivo). Modelo: toda decisão de formato de mídia sai de uma gravação real decodificada (ffmpeg pelo `imageio-ffmpeg`, sem instalar nada no sistema).

### E-401

- [2026-12-06] **E-401** (Claude Code, SESSAO-72, revisão r1) · **Um `lazy()` dentro de outro derruba a tela inteira — e o portão dizia verde porque ninguém clicou no "+":** para o pacote não crescer ([[Memoria - Desempenho e Tempo Real#A-302|A-302]]), o seletor de emojis passou a vir pela porta do balão, que exportava um componente já preguiçoso; a chamada o embrulhou em outro `lazy` → "Lazy element type must resolve to a class or function", página branca no meio da chamada. A mudança foi feita DEPOIS da última passada no navegador naquele botão. *Correção:* a porta exporta só o CARREGADOR (`() => import(...)`) e quem usa faz o único `lazy`; teste que abre o "+" de verdade, busca, escolhe e confere o envio. Regra: todo ajuste de peso (trocar de onde um pedaço vem) pede abrir aquele pedaço na montagem de produção.

### E-402

- [2026-12-06] **E-402** (Claude Code, SESSAO-72, revisão r1) · **`toque-seguro` + `absolute` no MESMO elemento: o botão some do lugar:** a classe da área de toque é `position: relative` e sai depois no CSS final, então vence o `absolute` — o "fixar" do quadro ficava fora da caixa (cortado) e o "Voltar para a chamada" caía sobre a faixa. *Correção:* a posição absoluta mora num elemento de fora. Conferir botão que só aparece ao passar o mouse com `elementFromPoint` no centro dele, não só com "existe na tela".

### E-403

- [2026-12-06] **E-403** (Claude Code, SESSAO-72, revisão r1) · **Segurar-para-falar feito com "inverter" deixa o microfone aberto:** segurar/soltar chamavam o mesmo alternar; o administrador silenciava no meio e o soltar LIGAVA; minimizar com a tecla apertada tirava o ouvinte e ninguém desligava. E estado de "enquanto dura" (a visão grande, os rabiscos liberados) que só era escondido, não zerado, voltava na apresentação seguinte. *Correção:* valor explícito (segurar = ligar, soltar = desligar), pedidos em fila (o último vence, mesmo num toque rápido), desligar também ao desmontar, nunca religar numa sala em espera ou encerrada; e zerar o estado no FATO do fim (a faixa saiu da sala), não no botão. Regra: gesto que abre microfone ou câmera se testa pelo pior fim (silenciado, minimizado, solto antes da hora). ↪️ **Completado na revisão r2 (06/12):** com o microfone LIGADO o atalho "não fazia nada" — nem barrava a tecla, e o navegador apertava o botão com o foco: ao entrar é o "Sair" (a pessoa saía da chamada ao segurar Espaço), depois de um clique é o botão clicado (a apresentação parava). *Correção:* fora de campo de texto, janela, seletor e chat, o Espaço só aperta o botão de quem chegou pelo Tab; em todo o resto é barrado, inclusive nas REPETIÇÕES da tecla segurada, até soltar, e também enquanto a chamada conecta. Regra: tecla que vira atalho tem de ser barrada nos DOIS estados, o que age e o que não age; e o teste usa a tecla com repetição e o foco onde a tela o põe ao abrir.

### E-404

- [2026-12-08] **E-404** (Claude Code, SESSAO-73) · **`toque-seguro` no mesmo elemento que `absolute` perde a posição:** a classe do alvo de toque põe `position: relative`, e as setas do visualizador foram parar no canto, empurrando o conteúdo. Nenhum teste pega; só a foto. *Correção:* o `absolute` fica num elemento em volta (como o visualizador do chat já fazia).

### E-405

- [2026-12-08] **E-405** (Claude Code, SESSAO-73) · **Janela do Radix aberta sem `Dialog.Trigger` não devolve o foco:** ao fechar, o foco ia para o corpo da página. Devolver no desmonte (`useFocoDeVolta`) também falha: a trava de foco ainda está ligada e puxa de volta. *Correção:* guardar quem tinha o foco ao montar e devolver no `onCloseAutoFocus`.

### E-406

- [2026-12-08] **E-406** (Claude Code, SESSAO-73) · **`scrollIntoView` rola todos os pais:** a conversa do card ia para a última mensagem ao abrir e, no celular (uma rolagem só), levava a janela inteira — o topo do card nunca aparecia. Já era assim; a capa no topo mostrou. *Correção:* ao abrir, rolar só a lista da conversa (`scrollTop` dela).

### E-409

- [2026-12-08] **E-409** (Claude Code, SESSAO-73 revisão r1) · **Reaproveitar o gesto trouxe os defeitos dele:** o zoom do chat deixava a foto fora do lugar ao voltar a 100% pelo botão e lia o fim da pinça como "deslizar" (comparava o último dedo com o começo do outro). Testei zoom e deslizar em separado, nunca a volta. *Correção:* tamanho e lugar num estado só, com um caminho único; gesto de dois dedos marcado até todos saírem. Testar gesto = **ida e volta**, soltando um dedo de cada vez — e rodar o teste novo contra o código antigo: o primeiro teste da pinça passava com o defeito lá. ↪️ **Revisão r2:** a ida e volta tem de ser pelo MESMO caminho: a roda (× 1,15 e ÷ 1,15) volta a 1,0000000000000002 e o "≤ 1" não pegava. Comparar tamanho com a conta que a tela mostra, nunca com o número exato.
### A-313

- [2026-12-09] **A-313** (Claude Code, SESSAO-73b) · **Destaque de "clicar abre" num padrão só, e o véu que começa transparente de verdade:** a prévia recebe `destaque` e o botão em volta leva um grupo **com nome** (`group/previa`): `group-hover/previa:` (no Tailwind 4 já vem dentro de `@media (hover: hover)` — no toque nada fica preso), `group-focus-visible/previa:` para o teclado e `motion-safe:` no crescimento. O véu em repouso é `bg-transparent`, **não** `bg-cor/0`: o Tailwind 4 escreve a transparência por `color-mix` e põe antes uma reserva sem transparência — em navegador antigo o "0 %" vira cor cheia por cima da foto. Conferir no CSS montado (`dist/assets/*.css`), não só na classe.
### E-408

- [2026-12-09] **E-408** (Claude Code, SESSAO-77) · **A tela só ouvia o aviso ao vivo em duas situações da lista** ("disparando" e "em andamento"), mas o "Enviar" de um cliente não tira a lista do rascunho: a resposta dele não apareceria sozinha. *Correção:* ouvir sempre que ainda pode mudar (tudo, menos encerrada). Ao ligar um dado novo ao aviso que já existe, conferir em que estados a tela o ouve.

### A-329

- [2026-12-14] **A-329** (Claude Code, SESSAO-82, fila) · **A `Selecao` (Radix) não aceita opção com valor vazio.** "Todos", "Nenhum" e "O dia inteiro" com `valor: ''` deixam o seletor mudo (o Radix reserva o vazio para "sem escolha" e mostra o "Selecione…"). **Padrão:** um valor sentinela (`'todos'`, `'nenhum'`, `'dia'`) e a troca na borda: `valor={x || 'todos'}` e `aoMudar={(v) => setX(v === 'todos' ? '' : v)}`.

### A-331

- [2026-12-17] **A-331** (Claude Code, SESSAO-84, fila) · **Conta de dia que a tela mostra e o servidor envia: um arquivo puro em `supabase/functions/_shared/`, com o relógio por parâmetro.** A variável "Data" (D+n contado do dia do envio, no fuso de Natal) mora em `data-envio-puro.ts`: a prévia, o envio do disparo, o da véspera e o `npm test` usam a mesma função, e o teste fixa a hora (23h59/00h01, 21h30 com o UTC já virado, 29/02). O `hojeNaFabrica` da tela passou a ser só um repasse dele. Na tela, a hora é lida UMA vez ao abrir (`useState(() => Date.now())`) — no modal que fica montado fechado, num componente de dentro que só monta aberto. **Regra:** toda data que sai para fora (mensagem, aviso) e aparece numa prévia = uma função pura comum com `agora` por parâmetro, nunca `Date.now()` escondido lá dentro.

### E-440

- [2026-12-17] **E-440** (Claude Code, SESSAO-82d, fila) · **O `capitalize` da tela pôs maiúscula em tudo o que veio depois do dia da semana:** "Sex. 18/12 · O Dia (Caminhão A Definir)", "Na Rota TESTE…". A classe valia para a linha inteira, pensada só para "qui., 17/12". Só apareceu com o texto novo na mesma linha (o print pegou). **Correção:** a maiúscula mora na função do dia curto (só a primeira letra) e a classe sai dessas linhas. Texto livre nunca vai dentro de `capitalize`.

### E-442

- [2026-12-17] **E-442** (Claude Code, SESSAO-72b, fila — a revisão 3 da 72) · **O relógio no topo da tela da chamada fazia o chat da chamada COMER LETRAS:** o `useCronometro` (um `setState` por segundo) morava no componente da chamada inteira, e a conversa (com a caixa de escrever) era desenhada dentro dele — assim como quem fala, as reações, as mãos e a rede. Com o processador lento, a letra que chegava no meio de um desses redesenhos entrava no campo mas não no rascunho, e o React devolvia o texto anterior ("oi da chmada"; 16 de 40 textos a 4× mais lento). **Correção:** o tempo virou uma peça pequena (`<Cronometro>`) que redesenha só o texto; o chat da chamada é `memo` com o "fechar" estável (`useCallback`), e lê o estado do chat por uma ponte ASSINÁVEL (`ponteChat.assinar`/`definir` + `useSyncExternalStore`) — mensagem nova, "digitando" e não lidas continuam chegando sozinhas. Teste: a conversa simulada conta os desenhos; o relógio, a troca de quem fala, a reação, a mão e a rede não mexem no número (sem o `memo`: 6 desenhos). **Padrão:** relógio de tela nunca no topo de um componente que contém um campo de texto; o campo vive numa árvore que só muda com o próprio dado.

### E-443

- [2026-12-17] **E-443** (Claude Code, SESSAO-72b, fila) · **Juntar duas frentes que mexem no microfone: "ainda não subiu" não é "desligado".** A 72 desligava o microfone na sala (`setMicrophoneEnabled(false)`); a 85 passou a pedir o microfone no clique e a ligá-lo sozinho quando a permissão chega ("liberou, ligou"), pelo "quero" da captura. Na junção, desligar só na sala deixaria o "quero" ligado: silenciado pelo administrador (ou o Espaço solto) com a pergunta do navegador ainda aberta → a pessoa permite → o microfone abre sozinho. **Correção:** todo desligar (o botão, o Espaço, o "silenciar" do recado, o servidor silenciando — `TrackMuted` da faixa local) também diz à captura "não quero"; ligar diz "quero" e pede. Com teste nos dois caminhos (o microfone na sala e a pergunta aberta). **Padrão:** ao juntar, liste quem pode LIGAR o aparelho sozinho e confira que cada "desligar" chega a todos eles.

### E-462

- [2026-12-18] **E-462** (Claude Code, SESSAO-86, fila) · **O cartão fixo no canto cobriu o botão da tela para onde ele mesmo leva:** a pilha de avisos urgentes (fixa, à direita, até o "Li") ficava em cima do "Programar" da Programação — e o "Remarcar" do cartão leva exatamente para lá. O teste com o mouse de verdade pegou ("outro elemento intercepta o clique"); o teste de componente, não. → **Correção:** o vão da pilha não segura o toque (`pointer-events-none` no contêiner, `auto` nos filhos), "Recolher" vira uma pílula que continua no canto, e o "Remarcar" recolhe sozinho ([[D-693 - Recolher a pilha de avisos urgentes numa pilula que continua no canto|D-693]]). Elemento fixo novo: abrir a tela de destino e clicar no que está embaixo dele.

### A-361

- [2026-12-18] **A-361** (Claude Code, SESSAO-86, fila) · **Tela que depende de atualização do banco ainda não ligada se valida na vitrine com o banco local**, não no site contra a produção (lá a porta nova não existe e o sino quebraria). A da 80 (`vitrine-s80/bancoLocal.mjs`: PGlite com TODAS as migrations, cada chamada como a pessoa da aba, os sinais ao vivo por SSE) serviu quase sem mudança: a semente cria as pessoas pelo cargo e chama as portas de verdade (até a da máquina), e `?eu=` troca quem está logado.

### E-471

- [2026-12-23] **E-471** (Claude Code, SESSAO-89, fila) · **Motor de desenho (WebGL) dentro do componente React quebra o lint e o modo estrito.** A primeira versão do visualizador guardava a vista, os dedos e as portas em `useRef` escritos durante a renderização e mexia nos objetos da cena memorizada: o lint do React (`react-hooks/refs`, `react-hooks/immutability`) recusou 10 vezes. E desenhar num `<canvas>` do JSX com `loseContext()` na saída deixaria o modo estrito (que monta, desmonta e monta de novo) com um contexto morto ("este aparelho não mostra 3D" sem motivo). **Correção:** o desenho, a vista e os gestos moram numa classe fora do React (`src/produtos/visualizador3d/controle.ts`) que CRIA a própria tela de desenho e a tira da página ao liberar; o componente só cria o controle num efeito, manda as mudanças por um segundo efeito e ouve "marcou" por `useEffectEvent`. **Padrão:** coisa imperativa e cara (WebGL, mapa, editor) = controle fora do React, uma tela de desenho nova por montagem.

### E-472

- [2026-12-23] **E-472** (Claude Code, SESSAO-83, fila) · **O bloco novo da bateria passou sozinho e caiu na bateria inteira com "Você não tem a permissão de ver o painel do vendedor":** a pessoa de teste foi criada só com o `insert` (cargo Vendedor), e na bateria inteira os blocos de antes mexem nos cargos e na conta pronta — a conta de permissões dela não refletia o cargo. **Correção:** depois do `insert`, o mesmo `update` de cargo, nível, extras e tiradas que os blocos da 82/82d fazem (o gatilho recalcula a conta). **Regra:** pessoa de teste nasce com o `insert` + o `update` que dispara o recálculo; bloco novo se prova também dentro da bateria inteira, não só com `so-bloco.mjs`.

### A-373

- [2026-12-23] **A-373** (Claude Code, SESSAO-83, fila) · **Tela que lê o banco que ainda não está no ar se valida na vitrine com o banco local**: a fila não liga a atualização no banco real, então as abas novas não abririam no site publicado. A vitrine (PGlite com TODAS as migrations, semeada com dados inventados pela MESMA porta da integração — `fn_upsert_pedido` —, os gatilhos de verdade enchendo o derivado) mostrou as telas com os números reais da regra, em computador, tablet e celular, sem tocar a produção. **Regra:** sessão com porta nova valida as telas numa vitrine (`vite.vitrineNN.config.ts`); o cliente falso da Supabase precisa de `channel`, `removeChannel` e `getChannels` quando a tela tem ao vivo.

### A-420

- [2026-12-28] **A-420** (Claude Code, SESSAO-98, fila) · **Tela que vira aba de outra tela: o endereço tem dono por lado, e o "antes e depois" sai do site publicado.** Ao juntar "Tempos por pessoa" e a lista de "Pessoas" em Tempos de produção, as duas partes usavam `?setor=` com sentidos diferentes (setor de produção × filtro das execuções, com "todos"), e a tela de tempos tinha uma leitura de abertura que dispara quando o endereço vem limpo. **O que deu certo:** (1) trocar de lado (tempos ↔ aba de fora) leva só `?aba=` e escreve até a aba padrão, para a abertura não disparar e escolher a aba sozinha; (2) a aba de fora não usa os filtros de cima nem o ao vivo do setor; (3) a aba lazy de cada lado, com a leitura dela só ao abrir (um teste conta as portas, tirando o registro da navegação); (4) os prints de "antes" no site publicado e os de "depois" no app local com o mesmo usuário e o mesmo período provam os mesmos números (o banco é um só). **Regra:** juntando telas, liste os parâmetros de endereço de cada uma antes de codar e decida quem limpa o quê na troca.
