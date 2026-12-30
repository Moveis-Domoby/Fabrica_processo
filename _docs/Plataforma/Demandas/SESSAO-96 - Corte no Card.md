---
titulo: "SESSAO-96 — O corte no card: as chapas do FACTORY na SECC e na CNC, e a chapa cortada no tablet"
tipo: demanda
status: entregue no ramo
data: 2026-12-24
atualizado: 2026-12-24
tags: [plataforma, demanda, factory, corte, area/kanban-producao, area/tablet-tv, area/produtos, area/tiny-n8n]
---

> Gravada pela fila do Escritório em 24/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-96-corte-no-card-prompt-claude-code.md`), copiado aqui sem reescrever. Diário: [[SESSAO-96]] · handoff: [[handoff_2026_12_24_sessao96_corte_no_card]] · formato: [[PLT - FACTORY - Formato do Projeto de Corte]] · banco: [[Banco - Cortes do FACTORY]] · mapas: [[MOC - Kanban e Producao]] · [[MOC - Tablet e TV]] · [[MOC - Produtos]] · [[MOC - Tiny e n8n]].

# 🎯 SESSAO-96 — O corte no card: as chapas do FACTORY na SECC e na CNC, e a "chapa cortada" no tablet

**Origem:** a conversa do dono com o Cowork em 23/12/2026, das 22h56 às 23h18.
**Número:** 96. A 93, a 95 e uma 91 estão rodando, a 94 entra junto com esta, e há uma 92 pedida em outra conversa. Se o 96 estiver ocupado, use o próximo livre e diga no reporte.
**Frente:** `sessao-96-corte-no-card`. Nasce da **main mais nova** (`origin/main`).
**Anexos:** `_escritorio/handoffs/sessao-96-anexos/`. Comece pelo `LEIA.md` (o formato do projeto e dois projetos de verdade).

**A demanda não existe no cofre: este pedido é a demanda inteira.**
- Grave-a em `_docs/Plataforma/Demandas/SESSAO-96 - Corte no Card.md`.
- Acrescente a linha na Ordem.

## O pedido do dono (texto fiel)
> **23/12, 22:56,** com a mensagem do Parizot ("todos esses projetos aí praticamente já foram ou estão sendo cortados nas máquinas"): "Ele passou isso aqui também de que tudo isso já está funcionando pelo factory, investigue e veja o que podemos passar para o sistema domoby"
>
> **23/12, 23:18,** respondendo ao Cowork:
> 1. "Posso mandar para a fila o corte no card, junto com a marcação de chapa cortada?" → **"Pode, manda as etiquetas também, precisamos delas por agora"**
> 2. "Os trabalhos da Minimarcenaria, JP e Bruno entram no sistema? Eu mostraria só como ocupação da CNC, sem virar pedido." → **"Por enquanto apenas minimarcenaria"**

## O problema
- O plano de corte é feito no FACTORY, no computador do Parizot. O sistema não sabe de nada disso.
- O card está na CNC, mas ninguém vê nele **quantas chapas são, de que material, quanto tempo leva e quantas já saíram**.
- **Ninguém marca o que foi cortado.** Nos 8 projetos que o Cowork abriu em 23/12, nenhuma chapa está marcada. A CNC não devolve essa informação.
- **A CNC tem trabalho que o sistema não enxerga:** na lista de 23/12, 7 das 107 chapas eram de pedidos nossos.

## Como é hoje (lido em 23/12)
- **O Parizot salva cada projeto na pasta do Drive** `FACTORY\Projetos\<código> <nome>\<código> <nome>.factorypcp`. É um JSON de 50 KB a 1 MB, com as peças, as chapas de cada máquina, a posição de cada peça na chapa e o tempo previsto. O formato está no `LEIA.md` dos anexos.
- **O dono da pasta** é a conta contatodomoby@gmail.com.
- **A ligação com o pedido é só o nome digitado:** "14218", "14214 e nicho duplo".
- **Um projeto tem peças de vários cards.** O 14214 são três cards (três módulos do Closet Open) e mais um nicho de fora do pedido. Os três módulos têm **o mesmo nome** no projeto ("Armário Alto com Lateral Passante"): o que separa um do outro é o começo do `v3` da peça.
- **O sistema já conversa com o Drive pelo n8n:** as gravações das chamadas (os fluxos em `_docs/Fabrica n8n/domoby-gravacao-*.json`, com a conta contato@domoby.com.br). Use o mesmo jeito.
- **O tablet do setor** entra pelo PIN do setor, e cada pessoa se identifica pelo próprio PIN.
- ⚠️ **`corte_em` na tabela dos cards não tem nada a ver com cortar chapa** (é o corte do tempo). Não reaproveite o nome.

## O que fazer

### Frente 1 · A porta que recebe o projeto
- **Uma rota nova na porta aberta** (a `api`), com escopo próprio na chave ("cortes"), fechado nos dois sentidos, como foi feito com os modelos na 88.
- Recebe o arquivo do projeto inteiro, mais o nome da pasta e a hora do arquivo. **Valida**, tira só o que interessa e guarda:
  - **no banco, só o leve:** uma linha por projeto e uma por chapa (máquina, material, espessura, medida, se é sobra, quantas peças, tempo previsto);
  - **o pesado** (as peças e o desenho das chapas) vai compactado para o armário privado, um arquivo por versão, baixado só no clique. O banco está em 276 MB de 500.
- **Mesmo conteúdo não faz nada** (impressão digital). Conteúdo novo vira versão nova do projeto, e a antiga fica guardada.
- **O que entra** (decisão do dono):
  - **projeto de pedido nosso:** o nome traz o número de um pedido que existe no sistema;
  - **projeto da Minimarcenaria:** está na pasta "Minimarcenaria" do FACTORY, ou o nome traz "minimarcenaria" ou "mini marcenaria".
  - **O resto não entra.** Guarde só o código e o nome, numa lista "Fora do sistema", para alguém poder ligar à mão. Nada das peças.
- **O "JP":** as peças dos projetos da Minimarcenaria usam códigos "JP2030", "JP2042"… e há projetos chamados "JP 28-12…" com a mesma sequência (JP2052 a JP2060). Parece ser a mesma empresa. **Trate como Minimarcenaria só depois de alguém confirmar:** aparece na lista "Fora do sistema" com a sugestão "parece ser da Minimarcenaria".
- **Os nomes dos clientes da Minimarcenaria** aparecem no nome de alguns móveis. Não os mostre em lugar nenhum além da tela de chapas, e não os ponha em log.

### Frente 2 · Quem leva o projeto até a porta
1. **O fluxo do n8n**, como arquivo para importar (`_docs/Fabrica n8n/domoby-factory-cortes.json`):
   - olha a pasta `Projetos` do FACTORY, pega só o `.factorypcp` novo ou mudado e manda para a porta, com o segredo no cabeçalho;
   - **só leitura no Drive**. Não guarda as execuções com o conteúdo. Nenhuma senha, chave ou e-mail dentro do arquivo;
   - teste igual ao dos fluxos da gravação (`src/chat/chamadas/gravacao/fluxosN8n.test.ts`).
   - **Ligar no n8n é do dono**, com o passo a passo no handoff: compartilhar a pasta FACTORY com a conta contato@domoby.com.br **como leitor**, importar, escolher as credenciais e ativar.
2. **O roteiro do PC**, para a primeira carga e para quando o n8n estiver fora: lê `G:\Meu Drive\FACTORY\Projetos` e manda para a mesma porta. Tem o `--seco`.
- ⛔ **`G:\Meu Drive\FACTORY` é só leitura.** É a pasta viva da fábrica, e este PC tem permissão de escrita nela. Não grave, não apague, não renomeie nada.

### Frente 3 · Ligar o projeto ao pedido
- **Pelo número no nome:** liga sozinho quando há **um** pedido com aquele número, e mostra "ligado pelo nome". Dá para trocar ou desligar.
- **Um projeto pode ter vários pedidos**, e um pedido, vários projetos.
- **Peça a mais** (o nicho do "14214 e nicho duplo"): o projeto fica ligado ao pedido e a tela mostra "+ 1 móvel de fora do pedido".
- **Do projeto para o card:**
  - os cards do pedido mostram o corte do projeto inteiro;
  - quando der para saber qual móvel do projeto é qual card, mostre só as chapas dele. A sugestão sai da comparação das peças com as do modelo ligado ao produto (o que a 93 traz). **Quem confirma é uma pessoa**; sem confirmação, vale o projeto inteiro.

### Frente 4 · O que o galpão vê
1. **No card, na SECC e na CNC:** uma linha curta: "CNC: 2 de 4 chapas · 58 min previstos". Sem projeto, nada aparece.
2. **Na janela do card:** o bloco **"Corte"**, com as chapas por máquina e material, o tempo previsto e quem cortou cada uma. O detalhe só carrega no clique.
3. **A tela "Chapas"**, aberta por um botão no quadro e no tablet da SECC e da CNC:
   - a lista dos projetos com chapa a cortar **naquela máquina**, os nossos e os da Minimarcenaria (com o selo "Minimarcenaria"), com chapas, material e tempo;
   - o toque numa chapa mostra **o desenho dela** (as peças no lugar, com nome e medida; de que lado fica a sobra) e o botão grande **"Chapa cortada"**;
   - a Minimarcenaria **não vira pedido nem card**: aparece só aqui e na soma da ocupação da máquina.
4. **"Chapa cortada":**
   - quem marca é quem está no setor (no tablet, a pessoa do PIN), com nome e hora;
   - marcou errado: "Desfazer", que é um fato novo, nunca apagar;
   - marcar **não move o card sozinho**. Quando a última chapa sai, o card mostra "Todas as chapas cortadas";
   - as outras telas abertas se atualizam na hora, pelo mesmo canal que o quadro já usa.
5. **O plano mudou depois de cortar:** se chegar versão nova de um projeto com chapa marcada, as marcas ficam na versão em que foram feitas, e a tela avisa "o plano mudou depois de 2 chapas cortadas". Alguém confirma o que ainda falta. **Nunca passe marca de uma versão para outra sozinho.**
6. **O tempo é previsto,** não medido. A palavra "previsto" tem que aparecer.

### Frente 5 · A etiqueta do corte (só se a 94 já estiver na main)
- **O mesmo desenho da 94**, agora com os dados do projeto. Assim sai etiqueta também para **móvel sem modelo ligado** e para a Minimarcenaria.
- **O que ganha:** o rodapé completo ("CNC · chapa 3 · peça 12 de 31 · cód. … · fita 19x045") e **o código de barras da furadeira**. A regra do código está em `referencia/etiquetas-do-factory.js`, nos anexos da 94 (`usiCod`, `c128vals`).
- Imprime por chapa e pelo projeto inteiro, na ordem das chapas.
- **O QR** só entra quando há modelo com 3D. Sem modelo, a etiqueta sai sem QR.
- **Se a 94 não estiver na main:** não faça esta frente. Deixe escrito no reporte como "96b".

## Fora do escopo
- Fazer ou mudar plano de corte no sistema. O plano continua no FACTORY.
- Mandar qualquer coisa para a máquina, ou para o FACTORY.
- A baixa de MDF no estoque, a seccionadora ao vivo e os Painéis (são as próximas).
- Os projetos de outros clientes (Bruno, Requinte, Acrivan).
- Mudar o Tiny.

## Critérios de aceite
- [ ] O projeto do 14218 e o do 14214, dos anexos, entram pela porta no ensaio. O número de chapas e de peças bate com o `LEIA.md`. De novo: não muda nada.
- [ ] Projeto fora da regra não guarda peça nenhuma: só código e nome.
- [ ] Chave sem o escopo: 403. Sem chave: 401. Arquivo cortado, enorme ou de outro formato: recusado com o motivo.
- [ ] O card mostra "x de y chapas" na SECC e na CNC. O quadro não ganha requisição nova (a informação vem na mesma leitura do quadro).
- [ ] A tela "Chapas" funciona no tablet, com botão grande e o desenho legível. Marcar, desfazer e ver em outra tela na hora.
- [ ] Marca com nome e hora. Desfazer não apaga. Versão nova não herda marca.
- [ ] O desenho da chapa confere com o do FACTORY em 3 chapas (posição, giro e lado da peça).
- [ ] O fluxo do n8n passa no teste do arquivo (ligações certas, nada de segredo dentro).
- [ ] Nada mudou em `G:\Meu Drive\FACTORY`.
- [ ] Permissões novas no catálogo, modo espião, `tsc`, lint, testes, build e a bateria do banco verdes. JS inicial igual.

## Leitura da sessão
- **Mapas:** [[MOC - Kanban e Producao]] · [[MOC - Tablet e TV]] · [[MOC - Produtos]] · [[MOC - Tiny e n8n]]
- **Notas:** [[PLT - API Aberta]] · [[PLT - Lei de Desempenho e Escala]] · [[Design - Kanban Execucao e Qualidade]] · [[Banco - Produtos e Modelos]] (como a 88 guardou o pacote e a forma)
- **No código:** `supabase/functions/api/`, `src/kanban/`, `src/tablet/`, `src/paginas/TelaSetor.tsx`, `src/chat/chamadas/gravacao/` (o jeito dos fluxos do n8n), `src/permissoes/catalogo.ts`.

## Cofre
- A demanda, a linha na Ordem, o diário (`_docs/Plataforma/Execucao/SESSAO-96.md`) e o handoff com **"como testar passo a passo"** e **"como ligar no n8n"**.
- Uma nota do formato do projeto do FACTORY (para as próximas: consumo de MDF e plano no sistema).
- Os mapas de Kanban, Tablet, Produtos e n8n. Uma nota por decisão; as lições na nota do tema.

## Decisões do dono (registre como vigentes)
1. **O corte do FACTORY aparece no card, e a chapa cortada se marca no sistema** (23/12, 23:18).
2. **Dos trabalhos de fora, por enquanto só a Minimarcenaria entra,** como ocupação da máquina, sem virar pedido (23/12, 23:18).

## Decisões provisórias (registre como ⏳ e leve ao dono no handoff)
1. **Liga sozinho pelo número do pedido no nome,** com aviso e troca à mão.
2. **Os projetos "JP" esperam alguém confirmar** que são da Minimarcenaria.
3. **Marcar a última chapa não move o card.**
4. **A Minimarcenaria aparece só na tela "Chapas"** e na ocupação da máquina.
5. **O n8n leva o projeto,** com a pasta compartilhada como leitor.
6. **Quem marca:** qualquer pessoa do setor. **Quem liga projeto a pedido:** quem já libera no PCP e os admins.

## Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.** O que for reversível vira decisão provisória; o que for irreversível ou mexer em dado que já existe fica parado, com a pergunta no reporte.
- **Ciclo do `CLAUDE.md`:** a lista de tarefas espelha as frentes, o diário e um commit por frente.
- **A atualização do banco** fica só escrita em arquivo, com carimbo depois das da 93 e da 94.
- **Validação no navegador** com o usuário de teste, sem disparar nada para fora e apagando os rastros.
- **Reporte:** `_escritorio/handoffs/sessao-96-corte-no-card-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

