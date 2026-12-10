---
id: D-555
aliases: [D-555]
titulo: "O admin não mexe em outro admin; a senha do dono é decidida pelo próprio dono"
tipo: decisao
data: 2026-12-08
status: vigente
revisa: []
revisada_por: []
complementa: []
area: [acesso-usuarios]
tags: [decisao, area/acesso-usuarios]
---
# D-555 · O admin não mexe em outro admin; a senha do dono é decidida pelo próprio dono (08/12/2026, SESSAO-74)

⏳ Escolha da [[SESSAO-74 - Permissoes por Nivel Area e Cargo]], esperando o dono. Regra da demanda ("ninguém edita, arquiva, troca a senha ou rebaixa quem está no mesmo nível ou acima"): antes, qualquer admin arquivava, editava e liberava a troca de senha de outro admin. Agora isso é do super admin. O pedido de troca de senha de um admin (ou do dono) só aparece para quem está acima; se o dono esquecer a dele, a troca é pelo painel da Supabase.


## ✅ Vigente — o dono, 10/12/2026 (02:10)

Respondendo às perguntas abertas da [[SESSAO-74 - Permissoes por Nivel Area e Cargo]]: **só o super admin edita um Admin** (dados, senha, cargo, arquivar); a senha do dono só ele troca. Aplicada na [[SESSAO-75 - Permissoes Juncao Disparo e Modo Espiao]]: além do motor, um gatilho no cadastro recusa qualquer pessoa que não seja o dono mexendo num admin, com prova na bateria.
