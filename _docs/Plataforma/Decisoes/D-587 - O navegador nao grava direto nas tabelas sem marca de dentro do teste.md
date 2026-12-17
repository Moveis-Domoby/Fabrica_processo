---
id: D-587
aliases: [D-587]
titulo: "O navegador não grava direto nas tabelas sem marca de dentro do teste"
tipo: decisao
data: 2026-12-11
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [acesso-usuarios]
tags: [decisao, area/acesso-usuarios, provisoria]
---
# D-587 · ⏳ PROVISÓRIA — O navegador não grava direto nas tabelas sem marca de dentro do teste (11/12/2026, SESSAO-76)

⏳ Escolha da [[SESSAO-76 - Permissoes Pendencias e Ambiente de Teste]], esperando o dono. Doze tabelas sem a marca do teste recebem gravação direta do navegador (pela regra de cada uma): setores, etapas, caminhões, horários, pausas, quem trabalha em cada setor, a própria pessoa (Meu Perfil, o tema), os avisos para outros sistemas, as chaves da API, as tarifas do WhatsApp, as visões salvas dos painéis e o "visto agora". De dentro de um teste, um gatilho **recusa** com a frase de sempre (o "visto agora" é **ignorado**, sem erro). Só vale para o papel logado do navegador: a chave de serviço, as rotinas e as portas do banco passam. Consequência: dentro do teste, mudar o tema ou uma configuração dá a recusa — sai do teste para isso.
