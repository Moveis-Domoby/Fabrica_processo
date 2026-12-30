---
titulo: Handoff — 2026-12-24 — SESSAO-94 (a etiqueta da peça)
tipo: handoff
data: 2026-12-24
atualizado: 2026-12-28
tags: [handoff, sessao, area/produtos, area/kanban, etiqueta]
---

# 📋 Handoff — 2026-12-24 — SESSAO-94: a etiqueta da peça, no desenho do Parizot, com o QR abrindo o 3D

Demanda: [[SESSAO-94 - Etiqueta da Peca]] · diário (o detalhe técnico): [[SESSAO-94]] · mapas: [[MOC - Produtos]] · [[MOC - Kanban e Producao]] · banco: [[Banco - Produtos e Modelos]]

## 1. O que o dono pediu

23/12, 22:25, com a foto da etiqueta do FACTORY: *"É sobre essa etiqueta mesmo, coloca na fila para etiquetar todas as peças da forma como ele fez"*; 22:35: *"de lá nós apenas vamos sugando os dados [...] para que nós possamos implementar no nosso"*; 23:18: *"manda as etiquetas também, precisamos delas por agora"*.

## 2. O que foi feito

- **A etiqueta sai do sistema**, no desenho "Completa" do Parizot, 100 × 50 mm: pedido (ou "REPOSIÇÃO") e móvel no topo; número; colagem só na peça colada; nome, medidas, material, fita (desenho e resumo), QR e rodapé. O tubo também tem etiqueta (sem a fita).
- **O QR** é feito no próprio navegador e abre o 3D do móvel, na versão da etiqueta, com a peça marcada.
- **Onde imprime:** na janela do card do móvel; no quadro de qualquer setor de produção (marcar até 100 cards, na ordem do quadro); no detalhe do modelo (sem pedido no topo).
- **Antes de imprimir**, a janela mostra quantas etiquetas, avisa "Este modelo ainda não foi aprovado" e lista **"Sem etiqueta"** (card sem modelo ligado, modelo sem lista de peças), com o atalho para Modelos. Papel: **rolo** de 100 × 50 (uma por página, margem zero) ou **folha A4** (10 por folha, com o tracejado de cortar). A escolha fica lembrada no aparelho.
- **O 3D pelo endereço abre para qualquer pessoa logada** (só o 3D); o resto de Produtos continua só com "ver modelos". Quem vê o card imprime; cada impressão fica na **Auditoria**.
- **Quem imprime (o dono, 28/12, 21:32: "Sim, pode seguir"):** todo cargo que já vê o quadro dos setores — o galpão, os líderes, o PCP e a logística — ganha a permissão "Pode imprimir as etiquetas das peças" ao subir. Ninguém perde nada; o vendedor (que não vê o quadro), o tablet e a TV não ganham; quem teve a permissão tirada à mão numa pessoa continua sem.
- Técnico: `src/produtos/etiquetas/`, a porta `plt_fn_etiquetas_pecas`, a atualização `20261224140000_plt_94_etiquetas.sql` (só estrutura), uma dependência pequena para o QR (`qrcode-generator`, ~11 KB, só no clique) — ver o diário.

## 3. Como testar, passo a passo

Depois de subir (banco e site), logado. Nada a dar à mão: os cargos que veem o quadro já saem com a permissão de imprimir.

**Quem imprime:** 0) Em Configurações › Cargos, abra o Operador de Produção (ou o Gestor de Produção) → Produção › Dentro do card: "Pode imprimir as etiquetas das peças" está marcada. No Vendedor, não. Na trilha do cargo aparece a mudança, feita pelo sistema em nome da sua autorização.

**Pelo card (impressora de rolo):** 1) Abra a SECC e toque num card de um móvel cujo produto tem modelo com peças (os 68 móveis puxados pela 93). 2) Toque em **"Etiquetas das peças"**: aparece "N etiquetas de 100 × 50 mm"; se o modelo não foi aprovado, o aviso amarelo. 3) Escolha **Rolo de etiquetas** e toque em **Imprimir**. 4) Abre uma página só com as etiquetas e a janela de impressão. Na impressora: papel do tamanho da etiqueta (100 × 50 mm), margens "nenhuma", escala 100%. Se a janela não abrir, Ctrl+P. 5) Confira uma etiqueta impressa contra a peça (número, medidas, fita).

**Com a folha A4:** igual, escolhendo **Folha A4**: 10 etiquetas por folha, retrato, escala 100%; recorte no tracejado.

