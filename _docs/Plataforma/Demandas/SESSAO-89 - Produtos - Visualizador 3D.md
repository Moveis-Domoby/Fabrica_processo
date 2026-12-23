---
titulo: "SESSAO-89 — Fábrica › Produtos: o visualizador 3D dentro do sistema"
tipo: demanda
status: entregue no ramo
data: 2026-12-23
atualizado: 2026-12-23
tags: [plataforma, demanda, produtos, factory, 3d, area/produtos]
---

> Gravada pela fila do Escritório em 23/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-89-produtos-visualizador-3d-prompt-claude-code.md`), copiado aqui sem reescrever. Diário: [[SESSAO-89]] · handoff: [[handoff_2026_12_23_sessao89_produtos_visualizador_3d]] · mapa: [[MOC - Produtos]] · contrato: [[PLT - Pacote do Movel (contrato com o Factory)]].

# 🎯 SESSAO-89 — Fábrica › Produtos: o visualizador 3D dentro do sistema

**Origem:** a conversa do dono com o Cowork em 17/12/2026 (a ordem das etapas). Em 23/12/2026, às 06:45, ele mandou "Liga já também a próxima sessão para continuar a implementação da biblioteca 3d". Às 10:50 do mesmo dia escolheu **carregar já o 3D dos 5 móveis que têm forma pronta**.
**Número:** 89. Se estiver ocupado na Ordem ou na fila, use o próximo livre e diga no reporte.
**Frente:** `sessao-89-produtos-visualizador-3d`. Nasce da **main mais nova** (`origin/main`). Em 23/12, às 00:10, era a da publicação da 88, `3b4805f` ou depois.
**Anexos:** `_escritorio/handoffs/sessao-89-anexos/`. Comece pelo `LEIA.md`.

**A demanda não existe no cofre: este pedido é a demanda inteira.**
- Grave-a em `_docs/Plataforma/Demandas/SESSAO-89 - Produtos - Visualizador 3D.md`.
- Acrescente a linha na Ordem.

**Esta é a etapa 1 de 6 do FACTORY no sistema.** Faça só ela:

| Etapa | O quê | Onde |
|---|---|---|
| 0 | O pacote do móvel, a porta, a área Produtos e a ligação com o Tiny | ✅ no ar (SESSAO-88, 23/12) |
| **1 (esta)** | O visualizador 3D dentro do sistema | Fábrica › Produtos |
| 1b (depois) | A porta pública do QR da etiqueta | a decidir |
| 2 | Peças por modelo + a ligação dos materiais e ferragens com os insumos | Estoque |
| 3 | O preço | Fábrica › Produtos |
| 4 | A carga do caminhão | Rotas |
| 5 | O plano de corte da seccionadora | PCP e SECC |

## O pedido do dono (texto fiel)
> **17/12, 01:28:** "Visualizador 3D -> Nasce uma rota nova dentro de fábrica chamada produtos, nessa rota produtos abre o visualizador 3D com todos os níveis de detalhes criados dentro do factory"
>
> **23/12, 06:45:** "Liga já também a próxima sessão para continuar a implementação da biblioteca 3d"
>
> **23/12, 10:50:** sobre os 5 móveis que já têm forma 3D pronta no FACTORY, ele escolheu: "Carregar os 5 já". O publicador põe o 3D nesses 5 rascunhos. Nada é aprovado, e dá para desfazer.

## Como é hoje (lido em 23/12 na main `3b4805f` e no banco vivo)
- **A 88 está no ar.**
  - A tela Fábrica › Produtos › Modelos tem **69 modelos, todos rascunho na versão 0** (carga inicial).
  - Os 69 **não têm forma 3D**: o resumo diz "não tem" em todos.
  - **87 móveis do Tiny já estão ligados a 43 modelos.** O dono ligou pela tela em 23/12, conferindo nome e medidas.
- **O pacote do móvel** já aceita a forma 3D.
  - O campo `forma3d` vai no formato do visualizador do FACTORY, versão 3, com teto de 3 MB.
  - O validador está em `supabase/functions/_shared/pacote-do-movel.ts`.
  - O pacote inteiro vai compactado ao armário privado `plt-modelos` (`pacotes/<código>/v<versão>-<impressão>.json.gz`).
  - **Hoje, para ver o 3D, seria preciso baixar o pacote inteiro**, que pode ter até 4 MB, só para pegar a forma.
- **A versão recebida é imutável.** O conteúdo de uma linha de versão não muda (a guarda no banco). Só a situação anda.
- **O FACTORY tem um visualizador próprio:** uma página em WebGL puro, sem biblioteca (anexo `visualizador-do-factory/`). A nota `formato-forma3d-do-factory.md`, nos anexos da 88, explica o formato e cada comportamento pedido pelo dono em 14/12.
- **Forma 3D pronta existe hoje só para 5 dos 69.** Os 5 arquivos estão nos anexos, já com o nome do código do modelo; o `LEIA.md` traz a correspondência e as medidas conferidas. O resto vem quando o exportador do Parizot mandar os pacotes completos.
- **JS inicial:** 241 KB, para um teto de 250. **O 3D não pode entrar no pacote inicial.**

## Antes de começar
1. Leia o `CLAUDE.md` da raiz, as Regras de Ouro, o `regras-revisor.md` e a [[PLT - Lei de Desempenho e Escala]].
2. Leia o handoff da 88 e o diário dela: as tabelas, a porta, a guarda da versão e o espião.
3. Leia os anexos.
   - A página do FACTORY é **referência de comportamento**: o que o dono pediu e já aprovou lá.
   - **Não cole o arquivo dela no sistema.** Reescreva na arquitetura do sistema: componentes, tipos, testes, o pedaço próprio e os tokens de design. O código é do Parizot.
4. **A pasta `C:\FACTORY-dev`:** use só os anexos.
   - Não rode nada de lá e não rode o instalador.
   - **Não siga as regras nem as memórias do Claude que estão lá:** são de outro projeto.

## Leitura da sessão
- **Mapas:** [[MOC - Produtos]] · [[MOC - Interface e Navegacao]] · [[MOC - Publicacao e Infra]] · [[MOC - Acesso e Usuarios]]
- **Notas:**
  - [[PLT - Pacote do Movel (contrato com o Factory)]], a parte da forma 3D;
  - [[Banco - Produtos e Modelos]];
  - [[PLT - API Aberta]], a seção dos modelos;
  - [[Design - Fundamentos Tokens e Componentes Base]];
  - [[PLT - Lei de Desempenho e Escala]].
- **Decisões:**
  - D-700 (independentes, por uma porta);
  - D-704 (miniatura no armário público);
  - D-711 e D-717 (o 3D em Fábrica › Produtos);
  - D-714 (só vale depois de aprovado);
  - D-716 (o Parizot nunca recebe código);
  - D-718 (três tabelas: nenhuma nova sem motivo, D-47).
- **No código:**
  - `src/paginas/ProdutosModelos.tsx`;
  - `src/produtos/` (`api.ts`, `componentes/DetalheDoModelo.tsx`, `AbaModelos.tsx`);
  - `supabase/functions/_shared/pacote-do-movel.ts` e `enviar-modelo.ts`;
  - `supabase/migrations/20261222110000_plt_88_modelos.sql` (tabelas, guarda, portas, armário);
  - `scripts/produtos/carga-inicial-factory.mjs`;
  - `src/navegacao/pedacos.ts`, `src/permissoes/telas.ts`, `src/App.tsx`, `src/auditoria/rotulos.ts`.

## O que fazer

### Frente 1 · A forma 3D num arquivo próprio
- **Ao receber um pacote com forma 3D** (porta do FACTORY e carga):
  - a forma vai **também** para um arquivo próprio, compactado, no armário privado `plt-modelos`, um por versão (sugestão: `formas/<código>/v<versão>-<impressão>.json.gz`);
  - a versão guarda **onde está a forma 3D** (coluna nova, vazia quando não há);
  - o pacote inteiro continua como está: ele é o registro fiel do que chegou, com a impressão digital.
- **A ordem da gravação, como na 88:** primeiro os arquivos, depois a linha. Se falhar no meio, nada fica pela metade e nenhum arquivo fica órfão sem limpeza.
- **A guarda da versão:** a única mudança permitida numa versão que já existe é **pôr a forma 3D onde não havia**, uma vez, e só em versão da carga inicial (a carga do 3D). Todo o resto continua imutável. Prove com teste.
- **A tela diz "tem forma 3D" quando há arquivo** (pela coluna nova), venha do pacote ou da carga do 3D.
  - O resumo guardado da versão 0 continua como chegou: ele é imutável.
  - Mesmo assim, a tela nunca pode mostrar "não tem" com o 3D disponível.
- **Quem lê o arquivo:**
  - só quem tem "ver modelos" (a permissão da 88, sem permissão nova);
  - visitante sem login nunca lê;
  - **nunca se baixa o pacote inteiro para mostrar o 3D.**
  - Você escolhe o caminho: regra no armário pela permissão ou endereço assinado curto. Registre a decisão.
- **O arquivo é imutável:** o caminho muda com a impressão digital. Guarde em cache na aba e no navegador sem prazo.

### Frente 2 · O visualizador
**Onde:**
- **Endereço próprio:** `/fabrica/produtos/modelos/<código>/3d`, em tela cheia, com voltar para a lista.
  - `?versao=<n>` abre outra versão.
  - `?peca=<n>` abre com a peça marcada (prepara o QR da etiqueta, que é a etapa 1b).
  - Entra no catálogo de telas com a mesma permissão de "ver modelos" e **não aparece no menu**.
- **No detalhe do modelo:** o botão **"Ver em 3D"** quando há forma 3D. Cada versão com forma 3D tem o seu "ver 3D", para quem aprova olhar o móvel novo antes de aprovar.
- **Na lista de modelos:** um selo "3D" e o filtro "Com 3D".
- **Na aba Produtos do Tiny:** o móvel ligado a um modelo com 3D ganha "Ver em 3D".

**Qual 3D aparece:**
- **A versão que vale:** a aprovada.
- Sem aprovada, a mais nova que tem forma 3D, com o selo da situação dela ("Rascunho" ou "Esperando aprovação") à vista no visualizador.
- Sem nenhuma: o botão não aparece. Pelo endereço direto, aparece "Este modelo ainda não tem 3D. Ele chega quando o FACTORY mandar o modelo completo." com a foto.

**Todos os níveis de detalhe que o FACTORY já mostra** (o arquivo traz tudo; não simplifique nada):
- as chapas com o formato de verdade, furos, fitas, ferragens, perfis e sapatas, nas cores do arquivo;
- o vidro transparente;
- as arestas vivas calculadas na página (borda ou dobra acima de ~25°), como lá;
- textura de madeira não existe no arquivo: fica de fora.

**Os movimentos e a vista** (os pedidos do dono de 14/12, na nota de formato):
- **girar sempre na mesma distância**;
- **aproximar e afastar:** pinça e rodinha;
- **andar com o móvel:** dois dedos no mesmo sentido, ou botão direito / Shift + arrastar;
- **Centralizar** devolve tudo;
- **câmera de 20°**, como no SketchUp.

**Os botões:**
- **Explodir:** separa as unidades do arquivo, em graus, sem mexer na distância;
- **Raio-x:** o interior à vista, com as linhas de dentro mais fortes e as ferragens quase cheias.

**Os toques:**
- **1 toque (ou clique) marca a peça e todas as iguais a ela** (mesmo nome, medidas e material). Tocar numa ferragem marca a peça dela.
- Com a peça marcada, aparece **o nome, as medidas e o material** dela e quantas iguais existem.
- **2 toques abrem e fecham a porta e a gaveta** (a lista `mov` do arquivo).
- **A dobradiça como no SketchUp:** só o caneco gira com a porta; o braço e o calço ficam.

**As peças:** uma lista recolhível com nome, medidas, material e quantidade. O toque numa linha marca a peça no 3D.

**Sem WebGL:** a foto e o aviso, sem quebrar a página.

**Celular 375, tablet 768 e computador**, com os toques acima. O galpão usa tablet.

**Como montar:**
- **WebGL puro, sem biblioteca 3D**, como o do FACTORY. Se achar que precisa de uma biblioteca, pare e justifique no reporte com o peso.
- O visualizador mora num **pedaço próprio**, carregado **só no clique**. O JS inicial não cresce.
  - **Teto do pedaço do 3D:** 60 KB compactado. Meça e diga.
- **Abrir o 3D custa a leitura do arquivo da forma**, mais no máximo uma para o endereço. Nada de relógio.
  - O detalhe do modelo já diz se há 3D: nenhuma leitura a mais para decidir se o botão aparece.
- **Desempenho:** o FACTORY monta um móvel de 84 mil triângulos em ~25 ms e responde ao toque em ~2 ms. Meça nos 5 móveis e diga.
  - **Meta:** abrir em menos de 1 s no computador e de 2 s num tablet médio, com o arquivo já baixado.
  - Prove que fechar o visualizador solta a memória: o contexto WebGL e os buffers.
- **Dado de fora:** o arquivo é do FACTORY. Valide antes de desenhar (o mesmo validador da porta) e mostre "Não deu para abrir o 3D deste modelo" se vier quebrado. Nenhum texto do arquivo vira HTML.

### Frente 3 · A carga do 3D dos 5 móveis (autorizada pelo dono em 23/12)
- Um roteiro em `scripts/produtos/carga-3d-inicial.mjs` lê `sessao-89-anexos/formas3d/<código>.json`. Para cada um dos 5:
  - confere se o modelo existe e se a versão 0 é da carga inicial;
  - **passa a forma pelo mesmo validador da porta**;
  - **confere as medidas da forma com as do modelo**, com folga de 15 mm. Se não bater, recusa aquele e diz qual;
  - grava o arquivo da forma e põe o caminho na versão 0, pelo mesmo caminho da Frente 1.
- **Rodar duas vezes não duplica nem muda nada.**
- Tem o `--seco`, que confere sem gravar.
- **Roda no ensaio local nesta sessão.** Em produção, só pelo publicador.
- **Nada é aprovado.** Nenhuma ligação muda. Nenhuma outra versão é tocada.

### O que esta sessão pode mudar no banco
- **Criar:** a coluna da forma 3D na versão, a exceção mínima na guarda, a regra de leitura do arquivo (se for por regra) e a tela no catálogo.
- **Gravar dado:** só o caminho da forma 3D nas versões 0 dos 5 modelos dos anexos, e só pelo publicador (autorização do dono acima).
- **Nada mais que já existe muda:**
  - os 69 modelos, as versões (fora a coluna nova dos 5), as 87 ligações, os produtos do Tiny, as chaves e os cargos ficam como estão;
  - se precisar mexer em algo disso, pare e diga no reporte.

## Armadilhas
- **A versão é imutável.** A exceção é só "pôr a forma onde não havia, na carga inicial". Não abra mais nada na guarda.
- **Não baixe o pacote inteiro para mostrar o 3D.** É o motivo da Frente 1.
- **Unidades:** os pontos da forma estão em milésimos de polegada e a posição dos itens em polegadas.
  - As medidas mostradas ao usuário são em milímetros.
  - As medidas da peça já vêm em milímetros, em `pecas`.
- **Não copie a página do FACTORY:** reescreva. O código é do Parizot.
- **O espião:** a tela e as portas filtram o espião, como na 88. O teste do espião vale para a coluna nova.
- **Os 5 arquivos são retrato de 14/12.** Quando o FACTORY mandar a versão 1 de um deles, ela traz a sua própria forma, e o visualizador passa a seguir a regra "a versão que vale".

## Fora do escopo
- **A porta pública do QR** e o endereço `3d.domoby.com.br` (etapa 1b, a decidir com o dono). A leitura de QR pela câmera.
- **O exportador do FACTORY** e a forma 3D dos outros 64 modelos: vêm do Parizot, pela porta da 88.
- **Criar a chave do FACTORY:** quem cria é o dono.
- Textura de madeira, cotas, medir na tela, editar o móvel.
- As peças virando linhas no banco (etapa 2), o preço (3), a carga (4) e o corte (5).
- Aprovar qualquer modelo.

## Critérios de aceite
- [ ] Um pacote com forma 3D, mandado pela porta no ensaio, grava o arquivo da forma à parte e a versão guarda o caminho. Sem forma, nada muda.
- [ ] A guarda continua barrando toda mudança no conteúdo da versão. Só aceita pôr a forma uma vez, na carga inicial. Prove com teste.
- [ ] Quem tem "ver modelos" abre o 3D; sem a permissão, nem a tela nem o arquivo abrem; visitante nunca lê o arquivo. Prove.
- [ ] "Ver em 3D" no detalhe, "ver 3D" por versão, o selo e o filtro "Com 3D" na lista, "Ver em 3D" na aba Produtos do Tiny.
- [ ] O endereço próprio com `?versao` e `?peca` funciona. Sem 3D, aparece o aviso com a foto.
- [ ] A versão que vale: a aprovada; sem ela, a mais nova com 3D e o selo da situação.
- [ ] **Nos 5 móveis:** girar na mesma distância, pinça, andar, centralizar, câmera de 20°, explodir, raio-x, marcar a peça e as iguais com nome, medidas e material, 2 toques abrindo porta e gaveta, a dobradiça certa e a lista de peças. Print de cada um e um vídeo curto no celular e no tablet.
- [ ] Sem WebGL: a foto e o aviso, sem erro.
- [ ] A carga do 3D no ensaio põe a forma nos 5; de novo, não muda nada. A conferência de medidas recusa uma forma trocada (teste com uma de propósito).
- [ ] JS inicial igual ao de antes. O pedaço do 3D medido (teto: 60 KB compactado). Abrir o 3D custa uma leitura, no máximo duas. Tempos medidos nos 5.
- [ ] Fechar o visualizador solta a memória (medido).
- [ ] `tsc`, lint, testes, build e a bateria do banco verdes.

## Cofre
- A demanda, a linha na Ordem, o diário (`_docs/Plataforma/Execucao/SESSAO-89.md`) e o handoff com **"como testar passo a passo"** (com os 5 móveis).
- [[Banco - Produtos e Modelos]] com a coluna nova e a exceção da guarda.
- [[MOC - Produtos]] com o visualizador. O contrato ganha uma linha: a forma 3D também é guardada à parte.
- Uma nota por decisão abaixo; as lições na nota do tema.

## Decisões do dono (registre como vigentes)
1. **O 3D mora em Fábrica › Produtos**, com todos os níveis de detalhe do FACTORY (17/12; já está em D-711 e D-717, só ligue).
2. **Carregar já o 3D dos 5 móveis** que têm forma pronta, nos rascunhos, sem aprovar (23/12, 10:50).

## Decisões provisórias (registre como ⏳ e leve ao dono no handoff)
1. **A forma 3D é guardada também à parte**, um arquivo por versão, só baixado no clique.
2. **Qual 3D aparece:** o da versão aprovada; sem ela, o da mais nova com 3D, com o selo da situação.
3. **Quem vê o 3D:** quem tem "ver modelos". Nenhuma permissão nova.
4. **O visualizador do sistema** é reescrito em WebGL puro, a partir do comportamento do FACTORY, num pedaço próprio.
5. **O endereço próprio do 3D**, com a peça marcada pelo endereço.
6. **A exceção na guarda da versão:** pôr a forma onde não havia, só na carga inicial.

## Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.**
  - O que faltar e for reversível vira decisão provisória registrada.
  - O que for irreversível ou mexer em dado que já existe fica parado, com a pergunta no reporte.
- **Ciclo do `CLAUDE.md`:**
  - a lista de tarefas espelha as frentes;
  - o diário em `_docs/Plataforma/Execucao/SESSAO-89.md`;
  - um commit por frente.
- **A atualização do banco** fica só escrita em arquivo, com carimbo depois das da 88 (`20261222110000_`). Use `20261223…`.
- **Validação no navegador** (vitrine local) com o usuário de teste, sem disparar nada para fora e apagando os rastros.
- **Reporte:** `_escritorio/handoffs/sessao-89-produtos-visualizador-3d-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

