---
titulo: "Pacote do móvel — o contrato com o FACTORY (versão 1)"
tipo: referencia
data: 2026-12-22
atualizado: 2026-12-23
tags: [plataforma, api, factory, produtos, contrato, area/produtos]
---

> [!info] Origem
> O contrato decidido pelo dono com o Cowork (anexo da [[SESSAO-88 - Produtos - Pacote do Movel e Porta do Factory|SESSAO-88]], 22/12/2026), **implementado como está**. As diferenças que a implementação precisou fixar estão no fim, em "O que a SESSAO-88 fixou" (provisórias, para o dono). O exemplo válido: `scripts/produtos/exemplo-pacote-v1.json` (o Armário Multiuso com a forma 3D). O validador único: `supabase/functions/_shared/pacote-do-movel.ts`. A porta: [[PLT - API Aberta]]. A área: [[MOC - Produtos]].

# Pacote do móvel — o contrato entre o FACTORY e o sistema Domoby (versão 1, 22/12/2026)

> Escrito para quem programa o exportador do FACTORY. Diz o que o FACTORY manda, por onde e o que o sistema responde. O sistema não lê arquivo do SketchUp; só recebe este pacote.

## 1. A ideia em quatro linhas

1. **O FACTORY desenha e exporta.** O sistema Domoby calcula: plano de corte, custo, carga do caminhão e o 3D.
2. **A conversa é de mão única:** o FACTORY empurra o pacote; o sistema recebe. Sem internet, o FACTORY guarda e manda depois.
3. **Um móvel, um pacote.** Cada pacote é uma versão daquele modelo.
4. **O pacote que chega fica esperando aprovação** de uma pessoa no sistema. Só depois vale para corte, custo e carga.

## 2. Por onde mandar

- **Endereço:** `POST <endereço do sistema>/functions/v1/api/modelos`. O dono do sistema passa o endereço.
- **Chave:** cabeçalho `X-Chave-API: <chave>`. É uma chave própria para modelos, criada pelo dono em Configurações e mostrada uma vez só. Ela serve só para mandar modelos e consultar a situação deles; não lê nem mexe em mais nada.
  - Guarde a chave na configuração da instalação do FACTORY, nunca no código nem em arquivo que viaja.
- **Corpo:** o pacote em JSON, UTF-8, `Content-Type: application/json`. Até **4 MB**.
- **Consultar a situação:** `GET <endereço>/functions/v1/api/modelos/<codigo>`, com a mesma chave. Responde a última versão recebida (situação e, se recusada, o motivo) e a versão aprovada que vale hoje.

### Respostas

| Código | Quando | Corpo |
|---|---|---|
| 201 | Pacote novo recebido | `{ "codigo", "versao", "situacao": "pendente" }` |
| 200 | O mesmo pacote já tinha chegado; nada mudou | `{ "codigo", "versao", "situacao", "repetido": true }` |
| 401 | Chave errada, revogada ou ausente | `{ "erro" }` |
| 403 | A chave não é de modelos | `{ "erro" }` |
| 409 | A versão é menor ou igual à última recebida, com conteúdo diferente | `{ "erro", "ultima_versao" }` |
| 413 | O pacote passou do tamanho máximo | `{ "erro" }` |
| 422 | O pacote não segue este contrato | `{ "erro", "campo" }`: o campo que falhou e o que fazer |
| 429 | Envios demais em pouco tempo | `{ "erro", "tente_em_segundos" }` |

Mandar o mesmo pacote duas vezes é seguro: o sistema reconhece pelo conteúdo e não duplica nada.

## 3. O pacote

