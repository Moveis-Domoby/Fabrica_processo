---
titulo: "Mapa — Interface e Navegação"
tipo: mapa
area: interface
atualizado: 2026-11-25
tags: [mapa, moc, area/interface]
---

# 🗺️ MOC - Interface e Navegacao

> Como toda tela se parece e se navega: menu lateral recolhível, rota sempre pai→filho, botão de voltar, sino, cabeçalho compacto, temas, busca geral (a lupa), textos em português do galpão e nenhum código interno na tela. O detalhe visual está nas notas de design.

**No código:** `src/componentes/` (`ui/`, `Layout.tsx`) · `src/estilos/` (`tokens.css`, `global.css`) · `src/navegacao/` · `src/busca/`

**Notas da área:** [[PLT - Modelo de Sistema]]

**Perguntas em aberto:** Q-30 (referência visual) · Q-33 (idioma dos termos) — [[PLT - Perguntas em Aberto]]

## 🧭 O mapa das telas (↪️ SESSAO-87, 18/12/2026)

**O menu principal:** Início · Fábrica · Comercial · Dashboards · Tech (Sugestão de melhoria) · Configurações. ↪️ **SESSAO-98 (28/12):** Dashboards com três telas — Visão do dia · Tempos de produção (abas Dia, Período, Móveis, Montadores, **Presença**, **Execuções**, Conferir) · Motivos; Meus afazeres ganhou a aba **Meu desempenho**. Endereços antigos: `/dashboards/tempos-por-pessoa` → `?aba=presenca` · `/dashboards/pessoas` → `?aba=execucoes` · `/dashboards/meu-desempenho` → `/inicio/afazeres?aba=meu-desempenho` · `/dashboards/qualidade` → `/dashboards/motivos#qualidade` ([[MOC - Tempos e Paineis]]). O grupo **Super admin saiu** do menu: as telas dele são uma área de Configurações ([[D-664 - O Super admin deixa de ser grupo do menu e vira area de Configuracoes|D-664]]). A Fábrica segue com as seções de hoje.

**Configurações:** `/configuracoes` é a página principal, a exceção à lei do pai ([[D-660 - Configuracoes tem pagina principal por area e o menu segue as areas|D-660]]); o menu abre com "Ver tudo" e só a área atual aberta.

| Área | Telas | De onde veio |
|---|---|---|
| Pessoas e acesso | Equipe · Cargos e permissões · Avisos | "Gestão da equipe" virou "Equipe" |
| Entregas | Caminhões · Mensagens de entrega | as chaves foram para Integrações |
| Produção | Setores e etapas · Controle de tempo · Motivos (`?aba=entrega`, `pausa`, `saida`, `standby`, `mover`, `conferencia`) · Etiquetas e campos (`?aba=campos`) | Motivos e Etiquetas e campos eram Utilitários |
| Sistema | Integrações (`?aba=tiny`, `whatsapp`, `sozinho`, `chat`, `outros`, `espaco`) | junta Chat, Chamadas, API e integrações, Interleads, Espaço dos arquivos e as chaves de Estoque, Caminhões, Auditoria e Mensagens de entrega |
| Estoque e produtos | Mínimos e reposição (abre a aba do Estoque, `?aba=minimos`) · Móveis, insumos e peças | Configurações › Estoque virou a aba do Estoque |
| Super admin ("Só você vê") | Automações · Auditoria · Modo espião | eram `/super-admin/*` |

**Endereços antigos que redirecionam, com a aba** (`src/navegacao/enderecosAntigos.ts`): `/configuracoes/chat` e `/chamadas` → Integrações › chat · `/configuracoes/api` e `/administracao/api` → › outros · `/configuracoes/interleads` → › whatsapp · `/configuracoes/espaco` → › espaco · `/configuracoes/estoque` → a aba Mínimos e reposição · `/configuracoes/utilitarios?aba=…` → Motivos ou Etiquetas e campos · `/super-admin/*` e `/admin/auditoria` → `/configuracoes/*`.

**No código:** as áreas são a `secao` do catálogo de telas (`src/permissoes/telas.ts`, `AREAS_DE_CONFIGURACOES`); a linha e as palavras da busca, uma entrada por tela em `src/permissoes/telasPalavras.ts` (fora do pacote inicial).

## Últimas sessões da área (a mais nova primeiro)

