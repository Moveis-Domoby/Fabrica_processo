---
id: D-586
aliases: [D-586]
titulo: "O que cada porta que grava faz dentro de um teste do modo espião"
tipo: decisao
data: 2026-12-11
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [acesso-usuarios]
tags: [decisao, area/acesso-usuarios, provisoria]
---
# D-586 · ⏳ PROVISÓRIA — O que cada porta que grava faz dentro de um teste do modo espião (11/12/2026, SESSAO-76)

⏳ Escolha da [[SESSAO-76 - Permissoes Pendencias e Ambiente de Teste]], esperando o dono. A dívida das 105 portas que gravam foi zerada assim (o gerador do filtro, `scripts/permissoes/espiao-filtro.mjs`, com as listas e o motivo de cada uma):

- **Trabalha só no que é do teste** (o padrão): a porta enxerga o real e o teste de quem pergunta; toda gravação passa pelo guarda da tabela marcada, que recusa mexer no real com a frase de sempre. De fora, a linha do teste não existe para a porta.
- **Recusa de dentro do teste** (73 portas): as que mexem no que não tem marca — configuração da fábrica (setores, etapas, campos, etiquetas, motivos, chat, automações, cargos, áreas), o cadastro de uma pessoa real, a presença e o tempo da pessoa real, as regras e os números do tempo de produção, o cadastro e os números do estoque, o Tiny, o endereço e a data do pedido real. A frase: "No modo espião só dá para mexer no que nasceu no teste. Use 'Copiar para o teste'."
- **Não grava e não dá erro** (3): cadastrar e descadastrar o aparelho para o aviso no celular, e a medição da tela.
- **Pode como está** (13, cada uma com o motivo conferido): as que só leem as etapas, as que enfileiram para o Tiny (a fila pula o teste), a abertura.
- O "visto agora" de dentro do teste não muda o real.
Um guarda (a varredura de escrita) reprova porta nova que grave o que não tem marca sem estar numa dessas listas.
