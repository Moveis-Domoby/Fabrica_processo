---
titulo: "Mapa — Acesso e Usuários"
tipo: mapa
area: acesso-usuarios
atualizado: 2026-12-14
tags: [mapa, moc, area/acesso-usuarios]
---

# 🗺️ MOC - Acesso e Usuarios

> Quem entra e o que pode (o modelo no ar desde 14/12/2026): cada pessoa tem um **nível** (Super admin › Admin › Gestor › Administrativo › Operador — quem está acima de quem), uma ou mais **áreas** (rótulo e filtro) e um **cargo** (nível + área + a lista de permissões do catálogo Área › Tela › Ação); por cima, o **ajuste por pessoa** (permissões a mais e a menos, com trilha). Os setores são da pessoa (a ação de produção vale nos setores dela; a de gestor, onde ela tem a marca "gestor deste setor"). Os **modos de tela** (tablet, TV, entregador) prendem a conta de aparelho na tela dela. O **super admin** (o dono) é invisível para quem está abaixo: aparece como Admin. O **modo espião** abre um mundo à parte, dentro da produção, para testar. Login por e-mail ou nome de usuário, PIN, "esqueci minha senha" liberado por administrador, Meu Perfil. Dado pessoal fica fora da API. Desde a SESSAO-81 as colunas antigas (nível antigo, módulos, super admin, "pode ajudar") não existem mais; ficam a marca de aparelho e a de gestor do setor. Como usar: [[PLT - Como Funcionam as Permissoes]].

**No código:** `src/autenticacao/` · `src/perfil/` · `src/admin/` · `src/paginas/Equipe.tsx` · `src/paginas/equipe/` · `src/paginas/Entrar.tsx` · `src/paginas/MeuPerfil.tsx` · `supabase/functions/autenticacao/`

**Perguntas em aberto:** Q-64 (os 8 temas) — [[PLT - Perguntas em Aberto]]

## Últimas sessões da área (a mais nova primeiro)

- **82** · [[SESSAO-82 - Painel do Vendedor - Programacao da Rota]] · [[handoff_2026_12_14_sessao82_painel_do_vendedor|handoff]] — 📦 no ramo (14/12, fila; parte 1: o Painel do vendedor e a Programação da rota anônima; o pedido de vaga na 82b)
- **81** · [[SESSAO-81 - Permissoes os Acertos Depois da Publicacao e a Limpeza]] · [[handoff_2026_12_14_sessao81_permissoes_acertos_e_limpeza|handoff]] — os acertos depois da publicação (tablets, peça pronta, a marca do espião, o Painel de recompra) e a limpeza das colunas antigas · o Raphael (Interleads) continua Admin, decisão do dono de 14/12 ([[D-621 - O Raphael da Interleads continua Admin|D-621]])
- **76c** · [[SESSAO-76c - Permissoes o Juiz e a Publicacao]] · [[handoff_2026_12_11_sessao76c_juiz_e_publicacao|handoff]] — o juiz e a publicação: 74 + 75 + 76 + 76c no ar em 14/12 (03:45)
- **76** · [[SESSAO-76 - Permissoes Pendencias e Ambiente de Teste]] · [[handoff_2026_12_11_sessao76_permissoes_pendencias|handoff]] — a dívida do espião zerada e o ambiente de teste local
- **75** · [[SESSAO-75 - Permissoes Juncao Disparo e Modo Espiao]] · [[handoff_2026_12_10_sessao75_permissoes_parte2|handoff]] — o Comercial nas permissões e o modo espião · ver [[PLT - Como Funcionam as Permissoes]]
- **74** · [[SESSAO-74 - Permissoes por Nivel Area e Cargo]] · [[handoff_2026_12_09_sessao74_permissoes|handoff]] — nível, área e cargo
- **58** · [[SESSAO-58 - Login Honesto e Alarme de Queda]] · [[handoff_2026_11_30_sessao58_login_honesto_alarme|handoff]]
- **41** · [[SESSAO-41 - Rotas Entrega Parcial Parada Avulsa Senha Tablet e Quadro]] · [[handoff_2026_10_27_sessao41_rotas_senha_tablet_quadro|handoff]]
- **38** · [[SESSAO-38 - Bateria de Ajustes - Cards Rotas Expedicao Stand-by e Login]] · [[handoff_2026_10_21_sessao38_bateria_ajustes|handoff]]
- **36** · [[SESSAO-36 - Tablet 2.0 - Login por Setor Auxiliares e Tempos por Pessoa]] · [[handoff_2026_10_18_sessao36_tablet_2_0|handoff]]
- **18** · [[SESSAO-18 - Painel Admin Completo]]
- **13** · [[SESSAO-13 - Navegacao Perfil e Identidade]] · [[handoff_2026_08_28_sessao13_navegacao|handoff]]
- **03** · [[SESSAO-03 - Autenticacao Perfis e Permissoes]] · [[handoff_2026_08_27_sessao03_autenticacao|handoff]]

