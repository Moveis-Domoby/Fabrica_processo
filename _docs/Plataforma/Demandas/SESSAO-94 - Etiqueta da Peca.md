---
titulo: "SESSAO-94 — A etiqueta da peça no sistema, no desenho do Parizot, com o QR abrindo o 3D"
tipo: demanda
sessao: 94
area: [produtos, kanban-producao]
criado: 2026-12-23
status: entregue-no-ramo
tags: [demanda, area/produtos, area/kanban, factory, etiqueta]
---

> Demanda gravada pela própria sessão (fila do Escritório, 24/12/2026): o pedido do Cowork era a demanda inteira. Texto fiel abaixo.
> Mapas: [[MOC - Produtos]] · [[MOC - Kanban e Producao]] · diário: [[SESSAO-94]] · handoff: [[handoff_2026_12_24_sessao94_etiqueta_da_peca]]

# 🎯 SESSAO-94 — A etiqueta da peça no sistema, no desenho do Parizot, com o QR abrindo o 3D

**Origem:** a conversa do dono com o Cowork em 23/12/2026, das 22h22 às 23h18.
**Número:** 94. Se estiver ocupado na Ordem ou na fila, use o próximo livre e diga no reporte.
**Frente:** `sessao-94-etiqueta-da-peca`. Nasce da **main mais nova** (`origin/main`).
**⚡ O dono tem pressa** (23/12, 23:18: "manda as etiquetas também, precisamos delas por agora"). **Comece já, ao lado da 93:**
1. **Primeiro, o que não depende dela:** o desenho da etiqueta, o QR, a página de impressão (rolo e A4) e os botões, com peças de mentira no formato dos pacotes em `_escritorio/handoffs/sessao-93-saida/`.
2. **Depois, junte o trabalho da 93.** O ramo dela (`sessao-93-produtos-puxar-do-factory`) está neste mesmo PC. Quando ele tiver as peças no banco gravadas em commit, faça o merge do ramo no seu. **Não mexa na pasta de trabalho dela.**
3. **Antes do reporte, junte de novo:** a main mais nova e o ramo da 93, no estado aprovado.
4. **Só publica depois da 93 no ar.** Se a 93 for recusada ou mudar a tabela das peças, ajuste aqui e diga no reporte.
- Se a 93 ainda não tiver commit das peças quando você acabar a parte 1, espere até 40 minutos conferindo de tempos em tempos. Passou disso, entregue a parte 1 e escreva o que falta.

**Anexos:** `_escritorio/handoffs/sessao-94-anexos/`. Comece pelo `LEIA.md`.

**A demanda não existe no cofre: este pedido é a demanda inteira.**
- Grave-a em `_docs/Plataforma/Demandas/SESSAO-94 - Etiqueta da Peca.md`.
- Acrescente a linha na Ordem.

## O pedido do dono (texto fiel)
> **23/12, 22:25,** com a foto da etiqueta do Parizot na tela: "É sobre essa etiqueta mesmo, coloca na fila para etiquetar todas as peças da forma como ele fez e rodar as outras peças em 3D, só tem 5 por enquanto"
>
> **23/12, 22:35:** "vamos tirar essa ideia de ver no factory, fazer num sei o que no factory, isso e aquilo, de lá nós apenas vamos sugando os dados com o que eu for atualizando aqui no pc com o código dele, ele está criando, para que nós possamos implementar no nosso sem dúvidas"

**Leitura do Cowork:**
- A etiqueta passa a sair **do sistema**, no mesmo desenho que o Parizot fez no FACTORY.
- Os dados vêm das peças que a 93 puxou.

## A etiqueta do Parizot (a referência)
Os prints estão nos anexos; o desenho é o modelo "Completa" do FACTORY.
- **Papel:** etiqueta de **100 × 50 mm**, em rolo. Uma etiqueta por peça física.
- **No topo:**
  - à esquerda, o projeto (no FACTORY, o número e o nome do projeto, por exemplo "0032 · ESCRITÓRIO");
  - à direita, o móvel (por exemplo "Balcão da pia");
  - um traço embaixo.
