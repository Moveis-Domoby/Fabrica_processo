---
id: D-680
aliases: [D-680]
titulo: "A permissão nova \"Recebe e pode remarcar rota de um pedido com entrega reagendada\""
tipo: decisao
data: 2026-12-17
status: vigente
revisa: []
revisada_por: []
complementa: [D-202]
area: [acesso-usuarios]
tags: [decisao, area/acesso-usuarios]
---
# D-680 · ✅ A permissão nova "Recebe e pode remarcar rota de um pedido com entrega reagendada" (17/12/2026, SESSAO-86)

**O dono, 17/12/2026, 03:07:** *"vamos colocar uma permissao que seria para logistica de \"Recebe e pode remarcar rota de um pedido com entrega reagendada\" e se essa permissao estiver ativa para a pessoa, ela recebe uma notificação de \"urgencia\" que fica no canto superior direito da tela até a pessoa confirmar que leu, mesmo que ela logue e deslogue não deve sumir a notificação"*. E logo depois: *"essa permissao de rotas deve ser dividida entre pode ver a janela e as permissoes de conseguir editar cada ponto la dentro, esse remarcar é algo urgente, entao possivelmente colocaremos para que outras pessoas remarquem na ausencia de joao lucas, porem por enquanto deixe a permissao ativa apenas para joao lucas e guilherme e para mim sempre terá essa, porem com a regra de super admin eu devo ter um botao de fechar ela, mas apenas eu mesmo"*.

- É **um ponto de edição dentro da Programação** (Rotas › Programação), com o nome do dono: "Recebe e pode remarcar rota de um pedido com entrega reagendada". Ver a tela é uma permissão; editar cada ponto lá dentro, outras.
- Quem tem recebe o aviso urgente ([[D-682 - O aviso urgente fica no canto de cima ate o Li e|D-682]]) e põe de volta na rota o pedido que o cliente pediu para remarcar ([[D-685 - Remarcar sem poder programar os outros pedidos|D-685]]).
- No código: `rotas.programacao.remarcar`, explícita (fica fora do "tudo" do Admin — senão todos os Admins teriam).

Demanda: [[SESSAO-86 - Aviso Urgente para Quem Remarca a Entrega]]. Avisos que cada um recebe: [[D-202 - OS AVISOS QUE CADA UM RECEBE ESCOLHIDOS EM CONFIGURACOES|D-202]].

## Ver também

[[PLT - Decisoes de Produto]] · [[PLT - Como Funcionam as Permissoes]] · [[MOC - Logistica e ROTAS]] · [[MOC - Meu Painel Chat e Automacoes]]
