---
id: D-613
aliases: [D-613]
titulo: "Nada sai de dentro de um teste, nem pelas funções do servidor"
tipo: decisao
data: 2026-12-11
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [acesso-usuarios]
tags: [decisao, area/acesso-usuarios, provisoria]
---
# D-613 · ⏳ PROVISÓRIA — Nada sai de dentro de um teste, nem pelas funções do servidor (11/12/2026, SESSAO-76c)

⏳ Escolha da [[SESSAO-76c - Permissoes o Juiz e a Publicacao]], esperando o dono. As funções do servidor que mandam algo para FORA do sistema (o envio direto ao cliente, o "Enviar teste agora" da mensagem da véspera, ligar e desligar as respostas da Interleads) perguntam ao banco se quem chamou está dentro de um teste do modo espião — e, se está, nada sai, mesmo para o cliente real ("No teste, isto não sai do sistema."). Das chamadas de voz e vídeo: de dentro de um teste nenhuma começa, ninguém entra numa chamada, nada se grava e nenhum código de gravação vai por e-mail. A varredura de escrita ganhou o bloco que prova isso e um guarda que reprova função do servidor nova sem classificar. As consultas à Interleads (o catálogo dos modelos, o nome do contato) só leem e continuam.