- **O número da peça** numa **caixa preta** grande, com o número em branco.
- **A caixa do código de colagem**, vazada, ao lado do número, **só na peça colada:**
  - D1, D2… é duplado; E1, E2… é engrossado;
  - peças com o mesmo código são coladas juntas;
  - **nunca use o termo "chapeado".**
- **O nome da peça** em negrito e, embaixo, **as medidas** (`716 × 550 × 15,5 mm`).
- **O material** em maiúsculas, **só a cor** (`BRANCO TX`), sem a marca (mudança do Parizot em 23/12).
  - A marca só aparece quando a mesma cor existe de duas marcas no mesmo projeto ("PRETO · Flora"), para ninguém pegar a chapa errada.
- **A fita:**
  - um desenho pequeno do retângulo da peça, com os lados que levam fita em traço grosso;
  - ao lado, **só a cor da fita**, em letra maior e em minúsculas ("branco tx"), e embaixo o resumo dos lados ("2C + 1L · C1 C2 L1");
  - **a medida da fita (19x045) vai para o rodapé**, no fim: "fita 19x045". Com mais de uma medida, cada uma com os lados: "35x045 C1 C2 · 19x045 L1 L2";
  - sem fita: "Sem fita de borda".
- **O QR** à direita, grande.
- **O código de barras** e o rodapé "CNC · chapa 3 · peça 12 de 186 · cód. 1000012 · fita 19x045":
  - **isso nasce do plano de corte**, que ainda não está no sistema;
  - **nesta sessão o código de barras fica de fora** e o rodapé mostra o que o sistema sabe (abaixo).
  - O código de barras e a chapa chegam com a SESSAO-96, que lê o projeto do FACTORY.

## Como fica no sistema

### O que vai em cada campo
| Na etiqueta | No sistema |
|---|---|
| Projeto (topo, à esquerda) | **"Pedido 14217"**, ou **"Reposição"** quando o card é de estoque. O nome do cliente **não vai** (fica como opção desligada). |
| Móvel (topo, à direita) | O nome do produto do Tiny no card (sem a cor e as medidas, se ficar longo); se não couber, o do modelo. |
| Número | O número da peça **da versão usada**: o mesmo da lista e do 3D (a 93 garante). |
| Colagem | D1/E1… das peças com colagem, numerado por móvel: o mesmo par tem o mesmo código. |
| Nome, medidas | Da peça. |
| Material | Só a cor. A marca entra quando a mesma cor aparece de duas marcas na mesma impressão. |
| Fita | O desenho, a cor e o resumo dos lados. A medida vai para o rodapé. |
| QR | O endereço do 3D no sistema, com a versão e a peça: `…/fabrica/produtos/modelos/<código>/3d?versao=<n>&peca=<número>`. |
| Rodapé | "Pedido 14217 · peça 12 de 31 · fita 19x045". Os 31 são as peças daquele móvel. |

### Qual versão do modelo
- **A aprovada.**
- Sem aprovada, a mais nova que tem peças: a tela avisa **"Este modelo ainda não foi aprovado"** antes de imprimir. A etiqueta não leva aviso nenhum.
- Mesma regra da D-722 (vigente) para o 3D.

### Onde se imprime
1. **No card do móvel**, em qualquer setor da produção: o botão **"Etiquetas das peças"** imprime as etiquetas de todas as peças daquele móvel.
2. **Na SECC:** marcar vários cards e **"Imprimir as etiquetas"** de todos de uma vez, na ordem dos cards e, dentro de cada um, na ordem das peças.
3. **Em Fábrica › Produtos › Modelos**, no detalhe do modelo: imprimir as etiquetas de um móvel, para conferir o desenho e para peça de reposição. O topo fica sem pedido.

### Quando não dá
- **Card cujo produto não tem modelo ligado, ou cujo modelo não tem peças:**
  - não imprime;
  - aparece numa lista "Sem etiqueta", com o motivo e o atalho para Produtos › Modelos;
  - os outros saem normalmente.

