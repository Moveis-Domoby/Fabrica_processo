---
titulo: "Mapa — Produtos"
tipo: mapa
area: produtos
atualizado: 2026-12-23
tags: [mapa, moc, area/produtos]
---

# 🗺️ MOC - Produtos

> **Fábrica › Produtos**: os modelos dos móveis que o **FACTORY** (o programa do Parizot, no SketchUp) desenha e manda para o sistema. O FACTORY modela e exporta; o sistema calcula o corte, o preço, a carga e o 3D. Cada envio é uma **versão** que só vale depois de **aprovada** por uma pessoa; cada modelo se **liga** aos produtos do Tiny que ele representa (as cores). O código do modelo é a identidade permanente. Seis etapas: catálogo (SESSAO-88) → 3D (SESSAO-89) → peças por modelo (no Estoque) → preço → caminhão (em Rotas) → corte (PCP e SECC).

**No código:** `src/paginas/ProdutosModelos.tsx` · `src/produtos/` · `supabase/functions/_shared/pacote-do-movel.ts` (o validador único e o caminho da gravação) · `supabase/functions/api/` (a porta `/modelos` e o escopo) · `scripts/produtos/` (o exemplo do pacote, a carga inicial e a carga do 3D) · `src/produtos/visualizador3d/` (o 3D, WebGL puro) · `vitrine-s88/`, `vitrine-s89/` e `vitrine-s93/` (as telas com o banco local) · `scripts/produtos/puxar-do-factory/` (o puxador: o FACTORY vira fonte)

**Notas da área:** [[PLT - FACTORY - Atualizar pelo Drive e puxar de novo]] ("atualiza o FACTORY": atualizar → puxar → conferir → carga) · [[PLT - Pacote do Movel (contrato com o Factory)]] (o contrato, o que vai para o Parizot) · [[PLT - API Aberta]] (a porta) · [[Banco - Produtos e Modelos]] (as tabelas e as portas) · [[Banco - Integracao Tiny - Pedidos Clientes e Produtos]] (a tabela de produtos do Tiny, que **não se altera**)

**Onde mais:** as peças e os insumos do modelo vão morar no [[MOC - Estoque]] (etapa 2); o caminhão em [[MOC - Logistica e ROTAS]] (etapa 4); a chave do FACTORY em [[MOC - Acesso e Usuarios]].

## Últimas sessões da área (a mais nova primeiro)

- **94** · [[SESSAO-94 - Etiqueta da Peca]] · [[handoff_2026_12_24_sessao94_etiqueta_da_peca|handoff]] — a etiqueta da peça no desenho do Parizot (`src/produtos/etiquetas/`: os textos em `montar.ts`, o desenho em mm em `desenho.ts`, o QR em `qr.ts`, a página de impressão em `imprimir.ts`, a janela em `ModalEtiquetas.tsx`), a porta `plt_fn_etiquetas_pecas` e o 3D pelo endereço para qualquer pessoa logada; a vitrine `vitrine-s94/`
- **96** · [[SESSAO-96 - Corte no Card]] · [[handoff_2026_12_24_sessao96_corte_no_card|handoff]] — a porta `/cortes` (escopo `cortes`) e o leitor do `.factorypcp` (`supabase/functions/_shared/projeto-factory.ts`); o formato: [[PLT - FACTORY - Formato do Projeto de Corte]]; a etiqueta do corte ficou para a 96b
- **95** · [[SESSAO-95 - Factory - Atualizar pelo Drive]] · [[handoff_2026_12_23_sessao95_factory_atualizar_pelo_drive|handoff]] — o FACTORY do PC se atualiza pelo Drive do Parizot (`scripts/factory/atualizar-do-drive/`); a receita da fila: [[PLT - FACTORY - Atualizar pelo Drive e puxar de novo]]
- **93** · [[SESSAO-93 - Produtos - Puxar do Factory]] · [[handoff_2026_12_23_sessao93_produtos_puxar_do_factory|handoff]] — o puxador do FACTORY (`scripts/produtos/puxar-do-factory/`: roda o leitor do FACTORY no PC do dono, sobre uma cópia, com a trava de só leitura), o contrato 1.1 (a colagem), as peças no banco (`plt_modelo_pecas`), a carga dos móveis puxados (`scripts/produtos/carga-puxada-factory.mjs`), a lista de peças (`src/produtos/componentes/ListaDePecas.tsx`) e o "Aprovar os selecionados"
- **89** · [[SESSAO-89 - Produtos - Visualizador 3D]] · [[handoff_2026_12_23_sessao89_produtos_visualizador_3d|handoff]] — o visualizador 3D (`src/produtos/visualizador3d/`, `src/paginas/ProdutosModelo3D.tsx`), a forma à parte (`supabase/functions/_shared/forma3d.ts`) e a carga do 3D (`scripts/produtos/carga-3d-inicial.mjs`)
- **88** · [[SESSAO-88 - Produtos - Pacote do Movel e Porta do Factory]] · [[handoff_2026_12_22_sessao88_produtos_pacote_do_movel|handoff]]

