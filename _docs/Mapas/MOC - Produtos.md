---
titulo: "Mapa — Produtos"
tipo: mapa
area: produtos
atualizado: 2026-12-22
tags: [mapa, moc, area/produtos]
---

# 🗺️ MOC - Produtos

> **Fábrica › Produtos**: os modelos dos móveis que o **FACTORY** (o programa do Parizot, no SketchUp) desenha e manda para o sistema. O FACTORY modela e exporta; o sistema calcula o corte, o preço, a carga e o 3D. Cada envio é uma **versão** que só vale depois de **aprovada** por uma pessoa; cada modelo se **liga** aos produtos do Tiny que ele representa (as cores). O código do modelo é a identidade permanente. Seis etapas: catálogo (SESSAO-88) → 3D → peças por modelo (no Estoque) → preço → caminhão (em Rotas) → corte (PCP e SECC).

**No código:** `src/paginas/ProdutosModelos.tsx` · `src/produtos/` · `supabase/functions/_shared/pacote-do-movel.ts` (o validador único e o caminho da gravação) · `supabase/functions/api/` (a porta `/modelos` e o escopo) · `scripts/produtos/` (o exemplo do pacote e a carga inicial) · `vitrine-s88/` (a tela com o banco local)

**Notas da área:** [[PLT - Pacote do Movel (contrato com o Factory)]] (o contrato, o que vai para o Parizot) · [[PLT - API Aberta]] (a porta) · [[Banco - Produtos e Modelos]] (as tabelas e as portas) · [[Banco - Integracao Tiny - Pedidos Clientes e Produtos]] (a tabela de produtos do Tiny, que **não se altera**)

**Onde mais:** as peças e os insumos do modelo vão morar no [[MOC - Estoque]] (etapa 2); o caminhão em [[MOC - Logistica e ROTAS]] (etapa 4); a chave do FACTORY em [[MOC - Acesso e Usuarios]].

## Últimas sessões da área (a mais nova primeiro)

- **88** · [[SESSAO-88 - Produtos - Pacote do Movel e Porta do Factory]] · [[handoff_2026_12_22_sessao88_produtos_pacote_do_movel|handoff]]

<!-- gerado:inicio -->
## Decisões vigentes (7)

- [[D-700 - O FACTORY e o sistema sao independentes e conversam por uma porta|D-700]] · O FACTORY e o sistema são independentes e conversam por uma porta de dados
- [[D-712 - A ordem das etapas do FACTORY no sistema|D-712]] · A ordem das etapas do FACTORY no sistema
- [[D-713 - Nas pecas do movel manda o modelo|D-713]] · Nas peças do móvel, manda o modelo
- [[D-714 - O pacote que chega so vale depois de aprovado|D-714]] · O pacote que chega só vale depois de aprovado no sistema
- [[D-715 - O preco e calculado pelo sistema|D-715]] · O preço é calculado pelo sistema
- [[D-716 - O Parizot nunca tem acesso ao codigo do sistema|D-716]] · O Parizot nunca tem acesso ao código do sistema
- [[D-717 - Cada coisa do FACTORY no seu lugar|D-717]] · Cada coisa do FACTORY no seu lugar

## Provisórias ⏳ — valem até o dono dizer o contrário (12)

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

## Onde mais ler (só o que a demanda tocar)

- **Banco:** [[Banco - Produtos e Modelos]]
- **Lições:** [[Memoria - Acesso Seguranca e Credenciais]] · [[Memoria - Desempenho e Tempo Real]]
- **Design:** [[Design - Estoque e PCP]]
<!-- gerado:fim -->