### A impressão
- Uma página do sistema só com as etiquetas, `@page` de 100 × 50 mm, margem zero, uma etiqueta por página. Abre a janela de impressão sozinha.
- O aviso de cima, como o do Parizot: "N etiquetas de 100 × 50 mm. Se a janela de impressão não abrir sozinha, aperte Ctrl+P. Na impressora: papel do tamanho da etiqueta, margens 'nenhuma' e escala 100%."
- **A opção "folha A4"**, como no FACTORY: as etiquetas em grade numa A4, para quem não tem a impressora de rolo.
- **O QR é gerado no próprio navegador**, sem serviço de fora.
  - Se precisar de biblioteca, uma pequena e conhecida, num pedaço próprio que só carrega na impressão. O JS inicial não cresce (a 90 deixou 208 KB).

### Quem abre o QR
- **Hoje o 3D exige "ver modelos"**, que só os Admin completo têm. **O pessoal do galpão não abriria.**
- **O 3D pelo endereço passa a abrir para qualquer pessoa logada:**
  - só o 3D, com a peça marcada;
  - o detalhe do modelo, as versões, aprovar e ligar continuam só com "ver modelos".
- **Confira se o modo tablet consegue abrir o endereço do QR.** Se não conseguir, registre o que falta e o que você recomenda.
- **Visitante sem login continua sem acesso:** a porta pública do QR é outra etapa.

### Quem imprime
- **Quem vê o card no quadro** imprime as etiquetas dele.
- **Em Produtos › Modelos,** quem tem "ver modelos".
- Cada impressão deixa **um registro na Auditoria**: quem, quais cards ou modelo, quantas etiquetas.

### Desempenho
- **Imprimir N cards custa uma leitura:** uma porta só, que devolve tudo de todos os cards marcados (pedido, móvel, modelo, versão e peças).
  - Teto de 100 cards por vez, com aviso.
- O pedaço da etiqueta e do QR carrega só no clique.
- **Meça:** 1 card com 30 peças e 30 cards com 900 etiquetas (tempo até a janela de impressão abrir).

## Antes de começar
1. Leia o `CLAUDE.md` da raiz, as Regras de Ouro, o `regras-revisor.md` e a [[PLT - Lei de Desempenho e Escala]].
2. Leia o handoff e o diário da 93: as peças, o número e a colagem.
3. Veja os anexos: os prints da etiqueta e a página de etiquetas do FACTORY.
   - **É referência de desenho:** não copie o código do Parizot. Reescreva no sistema, com os componentes e o padrão da casa.
4. **`C:\FACTORY-dev` é só leitura:** use só os anexos.

## Leitura da sessão
- **Mapas:** [[MOC - Produtos]] · [[MOC - Kanban e Producao]] · [[MOC - Acesso e Usuarios]] · [[MOC - Auditoria e Logs]]
- **Notas:** [[PLT - Pacote do Movel (contrato com o Factory)]] · [[Banco - Produtos e Modelos]] · [[Design - Fundamentos Tokens e Componentes Base]] · [[PLT - Lei de Desempenho e Escala]]
- **Decisões:**
  - D-722 (vigente, a versão que aparece);
  - D-723 (quem vê o 3D: esta sessão a revê);
  - D-725 (o endereço do 3D com a peça);
  - as decisões da 93.
- **No código:** `src/produtos/`, o card do quadro (`src/kanban/`), a tela da SECC e o motor de permissões (`src/permissoes/`).

## Fora do escopo
- **O código de barras da furadeira**, a chapa e a máquina: vêm com a SESSAO-96 (o corte no card), que lê o projeto do FACTORY e **reaproveita esta etiqueta**. Deixe o desenho pronto para receber esses campos: o componente aceita chapa, máquina, código e código de barras, e esconde o que não vier.
- **A porta pública do QR** (sem login).
- **O editor de modelos de etiqueta** do FACTORY (vários modelos, ligar e desligar cada campo, prancheta). Nesta sessão, um desenho só, o "Completa". O editor fica para depois, com o dono.
- Ler o QR pela câmera do sistema.
- Mudar qualquer coisa no FACTORY.

