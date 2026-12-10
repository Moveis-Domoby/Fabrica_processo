---
titulo: Handoff — 2026-12-10 — SESSAO-75 permissões, parte 2 (a 74 na main, o disparo e o modo espião)
tipo: handoff
data: 2026-12-10
atualizado: 2026-12-10
tags: [handoff, sessao, sessao-75, permissoes, espiao, comercial]
---

# 📋 Handoff — 10/12/2026 — SESSAO-75

> **NÃO SUBA AINDA — aguarda a sessão 76.** Demanda: [[SESSAO-75 - Permissoes Juncao Disparo e Modo Espiao]] · diário: [[SESSAO-75]] · como usar: [[PLT - Como Funcionam as Permissoes]].

## 1. O que o dono pediu

A parte 2 de 3 das permissões (pedido de 08/12, respostas de 08/12 e decisões de 10/12): trazer a 74 para a main de hoje, aplicar as decisões de 10/12, cobrir o Comercial e o disparo novo (*"Olha as permissões para disparo também, tem novas regras de disparo"*) e construir o **modo espião** — *"um mundo à parte mesmo que em produção, porém sem adicionar novas tabelas no banco e completamente otimizado"*.

## 2. O que foi feito

- **A 74 na main de hoje** — a base nova das permissões agora convive com a capa dos cards, o disparo pela Interleads e as variáveis do pedido. As portas que essas sessões criaram perguntam ao motor; a capa segue a regra de anexar.
- **As decisões de 10/12 valem** — sai de verdade o que você aprovou da lista de acessos por acidente (o modo tablet na conta do Vinícius **fica**: não estava na lista); só você mexe num admin (dados, senha, cargo, arquivar), com uma trava a mais no banco; entregador, TV e "pode ajudar" são cargo/ajuste; os ganhos dos admins ficam.
- **O Comercial botão a botão** — painel (ver, exportar), dashboard, listas de disparo (ver, exportar, criar, renomear, apagar, pôr e tirar clientes, corrigir o nome, escolher mensagem e atendimento, custo por mensagem, enviar para um cliente, iniciar/pausar/encerrar) e Configurações › Interleads (ver, ligar e desligar as respostas). O "Enviar" de um cliente agora exige a permissão (antes bastava estar logado). Cada botão some para quem não pode, e o banco recusa também.
- **O cargo Vendedor** — Gabriel Morais e Géssica: tudo o que tinham na logística mais o Comercial inteiro, menos a Interleads. O Raphael não tem conta (não foi criada).
- **O modo espião (a base)** — o dono abre um teste; tudo o que ele e os convidados gravam ganha a marca do teste sozinho; quem está fora não vê nas leituras diretas e não mexe; de dentro, o real é só para olhar; "Encerrar e apagar" some com tudo do teste (inclusive as contas temporárias com os logins e os arquivos), e os eventos e registros reais ficam intactos. Telas: Menu do dono › **Modo espião** e a **faixa magenta** no topo. **Rodada 2:** nada sai do sistema de dentro do teste (o WhatsApp do disparo, os avisos para outros sistemas, o push, as automações, o Tiny); quem está fora não vê o teste em tela nenhuma (o filtro em 177 portas de leitura, provado chamando todas as portas); o teste não conta no tempo, na presença nem nos painéis; "Copiar para o teste" na janela do card; o dono some do "online", da presença e do "visto"; os sinais ao vivo de dentro do teste não saem.

## 3. Como testar, passo a passo (depois que as três sessões subirem)