- **98** · [[SESSAO-98 - Dashboards em Tres Telas]] · [[handoff_2026_12_28_sessao98_dashboards_em_tres_telas|handoff]] — 📦 no ramo (28/12)
- **87** · [[SESSAO-87 - Configuracoes por Area e Integracoes]] · [[handoff_2026_12_18_sessao87_configuracoes_por_area|handoff]] — 📦 no ramo (18/12)
- **55** · [[SESSAO-55 - Telas que Abrem com Uma Leitura Dashboards Configuracoes e Meu Painel]] · [[handoff_2026_11_18_sessao55_telas_numa_leitura|handoff]] — ✅ no ar (25/11)
- **52** · [[SESSAO-52 - Datas e Textos Certos na Busca Devolucao Pedidos e Auditoria]] · [[handoff_2026_11_18_sessao52_datas_e_textos_certos|handoff]] — ✅ no ar (25/11)
- **40** · [[SESSAO-40 - Lancar Qualquer Produto Filtro por Pedido e Busca Geral]] · [[handoff_2026_10_23_sessao40_lancar_filtro_busca|handoff]]
- **13** · [[SESSAO-13 - Navegacao Perfil e Identidade]] · [[handoff_2026_08_28_sessao13_navegacao|handoff]]
- **07** · [[SESSAO-07 - Tela do Setor Tablet]] · [[handoff_2026_08_28_sessao07_tela_setor|handoff]]
- **01** · [[SESSAO-01 - Fundacao do Repo e Design System]] · [[handoff_2026_08_24_sessao01_fundacao|handoff]]

## ↪️ SESSAO-88 — a seção nova do menu: Fábrica › Produtos

O grupo **Fábrica** ganha a seção **Produtos**, com a tela **Modelos** (`/fabrica/produtos/modelos`; a aba "Produtos do Tiny" vai no endereço, `?aba=tiny`), na permissão "ver os modelos" ([[D-711 - Modelos em Fabrica Produtos|D-711]]). A seção aparece sozinha (o menu monta as seções pela lista de telas). Mapa da área: [[MOC - Produtos]].

<!-- gerado:inicio -->
## Decisões vigentes (16)

- [[D-027 - Padroes de interface menu lateral modelo de sistema no cofre|D-27]] · Padrões de interface: menu lateral, modelo de sistema no cofre, microinterações, sem…
- [[D-036 - Lei de navegacao hierarquia pai filho pai nunca navega rota|D-36]] · Lei de navegação: hierarquia pai→filho, pai nunca navega, rota sempre /pai/filho
- [[D-100 - O Painel admin vira Configuracoes nasce o Painel super admin|D-100]] · O "Painel admin" vira Configurações; nasce o Painel super admin (só o dono): Automações…
- [[D-135 - Ajustes de tela do dono|D-135]] · Ajustes de tela do dono
- [[D-161 - O grupo Pedidos do menu mora logo abaixo de Rotas|D-161]] · O grupo "Pedidos" do menu mora logo abaixo de "Rotas"
- [[D-188 - A BUSCA GERAL a lupa ao lado do sino acha os cards de TODOS|D-188]] · A BUSCA GERAL: a lupa ao lado do sino acha os cards de TODOS os setores e diz onde cada…
- [[D-200 - O PEDIDO DE TROCA DE SENHA PARA E-MAIL SEM CADASTRO AVISA|D-200]] · O PEDIDO DE TROCA DE SENHA PARA E-MAIL SEM CADASTRO AVISA OS ADMINISTRADORES; a tela de…
- [[D-284 - Configurar painel em Tempos de producao uma configuracao|D-284]] · "Configurar painel" em Tempos de produção: uma configuração só, do admin, que vale para…
- [[D-306 - A plataforma abre como aplicativo um icone uma janela|D-306]] · A plataforma abre como aplicativo: um ícone, uma janela só
- [[D-660 - Configuracoes tem pagina principal por area e o menu segue as areas|D-660]] · Configurações tem uma página principal que mostra todas as telas, por área, e o menu…
- [[D-661 - Os cartoes de Configuracoes nao tem espaco em branco|D-661]] · Os cartões de Configurações não têm espaço em branco por dentro
- [[D-662 - Tudo o que so liga e desliga vai para um lugar so Integracoes|D-662]] · Tudo o que só liga e desliga vai para um lugar só: Configurações › Sistema › Integrações
- [[D-663 - O Tech continua no menu com a Sugestao de melhoria dentro|D-663]] · O Tech continua no menu, com a Sugestão de melhoria dentro
- [[D-664 - O Super admin deixa de ser grupo do menu e vira area de Configuracoes|D-664]] · O Super admin deixa de ser grupo do menu e vira uma área de Configurações, só para o…
- [[D-665 - Configuracoes primeiro os Dashboards depois|D-665]] · Configurações primeiro; os Dashboards depois
- [[D-840 - Os Dashboards ficam com tres telas|D-840]] · Os Dashboards ficam com três telas; o que servia nas outras virou aba