**Ler o QR com o celular:** aponte a câmera do celular para o QR de uma etiqueta impressa → abre o sistema no celular (com o seu login) direto no 3D do móvel, com a peça marcada em laranja e o nome dela em cima. Faça com uma pessoa do galpão que **não** vê Modelos: o 3D abre; a lista de modelos, não.

**Vários cards na SECC:** 1) No quadro da SECC toque em **"Etiquetas"**. 2) Toque nos cards (a caixinha à esquerda marca). 3) **"Imprimir as etiquetas"**: saem na ordem dos cards no quadro e, em cada um, na ordem das peças. Um card de móvel sem modelo aparece em "Sem etiqueta" com o motivo.

**Pelo modelo:** Fábrica › Produtos › Modelos → um modelo → **"Etiquetas das peças"** (topo sem pedido).

**Auditoria:** Configurações › Auditoria → "Imprimiu as etiquetas das peças", com quem, os cards ou o modelo e quantas.

Prints (vitrine local): ![[sessao94/15-lado-a-lado-factory-e-sistema.png]] ![[sessao94/04-pagina-de-impressao-rolo.png]] — os outros em `Handoffs/imagens/sessao94/`.

## 4. Critérios de aceite

- ✅ **100 × 50 mm, no desenho dos anexos** — lado a lado com a foto do FACTORY para a mesma peça (print 15; o comparativo usa a foto do dono).
- ✅ **O QR aponta para o 3D certo** — lido por programa em 3 peças de 3 móveis; o endereço marca a mesma peça. O teste com o celular é do dono.
- ✅ **Card, SECC (vários) e modelo**; "Sem etiqueta" com o motivo (sem modelo, sem peças, não é móvel, você não vê, não existe).
- ✅ **Modelo não aprovado: a tela avisa antes** (a etiqueta não leva aviso).
- ✅ **Qualquer pessoa logada abre o 3D pelo QR**; o resto de Produtos continua com "ver modelos" (banco e vitrine). ⚠️ **O modo tablet não abre o endereço** (preso à tela dele): o QR se lê com o celular de cada pessoa; 3D no tablet seria um botão "Ver em 3D" na janela do card do tablet.
- ✅ **Uma leitura por impressão**; JS inicial 208,8 KB; 1 card ≈ 0,7 s do toque à impressão, 30 cards ≈ 3,4 s na 1ª vez (900 QR) e 1,2 s na 2ª (§7).
- ✅ **O registro de cada impressão na Auditoria**.
- ✅ **A folha A4 funciona** (6 folhas para 55 etiquetas, print 7).
- ✅ **Quem imprime (28/12):** a permissão nos cargos que veem o quadro — provado na bateria: o operador do galpão imprime sem ajuste nenhum; o vendedor e o tablet não ganham; nenhuma outra permissão muda em cargo nenhum; nenhum ajuste de pessoa muda; quem teve a permissão tirada à mão continua sem (a porta recusa); cada cargo mudado fica na trilha; a segunda rodada não muda nada. Prints do operador da SECC com os botões e do vendedor sem: no reporte da fila.
- ✅ `tsc`, lint, 1.948 testes de tela, build e a bateria do banco — o resultado da bateria inteira está no reporte da fila (seção Testes).

## 5. Decisões

Do dono (vigentes): [[D-790 - A etiqueta da peca sai do sistema no desenho do Parizot|D-790]] (a etiqueta sai do sistema) · [[D-791 - Nada se faz no FACTORY o sistema puxa e implementa no nosso|D-791]] (nada no FACTORY) · [[D-796 - Quem imprime as etiquetas e quem ve o card|D-796]] (quem imprime: quem vê o card e tem a chave; a chave entra em todo cargo que vê o quadro — **vigente desde 28/12, 21:32**).

⏳ Provisórias (esperando o dono):
- [[D-792 - O topo da etiqueta e o pedido ou Reposicao sem o nome do cliente|D-792]] — topo = pedido ou "Reposição", sem cliente; nome do móvel com mais de 40 letras → o do modelo.
- [[D-793 - A etiqueta usa a versao aprovada sem ela a mais nova com pecas|D-793]] — a aprovada; sem ela, a mais nova com peças, com aviso.
- [[D-794 - Onde se imprime a etiqueta no card no quadro do setor e no modelo|D-794]] — card, quadro (vários) e modelo.
- [[D-795 - O 3D pelo endereco abre para qualquer pessoa logada|D-795]] — o 3D para quem está logado (revê a D-723 só para o 3D). Desfazer: voltar a porta e a regra do armário a pedir "ver modelos".
- [[D-797 - Sem codigo de barras ate o corte vir e a marca so quando a cor se repete na impressao|D-797]] — sem código de barras até a 96; marca só com cor repetida na impressão.
- [[D-798 - Um desenho de etiqueta so o Completa ate o editor de modelos|D-798]] — um desenho só.
- [[D-799 - O marcar varios cards para as etiquetas vale em todo setor de producao|D-799]] — **escolha da sessão**: o marcar vários vale em todo setor de produção, não só na SECC (o quadro é um só e os setores se cadastram); tubo com etiqueta sem fita; A4 com 10 por folha.

