---
titulo: "Banco - Produtos e Modelos"
tipo: banco
area: [produtos]
atualizado: 2026-12-22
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