## Provisórias ⏳ — valem até o dono dizer o contrário (17)

- [[D-289 - Detalhes da configuracao do painel|D-289]] · Detalhes da configuração do painel
- [[D-344 - A busca geral diz Entregue em pelo dia real da entrega|D-344]] · A busca geral diz Entregue em pelo dia real da entrega
- [[D-351 - A janela de confirmacao do Comercial pergunta no titulo e|D-351]] · A janela de confirmação do Comercial pergunta no título e avisa no corpo
- [[D-352 - Os avisos do Comercial sao os da casa e somem em 5 segundos|D-352]] · Os avisos do Comercial são os da casa e somem em 5 segundos
- [[D-355 - Durante o gesto a janela fica aberta com o botao girando|D-355]] · Durante o gesto a janela fica aberta com o botão girando
- [[D-365 - API e integracoes rele as tres listas numa chamada so|D-365]] · API e integrações relê as três listas numa chamada só
- [[D-666 - Os nomes e a ordem das areas de Configuracoes|D-666]] · Os nomes e a ordem das áreas de Configurações, e a tela de cada área
- [[D-667 - Gestao da equipe vira Equipe e Utilitarios vira Motivos e Etiquetas e campos|D-667]] · "Gestão da equipe" vira "Equipe"; "Utilitários" vira Motivos e Etiquetas e campos
- [[D-670 - Os enderecos de Configuracoes continuam de dois niveis|D-670]] · Os endereços de Configurações continuam de dois níveis; a área não entra no endereço
- [[D-671 - As areas que abrem e fecham valem so para Configuracoes|D-671]] · As áreas que abrem e fecham no menu valem só para Configurações
- [[D-673 - Em Integracoes cada linha segue a permissao de ver e de mudar de hoje|D-673]] · Em Integrações, cada linha segue a permissão de ver e de mudar de hoje
- [[D-733 - O aviso amarelo do JS inicial em 225 KB com o teto em 250|D-733]] · O aviso amarelo do JS inicial em 225 KB, com o teto em 250
- [[D-734 - Um metodo so de medir o JS inicial o do index html|D-734]] · Um método só de medir o JS inicial: o do index.html, com gzip 9
- [[D-735 - A casca leva so o que aparece na primeira tela ou roda desde a abertura|D-735]] · A casca leva só o que aparece na primeira tela ou roda desde a abertura
- [[D-842 - Meu desempenho mora em Meus afazeres|D-842]] · "Meu desempenho" mora em Meus afazeres, como aba
- [[D-846 - Abrir a aba que veio de outra tela grava a navegacao com a aba|D-846]] · Abrir a aba que veio de outra tela grava a navegação com a aba
- [[D-866 - A marca do caminhao em Ja programadas vira quadradinho|D-866]] · A marca do caminhão em Já programadas vira quadradinho

## Revisadas por outra (1) — só para a história

[[D-134 - A area PEDIDOS Todos os pedidos sai do PCP e Cancelados sai|D-134]]

## Onde mais ler (só o que a demanda tocar)

- **Lições:** [[Memoria - Front Telas e React 1]] · [[Memoria - Front Telas e React 2]] · [[Memoria - Testes e Validacao ao Vivo]]
- **Design:** [[Design - Chat 2.0]] · [[Design - Estoque e PCP]] · [[Design - Fundamentos Tokens e Componentes Base]] · [[Design - Kanban Execucao e Qualidade]] · [[Design - Logistica ROTAS e Pedidos]] · [[Design - Meu Painel Chat Automacoes e Tech]] · [[Design - Navegacao Menu Cabecalho e Perfil]]
<!-- gerado:fim -->
