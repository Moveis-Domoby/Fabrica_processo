---
titulo: "Diário — SESSAO-94 (a etiqueta da peça)"
tipo: execucao
sessao: 94
data: 2026-12-24
tags: [execucao, area/produtos, area/kanban, etiqueta]
---

# 🛠️ SESSAO-94 — A etiqueta da peça (diário)

Demanda: [[SESSAO-94 - Etiqueta da Peca]] · handoff: [[handoff_2026_12_24_sessao94_etiqueta_da_peca]] · mapas: [[MOC - Produtos]] · [[MOC - Kanban e Producao]] · banco: [[Banco - Produtos e Modelos]]

Fila do Escritório, 23/12 23h10 → 24/12 ~01h. Ramo `sessao-94-etiqueta-da-peca`, nascido da main `db142cd3` (a da 83). O número 94 estava livre (a 93, a 95 e a 96 existiam; a 94 não estava na Ordem).

## Leitura

`CLAUDE.md`, Regras de Ouro, o pedido (2×), os anexos (`LEIA.md`, a foto do dono, as 6 etiquetas de 16/12, `etiquetas-do-factory.js` e `cor-e-marca-do-material.js` — só para o desenho: tamanhos, posições, o resumo da fita, o desenho dos lados e a numeração da colagem), o pedido da 93, a saída dela (`sessao-93-saida/`, as fitas vêm como `"19x045branco tx"`), [[Banco - Produtos e Modelos]], a migration da 89 (a porta do 3D e a regra do armário), `fn_pode_ver_card` viva (`20261211120000`), a janela do card, o quadro do setor, `telas.ts` e o guarda de rotas.

## Frente 1 — a etiqueta, o QR, a impressão e os botões (commit `665dc479`)

- `src/produtos/etiquetas/montar.ts`: os textos (a cor e a marca pelo fim do código; o conflito de cor **na impressão**; a fita: cor em minúsculas, "2C + 1L · C1 C2 L1", a medida para o rodapé, várias medidas com os lados; a colagem D1/E1 por móvel na ordem das peças; o endereço do QR; o topo "PEDIDO n"/"REPOSIÇÃO"/vazio; o rodapé "Pedido n · **peça N** de M · fita"). O tubo leva etiqueta sem o bloco da fita.
- `desenho.ts`: as posições em mm do "Completa" (100 × 50, margem 3, topo 2,7 mm, traço, rodapé 2,5 mm, QR 26 mm, a coluna do meio com nome 6,2 / medidas 4,4 / material 3 / fita 9,5 que encolhe junto; a caixa preta da altura do nome + medidas; a caixa vazada da colagem). A largura do texto é medida num `canvas` com a mesma letra (Segoe UI/Arial); nos testes, pelo número de letras. A faixa do código de barras só ocupa lugar com `codigoDeBarras` (a 96 desenha as barras); máquina, chapa e código entram no rodapé quando vierem.
- `qr.ts`: `qrcode-generator` 2.0.4 (MIT, ~11 KB comprimida, dependência nova pequena, autorizada no pedido), correção M, margem de 1 módulo, módulos seguidos viram um retângulo; o mesmo texto é guardado (30 cards do mesmo móvel não recalculam).
- `imprimir.ts`: a página (rolo `@page 100mm 50mm` margem 0, uma por página; A4 em grade 2 × 5 com margem 4 mm, 10 por folha, tracejado), o aviso de cima; a janela abre **no toque** (aberta depois de esperar, o navegador bloqueia) e chama a impressão depois da letra pronta.
- `ModalEtiquetas.tsx` (pedaço próprio com o QR, só no clique): uma leitura, o resumo, o aviso "Este modelo ainda não foi aprovado", "Sem etiqueta" com o motivo e o atalho para Modelos (só para quem vê modelos), a escolha do papel (lembrada no aparelho) e o registro `pecas_etiquetas_impressas` no toque em Imprimir.
- Botões: "Etiquetas das peças" na janela do card `unidade` (`JanelaDoCard.tsx`); "Etiquetas" no quadro do setor de produção (`QuadroSetor.tsx`) com `MarcacaoDoQuadro` em `QuadroKanban.tsx` (todas as colunas; só o card do móvel; até 100; sai na ordem do quadro); "Etiquetas das peças" no detalhe do modelo.
- O 3D: `telas.ts` deixa a rota do 3D `livre`; a tela esconde "Lista de modelos" de quem não vê modelos.
- Auditoria: o rótulo "Imprimiu as etiquetas das peças" e os nomes das chaves do registro (`src/auditoria/rotulos.ts`).

