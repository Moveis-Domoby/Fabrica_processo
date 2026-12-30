---
titulo: "Banco - Cortes do FACTORY"
tipo: banco
area: [kanban-producao, produtos]
atualizado: 2026-12-24
tags: [banco, supabase, area/kanban-producao, area/produtos, factory, corte]
---

# 🧬 Banco - Cortes do FACTORY

> Os projetos de corte do FACTORY (o `.factorypcp`), as chapas da SECC e da CNC e a marca "chapa cortada". Nasceu na [[SESSAO-96 - Corte no Card|SESSAO-96]] ([[D-809 - Seis tabelas novas para os cortes o leve no banco o pesado no armario|D-809]] ⏳). O formato: [[PLT - FACTORY - Formato do Projeto de Corte]]. Mapas: [[MOC - Kanban e Producao]] · [[MOC - Produtos]].
> ⚠️ `plt_cards.corte_em` é o corte do **tempo** — nada daqui usa esse nome.

## SESSAO-96 · o corte no card (24/12/2026 — ⏳ só no ramo, esperando o gerente e o publicador)

Atualizações: `20261224160000_plt_96_catalogo.sql` (era 100000 — ver o bloco de 29/12; GERADA: o catálogo com `producao.chapas.ligar`, Produção › Chapas do corte, nível administrativo; nenhum cargo existente muda) e `20261224170000_plt_96_cortes.sql` (era 110000; só estrutura; nenhuma linha que já existe muda).

**`plt_chaves_api.escopo`**: a regra `plt_chaves_api_escopo_ck` passa a aceitar `cortes` (`leitura`, `escrita`, `modelos`, `cortes`), validada. As chaves que existem não mudam.

| Tabela | O quê |
|---|---|
| **`plt_corte_projetos`** | um por `codigo` do FACTORY (único): `nome`, `pasta` (a pasta da tela do FACTORY), `situacao` (`dentro` · `fora`), `tipo` (`pedido` · `minimarcenaria`), `sugestao` (`minimarcenaria` = o "JP"), `aceito_tipo/por/em` (alguém disse de quem é o projeto de fora), `versao_atual_id`, `recebido_em`, `visto_em`. Dos de dentro, `versao_atual_id`, `recebido_em`, `situacao` e `tipo` são **projeção** das versões (gatilho `plt_corte_versoes_projetar`). O de fora guarda só código, nome e pasta. Não se apaga. |
| **`plt_corte_versoes`** | uma por conteúdo novo: `projeto_id`, `versao` (1, 2…; única por projeto), `tipo`, `impressao` (sha256 do leve + desenho), `tamanho_bytes` (≤ 4 MB), `arquivo_caminho` (`projetos/<código>/<impressão32>.json.gz` no armário privado **`plt-cortes`**), `arquivo_hora`, `resumo` (≤ 16 KB; por máquina chapas/peças/tempo, o tempo total, `aferido`, os móveis — **sem nome** na Minimarcenaria), `origem` (`factory` · `carga` · `teste`), `chave_id`. Nunca muda nem se apaga. |
| **`plt_corte_chapas`** | uma por chapa **com peça** da versão (o leve): `versao_id`, `maquina` (`cnc` · `sec`), `ordem` (1…n na máquina; único com a versão), `numero` (o do FACTORY, por material), `material`, `espessura`, `largura`, `altura`, `sobra` (retalho), `pecas`, `tempo_s` (**previsto**; nulo na seccionadora), `moveis text[]` (as chaves dos móveis; índice GIN), `sobra_texto`. `cortada_em` e `cortada_por` são **projeção** dos fatos (gatilho `plt_corte_fatos_projetar`). O conteúdo nunca muda; marcar direto é barrado. |
| **`plt_corte_fatos`** | append-only: `versao_id`, `chapa_id` (nulo só no `plano_conferido`), `tipo` (`chapa_cortada` · `chapa_desfeita` · `plano_conferido`), `usuario_id` (a pessoa — no tablet, a do PIN), `sessao_id` (a conta logada), `setor_id`, `ocorrido_em`. |
| **`plt_corte_ligacoes`** | o projeto e o pedido (vários para vários): `projeto_id`, `pedido_id` (**sem** chave estrangeira para `pedidos` — a integração não se altera nem é barrada), `pedido_numero`, `pelo_nome`, `ligado_por/em`, `desligado_por/em`. Uma viva por par; desligar só grava `desligado_*`; a desfeita à mão não volta sozinha. |
| **`plt_corte_moveis`** | qual móvel do projeto é qual card: `projeto_id`, `movel_chave`, `card_id` (→ `plt_cards`), `confirmado_por/em`, `desfeito_por/em`. Um vivo por móvel e um por card no projeto. |