1. Menu do dono › **Modo espião** › **Abrir um teste**. A faixa magenta aparece no topo: "Modo espião · só você e os convidados veem isto".
2. Crie um grupo no chat e mande uma mensagem. Num outro aparelho, com uma conta de fora, o grupo **não aparece**.
3. Ainda dentro, tente mover um card real: aparece "No modo espião só dá para mexer no que nasceu no teste…".
4. No Modo espião › **Convidar pessoa** › escolha alguém. No sino dela chega o convite e, no topo, "Entrar no teste".
5. **Conta temporária** › nome e cargo → o usuário e a senha aparecem **uma vez**. Entre com ela: já cai dentro do teste.
6. **Encerrar e apagar tudo** → a confirmação diz o que vai sumir. Depois, o grupo, a conta e o login somem; os convidados voltam ao real.
7. Ainda dentro do teste, crie uma lista de disparo com um cliente: "Enviar" e "Disparar" ficam **desligados**, com o aviso "No teste, isto não sai do sistema". Nenhuma mensagem sai.
8. Abra um card real dentro do teste → **Copiar para o teste** → aparece no mesmo setor um card "Cópia do teste · …"; mexa nele à vontade. O card real não muda.
9. Comercial: entre como a Géssica → Listas de disparo: tudo aparece. Tire dela "Pode enviar para um cliente" (Equipe › Permissões) → o "Enviar" some.

Prints (vitrine, dados de mentira) em `_docs/Handoffs/imagens/sessao75/`: 01 o Modo espião com o dono dentro (1280), 02 a confirmação do "Encerrar e apagar", 03 o celular (375), 04 o convite no real (768); rodada 2: 05 a confirmação no singular, 06 o "Copiar para o teste" e o aviso das listas (375).

## 4. Critérios de aceite

- ✅ A 74 inteira na main de hoje (os 9 commits; conflitos no diário), atualizações renumeradas, gerador "igual".
- ✅ As portas da 73/73b/77/78 no catálogo e no motor; o guarda da 74 verde.
- ✅ "Ninguém perdeu nada" verde com a lista aprovada citada; a regra "só o dono mexe num admin" provada (bloco 8c).
- ✅ O Comercial e o disparo completos no catálogo; o envio individual exige a permissão; o webhook sem pessoa segue pelo segredo; Gabriel e Géssica no Vendedor (14 ganhos cada, todos do Comercial).
- ✅ O modo espião (rodada 2): a marca, o guarda, o real só para olhar, o isolamento **em toda porta** (2.250 chamadas de fora), dois testes separados, convidados, conta temporária, "Copiar para o teste", nada sai (filas vazias), nada conta (tempo/presença/painéis), o encerrar — **sem nenhuma tabela nova** (lista antes = depois).
- ⏳ O guarda do filtro: verde; restam 105 portas que **gravam** na lista da dívida (as de leitura foram pagas).
- ✅/⏳ ×100: ver §7.
- ✅ tsc, lint, vitest, build e `test:banco` verdes (números no reporte da fila).

## 5. Decisões

- **Vigentes (o dono, 10/12):** [[D-555 - O admin nao mexe em outro admin a senha do dono e|D-555]], [[D-556 - Entregador Modo TV e pode ajudar sairam do cadastro viram cargo e|D-556]], [[D-558 - Os acessos por acidente que saem na conversao|D-558]] (e a nota de 10/12 em [[D-557 - Espiar outro setor pelo PIN fica so para quem tinha o nivel|D-557]]).
- **Provisórias:** [[D-562 - Voltar ao real sai do teste sem apagar|D-562]] voltar ao real não apaga · [[D-563 - O teste esquecido se apaga sozinho depois de 24 horas sem gravacao|D-563]] o esquecido se apaga ao abrir a tela do Modo espião · [[D-564 - A copia do real aponta para os anexos do real|D-564]] a cópia aponta os anexos (não construída) · [[D-565 - As automacoes nao rodam dentro do teste|D-565]] · [[D-566 - O convite para pessoa real chega so pelo sino dela|D-566]] · [[D-567 - O dono pode ter varios testes abertos cada pessoa num so|D-567]] · [[D-568 - Os vendedores ganham o Comercial inteiro menos a Interleads|D-568]] · [[D-569 - O Comercial botao a botao e o disparo perguntando ao motor|D-569]] · [[D-570 - O modo espiao a marca o guarda e a limpeza sem tabela nova|D-570]]. · rodada 2: [[D-580 - A copia do teste e um card avulso ligado a peca real|D-580]] a cópia é um card avulso · [[D-581 - Os sinais ao vivo de dentro do teste nao saem|D-581]] sem sinal ao vivo de dentro do teste · [[D-582 - Marcar como lida no real de dentro do teste nao grava|D-582]] "marcar como lida" no real não grava.

