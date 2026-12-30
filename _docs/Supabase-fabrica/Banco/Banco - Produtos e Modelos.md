---
titulo: "Banco - Produtos e Modelos"
tipo: banco
area: [produtos]
atualizado: 2026-12-23
tags: [banco, supabase, area/produtos, factory]
---

# 🧬 Banco - Produtos e Modelos

> Os modelos do FACTORY (Fábrica › Produtos). Nasceu na [[SESSAO-88 - Produtos - Pacote do Movel e Porta do Factory|SESSAO-88]] ([[D-718 - Tres tabelas novas para os modelos|D-718]]). O contrato do pacote: [[PLT - Pacote do Movel (contrato com o Factory)]]. Mapa: [[MOC - Produtos]].

## SESSAO-88 · o pacote do móvel e a ligação com o Tiny (22/12/2026 — ✅ ligada no banco real pela fila em 23/12/2026)

Atualizações: `20261222100000_plt_88_catalogo.sql` (GERADA: o catálogo com as 3 permissões `produtos.modelos.ver`, `.aprovar`, `.ligar`, grupo `produtos`, nível admin) e `20261222110000_plt_88_modelos.sql` (só estrutura; nenhuma linha que já existe muda).

**`plt_chaves_api.escopo`**: a regra sem nome `plt_chaves_api_escopo_check` sai; entra `plt_chaves_api_escopo_ck` (`leitura`, `escrita`, `modelos`), validada. As chaves que existem não mudam.

**`plt_modelos`** (uma linha por código — a identidade permanente; RLS ligada, nenhum grant: só as portas)

| Coluna | O quê |
|---|---|
| `id` bigint identity | |
| `codigo` text, único | `^[a-z0-9-]{4,40}$` |
| `nome`, `linha`, `situacao`, `chegou_em`, `foto_caminho`, `ultima_versao_id`, `versao_pendente_id`, `versao_aprovada_id` | **projeção** das versões — só o gatilho `plt_modelo_versoes_projetar` (`plt_privado.fn_modelo_projetar`) escreve (M-13) |
| `nome_normal` | gerada: `plt_privado.fn_modelo_nome_normal(nome)` (minúsculas, sem acento, sem medidas, "3PT" = "3 portas"); índice **GiST** trigram (`plt_modelos_nome_gist_idx`) — a busca e o "mais parecido" (`<->`) |
| `produtos_ligados` int | projeção das ligações vivas (gatilho `plt_modelo_produtos_contar`) |
| `unido_a_id`, `unido_por`, `unido_em` | a união ("Unir"): o código foi unido a outro modelo |
| `criado_em`, `espiao` | |

Índices: o da lista (`chegou_em desc, id desc` onde não unido) e os parciais de cada filtro (esperando, aprovados, situação, sem produto), mais um em cada chave estrangeira. Trava: não se apaga (`plt_modelos_guarda`).

**`plt_modelo_versoes`** (uma por pacote recebido)

| Coluna | O quê |
|---|---|
| `modelo_id` → `plt_modelos` | muda só pela união (`plt.modelo_unir`) |
| `codigo_recebido`, `versao` | únicos juntos; versão 0 só da carga inicial |
| `situacao` | `rascunho` · `pendente` · `aprovada` · `recusada` · `substituida`; anda só para a frente (pendente → aprovada/recusada/substituída; aprovada → substituída); **uma pendente e uma aprovada por modelo** (índices únicos parciais) |
| `origem` | `factory` · `carga_inicial` · `teste` |
| `nome`, `linha`, `alterado_em` | do pacote |
| `impressao` | sha256 do conteúdo canônico (a idempotência) |
| `tamanho_bytes` | o tamanho do corpo (≤ 4 MB) |
| `arquivo_caminho` | `pacotes/<código>/v<versão>-<impressão16>.json.gz` no armário privado **`plt-modelos`** |
| `foto_caminho` | `modelos/<código>/v<versão>-<impressão16>.png` no armário público **`plt-imagens`** ([[D-704 - A miniatura do modelo mora no armario publico das fotos|D-704]]) |
| `resumo` jsonb (≤ 8 KB; ~0,4–0,6 KB) | medidas, peso, peças (linhas, total, chapas, tubos), m² por material e espessura, metros por perfil, ferragens, consumos, usinagens, tem forma 3D/ficha/foto |
| `chave_id` → `plt_chaves_api` | quem mandou (nulo na carga) |
| `recebida_em`, `decidida_por`, `decidida_em`, `motivo` | |