```json
{
  "formato": "domoby-movel",
  "versao_formato": 1,
  "origem": { "programa": "FACTORY", "versao_programa": "2026.12.16", "instalacao": "fabrica-01" },
  "modelo": {
    "codigo": "add64211",
    "nome": "Balcão 2PT",
    "linha": "DOMOBY/Balcões",
    "versao": 2,
    "alterado_em": "2026-12-22T10:15:00-03:00"
  },
  "medidas_mm": { "largura": 800, "altura": 852, "profundidade": 420 },
  "peso_kg": 28.3,
  "pecas": [
    {
      "ref": 1, "nome": "lateral direita", "qtd": 1, "tipo": "chapa",
      "comprimento_mm": 836.5, "largura_mm": 404, "espessura_mm": 15.5,
      "material": "BRANCO_TX", "veio": false,
      "fitas": { "c1": "FITA_BRANCO_TX_22", "c2": null, "l1": "FITA_BRANCO_TX_22", "l2": null },
      "usinagens": []
    },
    {
      "ref": 7, "nome": "porta", "qtd": 2, "tipo": "chapa",
      "comprimento_mm": 816, "largura_mm": 396, "espessura_mm": 15.5,
      "material": "BRANCO_TX", "veio": false,
      "fitas": { "c1": "FITA_BRANCO_TX_22", "c2": "FITA_BRANCO_TX_22", "l1": "FITA_BRANCO_TX_22", "l2": "FITA_BRANCO_TX_22" },
      "usinagens": []
    }
  ],
  "ferragens": [ { "codigo": "DOB_METALNOX_C4F", "nome": "Dobradiça caneco 35 mm", "qtd": 4, "unidade": "un" } ],
  "consumos": [ { "codigo": "FITA_BRANCO_TX_22", "nome": "Fita de borda branca 22 mm", "qtd": 6.4, "unidade": "m" } ],
  "forma3d": null,
  "ficha_transporte": null,
  "foto_png_base64": null
}
```

### Campos

| Campo | Obrigatório | O que é |
|---|---|---|
| `formato` | sim | Sempre `"domoby-movel"`. |
| `versao_formato` | sim | Sempre `1` nesta versão do contrato. |
| `origem.programa` / `versao_programa` / `instalacao` | sim | Quem gerou. Texto curto (até 60). |
| `modelo.codigo` | sim | **Identidade permanente do modelo.** Letras minúsculas, números e hífen, de 4 a 40. Nunca muda e nunca é reusado (ver a regra 1). |
| `modelo.nome` | sim | Nome do móvel, até 120. Texto puro. |
| `modelo.linha` | não | A pasta da biblioteca (`DOMOBY/Balcões`). Até 120. |
| `modelo.versao` | sim | Inteiro a partir de 1. Sobe 1 a cada mudança mandada. |
| `modelo.alterado_em` | sim | Data e hora da mudança, com fuso. |
| `medidas_mm` | sim | Largura, altura e profundidade do móvel **montado**, em milímetros. |
| `peso_kg` | sim | Peso do móvel montado, em quilos. |
| `pecas` | sim | Tudo o que é cortado: chapas e tubos. Pode ser vazia só em pacote de teste (ver 5). Até 2.000 linhas. |
| `pecas[].ref` | sim | Número da peça no modelo: **o mesmo que vai na etiqueta e no QR**. Único dentro do pacote. |
| `pecas[].nome` | sim | Até 80. |
| `pecas[].qtd` | sim | Quantas peças iguais (mesmo nome, medidas, material, fitas e usinagens) o móvel leva. |
| `pecas[].tipo` | sim | `"chapa"` ou `"tubo"`. |
| `comprimento_mm`, `largura_mm`, `espessura_mm` | chapa | Medida de corte. **O comprimento é sempre a medida no sentido do veio** (regra 3). |
| `veio` | chapa | `true` = a peça não pode girar no plano de corte. `false` = pode. |
| `fitas` | chapa | Material da fita em cada lado: `c1`, `c2` (os dois lados do comprimento), `l1`, `l2` (os dois lados da largura); `null` = sem fita. |
| `perfil`, `parede_mm`, `comprimento_mm` | tubo | Perfil (`"20x20"`, `"30x20"`), parede e comprimento de corte. Exemplo de uma linha de tubo: `{ "ref": 9, "nome": "travessa da base", "qtd": 2, "tipo": "tubo", "perfil": "20x20", "parede_mm": 1.2, "comprimento_mm": 760, "material": "METALON_PRETO" }`. |
| `material` | sim | O código do material no FACTORY (`BRANCO_TX`). O sistema faz a ligação com o insumo do Tiny. |
| `usinagens` | não | Furos, rasgos e rebaixos da peça. Na versão 1 vai **no formato que o FACTORY já usa**; o sistema guarda e ainda não lê (ver 6). Até 500 por peça. |
| `ferragens` | sim | Dobradiças, corrediças, puxadores, pés. Código do FACTORY, nome, quantidade e unidade (`un`, `m`, `kg`, `ml`). Pode ser vazia. |
| `consumos` | não | O que se gasta por quantidade: fita em metros, cola, parafusos. |
| `forma3d` | não | A forma 3D leve, **no formato do visualizador do FACTORY** (versão 3, com `malhas`, `itens`, `cores`, `pecas`, `mov`). Até 3 MB. |
| `ficha_transporte` | não | A ficha da Carga (cubos, peso, partes que não aguentam peso). Obrigatória antes da etapa do caminhão. |
| `foto_png_base64` | não | Miniatura PNG em base64, até 300 KB (cerca de 420 px). |