<!-- gerado:inicio -->
## Decisões vigentes (44)

- [[D-021 - Identidade e acesso uma tabela matricula senha padrao|D-21]] · Identidade e acesso: uma tabela, matrícula, senha padrão com troca obrigatória
- [[D-041 - Identidade Meu Perfil com 8 temas Domoby login com logo|D-41]] · Identidade: Meu Perfil com 8 temas Domoby; login com logo metálica
- [[D-043 - Meu Perfil nome de login editavel pelo proprio e-mail tambem|D-43]] · Meu Perfil: nome de login editável pelo próprio, e-mail também, foto própria, log de…
- [[D-049 - Saida de usuario excluir de fato so sem historia arquivar|D-49]] · Saída de usuário: excluir de fato só sem história; arquivar realoca as pendências ao…
- [[D-052 - Cadastro de ADMIN nao exige setor|D-52]] · Cadastro de ADMIN não exige setor
- [[D-068 - Dados sensiveis do cadastro fora da API|D-68]] · Dados sensíveis do cadastro fora da API
- [[D-091 - Tres tipos de usuario da fabrica do comercial e dos dois|D-91]] · Três tipos de usuário — da fábrica, do comercial e dos dois — com permissões bem…
- [[D-100 - O Painel admin vira Configuracoes nasce o Painel super admin|D-100]] · O "Painel admin" vira Configurações; nasce o Painel super admin (só o dono): Automações…
- [[D-147 - A arrumacao para entrar em producao limpa geral PINs curtos|D-147]] · A arrumação para entrar em produção: limpa geral, PINs curtos, dois níveis novos, pausa…
- [[D-163 - Entrar sem digitar o e-mail o aparelho lembra o nome|D-163]] · Entrar sem digitar o e-mail: o aparelho lembra o nome de usuário, e o PIN aceita usuário
- [[D-191 - ESQUECI MINHA SENHA LIBERADO POR UM ADMINISTRADOR aviso|D-191]] · "ESQUECI MINHA SENHA" LIBERADO POR UM ADMINISTRADOR: aviso urgente na tela, 2 h, uma…
- [[D-192 - A REVISAO DE SEGURANCA a segunda camada de permissoes a trava|D-192]] · A REVISÃO DE SEGURANÇA: a segunda camada de permissões, a trava geral do PIN de setor e…
- [[D-200 - O PEDIDO DE TROCA DE SENHA PARA E-MAIL SEM CADASTRO AVISA|D-200]] · O PEDIDO DE TROCA DE SENHA PARA E-MAIL SEM CADASTRO AVISA OS ADMINISTRADORES; a tela de…
- [[D-202 - OS AVISOS QUE CADA UM RECEBE ESCOLHIDOS EM CONFIGURACOES|D-202]] · OS AVISOS QUE CADA UM RECEBE, ESCOLHIDOS EM CONFIGURAÇÕES → AVISOS; os erros de…
- [[D-540 - Nivel area e cargo a base nova das permissoes|D-540]] · Nível, área e cargo: a base nova das permissões
- [[D-541 - Quem mexe em permissoes a hierarquia e o super admin invisivel|D-541]] · Quem mexe em permissões, a hierarquia e o super admin invisível
- [[D-542 - Modos de tela tablet TV e entregador viram permissao e cargo|D-542]] · Modos de tela: tablet, TV e entregador viram permissão e cargo
- [[D-543 - A conversao das pessoas de 08 12 ninguem perde o que usa|D-543]] · A conversão das pessoas de 08/12: ninguém perde o que usa
- [[D-544 - Toda tela botao e porta nova nasce no catalogo com area e|D-544]] · Toda tela, botão e porta nova nasce no catálogo, com área e nível
- [[D-548 - Para quem esta abaixo o super admin aparece como Admin|D-548]] · Para quem está abaixo, o super admin aparece como Admin
- [[D-555 - O admin nao mexe em outro admin a senha do dono e|D-555]] · O admin não mexe em outro admin; a senha do dono é decidida pelo próprio dono
- [[D-556 - Entregador Modo TV e pode ajudar sairam do cadastro viram cargo e|D-556]] · Entregador, Modo TV e 'pode ajudar' saíram do cadastro: viram cargo e ajuste
- [[D-558 - Os acessos por acidente que saem na conversao|D-558]] · Os acessos por acidente que saem na conversão
- [[D-563 - O teste esquecido se apaga sozinho depois de 24 horas sem gravacao|D-563]] · O teste esquecido se apaga sozinho depois de 24 horas sem gravação
- [[D-580 - A copia do teste e um card avulso ligado a peca real|D-580]] · A cópia do teste é um card avulso ligado à peça real
- [[D-581 - Os sinais ao vivo de dentro do teste nao saem|D-581]] · Os sinais ao vivo de dentro do teste não saem para ninguém
- [[D-583 - Os arquivos do teste nao tem pasta propria a limpeza apaga todos|D-583]] · Os arquivos do teste não têm pasta própria; a limpeza apaga todos
- [[D-606 - A parada avulsa pede a permissao nao so estar na equipe da rota|D-606]] · A parada avulsa pede a permissão, não só estar na equipe da rota
- [[D-607 - O stand-by e de quem pode o stand-by|D-607]] · O stand-by é de quem pode o stand-by
- [[D-608 - As contas de modo ficam com o que a tela delas abre|D-608]] · As contas de modo ficam com o que a tela delas abre
- [[D-610 - Ver como esta pessoa ve acompanha a permissao de ajustar|D-610]] · Ver como esta pessoa vê acompanha a permissão de ajustar
- [[D-612 - O dono aparece como Admin e os testes seguem a decisao|D-612]] · O dono aparece como Admin para quem está abaixo e os testes seguem a decisão
- [[D-615 - Tarefa para outra pessoa pede a permissao do time|D-615]] · Tarefa para outra pessoa pede a permissão do time
- [[D-617 - A trava das portas aceita as duas regras de programar sem comentario|D-617]] · A trava das portas aceita as duas regras de programar sem comentário
- [[D-618 - Peca pronta na Expedicao tem publico proprio e o Joao Lucas recebe|D-618]] · Peça pronta na Expedição tem público próprio, e o João Lucas recebe
- [[D-619 - A limpeza das colunas antigas o que sai e o que fica|D-619]] · A limpeza das colunas antigas: o que sai e o que fica
- [[D-621 - O Raphael da Interleads continua Admin|D-621]] · O Raphael da Interleads continua Admin
- [[D-622 - O vendedor fica so com o Painel do vendedor o chat e o que e pessoal|D-622]] · O vendedor fica só com o Painel do vendedor, o chat e o que é pessoal
- [[D-626 - A pessoa ligada ao vendedor do Tiny pelo codigo|D-626]] · A pessoa ligada ao vendedor do Tiny pelo código
- [[D-627 - A logistica avalia os tres cargos que programam ganham os pedidos de vaga e a capacidade|D-627]] · A logística avalia: os três cargos que programam ganham os pedidos de vaga e a…
- [[D-628 - O mapa e os caminhoes so para quem tem Rotas entregas ou o endereco do pedido|D-628]] · O mapa e os caminhões só para quem tem Rotas, entregas ou o endereço do pedido
- [[D-680 - A permissao nova Recebe e pode remarcar rota de um pedido com|D-680]] · A permissão nova "Recebe e pode remarcar rota de um pedido com entrega reagendada"
- [[D-681 - So Joao Lucas e Guilherme tem a permissao de remarcar o super|D-681]] · Só João Lucas e Guilherme têm a permissão de remarcar; o super admin, sempre
- [[D-684 - So o super admin tem o X que fecha o aviso urgente|D-684]] · Só o super admin tem o "X" que fecha o aviso urgente

