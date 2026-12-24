---
titulo: "SESSAO-93 — diário de execução (o sistema puxa do FACTORY)"
tipo: execucao
data: 2026-12-23
atualizado: 2026-12-23
tags: [execucao, sessao-93, area/produtos, factory, pecas]
---

# 📓 SESSAO-93 — diário (23/12/2026, fila do Escritório)

Demanda: [[SESSAO-93 - Produtos - Puxar do Factory]] · handoff: [[handoff_2026_12_23_sessao93_produtos_puxar_do_factory]] · mapa: [[MOC - Produtos]] · banco: [[Banco - Produtos e Modelos]] · contrato: [[PLT - Pacote do Movel (contrato com o Factory)]].

## Numeração
93 livre na Ordem e na fila (a 91 e a 94 têm pedido; a 92 não apareceu em nenhuma pasta). Decisões **D-750…D-757** e lições **E-480 / A-380**: pulei de propósito o que as outras pastas já usam (D-727…D-742, E-474, A-375) para não colidir com a outra 91 e a 92 pedidas em paralelo. Atualização do banco `20261224130000` (depois da 89, 90, 91 `20261223210000` e 83 `20261223200000`).

## Linha do tempo
- **22:43** retrato da pasta `C:\FACTORY-dev` (35.092 arquivos) e do `%APPDATA%` do SketchUp/GreenCAM (não havia `%APPDATA%\GreenCAM`).
- **22:45** sonda: o leitor do FACTORY abre o Armário Multiuso sobre uma cópia provisória (dados e plugin), `APPDATA` próprio: 15 peças, forma 3D **idêntica byte a byte** ao exemplo da 88 (254.638 bytes). Carga do plugin ~1 s; leitura ~3–4 s; ficha da Carga ~3,7 s.
- **22:44–22:46** alguém abriu o SketchUp 2026 (logs do LayOut, `login_session.dat`, cache do navegador dele no `%APPDATA%` real) — não fui eu: meus processos rodam sem tela, por um minuto inteiro não roda nada meu, e o teste isolado (abaixo) não mexe no `%APPDATA%`.
- **22:49** o Cowork atualizou o plugin do FACTORY a pedido do dono (57 arquivos; `C:\FACTORY-dev\_antes-da-atualizacao-2026-12-23\LEIA.txt`). Novo retrato às 22:55.
- **22:56** prova isolada: rodar o puxador num móvel não muda nada no `%APPDATA%` real (só o "Recentes" do Windows e o Opera do navegador da fila).
- **22:57–23:00** 1ª rodada completa: 68 de 69 em 171 s.
- **23:05** outra atualização do FACTORY, pelo roteiro do Drive (46 arquivos da biblioteca; `_antes-da-atualizacao-2026-12-23-230551\LEIA.txt`). A rodada das 23:2x deu "3 mudaram" (os 3 closets da lista da atualização) — o "puxar de novo" funcionando de verdade.
- **23:31–23:39** saída refeita do zero sobre a biblioteca nova (para tudo nascer na versão 1, já que nada foi carregado em produção) e rodada de novo: **68 iguais**. Retrato antes/depois: `C:\FACTORY-dev` **igual** (`cmp`), `%APPDATA%` sem nada do SketchUp ou do GreenCAM.