Trava `plt_modelo_versoes_guarda`: o conteúdo nunca muda; não se apaga (vale para a chave de serviço — M-14).

**`plt_modelo_produtos`** (a ligação com `public.produtos.tiny_id` — **sem chave estrangeira** para a tabela da integração): `modelo_id`, `produto_tiny_id`, `pela_sugestao`, `ligado_por`, `ligado_em`, `desligado_por`, `desligado_em`. Um produto, uma ligação viva (`plt_modelo_produtos_um_modelo_uq`). Desligar só grava `desligado_*` (trava `plt_modelo_produtos_guarda`).

**Modo espião:** as três entram em `plt_privado.fn_espiao_tabelas()` (recriada da versão da 82b + 3 linhas), com a marca e o guarda; toda porta lê com o filtro.

**Portas da API (só a chave de serviço):** `plt_fn_modelo_api_vez(chave)` (o limite: 20 POST por minuto por chave, contados no registro), `plt_fn_modelo_conferir(codigo, versao, impressao)` (novo · repetido · conflito, antes de subir o arquivo), `plt_fn_modelo_receber(p jsonb)` (grava a versão; trava por código; repetido; conflito = erro `P0409` com a última versão no detalhe; a pendente antiga vira substituída; registro `modelo_recebido`), `plt_fn_modelo_api_registrar(...)` (o registro de cada chamada: `modelo_api` com a chave, o método, o código, a versão, o status e o resultado — nunca o corpo), `plt_fn_modelo_situacao(codigo)` (o GET do FACTORY), `plt_fn_modelos_cobertura()` (para o handoff: com modelo, com sugestão, a lista sem nada).

**Portas da tela (`authenticated`, nunca o visitante):** `plt_fn_modelos_lista(busca, filtro, cursor_em, cursor_id, limite)` (por cursor, 50; + quantos esperam) · `plt_fn_modelo_detalhe(id)` · `plt_fn_modelo_aprovar(versao_id)` · `plt_fn_modelo_recusar(versao_id, motivo)` · `plt_fn_modelo_ligar(modelo_id, tiny_ids[], pela_sugestao)` · `plt_fn_modelo_desligar(modelo_id, tiny_id)` · `plt_fn_modelo_unir(modelo_id, destino_id)` · `plt_fn_modelos_produtos(busca, sem_modelo, cursor_desc, cursor_id, limite, parecido_com)`. Registros: `modelo_aprovado`, `modelo_recusado`, `modelo_ligado`, `modelo_desligado`, `modelo_unido`.

**Ensaio ×100** (7.000 modelos, 30.000 versões, 21.400 móveis do Tiny, banco local): as três tabelas crescem ~48 MB (~1,6 KB por versão com os índices) — no tamanho real, menos de 0,5 MB. Lista p50 18 ms; esperando 18 ms; busca 22 ms; detalhe 4 ms; produtos do Tiny 85 ms (1ª página com as contas) e 76 ms (busca sem modelo) — ↪️ review r1: a sugestão uma vez por nome da página (era 117 e 276 ms) — a tabela da integração não tem índice de nome (ver a dívida da 88 na [[PLT - Lei de Desempenho - Dividas e Andamento 4]]).

## SESSAO-89 · a forma 3D num arquivo próprio (23/12/2026 — ✅ ligada pela fila em 23/12/2026 16:26)

Atualização: `20261223100000_plt_89_forma3d.sql` (só estrutura; nenhuma linha que já existe muda — o caminho da forma das versões 0 dos 5 modelos entra depois pelo roteiro `scripts/produtos/carga-3d-inicial.mjs`, autorizado pelo dono em 23/12, 10:50).

