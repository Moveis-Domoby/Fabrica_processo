---
titulo: "SESSAO-90 — A dieta do pacote inicial: o site abre mais leve e o portão volta a ter folga"
tipo: demanda
status: entregue no ramo
data: 2026-12-23
atualizado: 2026-12-23
tags: [plataforma, demanda, desempenho, pacote-inicial, area/publicacao-infra, area/interface]
---

> Gravada pela fila do Escritório em 23/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-90-dieta-do-pacote-inicial-prompt-claude-code.md`), copiado aqui sem reescrever. Diário: [[SESSAO-90]] · handoff: [[handoff_2026_12_23_sessao90_dieta_do_pacote_inicial]] · mapas: [[MOC - Publicacao e Infra]] · [[MOC - Interface e Navegacao]] · lei: [[PLT - Lei de Desempenho e Escala]].

# 🎯 SESSAO-90 — A dieta do pacote inicial: o site abre mais leve e o portão volta a ter folga

**Origem:** o reporte da SESSAO-89 (23/12/2026) avisou que o JS inicial da main já está no teto de 250 KB e que a próxima coisa que entrar na casca reprova no portão. Às 18:35 do mesmo dia, o dono escolheu mandar esta dieta para a fila.
**Número:** 90. Se estiver ocupado na Ordem ou na fila, use o próximo livre e diga no reporte.
**Frente:** `sessao-90-dieta-do-pacote-inicial`. Nasce da **main mais nova** (`origin/main`; em 23/12 às 16:27 era a da publicação da 89, `0c7bfd4`).

**A demanda não existe no cofre: este pedido é a demanda inteira.**
- Grave-a em `_docs/Plataforma/Demandas/SESSAO-90 - Dieta do Pacote Inicial.md`.
- Acrescente a linha na Ordem.

## O pedido do dono
> **23/12, 18:35:** entre as próximas opções, escolheu "Dieta do pacote inicial", descrita assim: "O site abre com 250 KB, bem no teto. A próxima mudança na casca reprova no portão. Sessão pequena, não depende do Factory."

**É uma sessão de bastidor.** Quem usa não pode notar diferença nenhuma, a não ser o site abrindo mais rápido.

## Como é hoje (medido pelo Cowork em 23/12 na main `0c7bfd4`)
**Medida em montagem limpa** (com as duas variáveis públicas preenchidas, senão o cliente da Supabase some do pacote, ver a lição A-372):
- **Pelo método do portão** (entrada + o que ela importa direto, gzip padrão): **242,4 KB em 17 arquivos.**
- **Pelo método do `index.html`** (o script e os `modulepreload`, gzip 9): **250,8 KB.**
- **Dois métodos, dois números.** O A-372 já tropeçou nisso.

**Os dois maiores arquivos do inicial:**
- **O pedaço de entrada:** 556 KB bruto, 172 KB compactado.
- **O pedaço da Supabase:** 204 KB bruto, 52 KB compactado.

**Composição do pedaço de entrada** (bruto, pelo mapa de fonte):
- **react-dom:** 171 KB. Não sai.
- **Código nosso:** ~208 KB.
- **Bibliotecas de interface:** ~90 KB.

**O que está na casca sem precisar estar na primeira tela** (bruto, palpites a confirmar):
- **A lista de seleção e o que ela arrasta:** ~48 KB.
  - A lista de seleção (Radix Select: 16 KB) e o posicionamento flutuante (floating-ui core, dom, utils e react-dom: ~21 KB);
  - mais o popper, a coleção e outros pedaços da Radix.
  - Hoje vêm pelo barril `@/componentes/ui`. Ele também puxa Tabela, Abas, Paginação, EscolhaUnica, Interruptor e CaixaDeMarcar para a casca.
- **A janela de tarefa e a bolha de execução** (`afazeres/ModalTarefa` e `BolhaExecucao`): 12 KB.
- **A bolha de sugestões** (`tech/BolhaSugestao`): 5 KB.
- **O painel do sino** (`SinoNotificacoes`): 6,5 KB. O botão e o número precisam estar na casca; a lista, não.
- **As telas de quem não está logado** (`Entrar`, `RecuperarSenha`, a sugestão de e-mail e o teclado do PIN): ~10 KB.
- **O chat:**
  - as frases do sistema (3,6 KB), o reprodutor de mídia (2,4 KB) e a prévia (1,6 KB) estão na casca;
  - o provedor, os canais e a contagem de não lidas precisam continuar.
- **`kanban/api.ts` inteiro (8 KB)**, para usar só a busca dos setores no menu.
- **Pedaços de outras áreas:** o `ModalConfirmacao` do Comercial e o `intervalo` dos Dashboards.

**No pedaço da Supabase, o que a abertura não usa:**
- o armário de arquivos (storage-js, 21 KB, mais iceberg-js, 5 KB);
- o administrador do login (7 KB);
- o webauthn (7,6 KB).
- Hoje o `createClient` traz tudo.

## Antes de começar
1. Leia:
   - o `CLAUDE.md` da raiz e as Regras de Ouro;
   - o `regras-revisor.md`;
   - a [[PLT - Lei de Desempenho e Escala]], §9 (o teto) e os orçamentos de abertura;
   - a lição A-372.
2. **Meça você mesmo antes de mexer**, nos dois métodos e no mesmo ambiente. Os números acima são do Cowork e servem de mapa, não de prova.
3. **Monte o mapa do inicial por arquivo**, a partir do mapa de fonte, e guarde no diário: o "antes".

## Leitura da sessão
- **Mapas:** [[MOC - Publicacao e Infra]] · [[MOC - Interface e Navegacao]] · [[MOC - Meu Painel Chat e Automacoes]]
- **Notas:** [[PLT - Lei de Desempenho e Escala]] · [[Design - Fundamentos Tokens e Componentes Base]]
- **Lições:** A-372 (medir no mesmo ambiente), E-471 (motor fora do React)
- **No código:**
  - `vite.config.ts`, o plugin `teto-do-pacote-inicial`;
  - `src/main.tsx`, `src/App.tsx` e `src/componentes/Layout.tsx`;
  - `src/componentes/ui/index.ts` (o barril);
  - `src/navegacao/pedacos.ts` (o pré-carregamento que já existe);
  - `src/lib/supabase.ts`;
  - os arquivos da lista acima.

## O que fazer

### Frente 1 · Um método só de medir, o do navegador
- **O portão passa a medir o que o navegador baixa ao abrir:**
  - o script de entrada e os `modulepreload` do `index.html` montado;
  - com o mesmo gzip em todo lugar.
- O número aparece na montagem como hoje. **O teto continua 250 KB.**
- **Aviso amarelo acima de 225 KB:** a montagem passa, mas escreve o aviso.
- Um roteiro (sugestão: `npm run medir:inicial`) imprime o total e a lista por arquivo, e com mapa de fonte o peso por pasta e por pacote.
  - É o "antes e depois" de toda sessão daqui para a frente.
  - Registre no `CLAUDE.md` da raiz, na lista do portão.

### Frente 2 · A casca leva só o que aparece na primeira tela
- **Regra:** fica na casca o que aparece na primeira tela ou precisa rodar desde a abertura:
  - a sessão, o menu, a barra de cima;
  - o botão do sino com o número;
  - o websocket pessoal, a contagem do chat;
  - os avisos urgentes, a faixa do espião;
  - a troca de versão.
- **O resto vira pedaço próprio, carregado no clique ou quando for preciso:**
  - o painel do sino;
  - a janela de tarefa;
  - a bolha de execução: só quando há tarefa em execução, e o "existe?" continua vindo da leitura que já existe;
  - a bolha de sugestões;
  - as telas de quem não está logado;
  - as frases do sistema, o reprodutor e a prévia do chat;
  - o que mais o mapa do "antes" mostrar.
- **O barril `@/componentes/ui`:**
  - a casca e o que ela importa passam a importar cada componente do seu arquivo;
  - descubra **por que o barril não está sendo podado** (efeito colateral declarado? `sideEffects` no `package.json`? algum módulo com código no topo?) e conserte a causa, não só o sintoma;
  - **as 320 importações do barril nas telas não precisam mudar** se a poda voltar a funcionar.
- **A busca dos setores do menu** sai de `kanban/api.ts` para um arquivo pequeno. As telas do kanban continuam importando de onde importam.
- **Nada pode piscar:**
  - o que aparece na primeira tela continua aparecendo na primeira pintura, sem pulo de layout (CLS ≤ 0,1);
  - o pedaço que abre no clique é pré-carregado quando o navegador está parado (o `preCarregar` que já existe), para o clique não esperar.
- **Nenhuma requisição de dados a mais na abertura.** O orçamento é 1 requisição mais o websocket.

### Frente 3 · A Supabase sem o que a abertura não usa (só se for seguro)
- **Investigue** se dá para abrir o site sem o armário de arquivos, o administrador do login e o webauthn. Por exemplo, montando o cliente das partes, com o armário carregado na primeira vez que alguém usar `supabase.storage`.
- **Condições para fazer:**
  - o login, a renovação da sessão, o tempo real, o espião e todas as chamadas de banco continuam iguais;
  - toda tela que usa o armário funciona: chat (mídia e figurinhas), Tech, Produtos e o 3D, gravações e o que mais o `grep` achar;
  - a versão da biblioteca não muda.
- **Se o ganho for menor que 8 KB compactado ou o risco for alto, não faça:** registre no diário o que achou, com os números, e siga.

### Meta
- **JS inicial ≤ 215 KB compactado** pelo método novo, contra 250,8 KB hoje.
- **Se não chegar:** diga quanto faltou e o que mais sairia, com o peso de cada coisa.

## Armadilhas
- **Não troque biblioteca nem versão de biblioteca.** É dieta, não reforma.
- **Pedaço no clique sem pré-carga vira espera:** use o pré-carregamento parado.
- **`React.lazy` em algo que aparece na primeira pintura** causa pulo de layout: deixe o botão na casca e leve só o painel.
- **O espião:** a faixa e o filtro continuam desde a abertura. A bateria do espião prova.
- **A troca de versão:** os nomes dos pedaços mudam nesta sessão. Confirme que quem estiver com o site aberto durante a publicação recebe o aviso de versão nova e não fica com pedaço quebrado (a SESSAO-48 explica).
- **Medir com a montagem sem as variáveis públicas dá um número falso** (A-372).

## Fora do escopo
- Mudar tela, texto, regra ou comportamento de qualquer área.
- Os pedaços grandes que não estão no inicial (o aviso de "maior que 500 KB" da montagem).
- Trocar React, Radix, TanStack Query, tailwind-merge ou a Supabase.
- Mexer no banco ou nas funções do servidor.

## Critérios de aceite
- [ ] O portão mede pelo `index.html`, com gzip único, e avisa acima de 225 KB. O roteiro de medida existe e está no `CLAUDE.md`.
- [ ] O "antes" e o "depois" por arquivo, pasta e pacote estão no diário, no mesmo ambiente.
- [ ] **JS inicial ≤ 215 KB** pelo método novo (ou o motivo e o que falta).
- [ ] Nada mudou para quem usa:
  - abrir logado e deslogado;
  - menu, sino com número e painel;
  - chat (não lidas, abrir conversa, mídia, figurinha);
  - tarefa em execução com a bolha;
  - sugestões, busca geral e avisos urgentes;
  - faixa do espião, troca de senha e o card esquecido;
  - o 3D da 89 e a lista de modelos.
  - Prints no computador, no celular 390 e no tablet 768.
- [ ] O primeiro clique em cada pedaço novo não espera (pré-carga parada, medida).
- [ ] A abertura continua com 1 requisição de dados mais o websocket (medido). O CLS da primeira tela é ≤ 0,1.
- [ ] Se a Frente 3 foi feita: o armário funciona em todas as telas que usam e o login renova sozinho. Se não foi: os números no diário.
- [ ] `tsc`, lint, testes, build e a bateria do banco verdes.

## Cofre
- A demanda, a linha na Ordem, o diário (`_docs/Plataforma/Execucao/SESSAO-90.md`) e o handoff com **"como testar passo a passo"**.
- [[PLT - Lei de Desempenho e Escala]] §9: o método único de medir e o aviso de 225 KB.
- A lição nova na nota do tema (Desempenho), com o porquê do barril não estar sendo podado.
- **Decisão do dono a registrar:** em 23/12, às 18:35, ele confirmou a provisória **D-722**: quando a aprovada não tem 3D e um rascunho tem, mostra o 3D do rascunho com o selo.
  - Mude a D-722 para vigente, com a data e a frase dele: "Mostra, com o selo".
  - As outras provisórias da 89 (D-721, D-723 a D-726) continuam provisórias.

## Decisões provisórias (registre como ⏳ e leve ao dono no handoff)
1. **O aviso amarelo em 225 KB**, com o teto em 250.
2. **Um método só de medir:** o do `index.html`.
3. **A regra do que fica na casca:** o que aparece na primeira tela ou roda desde a abertura.

## Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.**
  - O que faltar e for reversível vira decisão provisória registrada.
  - O que for irreversível fica parado, com a pergunta no reporte.
- **Ciclo do `CLAUDE.md`:**
  - a lista de tarefas espelha as frentes;
  - o diário em `_docs/Plataforma/Execucao/SESSAO-90.md`;
  - um commit por frente.
- **Validação no navegador** (vitrine local) com o usuário de teste, sem disparar nada para fora e apagando os rastros.
- **Reporte:** `_escritorio/handoffs/sessao-90-dieta-do-pacote-inicial-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

## Para o publicador
- **Só entre 22h e 5h.** Fora disso, pare e diga "fora da janela".
- **Antes:** traga a main mais nova para a frente e rode o portão de novo. Se houver outra sessão esperando publicação, uma por vez, sempre trazendo a main.
- **Só site.** Não há banco nem função nesta sessão.
  - Se aparecer atualização do banco ou função no ramo, pare e diga.
- **Conferência no ar** (sem login: o login é do dono):
  - o número do JS inicial do site publicado, pelo método novo;
  - o site abre deslogado, na tela de entrar, sem erro no console.
- **O que fica para o dono conferir logado** vai no "O que foi ligado": o chat com mídia, o sino, a bolha de tarefa e o 3D de um modelo.

Texto para o dono sempre em português de gente, sem códigos.