## Frente 1 · o puxador (`scripts/produtos/puxar-do-factory/`)
- `ler_movel.rb` (um móvel, um processo — o FACTORY avisa que a DLL não aguenta dois arquivos): `LeitorCli.carrega` e TUDO dentro de `LeitorCli.so_leitura.com` (confere `ligada?`). Chama o código do FACTORY como os exemplos dele: `Nesting.paineis` (já com o `Colado`), `HcamModel.preencher` (furos, rasgos e é ele quem grava a forma via `Vis3d`), `PcpEtiquetas.poe` (colagem `col`/`cp`), `GcodeModel.scan` + `Vis3d.movel` (o número da peça), `MetalonCorte.coletar` (tubos), `CargaFicha.gera` (medidas e peso, ficha num arquivo provisório). Os `puts` do FACTORY são guardados e vão para o resumo.
- **O número:** a lista do FACTORY põe nas cópias de um mesmo componente o `v3` da primeira (`HcamModel.preencher`: `v3_da[persistent_id] ||=`). Por isso o puxador casa cada linha com a peça da varredura pela chapa (`persistent_id`) e, entre cópias, pela ordem — a mesma regra de `PcpEtiquetas.casa` — e confere medida (1,6 mm) e material com a peça da forma; número repetido ou que não bate → o móvel fica de fora.
- **Fitas:** `fita_geo` diz o lado (x0/x1/y0/y1) no desenho da chapa; o comprimento da borda sai da caixa da definição da chapa. Conferido no Armário Multiuso e na Mesa Executiva: o "C" do FACTORY (frente/fundo) são as bordas do comprimento (o sentido do veio). O comprimento troca com a largura quando `Nesting.veio_na_largura?` (ex.: as prateleiras de 300 × 428 do Closet 2CAB-1DIV-8PRAT): assim "1C" bate com o rótulo do FACTORY.
- `montar-pacote.mjs` (puro, testado), `puxar.mjs` (cópia provisória dos dados — só a biblioteca DOMOBY dentro de `moveis` — e do plugin; 3 processos por vez; versões pela saída anterior; validador da porta; `resumo.json`), `conferir-numeros.mjs` (a prova nos 5).
- Código de 8 letras = `MD5(caminho dentro de "moveis", minúsculas)[0,8]`, a regra do `carga/gera_todas.rb` do FACTORY; os 69 batem com o catálogo da 88.
- **Resultado (23:39):** 68 lidos, 1.036 peças (35 coladas em 6 mesas; 54 tubos em 6 mesas), 162,8 s para os 69 (leitor p50 5,4 s por móvel, de 2,5 a 16,1 s, 3 por vez). Pacote maior: 268 KB. **De fora:** Mesa de reunião com central de carregamento — a forma 3D mede 748 mm de altura e o modelo 718 (a ficha da Carga dá 718; a forma tem algo 30 mm acima, provavelmente a central de carregamento levantada).
- **A prova do número nos 5:** `conferir-numeros.mjs` → os 127 números batem com a forma 3D que já está no sistema (as listas de peças das formas são idênticas às da 89; a forma inteira é idêntica em 4 e no Balcão só a geometria mudou).

## Frente 2 · contrato 1.1 e banco
- `pacote-do-movel.ts`: `versao_formato` 1 ou 1.1; `pecas[].colagem` (só chapa); teto de 5.000 peças físicas; `pecasDaVersao` (qtd N → N linhas); `receberPacote` manda `pecas` ao banco; `OrigemVersao` + `puxada_factory`. A função `api` usa este arquivo → **publicar a `api`**.
- Migration (só estrutura): ver o bloco da 93 em [[Banco - Produtos e Modelos]]. Funções recriadas a partir da versão viva por roteiro (cortadas da 88/89) — onde aconteceu o E-480 (`$$` comidos pelo `replace`).
- **A guarda** só aceita peça com a marca da versão E na versão gravada nesta transação; no ensaio local (uma transação só) a segunda condição não pode ser provada — a primeira é.
- `supabase/functions/_shared/enviar-modelo.ts` (na leitura da demanda) é o envio de mensagem da Interleads — nada a ver com modelos de móvel; não mexi.

## Frente 3 · carga e tela
- `scripts/produtos/carga-puxada-factory.mjs` (`--seco`; com as variáveis, o seco pergunta ao banco novo/repetido/conflito).
- Tela: `ListaDePecas.tsx` (no detalhe, "Ver as peças" busca só no clique, 50 por vez; número, nome, medidas, material, "fita 2C + 1L", colagem D1/E1 com o texto por extenso para leitor de tela, "no 3D" abre o 3D com a peça marcada); `AbaModelos.tsx` ("Aprovar os selecionados" só no filtro "Esperando aprovação" e só para quem aprova; caixa por linha e "Marcar todos desta lista"; confirmação). `ROTULO_ORIGEM` "Puxada do FACTORY".
- Vitrine local `vitrine-s93/` (a da 89 + a carga puxada no lugar do exemplo). Prints em `Handoffs/imagens/sessao93/` (01–08). Feitos com a saída das 23:00 (1.037 peças, antes da atualização das 23:05).

