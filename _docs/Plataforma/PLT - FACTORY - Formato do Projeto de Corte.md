---
titulo: "PLT - FACTORY - Formato do Projeto de Corte (o .factorypcp)"
tipo: nota
area: [produtos, kanban-producao]
atualizado: 2026-12-24
tags: [plataforma, factory, corte, formato, area/produtos, area/kanban-producao]
---

# O projeto de corte do FACTORY (o `.factorypcp`, formato `factory-pcp` versão 2)

> Lido na [[SESSAO-96 - Corte no Card|SESSAO-96]] (24/12/2026) a partir dos 9 projetos de `G:\Meu Drive\FACTORY\Projetos` (só leitura) e dos anexos da sessão. Para as próximas: o consumo de MDF e o plano no sistema partem daqui. O leitor único: `supabase/functions/_shared/projeto-factory.ts` (a porta, o roteiro do PC e os testes usam o mesmo). Decisões: [[D-800 - O corte do FACTORY aparece no card e a chapa cortada se marca no sistema|D-800]] · [[D-809 - Seis tabelas novas para os cortes o leve no banco o pesado no armario|D-809]].

## Onde mora

- `FACTORY\Projetos\<código> <nome>\<código> <nome>.factorypcp` — JSON de 50 KB a 1 MB. Ao lado: `CNC\`, `SECCIONADORA\`, `Etiquetas\`, `FURACAO\<código>-G<n>\` (os programas da furadeira, com um `.csv` que liga programa e peça) e, às vezes, `.aberto-<PC>.json` (a trava de quem está com o projeto aberto — **não** é projeto).
- `FACTORY\Projetos\factory_pcp_pastas.json`: as **pastas da tela** do FACTORY (não são pastas do disco). `pastas[] = {id, nome, pai}` e `onde{"proj/<código>": id}`. É aqui que mora a pasta "Minimarcenaria".
- `factory_pcp_numero.json`: o último código usado (`{"ultimo": 70}`).
- A pasta é da conta do dono; o Parizot salva nela. **É só leitura para o sistema.**

## O que interessa no arquivo

| Caminho | O quê |
|---|---|
| `formato`, `versao` | `"factory-pcp"`, `2` |
| `projeto.cod`, `.nome`, `.data` | o código ("0069"), o nome digitado ("0069 14218" — **a única ligação com o pedido**), a data de salvar ("23/12/2026 16:52") |
| `projeto.estado.planos.cnc` / `.sec` | um plano por máquina; **pode faltar** (o 0019 não tem `sec`) |
| `planos.<m>.pecas{id}` | as peças (os dois planos trazem o mesmo dicionário): `nome`, `l`, `w`, `esp`, `mat`, `cont` (contorno na posição zero), `ops` (furos `f` e rasgos `l`, com o lado `s`), `etq` |
| `etq.mov` | o nome do móvel — **repete** em módulos diferentes (os 3 do Closet do 14214) |
| `etq.v3` | `<chave do móvel>-<número da peça>`: **o começo separa um móvel do outro** |
| `etq.fb` | a fita de cada lado: `f` = C1, `t` = C2, `e` = L1, `d` = L2 (ex.: "19x045mdf freijo placas") |
| `planos.<m>.grupos[]` | um por material e espessura: `mat`, `esp`, `veio`, `cx`, `cy`, `chapas[]` |
| `chapas[]` | `x`, `y` (a medida), `sobra` (verdadeiro = usa retalho), `_num` (numera **por grupo**: dois materiais têm cada um a sua chapa 1), `_inf.t` ("sobra 1835×2428", "sem sobra"), `cort`/`cem`/`rid` (marca do Parizot — em 23/12 nenhuma), `pecas[]` |
| `chapas[].pecas[]` | `id`, `ang` (giro em graus), `dx`, `dy` (posição, mm), `lado` (A ou B: a face para cima), `_g.cont` (o contorno já no lugar — **às vezes falta**) |
| `projeto.tempo` | **previsão** (`aferido: false`): `total` (s) = operação + carregar; `carga_chapa`; `chs[] = [número, material, espessura, operação]` — só a CNC; a seccionadora não tem tempo |

- **Chapa sem peça existe e não conta** (o 14218 tem uma chapa 2 vazia de freijó e uma de TX vazia).
- **O nome do material é o código** (`MDF_FREIJO_PLACAS`): a cor é o começo; a marca, o fim (`PLACAS` = Placas do Brasil, `GREENPLAC`, `DURATEX`…) — a mesma regra do FACTORY (`nomeDoMaterial`).

## A conta do lugar da peça (quando falta o `_g.cont`)

Do contorno de origem (`pecas{id}.cont`): **lado B espelha na largura** (`x → maior x − x`), depois **gira `ang` graus** (anti-horário, eixo y para cima) e **desloca `dx, dy`**. Conferida em 1.381 de 1.381 peças que trazem `_g.cont` (A-410). O eixo do desenho é o do FACTORY: x para a direita, **y para cima** (a origem no canto de baixo, à esquerda).

## Os números que batem (o teste)

| Projeto | CNC | Seccionadora | Tempo da CNC |
|---|---|---|---|
| 0069 14218 | 1 chapa (retalho), 10 peças | 1 chapa, 1 peça | 832,7 s ≈ 14 min |
| 0068 14214 e nicho duplo | 4 chapas (uma retalho), 49 peças; 4 móveis (3 com o mesmo nome) | 1 chapa, 7 peças | 3.451 s ≈ 58 min (a soma das chapas) |

## O que o sistema guarda (SESSAO-96)

- **No banco, só o leve:** o projeto, uma linha por chapa com peça (máquina, ordem, número, material, espessura, medida, retalho, peças, tempo previsto, os móveis que ela leva, o texto da sobra) e um resumo pequeno (sem nome de móvel da Minimarcenaria). [[Banco - Cortes do FACTORY]].
- **No armário privado `plt-cortes`:** o desenho (as chapas com as peças no lugar) e as peças, compactado, um arquivo por versão (2 a 16 KB).
- **A impressão digital** conta as chapas, os móveis e o desenho — a hora de salvar e a do cálculo não.
- **Não guarda** os furos e rasgos (`ops`) nem a fita (está no pesado só o `fb`): a etiqueta (96b) e o consumo vão precisar ler mais.