## 6. O que está no ar e o que não está

**Nada está no ar.** Tudo só na branch; sobe junto com a 74 e a 76.

### A ordem de ligar (quando a 76 mandar)

> ↪️ Rodada 3: esta frente já parte da main com a **SESSAO-79** (no ar desde 10/12): as portas geradas (a troca da 74 e o filtro do espião) foram geradas de novo por cima da versão da 79 — a programação, o quadro, a janela do card, o calendário das rotas, o dashboard do dia e o "não entregue com data" ficam com o que a 79 fez. Se outra sessão mudar alguma dessas funções antes de ligar, as travas param: rodar `npm run permissoes:gerar` e `node scripts/permissoes/espiao-filtro.mjs` de novo.

1. **Antes (só leitura):** a conferência de pessoas da 74 (§6 do [[handoff_2026_12_09_sessao74_permissoes]]) e `select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public','plt_privado') and c.relkind in ('r','p')` (guardar o número: tem que ser o mesmo depois).
2. **As 12 atualizações, seguidas e na ordem, num horário sem gente usando** (cada uma com `--so`): `20261211100000_plt_permissoes_motor` → `…110000_catalogo` → `…120000_portas` (trava de impressão digital: se parar, `npm run permissoes:gerar` na main nova) → `…130000_politicas` → `…140000_plt_permissoes_dono_e_servidor` → `…190000_conversao` → `20261211300000_plt_espiao` → `…310000_plt_espiao_nada_sai` → `…320000_plt_espiao_portas` (trava: se parar, `node scripts/permissoes/espiao-filtro.mjs`) → `…330000_plt_espiao_nada_conta` → `…340000_plt_espiao_sinais` → `…350000_plt_espiao_copiar`.
3. **As funções do servidor** (arquivo inteiro cada): `autenticacao`, `interleads`, `disparar-membro-individual`, `enviar-proximo-disparo` (e a pasta `_shared` junto).
4. **O site.**
5. **Depois (só leitura):** o número de tabelas igual ao do passo 1; `select count(*) from public.plt_usuarios where espiao_sessao is not null or espiao is not null` = 0; `select count(*) from public.plt_cards where espiao is not null` = 0; Gabriel e Géssica no cargo Vendedor; um login de cada nível; abrir e encerrar um teste vazio.

**Grava dados:** só a atualização da conversão (`…190000`): áreas, cargos (agora 15, com o Vendedor) e as 26 pessoas. Autorização do dono, com todas as letras: *"Pode converter cada uma […]. Os admins terão quase permissão total, não irá mudar nada de hoje."* (08/12, Cowork) e, para o Vendedor, o pedido desta sessão: *"Mude os dois para esse cargo"* (a partir da conversa do dono de 09/12: *"Acesso ao Comercial: por enquanto Raphael e os vendedores"*). A do espião é só estrutura (colunas novas vazias, índices, gatilhos, regras e portas) — **nenhuma linha que existe muda**.

## 7. Desempenho

- Requisições: Modo espião = 1 ao abrir; convidar e conta temporária = 1 cada, só no clique; a faixa não pede nada (vem no perfil da abertura). Nenhum relógio buscando dado.
- JS inicial: **240,2 KB** (teto 250); a tela do Modo espião é um pedaço próprio.
- Banco ×100 (local, PGlite, mediana de 15 chamadas; `node supabase/testes/permissoes/desempenho.mjs --espiao`): "antes" = tudo menos o espião; "depois" = com o espião, a pessoa fora de teste; a última coluna = a mesma pessoa **dentro** de um teste.