## Para o publicador
- **Só entre 22h e 5h.** Fora disso, pare e diga "fora da janela".
- **Antes:** traga a main mais nova para a frente e rode o portão de novo. Se houver outra sessão esperando publicação (por exemplo, a 83), tanto faz a ordem: uma por vez, sempre trazendo a main.
- **Ordem:** banco → função da API → site → carga do 3D.
- **Banco:**
  - **antes de aplicar,** anote (só leitura):
    - a contagem e a impressão digital das versões de modelo (sem a coluna nova);
    - as ligações ativas: 87 em 23/12, e a impressão;
    - os produtos do Tiny, as chaves da API e os cargos, como na 88;
  - **depois:** tudo igual; a coluna nova vazia; a guarda com a exceção.
- **Função da API:** publique. Sem chave em `/api/modelos` continua 401. **Não crie chave nenhuma.**
- **Site:** suba por último entre as partes de código.
- **Carga do 3D:** autorizada pelo dono em 23/12, às 10:50 ("Carregar os 5 já").
  - Rode o roteiro **uma vez**, em produção, primeiro com `--seco`.
  - **Esperado:** 5 formas gravadas (Armário Multiuso, Balcão 2PT_4GAV, Closet 4GAVETÕES - 1CAB, Closet 4GAV-3NI-2CAB e Nicho para microondas com porta basculante).
  - **Confira:**
    - 5 versões 0 com forma 3D e 64 sem;
    - nenhuma aprovada;
    - as 87 ligações iguais;
    - 5 arquivos de forma no armário privado.
- **Conferência no ar:** Fábrica › Produtos › Modelos, filtro "Com 3D" com 5. Abra o Armário Multiuso em 3D: gire, explode, abra a porta com 2 toques e marque uma peça.

Texto para o dono sempre em português de gente, sem códigos.