## Para o publicador
- **Só entre 22h e 5h.** Fora disso, pare e diga "fora da janela".
- **Antes:** traga a main mais nova e rode o portão de novo. A 93 e a 94 vão antes desta, se estiverem prontas.
- **Ordem:** banco → função `api` → site → carga.
- **Nenhum dado que já existe muda:** os cards, os pedidos e as chaves ficam como estão. **Não crie chave:** quem cria é o dono, na tela.
- **Carga:** autorizada pelo dono em 23/12, às 23h18 ("Pode"). Pelo roteiro do PC, primeiro com `--seco`, **só** os projetos de pedido nosso e os da pasta ou do nome Minimarcenaria.
  - A porta precisa de uma chave que só o dono cria. **Se ela não existir, faça a carga pelo mesmo caminho seguro que a 88 e a 89 usaram** (o roteiro com o acesso da fila, nunca com chave escrita em arquivo) e diga no reporte.
  - Confira: as chapas gravadas batem com o `--seco`, e nenhuma está marcada como cortada.
- **O n8n fica para o dono.** Não importe nem ative nada lá.
- **Conferência no ar** (sem login): o site abre na tela de entrar, sem erro no console.
- **No "O que foi ligado",** liste para o dono conferir logado: o card do 14218 com as chapas, a tela "Chapas" no tablet da CNC, e marcar e desfazer uma chapa.

Texto para o dono sempre em português de gente, sem códigos.