## 4. Regras

1. **O código nunca muda.** Renomear, mover de pasta ou mudar o móvel não troca o código; só a versão sobe. Um móvel novo ganha código novo.
   - **Os 69 modelos da pasta DOMOBY já entraram no sistema como rascunho com o código da ficha da Carga** (as 8 letras do catálogo, como `add64211` para o Balcão 2PT). Na primeira exportação, o FACTORY deve gravar esse mesmo código dentro do modelo e usá-lo dali em diante.
   - Se um código novo chegar para um móvel que já existe, o sistema permite unir os dois na hora de aprovar, mas é trabalho manual: evite.
2. **A versão só sobe.** Mesma versão com o mesmo conteúdo = repetido (200). Mesma versão com conteúdo diferente = recusado (409).
3. **Medidas em milímetros, peso em quilos, ponto como separador decimal.** O comprimento da chapa é a medida no sentido do veio, como o FACTORY já faz.
4. **Peças iguais vão numa linha só**, com `qtd`.
5. **Pacote sem peças** só é aceito com a origem marcada como teste; não pode ser aprovado.
6. **Usinagens:** a versão 2 deste contrato vai fechar o formato antes da etapa da CNC. Até lá, mande o que o FACTORY tem: o sistema guarda tudo, para não ser preciso exportar a biblioteca de novo depois.
7. **Nunca mande preço.** O custo e o preço são calculados pelo sistema.
8. **Nunca mande dado de cliente**: nome, pedido, endereço ou telefone.
9. **Texto é texto puro.** Nada de HTML; o sistema mostra como texto.

## 5. O que acontece depois que o pacote chega

- **Entra como "esperando aprovação".** Alguém com permissão confere no sistema (o que mudou em relação à versão aprovada) e aprova ou recusa.
- **Recusado:** a consulta da situação devolve o motivo; corrija e mande uma versão nova.
- **Aprovado:** passa a valer. A versão aprovada antes continua valendo até a nova ser aprovada.
- **Duas versões esperando:** a mais antiga é substituída pela mais nova.
- O sistema liga cada modelo aos produtos do Tiny que ele representa (um modelo serve para todas as cores).

## 6. O que vem na versão 2

- O formato fechado das usinagens, antes da etapa da CNC.
- A ficha de transporte obrigatória, antes da etapa do caminhão.
- A versão 1 continua aceita por um tempo combinado com o dono.

## O que a SESSAO-88 fixou (o contrato não dizia — ⏳ provisório, ver [[D-703 - O contrato do pacote do movel versao 1|D-703]])

1. **"Pacote de teste"** (regra 5) = `origem.instalacao` igual a `"teste"`. Sem peças e sem isso → 422 no campo `pecas`. O de teste entra como **rascunho** (não pode ser aprovado).
2. **A carga inicial usa a versão 0** (o retrato antes da 1ª exportação): assim a **versão 1** do FACTORY entra normalmente por cima do rascunho, com o mesmo código ([[D-702 - A carga inicial so a pasta DOMOBY como rascunho versao 0|D-702]]). Se o FACTORY já tiver mandado, a carga pula o código.
3. **A resposta do GET** é `{ codigo, modelo, ultima: { versao, situacao, recebida_em, motivo }, aprovada: { versao, codigo, aprovada_em } | null }` (`motivo` só quando recusada; `modelo` é o código que vale, diferente quando houve "Unir"). Código que não existe → **404**.
4. **Corpo que não é JSON em UTF-8 → 422** com `campo: "(corpo)"`. Rota desconhecida → 404.
5. **Faixas** que o contrato não dava: medidas do móvel até 10.000 mm; peso até 2.000 kg; chapa até 6.000 mm, espessura até 100 mm; tubo até 12.000 mm, parede até 20 mm; `qtd` da peça inteira de 1 a 10.000; `ref` inteira ≥ 1; ferragens e consumos até 500 linhas, `qtd` > 0; `material` até 60 letras; `perfil` até 20. Os `consumos` usam as mesmas unidades das ferragens (`un`, `m`, `kg`, `ml`). Número tem que ser número (nada de `"28,3"`). Texto com quebra de linha ou tabulação → 422.
6. **Campos desconhecidos** em qualquer nível que o contrato descreve → 422 com o campo. Dentro de `usinagens`, `forma3d` e `ficha_transporte` vale tudo (o sistema guarda e não lê), só com os tetos: `forma3d` precisa de `"v": 3`, `malhas` e `itens`.
7. **Teto de tamanho**: o pacote acima de 4 MB, a forma 3D acima de 3 MB, a foto acima de 300 KB ou a ficha acima de 100 KB → **413**. A foto precisa ser PNG de verdade (a assinatura do arquivo).
8. **Limite de envios: 20 por minuto por chave** (todo POST conta, inclusive os recusados) → 429 com `tente_em_segundos` ([[D-708 - Os tetos do pacote e o limite de 20 envios por minuto|D-708]]).
9. **A impressão digital** é do conteúdo canônico (as chaves em ordem; espaços e ordem das chaves não contam; a ordem das listas conta).
10. **A miniatura** vai para o armário público das fotos de produto ([[D-704 - A miniatura do modelo mora no armario publico das fotos|D-704]]); o pacote, compactado, no armário privado.

