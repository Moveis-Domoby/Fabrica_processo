---
id: D-672
aliases: [D-672]
titulo: "Quem só configura o estoque alcança o Top X pela aba do Estoque"
tipo: decisao
data: 2026-12-18
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [estoque, acesso-usuarios]
tags: [decisao, area/estoque, area/acesso-usuarios, provisoria]
---
# D-672 · ⏳ PROVISÓRIA — Quem só configura o estoque alcança o Top X pela aba do Estoque (18/12/2026, SESSAO-87)

⏳ Escolha da SESSAO-87 (fila do Escritório), esperando a revisão do dono.

O Estoque abre também com a permissão de configurar o estoque. Quem tem só ela (sem ver o estoque) vê só a aba "Mínimos e reposição", com o estado das duas chaves e o Top X e o corte — sem as listas. O item "Estoque" do menu da Fábrica continua só para quem vê o estoque (o campo `menuPede` do catálogo). A entrada "Mínimos e reposição" de Configurações é de quem configura o estoque.

- Débito: a leitura do Top X e do corte (`plt_fn_estoque_config`) só responde a quem vê o estoque — quem só configura vê os números padrão (20 e 10). Era assim antes também; a correção pede mudar a porta (fora do escopo desta sessão).

Demanda: [[SESSAO-87 - Configuracoes por Area e Integracoes]].
