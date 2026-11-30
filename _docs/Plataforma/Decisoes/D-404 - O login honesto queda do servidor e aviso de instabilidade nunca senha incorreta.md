---
id: D-404
aliases: [D-404]
titulo: "O login honesto: queda do servidor é aviso de instabilidade, nunca senha incorreta"
tipo: decisao
data: 2026-11-30
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [acesso-usuarios]
tags: [decisao, area/acesso-usuarios, provisoria]
---
# D-404 · ⏳ PROVISÓRIA — O login honesto: queda do servidor é aviso de instabilidade, nunca senha incorreta (30/11/2026, SESSAO-58)

O pedido do dono fixou o essencial (503, a frase, não contar tentativa, aviso âmbar com "Tentar de novo", sem limpar a senha). A fila escolheu os detalhes, provisórios:
1. **Frase por tipo de tela:** entrar e senhas usam a frase do dono ("Sua senha não foi recusada"); as de PIN e tablet dizem "Seu PIN não foi recusado"; o convite, "O convite não foi recusado"; as de administração, "Nada foi recusado".
2. **O servidor de login respondendo "muitas tentativas" (429)** também é instabilidade — a senha não chegou a ser conferida.
3. **Sem resposta nenhuma** (internet do aparelho ou o servidor de funções fora, 502/504) aparece no mesmo âmbar, com a frase de conferir a internet — também não é senha errada.
4. **O que é só registro** (a trilha de atividade depois do acerto, limpar a trava, marcar a liberação de senha usada) não derruba o gesto que já deu certo: a falha vai para o registro da função.
5. A hora do banco do termômetro vem de **uma função mínima nova no banco** (nenhuma leitura existente devolvia a hora sem varrer nada) — só estrutura.
Demanda: [[SESSAO-58 - Login Honesto e Alarme de Queda]].