## Critérios de aceite
- [ ] A etiqueta impressa tem 100 × 50 mm e segue o desenho dos anexos: número na caixa preta, colagem na caixa vazada (só na colada), nome, medidas, material, fita com o desenho e o resumo, QR e rodapé.
  - Print lado a lado com a do FACTORY para o mesmo móvel.
- [ ] O QR aponta para o 3D da versão certa, com a peça certa marcada. Prove lendo o QR da etiqueta pronta com um programa, em 3 peças de 3 móveis. O teste com o celular é do dono: ponha no "como testar".
- [ ] Imprime pelo card, pela SECC (vários cards) e pelo modelo. O "Sem etiqueta" lista o que não deu, com o motivo.
- [ ] Modelo não aprovado: a tela avisa antes de imprimir.
- [ ] Qualquer pessoa logada abre o 3D pelo QR. O resto de Produtos continua só com "ver modelos". Prove com o usuário de teste num cargo do galpão e com o modo tablet (ou o registro do que falta).
- [ ] Uma leitura por impressão (medido). JS inicial igual. Os tempos de 1 e de 30 cards medidos.
- [ ] O registro de cada impressão na Auditoria.
- [ ] A folha A4 funciona.
- [ ] `tsc`, lint, testes, build e a bateria do banco verdes.

## Cofre
- A demanda, a linha na Ordem, o diário (`_docs/Plataforma/Execucao/SESSAO-94.md`) e o handoff com **"como testar passo a passo"** (com a impressora de rolo e com a A4).
- [[MOC - Produtos]] e [[MOC - Kanban e Producao]] com a etiqueta.
- Uma nota por decisão abaixo; as lições na nota do tema.

## Decisões do dono (registre como vigentes)
1. **A etiqueta da peça sai do sistema, no desenho do Parizot** (23/12, 22:25).
2. **Nada se faz no FACTORY; o sistema puxa de lá e implementa no nosso** (23/12, 22:35; a mesma da 93).

## Decisões provisórias (registre como ⏳ e leve ao dono no handoff)
1. **O que vai no topo:** o pedido ou "Reposição", sem o nome do cliente.
2. **Qual versão:** a aprovada; sem ela, a mais nova com peças, com aviso na tela.
3. **Onde imprime:** no card, na SECC em lote e no modelo.
4. **O 3D pelo QR abre para qualquer pessoa logada** (revê a D-723 só para a tela do 3D).
5. **Quem imprime:** quem vê o card.
6. **Sem código de barras** até o corte vir para o sistema.
   - A marca do material só aparece quando a mesma cor vem de duas marcas **na mesma impressão** (no FACTORY é "no mesmo projeto").
7. **Um desenho só, o "Completa"**, até o editor de modelos.

## Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.**
  - O que faltar e for reversível vira decisão provisória registrada.
  - O que for irreversível ou mexer em dado que já existe fica parado, com a pergunta no reporte.
- **Ciclo do `CLAUDE.md`:**
  - a lista de tarefas espelha as frentes;
  - o diário em `_docs/Plataforma/Execucao/SESSAO-94.md`;
  - um commit por frente.
- **A atualização do banco** fica só escrita em arquivo, com carimbo depois das da 93.
- **Validação no navegador** (vitrine local) com o usuário de teste, sem disparar nada para fora e apagando os rastros.
- **Reporte:** `_escritorio/handoffs/sessao-94-etiqueta-da-peca-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

## Para o publicador
- **Só entre 22h e 5h.** Fora disso, pare e diga "fora da janela".
- **Antes:** a 93 tem que estar no ar. Traga a main mais nova e rode o portão de novo.
- **Ordem:** banco (se houver) → funções (se houver) → site.
- **Nenhuma mudança de dado:**
  - esta sessão não grava dado que já existe;
  - os registros na Auditoria nascem do uso.
- **Conferência no ar** (sem login): o site abre na tela de entrar, sem erro no console.
- **No "O que foi ligado",** liste para o dono conferir logado:
  - imprimir as etiquetas de um card;
  - ler o QR com o celular;
  - imprimir vários cards na SECC.

Texto para o dono sempre em português de gente, sem códigos.