<!-- gerado:inicio -->
## Decisões vigentes (18)

- [[D-700 - O FACTORY e o sistema sao independentes e conversam por uma porta|D-700]] · O FACTORY e o sistema são independentes e conversam por uma porta de dados
- [[D-712 - A ordem das etapas do FACTORY no sistema|D-712]] · A ordem das etapas do FACTORY no sistema
- [[D-713 - Nas pecas do movel manda o modelo|D-713]] · Nas peças do móvel, manda o modelo
- [[D-714 - O pacote que chega so vale depois de aprovado|D-714]] · O pacote que chega só vale depois de aprovado no sistema
- [[D-715 - O preco e calculado pelo sistema|D-715]] · O preço é calculado pelo sistema
- [[D-716 - O Parizot nunca tem acesso ao codigo do sistema|D-716]] · O Parizot nunca tem acesso ao código do sistema
- [[D-717 - Cada coisa do FACTORY no seu lugar|D-717]] · Cada coisa do FACTORY no seu lugar
- [[D-719 - O 3D mora em Fabrica Produtos com todos os niveis de detalhe|D-719]] · O 3D mora em Fábrica › Produtos, com todos os níveis de detalhe do FACTORY
- [[D-720 - Carregar ja o 3D dos 5 moveis que tem forma pronta|D-720]] · Carregar já o 3D dos 5 móveis que têm forma pronta, nos rascunhos, sem aprovar
- [[D-722 - Qual 3D aparece a aprovada sem ela a mais nova com 3D|D-722]] · Qual 3D aparece: o da aprovada; sem ela, o da mais nova com 3D, com o selo da situação
- [[D-750 - O sistema puxa os dados do FACTORY rodando o codigo dele no PC do dono|D-750]] · O sistema puxa os dados do FACTORY rodando o código dele no PC do dono
- [[D-751 - A fila roda o leitor do FACTORY no PC do dono para os 69 moveis DOMOBY|D-751]] · A fila roda o leitor do FACTORY no PC do dono para os 69 móveis DOMOBY
- [[D-770 - O FACTORY do PC se atualiza pela pasta do Google Drive|D-770]] · O FACTORY do PC se atualiza pela pasta do Google Drive onde o Parizot publica
- [[D-790 - A etiqueta da peca sai do sistema no desenho do Parizot|D-790]] · A etiqueta da peça sai do sistema, no desenho do Parizot
- [[D-791 - Nada se faz no FACTORY o sistema puxa e implementa no nosso|D-791]] · Nada se faz no FACTORY: o sistema puxa de lá e implementa no nosso
- [[D-796 - Quem imprime as etiquetas e quem ve o card|D-796]] · Quem imprime as etiquetas: quem vê o card (e, pelo modelo, quem tem "ver modelos")
- [[D-800 - O corte do FACTORY aparece no card e a chapa cortada se marca no sistema|D-800]] · O corte do FACTORY aparece no card e a chapa cortada se marca no sistema
- [[D-801 - Dos trabalhos de fora so a Minimarcenaria entra como ocupacao da maquina|D-801]] · Dos trabalhos de fora, só a Minimarcenaria entra, como ocupação da máquina

## Provisórias ⏳ — valem até o dono dizer o contrário (40)