## A 93 (merge `6d5a2904`) e a main (merge `8891430f`)

A 93 gravou as peças em commit às ~23h40 (frentes 2 e 3). Juntei o ramo dela: conflitos só no esquema, na bateria e nos índices do cofre — a 93 nasceu da main da 90 e eu da main da 83 ([[Memoria - Git Shell e Windows 2#E-500|E-500]]); fiquei com os dois lados e refiz os índices. As colunas de `plt_modelo_pecas` batem com as que a porta usa. Depois juntei a main nova (a 95): conflitos só de acréscimo (Ordem, mapas, lições, índices).

## Frente 2 — o banco (`20261224140000_plt_94_etiquetas.sql`) e a bateria

- `plt_privado.fn_modelo_versao_das_pecas`, `plt_fn_etiquetas_pecas` (laço pelos cards na ordem pedida; a régua da janela do card; cada versão uma vez; as peças num `jsonb_agg` só no fim), `plt_fn_modelo_forma3d` recriada da 89 (a versão viva — a 93 não a tocou) e a regra do armário recriada sem o "ver modelos".
- Bloco `supabase/testes/blocos/sessao-94-etiquetas.mjs` (reaplica a minha duas vezes — o bloco da 89 reaplica a dela fora da transação, então a minha tem de voltar a valer). 26 conferências verdes no bloco sozinho (`node supabase/testes/so-bloco.mjs sessao-94-etiquetas.mjs`).
- Erro no caminho: o card do pedido nasce sozinho com o pedido (gatilho) — inserir de novo bateu no `plt_cards_pedido_unico`; o teste passou a buscá-lo.
- Primeiro ensaio: o modelo do produto saiu por varredura na ligação com 103 linhas (o planejador escolhe varrer tabela pequena); com as ligações ×100 (8.700) sai pelo índice.

### Ensaio ×100 (banco local, PGlite)

| Caso | jsonb (1ª versão) | json (a final) | resposta |
|---|---|---|---|
| 1 card, 30 peças | 11–12 ms | 11 ms | 9 KB |
| 30 cards, 900 etiquetas | 58–67 ms | 51 ms | 257 KB |
| 100 cards (o teto), 3.000 etiquetas | 202–275 ms (432 com a máquina ocupada) | 141 ms (máx 162) | 856 KB |

A 1ª versão montava a resposta em jsonb; na bateria inteira, com a vitrine e outra bateria rodando juntas, os 100 cards passaram de 300 ms. Trocar para json (o jsonb ordena e confere as chaves de cada um dos 3.000 objetos; a tela só lê) baixou para 141 ms.

### Bateria inteira

1ª rodada (com a vitrine e o vitest rodando juntos na máquina): 3 falhas, nenhuma da 94 — SESSAO-68 (a janela de 30 s do código vencido, depende do relógio), SESSAO-79 (a lista "sem programação" a 349 ms com a máquina ocupada) e SESSAO-93 ("as versões 0 e as ligações ficam iguais": sem a pasta de saída da 93, o bloco monta **um** pacote e espera **duas** ligações). 2ª rodada interrompida (corria junto com a 1ª). **3ª rodada** (porta em json, `SAIDA_93` apontada, depois do 2º merge da 93): o bloco da 94 e o da 93 verdes (100 cards a 141 ms); **2 falhas fora desta sessão** — a lista "sem programação" da SESSAO-79 (624 ms; já caía antes, registrada pela 91 e pela 93, oscila com outras filas usando a máquina) e um ponto da SESSAO-38 ("o líder/admin vê o tempo não conta… no dia": a bateria rodou depois da meia-noite de 24/12 e o "dia" do teste ficou vazio). Nenhuma das duas lê funções ou tabelas que a 94 mudou. `tsc`, lint e 1.967 testes de tela verdes no estado final.

## Vitrine (`vitrine-s94/`, `vite.vitrine94.config.ts`, porta 5194)

O quadro da SECC, a janela do card, Modelos e o 3D de verdade com o banco local: a carga inicial (69), a carga puxada da 93 (68 móveis, 1.036 peças), o Aparador aprovado, cinco móveis do Tiny ligados (Aparador, Mesa executiva com colagem, Armário Multiuso com 3D, Mesa de reunião só com o rascunho, um sem modelo) num pedido 99401 na SECC e uma reposição. Pessoas: `?eu=adm` · `?eu=ope` (operador da SECC) · `?eu=ven` (vendedora).
`ANEXOS_88=<…>/sessao-88-anexos SAIDA_93=<…>/sessao-93-saida npx vite --config vite.vitrine94.config.ts --port 5194`

Conferido: 4 aberturas da janela = 4 chamadas da porta (uma leitura por impressão); 3 registros na Auditoria com quem, os cards ou o modelo, os pedidos, quantas, os sem etiqueta e o papel; a ordem do quadro (marquei de baixo para cima, saiu de cima para baixo); o 3D pelo endereço como operador e como vendedora (sem "ver modelos"), com a peça marcada; Modelos fechado para a vendedora.

### O QR lido por programa ([[Memoria - Git Shell e Windows 2#A-400|A-400]])

`jsQR` + `pngjs` numa pasta de rascunho fora do repositório, a etiqueta pronta com zoom 3:
- Aparador, peça 1 → `…/fabrica/produtos/modelos/a4dba40c/3d?versao=1&peca=1`
- Mesa executiva, peça 2 (E1) → `…/75213882/3d?versao=1&peca=2` — o 3D marca "Regua em pe 1.360 × 50 × 15,5", a mesma da etiqueta
- Armário Multiuso, peça 6 → `…/8ed8c55b/3d?versao=1&peca=6` — o 3D marca "Painel horizontal"

### Tempo até a janela de impressão (navegador da mesa, servidor de desenvolvimento, sem minificar)

- 1 card (12 peças), do toque ao `print()`: **0,67 s** (inclui 0,3 s de espera proposital pela letra).
- 1 card com 30 peças: 0,2 s para montar e desenhar a página.
- 30 cards com 900 etiquetas (30 modelos diferentes, 900 QR diferentes): **3,4 s** na 1ª vez (2,7 s gerando os QR), **1,2 s** na 2ª (QR guardados). Mais a leitura do banco (~60 ms no ensaio).

## Pacote

JS inicial **208,8 KB** (`npm run medir:inicial`; a 90 deixou 208,6 — os +0,2 KB são a linha da rota do 3D na lista de telas, que fica na casca). O pedaço `ModalEtiquetas` (a janela, a etiqueta e o QR) tem **14,5 KB** comprimidos e só baixa no clique.

## O modo tablet

A conta do tablet vive presa ao `/tablet` (`CASA_DO_MODO.tablet.rotas` em `src/permissoes/telas.ts` só tem essa rota, por igualdade exata): ela **não abre** o endereço do QR — o guarda devolve para o `/tablet`. Recomendação: não abrir. O QR é lido pela câmera do celular de cada pessoa, que abre o navegador dela com o login dela; o tablet do setor continua sem navegação (D-06/D-28). Se o dono quiser o 3D no tablet, o caminho é um botão "Ver em 3D" dentro da janela do card do tablet (com volta para o quadro), não a rota solta.

## Rastros

Nenhum registro no banco de produção: toda a validação foi na vitrine (banco local, apagado quando o servidor parou). Os prints ficaram na pasta da mesa (fora dos commits) e os escolhidos em `Handoffs/imagens/sessao94/`.

## Rodada 2 (review r1, 24/12 ~01h–02h)

- **A chave no catálogo** (o ajuste da review): `producao.card.imprimir_etiquetas` em `src/permissoes/catalogo.ts` (Produção › Dentro do card, nível operador, `hoje` vazio como toda chave nova). O catálogo do banco foi gerado (`node scripts/permissoes/gerar.mjs`) num **arquivo novo**, `20261224135000_plt_94_catalogo.sql` (o da 88 já está ligado e não se reescreve; `ARQ_CATALOGO` aponta o novo). Ele traz, como todo catálogo gerado, o recálculo da conta pronta das pessoas (`permissoes_efetivas`): só o Admin completo e o dono ganham a chave.
- A porta `plt_fn_etiquetas_pecas` pergunta `fn_pode('producao.card.imprimir_etiquetas')` no caminho pelos cards (antes da régua de quem vê o card); os botões ("Etiquetas das peças" na janela do card, "Etiquetas" no quadro) usam `pode(perfil, …)`.
- Bateria: o bloco da 94 reaplica o catálogo da 94 (o bloco da 88 reaplica o dela fora da transação) e prova "sem a chave a porta recusa; com ela, passa" (os operadores recebem a chave como ajuste da pessoa). A matriz das permissões ganhou o caso da porta (`supabase/testes/permissoes/cenarios.mjs`).
- **Pergunta ao dono** (chat, 3 esperas de 10 min sem resposta): pôr a chave nos cargos que já veem o quadro (muda o cadastro dos cargos ao subir — recomendado) ou deixar só no Admin completo e liberar cargo a cargo no painel. Sem resposta, **o ramo fica no caminho que não mexe em dado** (nenhuma atualização de cargos escrita).
- Junção da rodada 2 da 93 (`aea3cd31`…`b532aa98`): nada na tabela das peças; o material na etiqueta continua "BRANCO TX" (a etiqueta não usa o `formatar.ts` dela).
- Lição: [[Memoria - Git Shell e Windows 2#E-501|E-501]] (um `cd` de novo).
- **O tropeço da bateria inteira** (3 rodadas para achar): no bloco sozinho a chave chegava ao operador; na bateria inteira, não. O diagnóstico mostrou a chave em **"tirada"** e um "abrir o modo tablet" em "dada" na pessoa recém-criada — é a **conversão antiga**, que só existe na bateria (o banco de verdade a apagou na SESSAO-81): ela converte quem nasce no meio da bateria pelo retrato de "hoje", e "hoje" não tinha a chave nova. O teste agora dá a chave pelo cargo do galpão **depois** de ligar a pessoa ao setor (a conversão roda de novo nesse gesto), zera os ajustes dos dois operadores e recalcula a conta pronta pela conta do motor. Bateria inteira final: só a falha antiga de tempo da SESSAO-79 (100 cards a 136 ms); permissões (207), espião (109) e varredura de escrita (38) verdes ([[Memoria - Git Shell e Windows 2#A-401|A-401]]). **Não afeta o banco de verdade.**
- Validação na vitrine (porta 5294; a 5194 e a 5197 estavam com outros processos): o operador da SECC sem a chave não vê "Etiquetas" no quadro nem "Etiquetas das peças" no card (`r2-01`); o Admin completo vê os dois e a janela abre com as 12 etiquetas do Aparador (`r2-02`, `r2-03`).
- Junções finais: a 93 na rodada 3 (`2ded6e1d`, que já traz a main de 24/12 com a 91 no ar) e a main (nada a mais). Conflitos só de acréscimo (a bateria, o espião, o esquema renumerado — a 94 é 67 e 68 —, a Ordem, os mapas, as lições).
- Estado final: `gerar.mjs --conferir` igual; tsc e lint verdes; 217 arquivos e 1.978 testes de tela; build com JS inicial 208,8 KB; **bateria do banco TUDO VERDE** (100 cards a 94 ms), **PERMISSÕES VERDES** (207, 6.992 chamadas da matriz), **ESPIÃO VERDE** (109), **VARREDURA DE ESCRITA VERDE** (38).


## Rodada 3 — a continuação (28/12/2026, ~21:35–23h): quem imprime

- **A resposta do dono** (28/12, 21:32, pelo Cowork): "Sim, pode seguir" — a chave de imprimir em todo cargo que já vê o quadro dos setores, e publicar. [[D-796 - Quem imprime as etiquetas e quem ve o card|D-796]] passou a **vigente**.
- **A main e a 93:** já estavam no ramo (a `origin/main` 2ffb2925 e a 93 em `2ded6e1d` são ancestrais do HEAD; a 93 ainda não está na main). Nada a juntar.
- **A atualização nova** `20261224150000_plt_94_cargos.sql` (muda dado, autorizada; a autorização com as palavras, o dia e a hora no comentário): um único comando — escolhe os cargos pela permissão (`producao.quadro.ver` ou `…ver_todos`), sem `'*'`, sem `modo` (tablet/TV/entregador ficam com o que a tela deles abre, D-608), não arquivados, que ainda não têm a chave; acrescenta a chave; grava um `cargo_editado` por cargo (sem autor, com motivo, antes e depois) na mesma instrução. O gatilho do cargo (`fn_cargo_mudou`) refaz a conta pronta respeitando extras e tiradas. Idempotente.
- **Carimbos:** 93 = 130000; 94 = 135000 (catálogo), 140000 (etiquetas), 150000 (cargos) — únicos, depois da 93. A 96 usa 100000/110000 (antes dos meus): é ela que se ajusta por cima (a ordem de hoje é 93 → 94 → 96). A 97 e a 98 não têm atualização do banco nos ramos delas.
- **A bateria:** o bloco da 94 ganhou "os cargos" — tira a chave de todos os cargos (a bateria já aplicou o arquivo no começo), cria um operador da SECC com a chave tirada à mão, zera os ajustes dos operadores (em modo réplica, por causa da conversão antiga que só existe na bateria — A-401), aplica o arquivo e prova: só os cargos que veem o quadro ganharam (o do galpão entre eles); o vendedor e o tablet não; nenhuma outra permissão mudou; nenhum ajuste de pessoa mudou; a trilha com um registro por cargo; a conta pronta do operador com a chave e sem ajuste; a porta recusa quem teve a chave tirada e o vendedor; a segunda rodada não muda nada. O `darAoGalpao(true)` que dava a chave à mão saiu do começo da prova da porta (o arquivo faz isso agora).
- **Tropeço:** a 1ª bateria rodou junto com os testes de tela e a vitrine e passou do tempo da ferramenta; três medidas de tempo (lista, sino, Integrações) falharam por máquina ocupada. Rodada de novo sozinha. Um `cd` para a própria mesa no comando da bateria (regra 20) — sem efeito fora, registrado aqui.
- **Vitrine** (porta 5394; o banco local aplica todos os arquivos, inclusive o dos cargos): o operador da SECC **sem ajuste nenhum** vê "Etiquetas" no quadro e "Etiquetas das peças" no card; a janela abre com 12 etiquetas (`r3-01`, `r3-03`, celular `r3-06`). A vendedora é devolvida do quadro e não abre Modelos (`r3-05`): nenhum botão de etiqueta.
- **O handoff:** o "como testar" sem o passo de dar a permissão à mão; o banco 3 com a autorização e as conferências de antes e depois; enxugado para caber nos 15 KB.
- **Estado final da rodada 3:** `gerar.mjs --conferir` igual (o catálogo do banco = o do site; esta rodada não mexe no catálogo); tsc e lint verdes; testes de tela 217 arquivos / 1.978 testes (um arquivo caiu por "tslib não encontrado" com a máquina ocupada e passou sozinho: 15/15); build verde, JS inicial 208,8 KB; bateria do banco: o bloco da 94 inteiro verde (8 provas novas dos cargos), única falha a medida antiga da SESSAO-79 (a lista "sem programação" 372 ms no banco de teste — não toca nada desta sessão; na rodada 2 passou com 94 ms); PERMISSÕES VERDES (207, 6.992 chamadas), ESPIÃO VERDE (109), VARREDURA DE ESCRITA VERDE (38); verificador do cofre com zero erro.