## 6. O que está no ar e o que não está

✅ **No ar desde 29/12/2026 (pela fila, publicação da continuação 2):** banco 1, 2 e 3 e o site, com a 93 já no ar. Conferências de antes e depois bateram: o catálogo deu a chave só a quem tem "tudo" (8 pessoas; o resto das contas prontas igual); as etiquetas sem nenhum dado mudado (1036 peças, nenhum registro novo); os cargos — só Administrativo da Logística, Administrativo de PCP e Logística, Gestor de Produção, Operador de Produção e Operador de Rotas ganharam a chave (resto igual, ajustes das pessoas iguais, 5 registros de cargo editado, 19 pessoas com a chave, nenhuma faltando).

**Para o publicador (só entre 22h e 5h; fora disso, "fora da janela"):** trazer a main mais nova, rodar o portão; ordem **banco 1 (o catálogo) → banco 2 (as etiquetas) → banco 3 (os cargos) → site** (nenhuma função do servidor muda).
- ✅ ligado pela fila em 29/12/2026 22:14 — **Banco 1 — `20261224135000_plt_94_catalogo.sql` (o catálogo das permissões, gerado):** acrescenta a chave "Pode imprimir as etiquetas das peças" e, como todo catálogo gerado (o da 88 fez igual), **recalcula a conta pronta das pessoas** (`plt_usuarios.permissoes_efetivas`, uma projeção do cargo): só o Admin completo e o dono ganham a chave; ninguém perde nada. É gravação em dado que já existe (a projeção) — o mesmo passo que todo catálogo novo já fez; **não mexe nos cargos**.
  - Antes (só leitura): `select count(*) from plt_usuarios where 'producao.card.imprimir_etiquetas' = any (permissoes_efetivas)` → 0; guarde também `select count(*), md5(string_agg(id::text || ':' || array_to_string(array_remove(permissoes_efetivas, 'producao.card.imprimir_etiquetas'), ','), ';' order by id)) from plt_usuarios`.
  - Aplicar: `npm run banco:aplicar -- --so 20261224135000_plt_94_catalogo.sql`. Depois: a primeira contagem = as pessoas ativas de cargo Admin completo + o dono; a segunda consulta igual à de antes (tirando a chave nova, ninguém mudou).
- ✅ ligado pela fila em 29/12/2026 22:16 — **Banco 2 — `20261224140000_plt_94_etiquetas.sql`, só estrutura** (duas funções novas, uma recriada, uma regra do armário recriada). **Não grava, não muda e não apaga dado nenhum** — os registros na Auditoria nascem do uso. Não precisa de autorização de dado.
  - Antes (só leitura): `select to_regclass('public.plt_modelo_pecas')` (tem de existir — a 93 no ar); `select pg_get_functiondef('public.plt_fn_modelo_forma3d(text,integer)'::regprocedure) like '%produtos.modelos.ver%'` → verdadeiro; `select qual from pg_policies where policyname = 'plt_modelos_forma3d_ler'` (cita `fn_pode`); `select count(*) from plt_modelo_pecas`, `select count(*) from plt_logs_atividade where acao = 'pecas_etiquetas_impressas'` (0).
  - Aplicar só a minha: `npm run banco:aplicar -- --so 20261224140000_plt_94_etiquetas.sql`.
  - Depois (só leitura): `select has_function_privilege('authenticated','public.plt_fn_etiquetas_pecas(bigint[],bigint)','execute'), has_function_privilege('anon','public.plt_fn_etiquetas_pecas(bigint[],bigint)','execute')` → verdadeiro, falso; a definição do 3D sem "produtos.modelos.ver" e a regra do armário com `fn_usuario_atual`; a contagem das peças igual à de antes; nenhum registro novo.