## O que a SESSAO-89 acrescentou (23/12/2026)
- **A forma 3D também é guardada à parte** ([[D-721 - A forma 3D e guardada tambem a parte|D-721]] ⏳): ao receber um pacote com `forma3d`, o sistema grava um arquivo só com a forma (`formas/<código>/v<versão>-<impressão da forma>.json.gz`, no armário privado) e a versão guarda onde está. O pacote inteiro continua guardado como chegou. Nada muda para o FACTORY.
- **A forma passa a ser conferida no formato que o visualizador lê** (`supabase/functions/_shared/forma3d.ts`, o mesmo validador da porta e da tela): cada índice dentro da lista dele (forma, peça, cor, ponto), cada número de verdade, a cor com 3 ou 4 números, o movimento com "c" (gaveta) ou "g" (porta). Campo a mais **continua aceito**. Forma quebrada → 422 com o campo (ex.: `forma3d.itens[0][0]`). As 5 formas do FACTORY de 14/12 e o exemplo passam.

## Versão 1.1 — o que a SESSAO-93 acrescentou (23/12/2026 · ⏳ [[D-753 - A colagem da peca entra no contrato como versao 1.1|D-753]])
O que veio na versão 1 **continua valendo**: um pacote com `"versao_formato": 1` segue aceito do mesmo jeito.
- **`versao_formato`** aceita `1` ou `1.1`.
- **`pecas[].colagem`** (opcional, só na peça de chapa): `{ "tipo": "D" | "E", "par": n }`. **D = duplado** (duas chapas da mesma cor coladas face com face), **E = engrossado** (chapa com régua colada por baixo, rente à borda) — os termos do Parizot; "chapeado" não se usa. `par` (inteiro ≥ 1) junta as peças coladas umas nas outras: as de mesmo número. Exemplo: `"colagem": { "tipo": "E", "par": 1 }`. Colagem com outro tipo, sem o par, com campo a mais ou numa peça de tubo → 422 com o campo.
- **Teto novo:** a soma das quantidades (as peças físicas) até **5.000** por móvel → 422 em `pecas`.
- **Uma linha por peça física** (qtd 1, cada uma com a sua `ref`) é aceito e é o que o puxador manda: a `ref` é o número da peça na forma 3D — o mesmo da etiqueta e do QR. A regra 4 ("peças iguais numa linha só") continua valendo para quem manda pela porta; no banco, cada linha com quantidade N vira N peças (cópias 1…N, o mesmo número).

**A origem nova "Puxada do FACTORY"** ([[D-750 - O sistema puxa os dados do FACTORY rodando o codigo dele no PC do dono|D-750]]): o sistema também recebe os pacotes do **puxador** (`scripts/produtos/puxar-do-factory/`), que roda o leitor do FACTORY no PC do dono e passa cada pacote pelo mesmo validador da porta. A porta continua existindo; deixou de ser o caminho principal. As peças de cada versão viram linhas no banco ([[D-754 - As pecas viram linhas no banco uma por peca fisica|D-754]]).