**`plt_modelo_versoes.forma3d_caminho`** text (nova, vazia em todas): onde está a forma 3D desta versão — `formas/<código>/v<versão>-<impressão16 da forma>.json.gz` no armário privado **`plt-modelos`**. Regra `plt_modelo_versoes_forma3d_ck` (o formato do caminho, ≤ 300). Índices: `plt_modelo_versoes_forma3d_uq` (único, onde não nulo — a regra do armário procura por ele) e `plt_modelo_versoes_com_3d_idx` (`modelo_id, recebida_em desc, id desc` onde não nulo — "tem 3D?" e "a mais nova com 3D").

**A guarda** (`plt_privado.fn_modelo_versao_guarda`, recriada da 88): a ÚNICA exceção nova — `forma3d_caminho` pode ir de nulo para um caminho, uma vez, se `origem = 'carga_inicial'` ([[D-726 - A excecao na guarda da versao por a forma onde nao havia|D-726]] ⏳). Tirar, trocar, pôr em versão do FACTORY ou junto com outra mudança: barrado (vale para a chave de serviço).

**Funções novas:** `plt_privado.fn_modelo_forma3d_vale(modelo_id)` (a versão do 3D que vale: a aprovada com forma; senão a mais nova com forma — o espião filtra; privada) · `plt_privado.fn_forma3d_pode_ler(nome)` (a regra do armário: o arquivo é de uma versão que a pessoa enxerga; **execute para `authenticated`** — E-391) · `plt_fn_modelo_forma3d(codigo, versao)` (o endereço do 3D: o modelo e a forma da versão pedida ou da que vale; `authenticated` com "ver modelos"; nunca o visitante) · `plt_fn_modelo_carga3d_versao(codigo)` e `plt_fn_modelo_carga3d_gravar(codigo, caminho)` (a carga do 3D; só a chave de serviço; idempotente; registro `modelo_forma3d_carregada`).

**Recriadas da 88** (a versão viva): `plt_fn_modelo_receber` (grava `forma3d_caminho`; o registro diz `tem_forma3d`), `plt_fn_modelos_lista` (`tem_3d` por linha e o filtro `com_3d`), `plt_fn_modelo_detalhe` (`forma3d` em cada versão, na pendente, na aprovada e na última, e o `forma3d` que vale), `plt_fn_modelos_produtos` (`modelo.tem_3d`).

**A regra do armário** `plt_modelos_forma3d_ler` em `storage.objects` (SELECT, `TO authenticated`): `bucket_id = 'plt-modelos'` e a pasta `formas` e `(select fn_pode('produtos.modelos.ver'))` e `fn_forma3d_pode_ler(name)`. O pacote inteiro (`pacotes/…`) continua sem regra (só a chave de serviço). Visitante: nenhuma regra.

**Ensaio ×100** (7.000 modelos, 14.000 versões, 1 em 13 com 3D, banco local): lista p50 10,7 ms; filtro "Com 3D" 12,3 ms; detalhe 5,4 ms; endereço do 3D 2,9 ms; a regra acha o caminho pelo índice. Crescimento: uma coluna de ~60 bytes nas versões com 3D.

## SESSAO-93 · as peças do modelo e a origem "puxada do FACTORY" (23/12/2026 — ✅ no ar: ligada pela fila em 29/12/2026 01:53)

Atualização: `20261224130000_plt_93_pecas_do_modelo.sql` (só estrutura; nenhuma linha que já existe muda — as versões novas dos 68 móveis entram depois pelo roteiro `scripts/produtos/carga-puxada-factory.mjs`, autorizado pelo dono em 23/12, 22:25 e 22:35).

**`plt_modelo_versoes.origem`**: a regra `plt_modelo_versoes_origem_ck` troca (validada) e aceita `puxada_factory` (o puxador que roda o leitor do FACTORY no PC do dono).

**`plt_modelo_pecas`** (nova — [[D-754 - As pecas viram linhas no banco uma por peca fisica|D-754]], D-47 conferida; RLS ligada, nenhum grant: só as portas) — uma linha por peça física:

