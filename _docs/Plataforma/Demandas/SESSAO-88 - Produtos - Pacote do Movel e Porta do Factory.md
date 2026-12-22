---
titulo: "SESSAO-88 — Fábrica › Produtos: o pacote do móvel, a porta do FACTORY e a ligação com o Tiny"
tipo: demanda
status: entregue no ramo
data: 2026-12-22
atualizado: 2026-12-22
tags: [plataforma, demanda, produtos, factory, api, area/produtos]
---

> Gravada pela fila do Escritório em 22/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-88-produtos-pacote-do-movel-prompt-claude-code.md`), copiado aqui sem reescrever. Diário: [[SESSAO-88]] · handoff: [[handoff_2026_12_22_sessao88_produtos_pacote_do_movel]] · mapa: [[MOC - Produtos]] · contrato: [[PLT - Pacote do Movel (contrato com o Factory)]].

# 🎯 SESSAO-88 — Fábrica › Produtos: o pacote do móvel, a porta do FACTORY e a ligação com o Tiny

**Origem:** conversa do dono com o Cowork em 17/12/2026 (das 01:28 às 15:34) e a ordem de mandar para a fila em 22/12/2026, às 14:23.
**Número:** 88. Se estiver ocupado na Ordem ou na fila, use o próximo livre e diga no reporte. A 83 está reservada (Painel do vendedor, Meus clientes e Meus resultados); a 86 e a 87 já existem.
**Frente:** `sessao-88-produtos-pacote-do-movel`. Nasce da **main mais nova** (`origin/main`; em 22/12 às 14:30 era a da publicação da 72b, `df0b573`).
**Anexos:** `_escritorio/handoffs/sessao-88-anexos/` (comece pelo `LEIA.md`).

**A demanda não existe no cofre.** Este pedido é a demanda inteira. Grave-a em `_docs/Plataforma/Demandas/SESSAO-88 - Produtos - Pacote do Movel e Porta do Factory.md` e acrescente a linha na Ordem.

**Esta é a primeira de seis etapas.** Faça só ela:

| Etapa | O quê | Onde |
|---|---|---|
| **0 (esta)** | O pacote do móvel, a porta que recebe (com aprovação), a área Produtos e a ligação do modelo com os produtos do Tiny | Fábrica › Produtos |
| 1 | O visualizador 3D dentro do sistema (e depois a porta pública do QR) | Fábrica › Produtos |
| 2 | Peças por modelo + a ligação dos materiais e ferragens com os insumos do Tiny | Estoque |
| 3 | O preço: quantidades do pacote × custo dos insumos | Fábrica › Produtos |
| 4 | A carga do caminhão (o motor é do Parizot, puxado por versão) | Rotas |
| 5 | O plano de corte da seccionadora | PCP e SECC |

## O pedido do dono (texto fiel)

> **17/12, 01:28** — "Precisamos converter algumas regras e modelos que já foram criados dentro dele [o FACTORY] e jogar dentro do sistema domoby, mas vamos bem aos poucos [...] A prioridade deve ser converter a biblioteca dele em um modelo completamente otimizado para caber bem leve dentro do banco de dados do sistema sem estourar a memória [...] tudo o que envolver o factory deve entrar no seu respectivo local: Peças e insumos -> Estoque de peças e insumos, caminhão -> Rotas, Visualizador 3D -> Nasce uma rota nova dentro de fábrica chamada produtos"
>
> **17/12, 02:50** — escolheu: o FACTORY continua sendo onde o móvel é desenhado e publica a versão leve no sistema; a ordem é catálogo, 3D, caminhão, corte. Sobre as peças: "o TINY AINDA TA ERRADO, TEMOS QUE AJUSTAR LA TAMBEM, ENTAO SE A BIBLIOTECA 3d TA COMPLETA, USAMOS ELA"
>
> **17/12, 02:57** — "a ideia final é o factory e o sistema serem independentes, se comunicando via API, o sistema gerando os planos de cortes, puxando as medidas e precificações de cada movel e tudo mais, o factory servindo para modelagem e exportação na ideia de substituir o upmob"
>
> **17/12, 15:26** — o preço é calculado pelo sistema; o modelo que chega "aprova no sistema"; a precificação entra depois das peças e antes do caminhão.
>
> **17/12, 15:34** — "Parizot não terá acesso ao código do sistema domoby em momento algum, apenas eu mexo nele"
>
> **22/12, 14:23** — "Manda pra fila a primeira parte já da implementação completa"

## O que é o FACTORY (para quem nunca viu)
- É um programa do **Parizot**, parceiro de fora: um plugin do SketchUp com biblioteca de móveis, mais um PCP, uma tela de carga e um visualizador 3D. Guarda tudo em arquivos soltos no computador dele.
- **O sistema não lê arquivo do SketchUp.** O FACTORY vai ganhar um exportador (escrito pelo Parizot, não por nós) que manda para o sistema um **pacote** por móvel. Esta sessão cria o lado do sistema: o contrato do pacote, a porta que recebe, a aprovação e a ligação com os produtos do Tiny.
- **Ninguém da Domoby mexe no FACTORY, e o Parizot nunca recebe código do sistema.** A única coisa que vai para ele é o contrato e uma chave criada pelo dono.

## Antes de começar
1. **A 86 e a 87 estão aprovadas e paradas na publicação desde 18/12** (fora da janela). Não estão na main.
   - A 87 mexe no menu, no catálogo de telas, em Configurações (a tela "API e integrações" vira parte de "Integrações") e nos endereços.
   - A 86 mexe na casca, nos avisos e nas permissões.
   - Leia os reportes delas em `_escritorio/handoffs/`. **Não traga o código delas.** Nos arquivos que elas também mexem (o catálogo de telas, os pedaços da navegação, as rotas, os rótulos da auditoria, o catálogo de permissões, o formulário de chave da API), faça a mudança mínima, para a junção ser simples. Diga no reporte como esta sessão se encaixa com as duas.
2. **Leia:** o `CLAUDE.md` da raiz, as Regras de Ouro, o `regras-revisor.md` e a [[PLT - Lei de Desempenho e Escala]].
3. **Leia os anexos** e, por inteiro, o `contrato-pacote-do-movel-v1.md`. **O contrato é decisão do dono com o Cowork:** implemente como está. Se achar um furo, não mude sozinho: registre no reporte, com a proposta.

## Leitura da sessão
- **Mapas:** [[MOC - Estoque]] · [[MOC - Tiny e n8n]] · [[MOC - Acesso e Usuarios]] · [[MOC - Interface e Navegacao]] · [[MOC - Publicacao e Infra]]
- **Notas:** [[PLT - API Aberta]] · [[PLT - Como Funcionam as Permissoes]] · [[Banco - Integracao Tiny - Pedidos Clientes e Produtos]] (a tabela de produtos) · [[Banco - Usuarios Acesso e Logs]] (as chaves da API) · [[Design - Estoque e PCP]] · [[Design - Fundamentos Tokens e Componentes Base]]
- **Decisões:** D-36 (pai → filho) · D-40 (toda atividade gera registro) · D-47 (nenhuma tabela nova se uma existente servir) · D-544 (toda tela, botão e porta nova nasce no catálogo) · M-4 (um dono por dado) · M-13 (o evento é a verdade)
- **No código:**
  - a função da API aberta (`supabase/functions/api/index.ts`);
  - a tabela de chaves da API (nasceu em `20260828080000_plt_api_webhooks_rotas.sql`; as políticas de hoje estão em `20261211130000_plt_permissoes_politicas.sql`);
  - `src/permissoes/telas.ts` e `catalogo.ts`, `src/navegacao/pedacos.ts`, `src/App.tsx`, `src/auditoria/rotulos.ts`;
  - a tela de classificação de móvel, insumo e peça (`ClassificacaoProdutos`) e a tela da API (`AdminApi`).

## Como é hoje (lido em 22/12 na main `df0b573` e no banco vivo)
- **Não existe nada de modelo no sistema.**
- **Produtos do Tiny da fábrica:** 563 ativos — 214 móveis, 63 peças, 286 insumos. **Cada cor é um produto** ("Balcão 3 portas - Branco" e "- Preto"). 122 produtos têm estrutura, incompleta.
- **A API aberta** tem chaves de dois escopos:
  - `leitura` (só leitura);
  - `escrita`, que **cria e move cards**. Não serve para o FACTORY.
  - Hoje a regra é "o que não é leitura exige escrita". **Uma chave de escopo novo, sem cuidado, passaria a ler setores e cards.**
- **Espaço:** o banco ocupa 257 MB de 500 (plano gratuito); os arquivos, cerca de 63 MB de 1 GB. **Nenhum arquivo grande vai para o banco.**
- **No FACTORY** (retrato de 16/12):
  - 69 modelos da pasta DOMOBY (132 MB de arquivos do SketchUp);
  - o catálogo leve: código de 8 letras, nome, medidas, peso e foto;
  - a forma 3D de um móvel pesa de 40 a 250 KB (12 a 80 KB compactada).
  - **Pelo nome, cerca de 45 dos 69 batem com um móvel vendido.** A linha Retrô, o balcão caixa, o cantinho do café industrial, as penteadeiras e outros não têm modelo.
- **Os outros grupos do FACTORY não entram:** MÓDULOS (genéricos), METALON (estudos de mesa) e GREENPALLETS (outra marca).

## O que fazer

### Frente 1 · O contrato no cofre
- O anexo `contrato-pacote-do-movel-v1.md` vira a nota `_docs/Plataforma/PLT - Pacote do Movel (contrato com o Factory).md`, ligada a [[PLT - API Aberta]] (que ganha a seção das duas rotas novas).
- Um exemplo **válido** do pacote completo em `scripts/produtos/exemplo-pacote-v1.json`. Monte-o a partir do Armário Multiuso dos anexos, com a forma 3D de exemplo. É o arquivo que o dono vai passar ao Parizot.
- **Um validador só**, usado pela porta e pela carga inicial. As mesmas regras não podem morar em dois lugares.

### Frente 2 · O banco
- **Três tabelas novas** (nenhuma existente serve; diga isso na decisão):
  1. **o modelo:** uma linha por código;
  2. **a versão do modelo:** uma por pacote recebido, com:
     - a situação: `rascunho`, `pendente`, `aprovada`, `recusada` ou `substituida`;
     - a origem: o FACTORY ou a carga inicial;
     - a impressão digital do conteúdo e o tamanho;
     - o lugar do arquivo no armário;
     - a chave que mandou e quando chegou;
     - quem decidiu, quando e o motivo;
     - um **resumo pequeno**, em poucos KB: medidas, peso, nº de peças, m² de chapa por material e espessura, metros de tubo por perfil, nº de ferragens, e se tem forma 3D e ficha de transporte;
  3. **a ligação do modelo com o produto do Tiny da fábrica:**
     - um produto tem no máximo um modelo ligado; um modelo serve a vários produtos (as cores);
     - ligar e desligar **não apagam linha**: a ligação desfeita guarda quem desfez e quando.
- **O pacote inteiro vai para um armário privado novo**, compactado, um arquivo por versão. A miniatura vai à parte, para a lista.
  - As peças **não viram linhas no banco nesta sessão**: isso é da etapa 2.
- **A chave da API ganha o escopo `modelos`.** Ajuste a regra que limita os escopos.
- **Ensaio ×100:** 7.000 modelos e 30.000 versões. Diga quanto o banco cresce. A meta é menos de 5 MB para o tamanho real.
- **Regras de sempre:**
  - índice em toda chave estrangeira, filtro e ordenação;
  - RLS com `(select …)`;
  - leitura por coluna com grant explícito;
  - as tabelas marcadas no modo espião;
  - **a tabela de produtos da integração não se altera.**

### Frente 3 · A porta (dentro da função da API aberta)
- **`POST /api/modelos`** e **`GET /api/modelos/:codigo`**, exatamente como o contrato descreve (códigos de resposta, mensagens, idempotência pelo conteúdo, versão que só sobe).
- **Escopo fechado nos dois sentidos:**
  - só chave `modelos` usa estas rotas (as de leitura e de escrita recebem 403);
  - chave `modelos` recebe 403 em **todas** as outras rotas, inclusive as de leitura.
  - Prove com teste os seis casos (os 3 escopos × rotas de modelos e rotas antigas).
- **A ordem da gravação:** o arquivo no armário, depois a linha. Se falhar no meio, não fica nada pela metade nem arquivo órfão sem limpeza.
- **Situação ao receber:**
  - o pacote completo entra `pendente`;
  - a versão aprovada continua valendo até a nova ser aprovada;
  - uma pendente mais antiga do mesmo modelo vira `substituida`.
- **Tetos:**
  - 4 MB por pacote, 2.000 peças, 3 MB de forma 3D e 300 KB de foto;
  - um limite de envios por minuto por chave, que protege o plano gratuito (escolha o número e registre).
- **Registro:** toda chamada vai para o registro com a chave, o código, a versão e o resultado. **O corpo do pacote não vai para o registro.**
- **Dado de fora:** nome e texto são texto puro, nunca HTML; nada se executa.

### Frente 4 · A tela Fábrica › Produtos
- **No menu:** grupo Fábrica, seção nova **Produtos**, tela **Modelos**, em `/fabrica/produtos/modelos`. Uma linha no catálogo de telas.
- **Aba "Modelos":**
  - lista paginada no servidor por cursor, 50 por página;
  - busca pelo nome;
  - filtros: Esperando aprovação · Aprovados · Recusados · Rascunhos · Sem produto ligado;
  - cada linha: foto, nome, linha, versão, situação, quantos produtos ligados e quando chegou;
  - no topo, quantos estão esperando aprovação.
- **O detalhe** abre no clique, numa leitura só:
  - o resumo;
  - as versões;
  - os produtos ligados;
  - **a comparação da versão esperando com a aprovada** (medidas, peso, peças, m² por material, metros de tubo, ferragens), para a pessoa aprovar sabendo o que muda.
- **Ações:**
  - **Aprovar:** só pendente; pergunta antes;
  - **Recusar:** motivo obrigatório, que o FACTORY lê na consulta;
  - **Ligar produtos:** busca nos móveis do Tiny sem modelo e liga vários de uma vez (as cores);
  - **Desligar:** pergunta antes;
  - **Unir com um modelo que já existe:** só na primeira versão de um código novo, para quando o FACTORY mandar com código novo um móvel que já está aqui. A união é registrada.
  - **Rascunho não pode ser aprovado** (não tem peças), mas pode ser ligado.
- **Aba "Produtos do Tiny":**
  - lista paginada dos móveis ativos do Tiny da fábrica, com o modelo ligado ou "sem modelo";
  - filtro "sem modelo";
  - no topo, quantos têm modelo e quantos não têm;
  - **sugestão de modelo pelo nome:** o sistema sugere e a pessoa confirma. **Sugestão nunca liga sozinha.**
- **O resto:**
  - nada de 3D nesta sessão;
  - celular 375 e tablet 768;
  - uma leitura na abertura e uma por aba ou clique;
  - toda ação vai para o registro.
- **Permissões novas no catálogo:** ver modelos, aprovar e recusar, ligar e desligar produtos. Elas nascem só no Admin completo e no Super admin. **Nenhum cargo recebe sem autorização escrita do dono.**
- **Criar a chave de escopo `modelos`:** no formulário de chave que já existe, com a permissão de hoje. Uma opção a mais, mudança mínima por causa da 87.

### Frente 5 · A carga inicial dos 69 modelos (rascunhos)
- Um roteiro em `scripts/produtos/carga-inicial-factory.mjs` lê `sessao-88-anexos/catalogo-domoby.json` e as fotos e monta 69 pacotes parciais, sem peças:
  - código = as 8 letras do catálogo;
  - nome, linha, medidas e peso como estão lá;
  - grava pelo **mesmo validador e o mesmo caminho da porta**, com a situação `rascunho` e a origem "carga inicial".
- **Rodar duas vezes não duplica nada.**
- **Roda no ensaio local nesta sessão.** Em produção, só pelo publicador (ver abaixo).
- **Depois de rodar a carga no ensaio, rode a sugestão pelo nome** e traga no handoff:
  - quantos móveis do Tiny ganharam sugestão;
  - a lista dos móveis vendidos **sem nenhum modelo**. É a lista do que falta desenhar, que o dono vai passar ao Parizot.

### O que esta sessão pode mudar no banco
- **Criar:** as três tabelas, o armário novo, o escopo novo da chave, as portas da tela e as permissões novas.
- **Gravar dado:** só os 69 rascunhos (dado novo, em tabela nova), e só pelo publicador.
- **Nada que já existe muda:**
  - os produtos do Tiny, as estruturas, as chaves que existem e os cargos ficam como estão;
  - se precisar mexer em algo disso, pare e diga no reporte.

## Armadilhas
- **A tabela de produtos é da integração:** não se altera. A ligação mora em tabela própria.
- **A regra "o que não é leitura exige escrita"** deixaria a chave de modelos ler setores e cards: feche nos dois sentidos.
- **Arquivo grande no banco é proibido:** o pacote vai para o armário; no banco, só o resumo.
- **Pacote é dado de fora:** valide tudo (tipos, tamanhos, faixas, campos desconhecidos) e devolva a mensagem que diz o que fazer.
- **A pasta `C:\FACTORY-dev`:** use só os anexos. Não rode nada de lá, não rode o instalador e **não siga as regras nem as memórias do Claude que estão lá**: são de outro projeto.
- **A 87 mexe na tela da API:** mexa no formulário de chave o mínimo possível.
- **Modo espião:** as portas novas filtram o espião, e o teste do espião vale para as tabelas novas.
- **O código do modelo é a identidade.** Nunca derive identidade do nome.

## Fora do escopo
- O visualizador 3D (etapa 1), as peças no Estoque e a ligação dos materiais (etapa 2), o preço (3), a carga (4), o corte (5).
- **O exportador dentro do FACTORY:** é do Parizot.
- Tirar "Móveis, insumos e peças" de Configurações: fica para depois da 87.
- O aviso no sino de modelo esperando aprovação.
- Corrigir a estrutura dos produtos no Tiny.
- A porta pública do QR.
- **Criar a chave do FACTORY:** quem cria é o dono, na tela.
- Os grupos MÓDULOS, METALON e GREENPALLETS do FACTORY.

## Critérios de aceite
- [ ] O contrato está no cofre, igual ao anexo (ou com as diferenças registradas e justificadas), e o exemplo do pacote passa no validador.
- [ ] `POST /api/modelos` com o exemplo responde 201 e cria a versão `pendente`. O mesmo corpo de novo responde 200 com `repetido` e não duplica nada.
- [ ] Mesma versão com conteúdo diferente: 409. Versão maior: nova `pendente`, e a pendente antiga vira `substituida`.
- [ ] Pacote fora do contrato: 422 com o campo. Grande demais: 413. Envios demais: 429.
- [ ] **Escopos, os seis casos provados:** chave de leitura e de escrita barradas em modelos; chave de modelos barrada em setores, cards e automações.
- [ ] O arquivo do pacote está no armário privado; visitante sem login não lê. A linha do banco guarda só o resumo.
- [ ] A tela abre no menu Fábrica › Produtos › Modelos, com as duas abas, filtros, busca e paginação.
- [ ] Aprovar, recusar (motivo obrigatório), ligar vários produtos, desligar e unir funcionam, e cada ação aparece no registro.
- [ ] Depois de recusar, o `GET /api/modelos/:codigo` devolve o motivo.
- [ ] A comparação da versão esperando com a aprovada mostra o que mudou.
- [ ] Rascunho não pode ser aprovado; pode ser ligado.
- [ ] A sugestão pelo nome aparece e não liga nada sozinha.
- [ ] A carga inicial cria 69 rascunhos; rodada de novo, continua com 69.
- [ ] Permissões: sem a permissão, a tela não aparece e as portas recusam. Nenhum cargo existente mudou.
- [ ] Os produtos do Tiny e as chaves que já existem estão iguais antes e depois (contagem e impressão digital no handoff).
- [ ] Ensaio ×100 com o crescimento do banco medido; as portas da tela dentro do orçamento; celular e tablet conferidos com print.
- [ ] `tsc`, lint, testes, build e a bateria do banco verdes; o pacote JS inicial dentro do teto (a tela nova em pedaço próprio).

## Cofre
- A demanda, a linha na Ordem, o diário e o handoff com "como testar passo a passo".
- A nota do contrato e a seção nova em [[PLT - API Aberta]].
- **Uma nota de banco nova para o domínio** ("Banco - Produtos e Modelos") e a linha no índice do esquema.
- **Um mapa novo para a área** (`Mapas/MOC - Produtos.md`) e a linha no [[000 - MAPA DO PROJETO]]. O [[MOC - Interface e Navegacao]] ganha a seção nova do menu.
- O handoff traz a **lista dos móveis vendidos sem modelo** e a cobertura (com sugestão, sem nada).
- Uma nota por decisão abaixo.

## Decisões do dono (registre como vigentes)
1. **O FACTORY e o sistema são independentes** e conversam por uma porta de dados. O FACTORY modela e exporta; o sistema calcula o corte, o preço, a carga e o 3D.
2. **A ordem das etapas:** catálogo, 3D, peças por modelo, preço, caminhão e corte.
3. **Nas peças do móvel, manda o modelo.** Onde não há modelo, o móvel fica "sem modelo". O Tiny também será corrigido, depois.
4. **O pacote que chega só vale depois de aprovado no sistema.**
5. **O preço é calculado pelo sistema.** O FACTORY não manda preço.
6. **O Parizot nunca tem acesso ao código do sistema.**
7. **Cada coisa no seu lugar:** o 3D em Fábrica › Produtos, as peças e os insumos no Estoque, o caminhão em Rotas.

## Decisões provisórias (registre como ⏳ e leve ao dono no handoff)
1. **O contrato do pacote, versão 1**, como no anexo: medidas em milímetros; o comprimento no sentido do veio; os tubos no mesmo pacote; as usinagens guardadas sem ler até a versão 2.
2. **O código do modelo é permanente.** Os 69 da carga inicial usam as 8 letras do catálogo da Carga. Quando o código muda mesmo assim, existe "Unir".
3. **A carga inicial** só da pasta DOMOBY, como rascunho: liga, não aprova.
4. **O escopo novo `modelos`** na chave da API: fechado nos dois sentidos.
5. **A versão aprovada vale até outra ser aprovada.** A pendente mais nova substitui a pendente mais antiga.
6. **Um produto tem no máximo um modelo.** Um modelo serve a vários produtos.
7. **A sugestão pelo nome nunca liga sozinha.**
8. **As permissões novas** nascem só no Admin completo e no Super admin.
9. **Os tetos do pacote** e o limite de envios por minuto.
10. **O nome e o lugar:** "Modelos", em Fábrica › Produtos.

## Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.** O que faltar e for reversível vira decisão provisória registrada. O que for irreversível ou mexer em dado que já existe fica parado, com a pergunta no reporte.
- **Ciclo do `CLAUDE.md`:**
  - a lista de tarefas espelha as frentes;
  - o diário fica em `_docs/Plataforma/Execucao/SESSAO-88.md`;
  - um commit por frente.
- **A atualização do banco** fica só escrita em arquivo, com carimbo depois das últimas da 86 e da 87 (as dela são de 18/12, até `20261218120000_`). Use `20261222…`.
- **Reporte:** `_escritorio/handoffs/sessao-88-produtos-pacote-do-movel-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