- [[D-701 - O codigo do modelo e a identidade permanente e existe Unir|D-701]] · O código do modelo é a identidade permanente (e existe "Unir")
- [[D-702 - A carga inicial so a pasta DOMOBY como rascunho versao 0|D-702]] · A carga inicial: só a pasta DOMOBY, como rascunho, na versão 0
- [[D-703 - O contrato do pacote do movel versao 1|D-703]] · O contrato do pacote do móvel, versão 1
- [[D-704 - A miniatura do modelo mora no armario publico das fotos|D-704]] · A miniatura do modelo mora no armário público das fotos de produto
- [[D-705 - O escopo modelos na chave da API fechado nos dois sentidos|D-705]] · O escopo "modelos" na chave da API, fechado nos dois sentidos
- [[D-706 - Um produto do Tiny tem no maximo um modelo|D-706]] · Um produto do Tiny tem no máximo um modelo; um modelo serve a vários produtos
- [[D-707 - A sugestao pelo nome nunca liga sozinha|D-707]] · A sugestão pelo nome nunca liga sozinha
- [[D-708 - Os tetos do pacote e o limite de 20 envios por minuto|D-708]] · Os tetos do pacote e o limite de 20 envios por minuto
- [[D-709 - A versao aprovada vale ate outra ser aprovada|D-709]] · A versão aprovada vale até outra ser aprovada; a pendente mais nova substitui a mais…
- [[D-710 - As permissoes dos modelos nascem so no Admin completo e no Super admin|D-710]] · As permissões dos modelos nascem só no Admin completo e no Super admin
- [[D-711 - Modelos em Fabrica Produtos|D-711]] · O nome e o lugar: "Modelos", em Fábrica › Produtos
- [[D-718 - Tres tabelas novas para os modelos|D-718]] · Três tabelas novas para os modelos (nenhuma existente serve)
- [[D-721 - A forma 3D e guardada tambem a parte|D-721]] · A forma 3D é guardada também à parte, um arquivo por versão, só baixado no clique
- [[D-723 - Quem ve o 3D quem tem ver modelos|D-723]] · Quem vê o 3D: quem tem "ver modelos" — nenhuma permissão nova
- [[D-724 - O visualizador do sistema e reescrito em WebGL puro|D-724]] · O visualizador do sistema é reescrito em WebGL puro, num pedaço próprio
- [[D-725 - O endereco proprio do 3D com a peca marcada pelo endereco|D-725]] · O endereço próprio do 3D, com a versão e a peça pelo endereço
- [[D-726 - A excecao na guarda da versao por a forma onde nao havia|D-726]] · A exceção na guarda da versão: pôr a forma onde não havia, só na carga inicial
- [[D-752 - As versoes puxadas do FACTORY entram esperando aprovacao|D-752]] · As versões puxadas do FACTORY entram "Esperando aprovação"
- [[D-753 - A colagem da peca entra no contrato como versao 1.1|D-753]] · A colagem da peça entra no contrato como versão 1.1
- [[D-754 - As pecas viram linhas no banco uma por peca fisica|D-754]] · As peças viram linhas no banco, uma por peça física (tabela nova)
- [[D-755 - Aprovar os selecionados na lista de modelos|D-755]] · "Aprovar os selecionados" na lista de modelos
- [[D-756 - Puxar de novo so cria versao quando o conteudo mudou|D-756]] · Puxar de novo só cria versão quando o conteúdo mudou
- [[D-757 - As regras tecnicas do puxador do FACTORY|D-757]] · As regras técnicas do puxador do FACTORY (número, medidas, fitas, tubos)
- [[D-771 - O FACTORY se atualiza so quando a fila roda|D-771]] · O FACTORY se atualiza só quando a fila roda, não em horário marcado
- [[D-772 - A biblioteca do PC vira espelho da publicada|D-772]] · A biblioteca do PC vira espelho da publicada: o que saiu do pacote sai daqui
- [[D-773 - Guardar as 3 ultimas copias de seguranca do FACTORY|D-773]] · Guardar as 3 últimas cópias de segurança do FACTORY e só avisar das mais velhas
- [[D-792 - O topo da etiqueta e o pedido ou Reposicao sem o nome do cliente|D-792]] · O topo da etiqueta: o pedido ou "Reposição", sem o nome do cliente
- [[D-793 - A etiqueta usa a versao aprovada sem ela a mais nova com pecas|D-793]] · A etiqueta usa a versão aprovada; sem ela, a mais nova com peças, com aviso na tela
- [[D-794 - Onde se imprime a etiqueta no card no quadro do setor e no modelo|D-794]] · Onde se imprime a etiqueta: no card, no quadro do setor (vários cards) e no modelo
- [[D-795 - O 3D pelo endereco abre para qualquer pessoa logada|D-795]] · O 3D pelo endereço (o QR) abre para qualquer pessoa logada
- [[D-797 - Sem codigo de barras ate o corte vir e a marca so quando a cor se repete na impressao|D-797]] · Sem código de barras até o corte vir para o sistema; a marca só quando a mesma cor vem…
- [[D-798 - Um desenho de etiqueta so o Completa ate o editor de modelos|D-798]] · Um desenho de etiqueta só, o "Completa", até o editor de modelos
- [[D-799 - O marcar varios cards para as etiquetas vale em todo setor de producao|D-799]] · O marcar vários cards para as etiquetas vale em todo setor de produção (não só na SECC)
- [[D-802 - O projeto liga sozinho ao pedido pelo numero no nome|D-802]] · O projeto liga sozinho ao pedido pelo número no nome
- [[D-803 - Os projetos JP esperam alguem confirmar que sao da Minimarcenaria|D-803]] · Os projetos "JP" esperam alguém confirmar que são da Minimarcenaria
- [[D-806 - O n8n leva o projeto com a pasta compartilhada como leitor|D-806]] · O n8n leva o projeto, com a pasta compartilhada como leitor
- [[D-808 - O escopo cortes na chave da API fechado nos dois sentidos|D-808]] · O escopo "cortes" na chave da API, fechado nos dois sentidos
- [[D-809 - Seis tabelas novas para os cortes o leve no banco o pesado no armario|D-809]] · Seis tabelas novas para os cortes: o leve no banco, o pesado no armário
- [[D-812 - A etiqueta do corte fica para a 96b|D-812]] · A etiqueta do corte fica para a 96b
- [[D-890 - O projeto de corte se encerra quando todos os pedidos dele se encerram|D-890]] · O projeto de corte se encerra quando todos os pedidos dele se encerram

## Onde mais ler (só o que a demanda tocar)

- **Banco:** [[Banco - Produtos e Modelos]]
- **Lições:** [[Memoria - Acesso Seguranca e Credenciais]] · [[Memoria - Desempenho e Tempo Real]]
- **Design:** [[Design - Estoque e PCP]]
<!-- gerado:fim -->