- ✅ ligado pela fila em 29/12/2026 22:18 — **Banco 3 — `20261224150000_plt_94_cargos.sql` (os cargos) — GRAVA DADO QUE JÁ EXISTE, autorizado:** *"Dono, 28/12/2026 21:32: Sim, pode seguir — dar a permissão de imprimir etiquetas a todos os cargos que já veem o quadro dos setores, e refazer a conta pronta das permissões das pessoas."* Põe `producao.card.imprimir_etiquetas` em todo cargo (não arquivado, sem `modo`, sem `'*'`) com `producao.quadro.ver` ou `…ver_todos`; o gatilho do cargo refaz `permissoes_efetivas` (respeita extras e tiradas); um `cargo_editado` por cargo mudado. Não toca ajuste de pessoa. Idempotente.
  - Antes (só leitura) — **guarde as três saídas**:
    - a lista dos cargos: `select chave, nome, nivel, modo, arquivado_em is not null as arquivado, array_length(permissoes,1) as n, 'producao.card.imprimir_etiquetas' = any (permissoes) as imprime, (permissoes && array['producao.quadro.ver','producao.quadro.ver_todos']) as ve_quadro, md5(array_to_string(array(select x from unnest(permissoes) x where x <> 'producao.card.imprimir_etiquetas' order by x), ',')) as resto from plt_cargos where tipo = 'cargo' order by chave` — `imprime` falso em todos;
    - os ajustes das pessoas: `select md5(string_agg(id::text || ':' || array_to_string(permissoes_extra, ',') || '|' || array_to_string(permissoes_tiradas, ','), ';' order by id)) from plt_usuarios`;
    - a trilha: `select count(*) from plt_logs_atividade where acao = 'cargo_editado'`.
  - Aplicar só a minha: `npm run banco:aplicar -- --so 20261224150000_plt_94_cargos.sql`.
  - Depois (só leitura): a mesma lista dos cargos — **a única diferença** é `imprime` verdadeiro (e `n` + 1) nos cargos com `ve_quadro` verdadeiro, sem `modo`, não arquivados e sem `'*'`; a coluna `resto` **igual** em todos os cargos (ninguém perdeu nem ganhou outra coisa); o `md5` dos ajustes igual; a trilha com + (quantos cargos ganharam). E: `select count(*) from plt_usuarios u join plt_cargos c on c.id = u.cargo_id where u.ativo and 'producao.card.imprimir_etiquetas' = any (c.permissoes) and not ('producao.card.imprimir_etiquetas' = any (u.permissoes_efetivas)) and not ('producao.card.imprimir_etiquetas' = any (u.permissoes_tiradas))` → 0. **Se aparecer outra diferença, pare antes do site.**
- ✅ ligado pela fila em 29/12/2026 (logo após o banco) — **Site:** a main com este ramo. Conferência no ar (sem login): o site abre na tela de entrar, sem erro no console.
- **No "O que foi ligado"**, liste para o dono **quais cargos ganharam** (os nomes da lista acima com `imprime` verdadeiro) e como imprimir as etiquetas de um card (abrir o card do móvel → "Etiquetas das peças" → Rolo ou Folha A4 → Imprimir). Para ele conferir logado: imprimir as etiquetas de um card; ler o QR com o celular; imprimir vários cards na SECC.

## 7. Desempenho

- Abertura: nada muda (JS inicial 208,8 KB, teto 250). A janela das etiquetas com o QR é um pedaço de 14,5 KB, só no clique.
- Imprimir = **1 leitura** (a porta devolve tudo de todos os cards; cada versão uma vez) + 1 escrita do registro no toque em Imprimir. Nenhum relógio, nenhum `postgres_changes`.
- Ensaio ×100 (7.000 modelos, 175.000 peças): 1 card 11 ms · 30 cards 51 ms · 100 cards 141 ms, pelos índices. Nenhuma dívida nova.

## 8. O cofre

Resultado do verificador no reporte da fila. Notas: a demanda, a Ordem, este handoff, o diário, D-790…D-799 (e a D-723 aponta para a D-795), [[Memoria - Git Shell e Windows 2#E-500|E-500]] e [[Memoria - Git Shell e Windows 2#A-400|A-400]], o bloco novo em [[Banco - Produtos e Modelos]], o esquema, os dois mapas.

## 9. Ficou pendente

- **A 96** (o corte no card) traz o código de barras: a etiqueta já aceita o campo (a faixa só aparece com um código).
- O total "de 16" do rodapé conta as peças físicas; o 3D conta as peças da forma (os números das peças batem).

### Aguardando decisão do dono
- ✅ *Respondida 28/12, 21:32* — a pergunta da rodada 2 (quem imprime): a chave entra nos cargos que já veem o quadro (a atualização dos cargos, banco 3).
As oito provisórias acima — principalmente: o marcar vários vale em todo setor ou só na SECC; o 3D aberto a todo logado; o topo sem o nome do cliente.

### Próximo passo sugerido
Subir junto com a 93 (ela antes), imprimir um móvel na impressora de rolo e conferir na peça; depois a 96 encaixa o código de barras nesta mesma etiqueta.