| Porta · quem chama | Antes (ms) | Depois (ms) | Diferença | Dentro de um teste (ms) |
|---|---|---|---|---|
| o quadro do setor · admin | 63.0 | 63.7 | 1% | 164.9 |
| o quadro do setor · operador | 61.9 | 62.8 | 1% | 145.2 |
| o PCP · admin | 28.5 | 31.3 | 10% | 133.3 |
| o PCP · operador | 1.2 | 1.3 | 6% | 4.4 |
| a programação · admin | 181.6 | 203.1 | 12% | 826.4 |
| a programação · operador | 1.1 | 1.8 | 60% | 4.6 |
| o chat (a lista) · admin | 6.7 | 6.6 | -2% | 24.5 |
| o chat (a lista) · operador | 5.8 | 6.2 | 7% | 19.3 |
| a abertura · admin | 15.5 | 14.8 | -5% | 43.4 |
| a abertura · operador | 12.9 | 12.6 | -2% | 39.0 |

- **Para quem está fora:** de −5% a +12% nas portas grandes (a oscilação do banco local é dessa ordem — a 74 viu ±50% entre rodadas); a programação do operador +0,7 ms. A leitura do quadro com a regra: um `InitPlan` só para o espião, 4,6 ms de execução.
- ⚠️ **Dentro de um teste, as portas ficam 2 a 4 vezes mais lentas** (a programação do admin, 826 ms). Só afeta quem está testando; a causa não foi achada nesta sessão — a conferir na 76 com `EXPLAIN ANALYZE` no banco real (dívida).
- **Rodada 2** (com o filtro gerado nas portas de leitura, nada sai, nada conta e os sinais; mesma medição, a máquina mais carregada — os números absolutos subiram nos dois lados):

| Porta · quem chama | Antes (ms) | Depois (ms) | Diferença | Dentro de um teste (ms) |
|---|---|---|---|---|
| o quadro do setor · admin | 85.3 | 89.4 | 5% | 62.5 |
| o quadro do setor · operador | 111.5 | 109.5 | -2% | 63.1 |
| o PCP · admin | 53.2 | 37.7 | -29% | 24.1 |
| o PCP · operador | 1.9 | 1.7 | -14% | 1.0 |
| a programação · admin | 288.4 | 299.1 | 4% | 178.6 |
| a programação · operador | 1.9 | 1.9 | -3% | 1.1 |
| o chat (a lista) · admin | 12.0 | 9.8 | -19% | 6.0 |
| o chat (a lista) · operador | 11.0 | 10.4 | -5% | 5.2 |
| a abertura · admin | 23.7 | 24.1 | 2% | 13.7 |
| a abertura · operador | 22.4 | 22.1 | -1% | 15.6 |

  Para quem está fora: −29% a +5% (no ruído). Dentro do teste, nesta rodada, as portas **não** ficaram mais lentas (o que a rodada 1 mediu não se repetiu — a 76 confere no banco real, com `EXPLAIN ANALYZE`).

## 8. O cofre

Verificador: ver o reporte. Notas: a demanda, o diário, este handoff, D-562…D-570 e as vigentes, as lições E-416, E-417, E-420, E-421, A-314, A-315, A-317 (e a E-413 da 74 renumerada para E-415), os blocos novos em [[Banco - Usuarios Acesso e Logs]] e [[Banco - Comercial]], o esquema, "Como funciona o modo espião", a regra nova no `CLAUDE.md` e no `regras-revisor.md` (pasta principal).

## 9. Ficou pendente

- **105 portas que gravam** ainda leem tabela marcada sem o filtro (a lista da dívida só diminui): elas mexem no que a pessoa aponta pelo número; o guarda já impede mexer no teste de fora.
- **A pasta `espiao/<id>/`** nos envios de arquivo da tela: as regras do armário dependem do caminho; a limpeza já apaga os arquivos registrados do teste e todo arquivo das contas temporárias.
- **Os números do estoque** (três gatilhos por comando) não pulam a linha marcada — as cópias do teste são avulsas e não entram no estoque.
- **Dentro do teste, sem tempo real** (os sinais não saem — D-581) e as portas 2 a 4× mais lentas (dívida de desempenho, conferir na 76).
- A frase cortada no `CLAUDE.md` (veio da parte 1, para caber no teto) — o dono aprova o corte ou aumenta o teto.
- Os botões sem `<Pode>` nas telas que faltaram (da 76).