## Testes
- `npm test`: ver o reporte (os novos: `src/produtos/puxarDoFactory.test.ts`).
- Bateria do banco: bloco `supabase/testes/blocos/sessao-93-pecas.mjs` (30 provas) — com `SAIDA_93` apontando a saída, carrega os 68 pacotes de verdade. 1ª bateria inteira (com o puxador rodando junto) falhou num teto de tempo da SESSAO-79 (331 ms); a 2ª, com a máquina parada: ver o reporte.
- Desempenho: peças da versão p50 5,7 ms / 5,0 ms (175 mil peças, pelo índice); lista com `pendente_id` 39,9 ms. Tela: 1 leitura por "Ver as peças" e por "Ver mais"; 1 por "Aprovar os selecionados"; nenhum relógio, nenhum `postgres_changes`.

## Resultado final dos testes (24/12, ~00:30)
- `tsc` e `npm run lint`: limpos · `npm test`: **213 arquivos, 1.932 testes** verdes · `npm run build`: verde; **JS inicial 208,7 KB** (a 90 entregou 208,6; +0,1 KB do texto novo da origem); o pedaço da tela de modelos 9,1 KB comprimido.
- Bateria do banco: o bloco da 93 (30 provas) verde com os 68 pacotes de verdade; a única falha da bateria inteira foi o teto de tempo da lista "sem programação" da SESSAO-79 (610 ms; já caía antes, registrado pela 91 — oscila com outras filas usando a máquina: 26 processos do Node no PC). As provas de permissão: 1ª rodada caiu em 2 conferências da entrega do dia por virar a meia-noite no meio do teste; rodada de novo às 00:1x: **207 conferências verdes** (a main também verde na mesma hora). Espião: **109 verdes** (a prova "sem tabela nova" ganhou a tabela das peças na lista de outras frentes, como a 88 fez) · escrita do espião: 38 verdes.
- Retrato final de `C:\FACTORY-dev` igual ao das 23:31 (depois da última atualização de terceiros); nenhum `%APPDATA%\GreenCAM` criado.