## Para o publicador
- **Só depois da 86 e da 87 no ar.** Se alguma não estiver como `publicado`, pare com "esperando a 86 e a 87 subirem".
- **Só entre 22h e 5h.** Fora disso, pare e diga "fora da janela".
- **Antes:** traga a main mais nova para a frente e rode o portão de novo. Se der conflito que não seja trivial, pare e diga onde.
- **Ordem:** banco → função da API → site → carga inicial.
- **Banco:**
  - **antes de aplicar:** anote a contagem e a impressão digital dos produtos do Tiny, as chaves da API (quantas, de que escopo, revogadas ou não) e os cargos com as permissões;
  - **depois:** tudo igual; as tabelas novas vazias; o armário novo privado.
- **Função da API:**
  - publique;
  - chamada sem chave em `/api/modelos` responde 401;
  - as rotas antigas sem chave continuam respondendo 401 como antes.
  - **Não crie chave nenhuma.**
- **Site:** suba por último entre as partes de código.
- **Carga inicial:** autorizada pelo dono nesta ordem de 22/12 ("a implementação completa"). Rode o roteiro **uma vez**, em produção, e confira:
  - 69 rascunhos, nenhum aprovado;
  - fotos no armário;
  - **nenhuma ligação criada** (ligar é com as pessoas).
- **Conferência no ar:** Fábrica › Produtos › Modelos abrindo com os 69 rascunhos, e a aba Produtos do Tiny com a contagem de quantos estão sem modelo.

Texto para o dono sempre em português de gente, sem códigos.