## Provisórias ⏳ — valem até o dono dizer o contrário (29)

- [[D-404 - O login honesto queda do servidor e aviso de instabilidade nunca senha incorreta|D-404]] · O login honesto: queda do servidor é aviso de instabilidade, nunca senha incorreta
- [[D-546 - A area do admin e rotulo e filtro nao corta permissao|D-546]] · A área do admin é rótulo e filtro, não corta permissão
- [[D-547 - O admin cria outro admin como hoje so o super admin cria|D-547]] · O admin cria outro admin, como hoje; só o super admin cria super admin
- [[D-549 - O time do gestor|D-549]] · O time do gestor
- [[D-550 - O gestor ve so o time dele na Equipe e cadastra com|D-550]] · O gestor vê só o time dele na Equipe e cadastra com cargo pronto
- [[D-551 - Alcance diferente vira permissao separada|D-551]] · Alcance diferente vira permissão separada
- [[D-552 - A conta Testes continua Admin com a marca de conta de teste|D-552]] · A conta Testes continua Admin, com a marca de conta de teste
- [[D-553 - O cargo e generico e os setores sao da pessoa|D-553]] · O cargo é genérico e os setores são da pessoa
- [[D-554 - A chamada do sistema passa o visitante sem login nao|D-554]] · A chamada do sistema passa; o visitante sem login não
- [[D-557 - Espiar outro setor pelo PIN fica so para quem tinha o nivel|D-557]] · 'Espiar outro setor pelo PIN' fica só para quem tinha o nível 'linha de produção'
- [[D-562 - Voltar ao real sai do teste sem apagar|D-562]] · 'Voltar ao real' sai do teste sem apagar; só 'Encerrar e apagar' apaga
- [[D-564 - A copia do real aponta para os anexos do real|D-564]] · A cópia do real aponta para os anexos do real, sem copiar arquivo
- [[D-565 - As automacoes nao rodam dentro do teste|D-565]] · As automações não rodam dentro do teste
- [[D-566 - O convite para pessoa real chega so pelo sino dela|D-566]] · O convite para pessoa real chega só pelo sino dela
- [[D-567 - O dono pode ter varios testes abertos cada pessoa num so|D-567]] · O dono pode ter vários testes abertos; cada pessoa está em um só por vez
- [[D-568 - Os vendedores ganham o Comercial inteiro menos a Interleads|D-568]] · Os vendedores ganham o Comercial inteiro com o disparo, menos Configurações › Interleads
- [[D-569 - O Comercial botao a botao e o disparo perguntando ao motor|D-569]] · O Comercial botão a botão, e as funções do servidor do disparo perguntando ao motor
- [[D-570 - O modo espiao a marca o guarda e a limpeza sem tabela nova|D-570]] · O modo espião: a marca, o guarda e a limpeza, sem tabela nova
- [[D-582 - Marcar como lida no real de dentro do teste nao grava|D-582]] · Marcar como lida uma conversa ou um aviso real, de dentro do teste, não grava nada
- [[D-586 - O que cada porta que grava faz dentro do teste|D-586]] · O que cada porta que grava faz dentro de um teste do modo espião
- [[D-587 - O navegador nao grava direto nas tabelas sem marca de dentro do teste|D-587]] · O navegador não grava direto nas tabelas sem marca de dentro do teste
- [[D-589 - O guarda dos botoes e as excecoes da operacao|D-589]] · O guarda dos botões e as exceções da operação
- [[D-609 - O aviso de erro das automacoes e so do dono|D-609]] · O aviso de erro das automações é só do dono
- [[D-613 - Nada sai de dentro de um teste nem pelas funcoes do servidor|D-613]] · Nada sai de dentro de um teste, nem pelas funções do servidor
- [[D-614 - A recusa sem permissao sempre fala em portugues|D-614]] · A recusa sem permissão sempre fala, em português
- [[D-616 - O Gestor cadastra no time com a area do cargo|D-616]] · O Gestor cadastra no time com a área do cargo
- [[D-620 - Quem nasce sem cargo so a conta de aparelho o resto e recusado|D-620]] · Quem nasce sem cargo: só a conta de aparelho; o resto é recusado
- [[D-690 - O X do super admin fecha so para ele e nao conta|D-690]] · O "X" do super admin fecha só para ele e não conta como "Li"
- [[D-691 - O nivel minimo da permissao de remarcar e Operador|D-691]] · O nível mínimo da permissão de remarcar é Operador

## Revisadas por outra (3) — só para a história

[[D-137 - SESSAO-32 as respostas do dono tempo logado medicao nos|D-137]] · [[D-545 - As colunas antigas ficam ate uma sessao de limpeza|D-545]] · [[D-611 - Peca pronta na Expedicao continua so dos administradores|D-611]]

## Onde mais ler (só o que a demanda tocar)

- **Banco:** [[Banco - Usuarios Acesso e Logs]]
- **Lições:** [[Memoria - Acesso Seguranca e Credenciais]]
- **Design:** [[Design - Navegacao Menu Cabecalho e Perfil]]
<!-- gerado:fim -->