| Coluna | O quê |
|---|---|
| `id` bigint identity | |
| `versao_id` → `plt_modelo_versoes` | a versão (as peças nascem com ela) |
| `numero`, `copia` | o número da peça (o da forma 3D, da etiqueta e do QR) e a cópia (1…N quando a linha do pacote tinha quantidade; o puxador manda sempre 1). Único juntos com a versão: **`plt_modelo_pecas_versao_numero_uq`** (`versao_id, numero, copia`) — o índice pela versão |
| `nome`, `tipo` (`chapa`/`tubo`) | |
| `comprimento_mm`, `largura_mm`, `espessura_mm` | numeric(·,1); o comprimento é o sentido do veio |
| `perfil`, `parede_mm` | só tubo |
| `material`, `veio` | |
| `fita_c1`, `fita_c2`, `fita_l1`, `fita_l2` | o material da fita de cada lado (nulo = sem fita) |
| `colagem_tipo` (`D`/`E`), `colagem_par` | duplado ou engrossado e o par (os dois ou nenhum) |
| `usinagens` int | só a contagem (as usinagens ficam no pacote guardado) |
| `criada_em`, `espiao` | |

**A guarda** `plt_modelo_pecas_guarda` (`plt_privado.fn_modelo_peca_guarda`, vale até para a chave de serviço — M-14): só entra peça com a marca `plt.modelo_pecas_versao` = a versão e na versão gravada na mesma transação (`recebida_em = now()`); mudar ou apagar → barrado (só a limpeza do espião apaga o que é de teste). **Espião:** `fn_espiao_tabelas()` recriada da 88 + `('plt_modelo_pecas', 'versao_id', 'plt_modelo_versoes')` (a marca herdada da versão).

**Recriadas da 89** (a versão viva): `plt_fn_modelo_receber` (grava as peças de `p.pecas[]` — `pecasDaVersao` em `pacote-do-movel.ts` — e o registro `modelo_recebido` diz quantas) e `plt_fn_modelos_lista` (`pendente_id` por linha).

**Portas novas da tela (`authenticated`, nunca o visitante):** `plt_fn_modelo_pecas(versao_id, depois_numero, depois_copia, limite)` — por cursor, 50 (teto 100), com "ver modelos", o espião filtra · `plt_fn_modelos_aprovar(versao_ids[])` — "Aprovar os selecionados": até 100, cada uma pela `plt_fn_modelo_aprovar` (a mesma permissão e o mesmo registro `modelo_aprovado`); devolve `{aprovadas, ja_aprovadas, falhas[{versao_id, erro}]}`.

**Ensaio ×100** (7.000 versões × 25 peças = 175.000 peças, banco local): peças da versão p50 5,7 ms (1ª página) e 5,0 ms (seguinte), pelo índice; a lista com `pendente_id` 39,9 ms. Crescimento real: ~1.040 linhas na carga (~0,3 MB com o índice).

## SESSAO-94 · a etiqueta da peça e o 3D para quem está logado (24/12/2026 — ✅ no banco real em 29/12/2026, pela fila)

Atualização: `20261224140000_plt_94_etiquetas.sql` (só estrutura; nenhuma linha que já existe muda; o registro de cada impressão nasce do uso).

**`plt_privado.fn_modelo_versao_das_pecas(modelo_id)`** (privada): a versão cujas peças vão na etiqueta — a **aprovada** com peças; sem ela, a **mais nova** (`recebida_em desc, id desc`) com peças. O espião filtra versões e peças. A mesma régua da [[D-722 - Qual 3D aparece a aprovada sem ela a mais nova com 3D|D-722]] ([[D-793 - A etiqueta usa a versao aprovada sem ela a mais nova com pecas|D-793]] ⏳).