## Rodada 2 (24/12, 00:40–01:30) — os ajustes da revisão
- **A mesa de reunião com central de carregamento** (lida de novo, sobre uma cópia, e medida peça a peça na forma 3D): a estrutura de tubos vai de 0 a 717 mm; as quatro réguas do engrossado (E1) ficam de 717 a 732,5; o tampo, de 732,5 a 748. A central de carregamento (laterais 1.169 × 79, base, tampa, fundo) fica **embaixo** do tampo, de 653 a 732,5 mm. Os 30 mm são o tampo engrossado, não a central; a ficha da Carga dá 718 (o cadastro). Perguntei ao dono pelo chat às 00:49 (entrar com "medida a conferir" ou ficar de fora) — **sem resposta** até o fim. Esperei três vezes (~30 min). Como o pedido condiciona a entrada a a sobra ser a central (e não é), **a mesa ficou de fora**, com o motivo conferido no resumo. O caminho para ela entrar está pronto e testado (rodei com ela dentro: 18 peças, aviso "medida a conferir", altura 748 no pacote): a lista `MEDIDA_A_CONFERIR` em `puxar.mjs`, que só aceita depois de conferir a explicação (só a altura passa, a ficha bate, o tampo da lista é engrossado e a sobra não passa de duas espessuras do tampo + 1 mm). A folga de 15 mm dos outros não mudou.
- **Os 3 closets que estão na CNC** — pacote da biblioteca de antes das 23:05 (gerado da cópia de segurança `C:\FACTORY-dev\_antes-da-atualizacao-2026-12-23-230551\`, copiada para uma pasta provisória, com o mesmo plugin de 23/12) × pacote de agora (`comparar-pacotes.mjs`):
  - **Closet 2CAB-1DIV-4PRAT:** de 13 para 12 peças (saiu uma régua deitada de 669 × 80; as laterais passaram a ser as peças 11 e 12); peso 48,1 → 47,5 kg; base e tampo ganharam fita no segundo lado do comprimento (1C → 2C); mais furos na base (8 → 10) e nas réguas deitadas (4 → 6); as laterais com outra furação (17 e 13 furos).
  - **Closet 4GAV EMB-1CAB-1PRAT:** as mesmas 28 peças; base e tampo 1C → 2C; mais furos na base (6 → 8) e nas réguas deitadas (4 → 6); as laterais ganharam fita no 2º lado do comprimento e 1 furo a menos (23 → 22).
  - **Closet 4PRAT:** as mesmas 11 peças; base e tampo 1C → 2C; réguas deitadas 4 → 10 furos; laterais 18 → 21 furos e fita no 2º lado do comprimento.
  - **Os rasgos de fundo não mudaram em nenhum dos três.** No 2CAB-1DIV-4PRAT e no 4PRAT (fundo de 6,5 mm): rasgo de **7 mm de largura e 8 mm de fundo** na base, no tampo e nas duas laterais. No 4GAV EMB-1CAB-1PRAT (fundo de 3 mm e gavetas com fundo de 3 mm): rasgo de **3,5 mm de largura e 5 mm de fundo** na base, no tampo, nas laterais e nas peças das 4 gavetas. Os dois rasgos diferentes (5 e 8 mm) vêm de móveis com fundos de espessuras diferentes, e já eram assim antes da atualização.
- **A versão do FACTORY** no `resumo.json` (`factory_versao`) e no pacote (`origem.versao_programa`): o texto do `Plugins\greencam\versao.txt` — "versão 0.1.0 · montado em 23/12/2026 20:09 · 10e86b2". Fora da impressão do conteúdo (trocar só o programa não cria versão).
- **O material na lista de peças** como o 3D mostra ("BRANCO TX", sem o sublinhado); o código continua guardado como veio.
- **A saída refeita do zero** (01:02–01:08, com a mesa dentro: 69 de 69, 1.054 peças, 164 s; de novo, 69 iguais). Depois, com a mesa de fora de novo: o pacote dela apagado da saída e uma rodada → **68 lidos, 68 iguais, 1.036 peças** (35 coladas, 54 tubos); os 5 do 3D batem; retrato de `C:\FACTORY-dev` igual antes/depois; `%APPDATA%` sem nada do SketchUp ou do GreenCAM.
- Lição repetida: o E-15 (escape `\u…`/`\r` desfeito ao editar pelo terminal) estragou uma linha do `puxar.mjs` num commit intermediário; consertado no commit seguinte com o texto montado por `String.fromCharCode(92)` e conferido com `node --check`.
- **O material** também no quadro de resumo e na tabela "o que muda" do detalhe (mesma tela): "BRANCO TX", "PINT ESTRU PRETO FOSCO". Prints `Handoffs/imagens/sessao93/09-r2-…` e `10-r2-…` (vitrine local com os 68).
- **Testes da rodada 2 (24/12, 01:08–01:45):** bateria do banco inteira, com a máquina menos ocupada e os pacotes de verdade (ainda com a mesa dentro, 69): migrations **TUDO VERDE**, permissões **207 verdes**, espião **109 verdes**, escrita do espião **38 verdes** — zero falha (as falhas de tempo das rodadas anteriores, da 38, 79 e 82d, não voltaram). Depois, o bloco da 93 de novo com os 68 finais: verde (68 versões, 1.036 peças). `tsc` e lint limpos; `npm test` **213 arquivos, 1.933 testes** verdes; build verde, JS inicial 208,7 KB, pedaço dos modelos 9,2 KB.