Todas com RLS ligada e **nenhum grant** (só as portas leem), no modo espião (`fn_espiao_tabelas` recriada da 88 + 6 linhas: a marca, o guarda e a limpeza), com índice em toda chave estrangeira e nos filtros. As travas (`plt_corte_*_guarda`) valem até para a chave de serviço ([[Memoria - Modelos Formulas e Possibilidades#M-14|M-14]]).

**Portas da API (só a chave de serviço):** `plt_fn_corte_api_vez(chave)` (60 POST por minuto, contados no registro) · `plt_fn_corte_api_registrar(...)` (`corte_api`: chave, método, código, status, resultado — **nunca o nome nem o corpo**) · `plt_fn_corte_conferir(p)` (entra? repetido? — o de fora vira só código e nome) · `plt_fn_corte_receber(p)` (a versão, as chapas, a ligação pelo nome; registro `corte_recebido`; sinal ao vivo nas duas máquinas) · `plt_fn_cortes_conferencia()` (para o publicador: projetos, chapas, peças, marcadas, ligações).

**Portas da tela (`authenticated`, nunca o visitante):** `plt_fn_chapas_lista(maquina, cursor_em, cursor_id, limite, incluir_cortados)` (por cursor, 30, teto 50; + a ocupação) · `plt_fn_chapas_projeto(projeto_id, maquina)` · `plt_fn_chapa_marcar(chapa_id, cortada, operador_id)` · `plt_fn_corte_plano_conferido(projeto_id, operador_id)` · `plt_fn_corte_ligar(projeto_id, numero)` · `plt_fn_corte_desligar(ligacao_id)` · `plt_fn_corte_movel_card(projeto_id, movel, card_id)` · `plt_fn_cortes_fora(cursor_em, cursor_id, limite)` · `plt_fn_corte_aceitar(projeto_id, tipo, numero)` · `plt_fn_card_corte(card_id)` (o bloco da janela). Registros: `chapa_cortada`, `chapa_desfeita`, `corte_plano_conferido`, `corte_ligado`, `corte_desligado`, `corte_movel_card`, `corte_aceito`.

**Quem pode:** ver/marcar = quem vê o quadro do setor da máquina (`fn_pode_ver_quadro`; setor `cnc` ou `secc`) e, para marcar, a pessoa do gesto trabalha no setor (ou tem "agir em qualquer setor"/"qualquer setor pelo PIN"); ligar = `producao.chapas.ligar` ou `pcp.pedido.liberar` ([[D-807 - Quem marca a chapa e quem liga projeto e pedido|D-807]] ⏳).

**O quadro:** `plt_privado.fn_quadro_cards` recriada da versão viva (`20261211320000`) com a chave `corte` (só quando há projeto ligado): `{cnc: [chapas, cortadas, segundos], sec: [...], mudou?, so_dele?}` — vem pela função nova `plt_privado.fn_corte_dos_cards(ids)`, uma chamada por página. Nenhuma requisição nova no quadro.

**O armário `plt-cortes`** (privado, 4 MB): a regra `plt_cortes_ler` em `storage.objects` (SELECT, `TO authenticated`): pasta `projetos` e `(select plt_privado.fn_corte_pode_ler(name))` — o arquivo é de uma versão de projeto de dentro e a pessoa vê alguma máquina ou liga. **Execute para `authenticated`** ([[Memoria - Acesso Seguranca e Credenciais#E-391|E-391]]). Gravar e apagar: só a chave de serviço.

**Ensaio ×100** (900 projetos, 5.400 chapas, 600 ligações, banco local): lista da CNC p50 41 ms (p95 70); detalhe 6,6 ms; a página do quadro com 10 cards com corte 7,5 ms (sem corte 3,3); fora 4,9 ms. As chapas da versão e o projeto do pedido do card saem pelo índice. Crescimento real: ~1 KB por chapa com os índices; o pesado fica no armário (2 a 16 KB por versão).

## SESSAO-96 mais-1 · os carimbos depois da 93 e da 94 (29/12/2026 — ⏳ só no ramo)

A fila ficou **93 → 94 → 96**. Os dois arquivos da 96 ganharam carimbos novos, depois dos da 94: **`20261224160000_plt_96_catalogo.sql`** e **`20261224170000_plt_96_cortes.sql`**.
- **A lista do modo espião** (`plt_privado.fn_espiao_tabelas`) é recriada **da versão da 93** (a da 88 + `plt_modelo_pecas`) com as seis do corte. Partindo da 88, a 96 apagaria a linha das peças.
- **O catálogo** é gerado de novo por cima do da 94: tem `producao.card.imprimir_etiquetas` (94) e `producao.chapas.ligar` (96). O recálculo de `plt_usuarios.permissoes_efetivas` é **dado autorizado pelo dono em 28/12/2026, 21:32** ("Sim, pode seguir"): só os administradores ganham a chave nova.
- **As outras funções** que a 96 recria: `plt_privado.fn_quadro_cards` (a mais nova continua sendo a `20261211320000`; nem a main, nem a 93, nem a 94 a recriam). Nenhuma das funções da 93 ou da 94 é recriada aqui.
- **A prova na bateria** (`testar-migrations.mjs`, "nada se perde entre sessões"): depois de **cada** atualização, o retrato da lista do espião e do catálogo; acusa qualquer item que existia e sumiu.

## SESSAO-96 · no ar (30/12/2026 — ✅ ligado pela fila)

- **`20261224160000_plt_96_catalogo.sql`** aplicada: o catálogo vivo com 209 permissões (`producao.chapas.ligar` = 1). O recálculo de `plt_usuarios.permissoes_efetivas` (dado autorizado pelo dono em 28/12 21:32): 27 pessoas, ninguém perdeu permissão (a soma sem a nova continua 2.242; conferência pessoa por pessoa nas 10 do retrato guardado), 8 ganharam a nova (7 `admin` + 1 `super_admin`).
- **`20261224170000_plt_96_cortes.sql`** aplicada: as seis `plt_corte_*` existem e estão vazias; `plt_chaves_api_escopo_ck` com `cortes`; nenhuma chave de API existe (0 antes e depois); o armário `plt-cortes` existe; `fn_corte_pode_ler(text)` executável por `authenticated`; a lista do espião com 43 tabelas. Integração do Tiny intacta (o aplicador conferiu).
- A carga dos projetos do Drive **ainda não foi feita** (fica para o dono ou uma rodada própria).

## SESSAO-96c · o projeto de pedido encerrado sai da lista "a cortar" (30/12/2026 — ⏳ só no ramo, esperando o gerente e o publicador)

Atualização: **`20261230100000_plt_96c_chapas_encerradas.sql`** (só estrutura; nenhuma linha muda; nenhuma chapa, nenhum fato). Depois da 101 (`20261229100000`) e da 100 (`20261228220000`), que não tocam nada daqui.
- **A regra única** ([[D-890 - O projeto de corte se encerra quando todos os pedidos dele se encerram|D-890]] ⏳): a visão **`plt_privado.vw_corte_encerrado`** (`projeto_id`, `motivo` = `entregue` · `cancelado` · `concluido`; nulo = aberto). Por pedido ligado vivo: peça viva (`plt_cards` unidade com `concluido_em`, `cancelada_em` e `arquivado_em` nulos, **mesma marca do espião que o projeto**) → aberto; `pedidos.situacao` normalizada `entregue` ou o card do pedido com `entrega_evento_id` → entregue; `cancelado`, `plt_pedidos_excluidos_tiny` ou `cancelado_plataforma_em` → cancelado; o card do pedido com `liberado_completo_em` → concluido; o resto → aberto. O projeto de pedido encerra quando todos os ligados encerram; sem ligação e Minimarcenaria: nunca. Sem grant (só as portas leem).
- **Recriadas da versão viva (a 96, `20261224170000`), mesmas assinaturas e grants:** `plt_fn_chapas_lista` (o encerrado sai da lista, da próxima página e da ocupação; com `p_incluir_cortados` volta, com a chave `encerrado` em cada projeto), `plt_fn_chapas_projeto` (`projeto.encerrado`) e `plt_fn_card_corte` (`encerrado` em cada projeto). Nenhuma outra função muda (`fn_corte_dos_cards`, a do quadro, continua igual).
- **Ensaio ×100** (900 projetos, 5.400 chapas, 450 com o pedido entregue, 3.600 cards, banco local): ver o handoff da 96c; a regra de um projeto sai pelos índices (`plt_cards_pedido_idx`, `plt_corte_ligacoes_projeto_idx`, a chave de `pedidos`).