**`plt_fn_etiquetas_pecas(p_card_ids bigint[] default null, p_modelo_id bigint default null)`** → **json** (não jsonb: montar 3.000 objetos em json custa uma fração; a tela só lê) (`authenticated`, nunca o visitante; `stable`, uma leitura por impressão): ou os cards (até **100**, na ordem pedida; repetido não duplica) ou um modelo.
- `moveis[]`: `{card_id, pedido_numero, reposicao, movel, versao_id}` — o produto do card é `coalesce(plt_cards.produto_tiny_id, plt_privado.fn_produto_do_item(item_codigo, item_descricao))` (a régua do estoque); o modelo é o da ligação viva em `plt_modelo_produtos` seguindo a união (`fn_modelo_do_codigo`); `movel` = `item_descricao` (ou a descrição do produto); `reposicao` = card sem pedido.
- `versoes[]`: cada versão **uma vez só** `{id, versao, situacao, modelo {id, codigo, nome}, pecas[]}`, as peças em ordem de `numero, copia` com todas as colunas de `plt_modelo_pecas` que a etiqueta usa (medidas, perfil, material, veio, as 4 fitas, a colagem).
- `sem_etiqueta[]`: `{card_id, pedido_numero, movel, motivo, modelo}` — `sem_modelo` · `sem_pecas` (com o modelo, para o atalho) · `nao_e_movel` (o card não é `unidade`) · `nao_ve` (`plt_privado.fn_pode_ver_card` falso; o número do pedido não vaza) · `nao_existe`.
- Pelo modelo: só com `produtos.modelos.ver`; `card_id` e `pedido_numero` nulos (o topo sai sem pedido).

**Recriadas da 89 (a versão viva):** `plt_fn_modelo_forma3d` pede só **cadastro ativo** (`fn_usuario_atual() is not null`, não mais "ver modelos") e a regra do armário `plt_modelos_forma3d_ler` (`storage.objects`, SELECT, `TO authenticated`) troca `fn_pode('produtos.modelos.ver')` por `(select fn_usuario_atual()) is not null` — o resto igual (só a pasta `formas`, só o arquivo de uma versão que a pessoa enxerga). O detalhe, a lista, as peças, aprovar e ligar continuam com a permissão ([[D-795 - O 3D pelo endereco abre para qualquer pessoa logada|D-795]] ⏳).

**O registro:** `pecas_etiquetas_impressas` em `plt_logs_atividade` pela porta `plt_fn_registrar_log` (o toque em "Imprimir"): cards ou `modelo_id`, pedidos, modelos, etiquetas, sem_etiqueta, nao_aprovados, papel.

**Ensaio ×100** (7.000 modelos, 175.000 peças, 8.700 ligações, banco local): 1 card com 30 peças p50 11 ms (9 KB); 30 cards com 900 etiquetas p50 51 ms (257 KB); 100 cards com 3.000 etiquetas p50 141 ms (856 KB, o teto) — com a resposta em jsonb eram 202–275 ms (e 432 ms com a máquina ocupada); as peças pelo índice único da versão e o modelo do produto pelo índice da ligação.


**Rodada 2 (review r1):** a porta pelos cards pergunta também a chave `producao.card.imprimir_etiquetas` (o catálogo da 94, `20261224135000_plt_94_catalogo.sql`, gerado; o recálculo da conta pronta dá a chave só ao Admin completo e ao dono — os cargos não mudam sem a resposta do dono).

**Os cargos (28/12/2026, SESSAO-94 continuação):** `20261224150000_plt_94_cargos.sql` — **muda dado**, autorizado pelo dono em 28/12/2026, 21:32 ("Sim, pode seguir"): `producao.card.imprimir_etiquetas` entra em `plt_cargos.permissoes` de todo cargo (`tipo = 'cargo'`, `arquivado_em is null`, `modo is null`, sem `'*'`) que tem `producao.quadro.ver` ou `producao.quadro.ver_todos` — a escolha pela permissão, nunca por nome. Só acrescenta; o gatilho `plt_cargos_mudou` refaz `plt_usuarios.permissoes_efetivas` (extras e tiradas intactos: quem teve a chave tirada à mão continua sem); um `cargo_editado` (sem autor, com `motivo`, `antes` e `depois`) por cargo mudado em `plt_logs_atividade`. Idempotente. [[D-796 - Quem imprime as etiquetas e quem ve o card|D-796]] ✅ vigente.
