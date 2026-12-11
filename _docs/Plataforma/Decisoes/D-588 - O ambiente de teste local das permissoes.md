---
id: D-588
aliases: [D-588]
titulo: "O ambiente de teste local das permissões: a Supabase de mentira, o login de verdade e a Interleads falsa"
tipo: decisao
data: 2026-12-11
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [processo]
tags: [decisao, area/processo, provisoria]
---
# D-588 · ⏳ PROVISÓRIA — O ambiente de teste local das permissões: a Supabase de mentira, o login de verdade e a Interleads falsa (11/12/2026, SESSAO-76)

⏳ Escolha da [[SESSAO-76 - Permissoes Pendencias e Ambiente de Teste]], esperando o dono. Para as etapas 76a e 76b testarem no navegador sem tocar na produção: `npm run teste:permissoes` sobe o banco local (com todas as atualizações), um servidor que imita a Supabase (login, consultas, arquivos, ao vivo) usando **a função de login de verdade**, as pessoas de teste ("TESTE …", senha só local) e os dados de mentira, e o app — tudo em portas livres, cada cópia com o seu banco na memória (duas mesas ao mesmo tempo). A Interleads é **falsa**: confere a permissão como a de verdade, marca o cliente como enviado e anota o que "teria saído"; as outras funções respondem "nada sai do computador". O cargo "TESTE Admin Financeiro" (nível Admin, área Financeiro) recebe só Dashboards, Afazeres, Chat e Equipe — a "lista curta" para provar a hierarquia. Desligar: `npm run teste:permissoes:desligar` (pelos PIDs que o ambiente guardou; nunca pelo nome).
