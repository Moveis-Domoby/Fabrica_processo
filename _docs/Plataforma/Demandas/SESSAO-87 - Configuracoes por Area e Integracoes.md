---
titulo: "SESSAO-87 — Configurações por área, e tudo o que se liga e desliga num lugar só"
tipo: demanda
status: entregue no ramo
data: 2026-12-18
atualizado: 2026-12-18
tags: [plataforma, demanda, area/interface, area/acesso, area/tiny]
---

> Gravada pela fila do Escritório em 18/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-87-configuracoes-por-area-prompt-claude-code.md`). Diário: [[SESSAO-87]] · handoff: [[handoff_2026_12_18_sessao87_configuracoes_por_area]] · decisões: [[D-660 - Configuracoes tem pagina principal por area e o menu segue as areas|D-660]]…[[D-673 - Em Integracoes cada linha segue a permissao de ver e de mudar de hoje|D-673]].

# 🎯 SESSAO-87 — Configurações por área, e tudo o que se liga e desliga num lugar só

**Origem:** pedidos do dono no chat com o Cowork, em 17/12/2026 (15:57, 16:32, 17:39 e 18:14), e a ordem de mandar para a fila em 18/12/2026, às 02:39.
**Desenho aprovado:** https://claude.ai/artifact/6PcteycX7CjQMeJkGpV2h5. As telas "Configurações", "Integrações", "O menu lateral" e "Mapa do sistema depois" são o alvo.
- Se o link não abrir para você, este pedido descreve tudo o que importa.
**Número:** 87. Se estiver ocupado na Ordem ou na fila, use o próximo livre e diga no reporte. O 86 está reservado para o aviso urgente da logística, que ainda não entrou na fila.
**Frente:** `sessao-87-configuracoes-por-area`. Nasce da **main mais nova** (`origin/main`; em 18/12 às 02:40 era a da publicação da 84, `5e4c4e9`).

**A demanda não existe no cofre.** Este pedido é a demanda inteira. Grave-a em `_docs/Plataforma/Demandas/SESSAO-87 - Configuracoes por Area e Integracoes.md` e acrescente a linha na Ordem.

**Esta é a primeira de duas entregas.** A segunda, que fica para depois, é a dos Dashboards (de 7 telas para 3). **Não mexa nos Dashboards nesta sessão.**

## O pedido do dono (texto fiel)
> **17/12, 15:57** — "vamos refatorar as rotas do sistema, precisamos ajustar principalmente a tela de configurações e as dashs, as dusa possuem muitas telas inuteis, configurações mesmo tem muita coisa sem prioridade e sem separação de nada, um modelo que eu gosto é esse da imagem a cima de uma outra aplicação que estou construindo, ela tem a rota principal de configurações mostrando todas as rotas filhas que ela abre categorizando por areas. Ja na aba lateral abre categorizado dessa outra forma ai, porem isso nao é o padrao do sistema domoby, mas vamos categorizar seguindo o nosso modelo mesmo, mas entenda o que quero dizer"
>
> **17/12, 16:32** — "Remova esses espaçs em branco" (os cartões da página de Configurações: cada um com a altura do próprio conteúdo).
>
> **17/12, 17:39** — "Vamos concatenar algumas rotas redundantes como rota de apenas ligar ou desligar api vai para um unico lugar, preciso de um mapa dessas rotas, pois até eu mesmo já estou me perdendo dentro do sistema, está meio complexo"
>
> **17/12, 18:14** — "Sugestão de melhoria deve ficar dentro do tech, isso nao deve mudar"
>
> **18/12, 02:39** — "manda para fila o ajuste primeiro das configurações, depois fazemos as outras"

## Antes de começar
1. **Duas frentes estão aprovadas e ainda não publicadas** (a publicação parou por estar fora da janela):
   - a 82d (`sessao-82d-limite-pela-media`), que mexe em Configurações › Caminhões › Capacidade e vagas, no catálogo de permissões e no cofre;
   - a 72b (`sessao-72-chat-chamadas-recursos`), que mexe nas ligações do chat.
   - Leia os reportes delas em `_escritorio/handoffs/`. **Não traga o código delas para esta frente.** Nos arquivos que elas também mexem, faça a mudança mínima, para a junção ser simples depois.
2. **Se existir a frente da 86** (`sessao-86-aviso-urgente-da-logistica`), rodando ou no ramo, leia o reporte dela. Ela mexe no menu, nos avisos e em Configurações › Avisos. Diga no reporte como as duas se encaixam.
3. **Leia:** o `CLAUDE.md` da raiz, as Regras de Ouro, o `regras-revisor.md` e a [[PLT - Lei de Desempenho e Escala]].

## Leitura da sessão
- **Mapas:** [[MOC - Interface e Navegacao]] · [[MOC - Acesso e Usuarios]] · [[MOC - Meu Painel Chat e Automacoes]] · [[MOC - Tiny e n8n]] · [[MOC - Estoque]]
- **Notas:** [[PLT - Como Funcionam as Permissoes]] · [[Design - Navegacao Menu Cabecalho e Perfil]] · [[Design - Fundamentos Tokens e Componentes Base]]
- **Decisões:**
  - D-36, a lei da navegação (pai → filho, o pai nunca navega). **Muda nesta sessão**, por decisão do dono (veja abaixo).
  - D-100, Configurações e o Super admin à parte. **Muda nesta sessão.**
  - D-202, os avisos que cada um recebe, escolhidos em Configurações.
- **No código:**
  - o catálogo de telas e do menu (`src/permissoes/telas.ts`);
  - o menu (`src/componentes/Layout.tsx`);
  - `src/navegacao/pedacos.ts`, `src/App.tsx`, `src/auditoria/rotulos.ts`;
  - os links dos avisos (`src/notificacoes/api.ts`);
  - as telas: `AdminApi`, `ConfigChat`, `ConfigChamadas`, `ConfigInterleads`, `EspacoArquivos`, `AdminEstoque`, `Caminhoes` (o `CartaoEntregaTiny`), `ConfigMensagensEntrega`, `Utilitarios`, `Auditoria` (o `PainelCargaTiny`), `Estoque` (a aba Configurações, `PainelConfiguracoes`).

## Como é hoje (lido na main `5e4c4e9` e no banco vivo em 17/12)
- **Configurações tem 15 telas soltas,** sem área nem ordem, mais as 3 do Super admin num grupo à parte.
- **Nove chaves de ligar e desligar estão espalhadas por seis telas:**

| Chave | Onde fica hoje | Estado em 17/12 | Quem liga e desliga hoje |
|---|---|---|---|
| Saldo do estoque conversa com o Tiny | Configurações › Estoque | ligada desde 30/09 | `configuracoes.estoque.gerir` |
| Reposição automática | Configurações › Estoque | desligada | `configuracoes.estoque.gerir` |
| Entregue vai ao Tiny | Configurações › Caminhões | ligada desde 19/10 | `super.tiny` |
| Consulta de hora em hora no Tiny | Auditoria › Carga do Tiny | ligada | `super.tiny` |
| Respostas dos clientes (Interleads) | Configurações › Interleads | ligada desde 09/12 | `configuracoes.interleads.ligar` |
| Mensagem da véspera (desligada, teste ou produção) | Configurações › Mensagens de entrega | em teste | `configuracoes.mensagens_entrega.gerir` |
| Chamadas de voz e vídeo | Configurações › Chat | ligada | `configuracoes.chat.gerir` |
| Gravação das chamadas | Configurações › Chat (o e-mail em Chamadas) | ligada | `configuracoes.chat.gerir` |
| Avisos com o sistema fechado | Configurações › Chat | ligada | `configuracoes.chat.gerir` |

- **Em API e integrações ficam mais três coisas:**
  - o botão "Ligar a API nova da fábrica" (só `super.tiny`);
  - os avisos para outros programas (7, todos ligados);
  - as chaves de acesso (nenhuma).
- **"Utilitários" junta oito abas de assuntos diferentes:** etiquetas, campos e seis listas de motivos.
- **A configuração do estoque mora em dois lugares:** em Configurações › Estoque (Top X e o pedido fora do comum) e na aba Configurações do próprio Estoque (mínimo e cobertura).

## O que fazer

### Frente 1 · Configurações em áreas
**As áreas e as telas,** nesta ordem (é a ordem que encaixa os cartões em três colunas no desenho):

| Área | Telas | De onde vem |
|---|---|---|
| Pessoas e acesso | Equipe · Cargos e permissões · Avisos | iguais |
| Entregas | Caminhões · Mensagens de entrega | iguais, sem as chaves (Frente 3) |
| Produção | Setores e etapas · Controle de tempo · Motivos · Etiquetas e campos | as duas últimas saem de Utilitários |
| Sistema | Integrações | nova (Frente 3) |
| Estoque e produtos | Mínimos e reposição · Móveis, insumos e peças | a primeira é a aba do Estoque (Frente 4) |
| Super admin | Automações · Auditoria · Modo espião | saem do grupo próprio do menu (Frente 2) |

- **"Gestão da equipe" passa a se chamar "Equipe".**
- **Utilitários deixa de existir:**
  - **Motivos** traz as seis listas como abas: da entrega, de pausa, de saída, de stand-by, do Mover e de conferência. Inclui os motivos de recusa de vaga, onde estiverem hoje.
  - **Etiquetas e campos** traz as duas abas.
  - Cada aba continua com a permissão de hoje.
- **Cada tela continua com a permissão de hoje.** Área sem nenhuma tela liberada para a pessoa some, na página e no menu.

**A página principal (`/configuracoes`)**
- **O que mostra:** as áreas como cartões. Em cada cartão, as telas com ícone, nome e uma linha do que fazem. Os textos estão no desenho; o que faltar, escreva no mesmo tom.
- **Os cartões não têm espaço em branco por dentro:** cada um tem a altura do próprio conteúdo e eles se encaixam em colunas (três no computador, uma no celular).
- **A busca** acha pelo nome, pela linha e por palavras do que existe dentro da tela.
  - Exemplos: "pausa" acha Motivos, "PIN" acha Equipe e Setores, "gravação" acha Integrações.
  - A busca ignora acento e maiúscula.
  - Quando a palavra é de uma aba, o toque leva direto à aba.
  - As palavras moram junto de cada tela no catálogo de telas, numa lista só.
- **A página não busca nada no banco:** ela se monta pelo catálogo de telas e pelas permissões que já estão na sessão.
- **Na área Super admin,** um rótulo discreto "Só você vê".

**O menu lateral (segunda barra de Configurações)**
- **O primeiro item é "Ver tudo",** que abre a página principal.
- **As áreas aparecem como títulos que abrem e fecham.** Só a área da tela atual fica aberta; tocar no título abre ou fecha.
- **Esse comportamento vale só para Configurações.** A Fábrica continua com as seções de hoje.
- **No celular,** o mesmo, no trilho de hoje.

### Frente 2 · O Super admin entra em Configurações; o Tech fica
- **O grupo "Super admin" sai do menu principal.** As três telas passam para a área Super admin de Configurações e só aparecem para quem tem a permissão de cada uma (hoje, só o dono).
- **O Tech continua como grupo do menu,** com a Sugestão de melhoria dentro. **Não mude nada no Tech** (decisão do dono, 17/12, 18:14).

### Frente 3 · Integrações: tudo o que se liga e desliga num lugar só
**Onde fica:** Configurações › Sistema › Integrações.

**Os blocos** (é a ordem do desenho):
1. **Tiny:**
   - saldo do estoque, com os produtos parados com erro e a fila (o quadro de hoje);
   - entregue vai ao Tiny, com os pedidos parados e o "mandar de novo";
   - consulta de hora em hora;
   - autorizar o acesso da fábrica no Tiny (o botão da API nova).
2. **WhatsApp (Interleads):**
   - a chave da Interleads (se está funcionando);
   - respostas dos clientes;
   - a mensagem da véspera: desligada, teste ou produção, com as mesmas travas de hoje.
3. **O sistema faz sozinho:** reposição automática.
4. **Chat e chamadas:**
   - chamadas de voz e vídeo;
   - gravação das chamadas, com o e-mail que recebe e o "permitir e-mail de fora";
   - avisos com o sistema fechado;
   - quem pode criar grupos.
5. **Outros programas:** os avisos para outros programas e as chaves de acesso, com tudo o que a tela de API faz hoje (criar, revogar, ligar, desligar).
6. **Espaço usado:** dados e arquivos, contra o limite do plano.

**Regras**
- **Cada chave mora num lugar só.** Nas telas de onde ela saiu fica uma linha com o estado e um link "Mudar em Integrações", sem botão:
  - Caminhões (entregue vai ao Tiny);
  - Auditoria › Carga do Tiny (consulta de hora em hora);
  - Mensagens de entrega (a situação);
  - Estoque (saldo do Tiny e reposição automática).
- **Cada linha segue a permissão de hoje,** tanto para ver quanto para mudar. Quem só pode ver vê o estado sem a chave. A pessoa vê só as linhas que pode; o bloco sem linha some; a tela aparece para quem tem pelo menos uma.
- **Ligar ou desligar sempre pergunta antes** e diz o que para de funcionar. Com tudo junto, um toque errado fica mais fácil. Reaproveite os textos de confirmação de hoje.
- **As portas de gravar não mudam:** cada chave chama a mesma porta que chama hoje, com as conferências de hoje (permissão, modo espião, registro na Auditoria).
- **Reaproveite os pedaços de tela que já existem.** Mude de lugar; não reescreva a regra. O componente da situação da mensagem da véspera, por exemplo, vem com as travas e os avisos dele.

**Desempenho (Lei §2, §3 e §4)**
- **Uma leitura na abertura:** uma porta nova, só de leitura, que devolve de uma vez o estado de cada linha que a pessoa pode ver (`null` nas outras).
- **A conferência da chave da Interleads vai para fora,** porque passa pela Interleads. Ela chega depois e não trava a tela: se a Interleads não responder, a linha dela diz isso e o resto funciona.
- **O que é lista ou medida fica no clique:**
  - as listas de avisos para outros programas e de chaves;
  - os produtos parados do Tiny, além da contagem;
  - a medida do espaço.
- **Ao vivo pelos avisos que já existem** (o do estoque e o do Tiny, por exemplo). Nada de relógio.

**As telas que somem:** Chat, Chamadas, API e integrações, Interleads e Espaço dos arquivos. Tudo delas passa para Integrações.

### Frente 4 · Mínimos e reposição num lugar só
- **A aba "Configurações" do Estoque passa a se chamar "Mínimos e reposição"** e recebe o "Top X e o pedido fora do comum", que sai de Configurações › Estoque.
- **Configurações › Estoque deixa de ser tela:** as chaves foram para Integrações e o resto para a aba.
- **A entrada "Mínimos e reposição" de Configurações abre essa aba.**
- **Cada parte da aba segue a permissão de hoje:**
  - o Top X e o pedido fora do comum pedem `configuracoes.estoque.gerir`;
  - o mínimo e a cobertura, a permissão que já pedem.
  - **Cuidado:** hoje o Estoque só abre com a permissão de ver o estoque. Quem tem só a de configurar o estoque precisa continuar alcançando o Top X. Resolva e diga como no reporte.

### Frente 5 · Endereços, avisos e registro
- **Os endereços continuam de dois níveis** (`/configuracoes/<tela>`). A área é só agrupamento de tela, não entra no endereço.
- **Endereços novos:**
  - `/configuracoes` (a página principal);
  - `/configuracoes/integracoes`;
  - `/configuracoes/motivos`;
  - `/configuracoes/etiquetas-e-campos`;
  - `/configuracoes/automacoes`, `/configuracoes/auditoria` e `/configuracoes/modo-espiao`.
- **Todo endereço antigo redireciona,** levando a aba quando houver. Avisos já gravados no sino, links do chat, links nas atualizações do banco e favoritos apontam para eles:
  - `/configuracoes/chat`, `/chamadas`, `/api`, `/interleads`, `/espaco` → Integrações, no bloco certo;
  - `/configuracoes/estoque` → a aba Mínimos e reposição;
  - `/configuracoes/utilitarios?aba=…` → Motivos ou Etiquetas e campos, na aba equivalente;
  - `/super-admin/*` → `/configuracoes/*`.
- **Os links dos avisos no código passam a apontar para o lugar novo:** "saldo do Tiny parado" e "aviso para outro programa falhou" vão para Integrações.
- **A Auditoria continua legível:** os rótulos das telas antigas ficam, e os novos entram.
- **As funções do servidor não mudam:** a `interleads` e a `aviso-entrega` gravam o endereço antigo só como rótulo do registro, e o rótulo antigo continua lido.

### O que esta sessão pode mudar no banco
- **Só a porta nova de leitura de Integrações,** com as mesmas conferências de permissão das portas de leitura de hoje. Nenhum visitante executa.
- **Nenhum dado muda.** Nenhuma chave muda de estado. Nenhuma permissão nova ou tirada do catálogo.

## Armadilhas
1. **Nunca ligue nem desligue uma chave de verdade,** nem no teste no navegador. Prove o caminho na vitrine local ou pela porta com o modo espião. No banco real, no máximo abra a confirmação e cancele.
2. **A tela de Integrações reúne permissões de donos diferentes.** O Admin vê as do chat e do estoque e não vê as duas chaves só do dono no Tiny. Teste com o Admin, com o João Lucas (Administrativo de PCP e Logística) e com o dono.
3. **O menu é montado pelo catálogo de telas:** a área nova é a `secao` de hoje. Não crie um segundo lugar com a lista das telas.
4. **A mensagem da véspera tem travas** (não liga sem as respostas da Interleads, e mostra os problemas do modelo). Elas vêm junto com o componente, não reescritas.
5. **O modo tablet, o Modo TV e o entregador** não podem ganhar nem perder nada.
6. **O teto do pacote inicial:** a página principal e o menu não podem puxar as telas para o pacote inicial.

## Fora do escopo
- **Os Dashboards** (próxima sessão).
- **A Fábrica:** os Cancelados e as Entregas parciais repetidos ficam como estão.
- **O Tech:** não muda.
- **O aviso "Estoque de peças - teste"** para outro programa: não mexa. O dono vai decidir.
- **O erro "Campo quantidade inválido" no saldo do Tiny** (6 produtos parados em 17/12): só aparece na tela, como hoje. O conserto é outra sessão.
- **Chave, segredo, conta externa, n8n e dado que já existe.**
- **O ClickUp:** o dono não usa mais.

## Critérios de aceite
- [ ] `/configuracoes` mostra as 6 áreas na ordem da tabela, cartões sem espaço em branco por dentro, a 1440, a 768 e a 375.
- [ ] O Admin não vê a área Super admin nem as duas chaves do dono no Tiny. O João Lucas vê só o que já via. Área sem tela some.
- [ ] A busca acha "pausa", "PIN", "gravação", "Tiny", "WhatsApp" e "motivo de recusa", sem acento e sem maiúscula, e o toque leva à tela ou à aba.
- [ ] O menu: "Ver tudo" primeiro; só a área atual aberta; abrir e fechar no toque; a Fábrica igual a hoje; o Tech igual a hoje; o grupo Super admin fora do menu.
- [ ] Integrações abre com **uma** leitura de dados (mais a conferência da Interleads, que não trava a tela). Prova na aba Rede.
- [ ] Cada chave pergunta antes e chama a mesma porta de hoje. Nenhuma chave mudou de estado no banco real durante a sessão.
- [ ] Caminhões, Auditoria › Carga do Tiny, Mensagens de entrega e Estoque mostram o estado com o link, sem botão.
- [ ] A aba Mínimos e reposição tem o Top X e o pedido fora do comum. Quem só configura o estoque continua alcançando o Top X.
- [ ] Todos os endereços antigos redirecionam, com a aba, e um teste cobre cada um.
- [ ] Os links dos avisos de saldo do Tiny e de aviso que falhou abrem Integrações.
- [ ] A Auditoria mostra os nomes certos das telas antigas e das novas.
- [ ] tsc, lint, testes, build dentro do teto e a bateria do banco (permissões e espião) verdes. Varredura de permissão com 0 linhas. Verificador do cofre com zero erro.
- [ ] Prints:
  - a página principal no computador, a 768 e a 375, como Admin e como dono;
  - o menu com uma área aberta;
  - Integrações como Admin e como dono, e a confirmação de uma chave aberta;
  - a aba Mínimos e reposição.

## Cofre
- A demanda, a linha na Ordem, o diário e o handoff com "como testar passo a passo".
- **O mapa das telas** de [[MOC - Interface e Navegacao]] atualizado: grupos, áreas e onde cada coisa foi parar.
- A [[PLT - Como Funcionam as Permissoes]] com a regra de Integrações (cada linha com a permissão de hoje).
- Uma nota por decisão abaixo.

## Decisões do dono (registre como vigentes)
1. **Configurações tem uma página principal que mostra todas as telas, por área,** e o menu segue as mesmas áreas (17/12, 15:57). É a exceção à lei "o pai nunca navega". A D-36 continua valendo para os outros grupos.
2. **Os cartões não têm espaço em branco** (17/12, 16:32).
3. **Tudo o que só liga e desliga vai para um lugar só** (17/12, 17:39).
4. **O Tech continua no menu, com a Sugestão de melhoria dentro** (17/12, 18:14).
5. **O Super admin deixa de ser grupo do menu e vira uma área de Configurações,** só para o dono (aprovado com o mapa ao mandar para a fila, 18/12, 02:39). Revisa a D-100.
6. **Configurações primeiro; os Dashboards depois** (18/12, 02:39).

## Decisões provisórias (registre como ⏳)
1. Os nomes e a ordem das áreas, e a tela de cada área (a tabela da Frente 1).
2. "Gestão da equipe" vira "Equipe"; "Utilitários" vira Motivos e Etiquetas e campos.
3. A situação da mensagem da véspera mora em Integrações; a configuração dela continua em Mensagens de entrega.
4. O Top X e o pedido fora do comum vão para a aba do Estoque, renomeada "Mínimos e reposição".
5. Os endereços continuam de dois níveis; a área não entra no endereço.
6. As áreas que abrem e fecham valem só para Configurações.
7. O que for decidido sobre quem só configura o estoque (Frente 4).

## Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.** O que faltar e for reversível vira decisão provisória registrada. O que for irreversível ou mexer em dado fica parado, com a pergunta no reporte.
- **Ciclo do `CLAUDE.md`:** a lista de tarefas espelha as frentes; o diário fica em `_docs/Plataforma/Execucao/SESSAO-87.md`; um commit por frente.
- **A atualização do banco** fica só escrita em arquivo, com carimbo depois da última da main (a da 84 é `20261217100000_`). Se a 82d já estiver na main quando você terminar, o carimbo vem depois do dela também.
- **Reporte:** `_escritorio/handoffs/sessao-87-configuracoes-por-area-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

## Para o publicador
- **Só depois da 82d e da 72b no ar.** As duas estão aprovadas e esperam publicação. Se alguma não estiver como `publicado`, pare com "esperando a 82d e a 72b subirem". Se a 86 estiver aprovada e não publicada, espere por ela também.
- **Só entre 22h e 5h.** Fora disso, pare e diga "fora da janela".
- **Antes:** traga a main mais nova para a frente e rode o portão de novo. Conflito que não seja trivial: pare e diga onde.
- **Ordem:** banco → site. Nenhuma função do servidor muda.
- **Banco:** só a porta nova de leitura. Nenhum dado gravado, mudado ou apagado; se houver, pare.
  - **Antes de aplicar:** anote o estado das nove chaves.
  - **Depois:** as nove chaves no mesmo estado de antes; varredura de permissão com 0 linhas; a porta nova não executável por visitante.
- **Por último, o site.**
- **Conferência no ar, sem mexer em nenhuma chave:**
  - `/configuracoes` abrindo;
  - Integrações abrindo com os estados certos;
  - três endereços antigos redirecionando (`/configuracoes/chat`, `/super-admin/auditoria`, `/configuracoes/utilitarios`).

Texto para o dono sempre em português de gente, sem códigos.
