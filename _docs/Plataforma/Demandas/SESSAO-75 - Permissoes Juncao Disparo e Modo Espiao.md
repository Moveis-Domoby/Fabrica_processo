---
titulo: "SESSAO-75 — Permissões, parte 2: a 74 na main de hoje, as regras do disparo e o modo espião"
tipo: demanda
status: entregue no ramo
data: 2026-12-10
atualizado: 2026-12-10
tags: [plataforma, demanda, permissoes, espiao, comercial, area/acesso-usuarios]
---

# 🎯 SESSAO-75 — Permissões, parte 2

> Gravada pela fila do Escritório em 10/12/2026 a partir do pedido do dono de 08/12/2026 (22:48), das respostas dele de 08/12 (23:10), da conversa sobre o Comercial de 09/12 e das decisões de 10/12/2026 (02:10). É a **parte 2 de 3**: a 74 fez a base; esta junta a 74 com a main de hoje (73, 73b, 77 e 78 no ar), aplica as decisões de 10/12, cobre o Comercial e o disparo novo e começa o **modo espião**; a 76 testa tudo no navegador por área, e só então **74 + 75 + 76 sobem juntas**. Branch: `sessao-75-permissoes-juncao-disparo-espiao`. O texto completo do pedido mora em `_escritorio/handoffs/sessao-75-permissoes-juncao-disparo-espiao-prompt-claude-code.md`.

## As decisões do dono que esta sessão aplica

- 08/12 — o modo espião: *"É para apagar de fato, será utilizado apenas para testes rápidos em produção sem afetar o que o pessoal está fazendo, não precisa contar tempo nisso e nem afetar na tela de quem não foi convidado para o teste, vira praticamente um mundo à parte mesmo que em produção, porém sem adicionar novas tabelas no banco e completamente otimizado."*
- 09/12 — o Comercial: *"Acesso ao Comercial: por enquanto Raphael e os vendedores; as permissões do módulo vão entrar no plano de permissões da plataforma."* (os vendedores: Gabriel Morais e Lisandra Géssica; o Raphael não tem conta).
- 10/12 — as perguntas abertas da 74 respondidas: [[D-558 - Os acessos por acidente que saem na conversao|D-558]] (a lista do que sai), [[D-555 - O admin nao mexe em outro admin a senha do dono e|D-555]] (só o super admin mexe num admin), [[D-556 - Entregador Modo TV e pode ajudar sairam do cadastro viram cargo e|D-556]] (entregador, TV e "pode ajudar" viram cargo/ajuste), os ganhos dos admins ficam e *"Olha as permissões para disparo também, tem novas regras de disparo"*.

## O que é

1. **Frente 0** — os 9 commits da 74 trazidos para a main de hoje, as 5 atualizações do banco renumeradas para depois da última da main, o gerador rodado de novo (a capa da 73 e a porta do último pedido da 78 entram no catálogo e no motor).
2. **Frente 1** — as decisões de 10/12 vigentes; a regra "só o dono mexe num admin" no banco, com prova.
3. **Frente 2** — a área Comercial completa no catálogo (painel, dashboard, cada botão das listas de disparo, Configurações › Interleads), as funções do servidor do disparo perguntando ao motor, o cargo **Vendedor**.
4. **Frente 3** — o modo espião (o "mundo à parte", sem tabela nova).
5. **Frente 4/5** — as provas e o cofre.

## Leitura da sessão

- Mapas: [[MOC - Acesso e Usuarios]] · [[MOC - Comercial]]
- Banco: [[Banco - Usuarios Acesso e Logs]] · [[Banco - Comercial]]
- [[PLT - Como Funcionam as Permissoes]] · [[SESSAO-74 - Permissoes por Nivel Area e Cargo]] · [[handoff_2026_12_09_sessao74_permissoes]]
- [[handoff_2026_12_09_sessao77_disparos_pela_interleads]] · [[handoff_2026_12_09_sessao78_variaveis_do_pedido_e_nomes]]

## Critérios de aceite (do pedido)

- [ ] A 74 inteira na main de hoje, com as atualizações renumeradas e o gerador "igual".
- [ ] As portas da 73, 73b, 77 e 78 no catálogo e no motor; o guarda da 74 verde.
- [ ] "Ninguém perdeu nada" verde, com a D-558 aplicada e citada; a D-555 provada.
- [ ] O Comercial e o disparo completos no catálogo; o envio individual exige a permissão; o webhook sem pessoa continua pelo segredo; Gabriel Morais e Géssica no cargo Vendedor.
- [ ] O modo espião, sem nenhuma tabela nova; o guarda do filtro do espião verde; o ×100 sem piora para quem está fora.
- [ ] tsc, lint, vitest, build e `test:banco` verdes (duas vezes seguidas).
- [ ] O cofre em dia.

O resultado de cada item: [[handoff_2026_12_10_sessao75_permissoes_parte2]].
