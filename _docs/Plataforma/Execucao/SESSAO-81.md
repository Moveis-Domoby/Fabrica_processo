---
titulo: "SESSAO-81 — diário (os acertos depois da publicação e a limpeza das colunas antigas)"
tipo: execucao
data: 2026-12-14
tags: [plataforma, execucao, permissoes, limpeza]
---

# SESSAO-81 — diário

Demanda: [[SESSAO-81 - Permissoes os Acertos Depois da Publicacao e a Limpeza]]. Fila do Escritório, 14/12/2026 (madrugada), mesa própria (worktree), sem o dono na conversa; as autorizações dele (14/12, 04:56) estão na demanda. Base: `origin/main` = `dc4c414`. Numeração conferida em todas as frentes: D-618…D-621, E-431…E-432, A-324…A-327.

## 1 · O inventário (banco local, todas as atualizações)

- Funções que citavam as 4 colunas (fora comentário e texto entre aspas): **só** `plt_privado.fn_usuario_permissoes` (o gatilho), `fn_regras_de_hoje` e `fn_converter_pela_reserva` (+ `fn_reserva_chave`, que recebe os valores por parâmetro). `papel` aparece em ~40 funções, mas é o papel de **outras** tabelas (`plt_chat_participantes`, `plt_tempo_equipe`, `plt_tempo_trechos`, `plt_tempo_montagem_pessoas`) ou apelido (`as papel`).
- Dependências da tabela: o índice `plt_usuarios_papel_idx`, a restrição `plt_usuarios_papel_check`, os 4 padrões e os "not null". Nenhuma visão, nenhuma regra (política), nenhum grant de coluna para `anon`/`authenticated`/`service_role`.
- Fora do banco: `autenticacao/nucleo.ts` (grava `modulos` no cadastro; `papel` + `modulos` no tablet), `bootstrap-admin.mjs` (`papel: 'admin'`), a semente do ambiente de teste, o `desempenho.mjs`, três testes do site, a bateria antiga (~200 citações: ela monta gente pelas colunas) e o bloco irmão da SESSAO-69.
- Funções security definer executáveis por `anon` (local): `plt_espiao_marca()` (a única nova desde a troca) e 16 antigas, todas funções de gatilho ou em `plt_privado` (o visitante não tem uso do esquema) — anteriores à 74, fora do escopo.

## 2 · As atualizações (na ordem de ligar)

| Arquivo | O que faz | Dado? |
|---|---|---|
| `20261214100000_plt_81_tablets_sem_chat` | tira os 7 códigos de `permissoes_extra` só de `conta_tablet` com o cargo `tablet`; trilha com o motivo | **sim** (autorizado "Pode tirar") |
| `20261214110000_plt_81_catalogo` | GERADO: o catálogo com `avisos.peca_pronta`; recalcula a conta pronta (os Admins ganham a nova pelo "tudo") | só a projeção (conta pronta) |
| `20261214120000_plt_81_peca_pronta` | o público `peca_pronta`; `chegada_aguardo` nele; `fn_reagir_qualidade` manda a peça pronta a quem tem a permissão; o João Lucas com o ajuste | **sim** (autorizado "pode colocar para joao lucas") |
| `20261214130000_plt_81_espiao_marca_fechada` | `revoke execute` de `public`/`anon`; `grant` a `authenticated`/`service_role` | não |
| `20261214140000_plt_81_limpeza_ninguem_le` | o gatilho do cadastro sem as colunas; saem as 5 funções da conversão | não |
| `20261214150000_plt_81_limpeza_apaga_colunas` | o guarda `fn_colunas_antigas_citadas()` + o DROP das 4 colunas (falha sem apagar) | **sim — apaga** (autorizado "Pode avaliar a limpeza agora…") |

- As funções recriadas partem da versão VIVA (tiradas do banco local por `pg_get_functiondef`), com a troca casada uma vez só e a marca `-- RECRIADA DEPOIS DA TROCA` na 1ª linha do corpo ([[Memoria - Migrations Aplicador e Ensaio 2#A-326|A-326]]).
- **O gerador do catálogo** gravava no arquivo de 11/12 (já ligado): passou a gravar num arquivo novo (constante `ARQ_CATALOGO`) e não gera mais `fn_permissoes_da_regra` ([[Memoria - Migrations Aplicador e Ensaio 2#A-327|A-327]]). A atualização das portas de 11/12 foi regerada **só na trava** (aceita a versão marcada); no banco real ela não roda de novo.
- **O guarda da limpeza** (`fn_colunas_antigas_citadas`): três colunas contam em qualquer citação; `papel` só quando é o da pessoa (apelido de `plt_usuarios`, variável `%rowtype`, new/old do gatilho da tabela, lista do insert, set do update, ou o nome solto numa função que não toca as outras tabelas com `papel`, tirando o `as papel`). Primeira versão pegou um falso positivo (`plt_fn_tempos_pessoas`: `... as papel`) e deixou passar o gatilho de 11/12 (ele não cita `plt_usuarios` pelo nome) — os dois consertados, e a bateria prova os dois sentidos.

## 3 · A janela entre o banco e a função de login

A `autenticacao` nova não grava mais nenhuma coluna antiga — funciona com as colunas presentes e ausentes. A janela (a função antiga gravando `modulos`/`papel` depois do DROP) só existe se alguém cadastrar uma pessoa ou abrir o tablet de um setor novo nos minutos entre a última atualização e a função. **Como fechar sem pular a ordem da porta:** a porta é banco → funções → site; a função nova funciona com o banco de antes, então o publicador pode ligar o banco **até a 140000**, a `autenticacao`, e só então a 150000 (a limpeza) — continua "banco antes de funções" para tudo o que a função precisa, e a janela vira zero. Escrito no handoff como a ordem recomendada; se a porta não aceitar, a ordem da demanda com a conferência "ninguém usando" fica.

## 4 · As telas

- **Painel de recompra:** o seletor de listas some para quem não tem `comercial.listas.ver` nem `comercial.dashboard.ver` (`<Pode>`); o histórico de disparos dos clientes (`useDisparosData`) não é pedido; "Criar lista" e "Pôr na lista" pedem também a leitura (o modal lê as listas). Varredura das outras leituras de `listas_disparo*`: as telas de Listas (rota com `comercial.listas.ver`) e as funções de disparo (chamadas só de lá); `ConfigInterleads`, `ConfigMensagensEntrega` e os avisos da rota importam do mesmo arquivo só funções que não leem as listas.
- **Tablet:** a tela não chama nenhuma porta do chat nem das sugestões ao abrir (conferido na rede: autenticação, abertura, quadro).

## 5 · Os testes

- **A bateria antiga** depois do DROP ([[Memoria - Migrations Aplicador e Ensaio 2#A-325|A-325]]): antes da 2ª rodada o teste devolve as 4 colunas; a ponte (só no banco do teste) devolve as colunas e a regra de reserva com nomes `teste_*`, tiradas das próprias atualizações de história, mais "quem tinha o quê" gerado do `hoje` do catálogo de hoje (a peça pronta nova entra no "admin" — sem isso os admins da bateria perdiam o aviso e a prova da SESSAO-24 caiu); um gatilho antes do cadastro dá o cargo da reserva (o novo gatilho recusa sem cargo); o bloco que reaplica "todas as seguintes" (SESSAO-27) pula a limpeza; o banco irmão da SESSAO-69 cadastra pelo cargo.
- **Provas das permissões:** sai o bloco 3 ("ninguém perdeu nada"); entra o bloco 10 (as colunas, as marcas que ficam, o guarda nos dois sentidos, a máquina da conversão fora, as 6 contas de tablet sem ajuste, a atualização dos tablets idempotente, o chat e as sugestões recusando com a frase como tablet, o tablet novo só com o cargo, a recusa sem cargo, o público da peça pronta, o João Lucas e a trilha, quem recebe de verdade — João e Admin sim, Administrativo sem a permissão não; ESTOQUE só Admin —, a marca do espião fechada, nenhuma definer nova aberta ao visitante, nenhuma regra dependendo da marca). 195 conferências verdes.
- **Guarda do site:** `catalogo.test.ts` reprova as colunas antigas em `src/` (inclusive testes) e `supabase/functions/`. O guarda dos botões ganhou a exceção `avisos.peca_pronta` (aviso: a tela não decide, como os outros avisos).

## 6 · No navegador (ambiente local, `npm run teste:permissoes`)

Prints em `01-…` a `07-…` (pasta da mesa). O tablet da SECC no primeiro uso do PIN (a conta nasce pela função de login nova, sem as colunas) abre, o quadro carrega e o gesto por PIN (arrastar para "fazendo", PIN do Super) grava — zero erro, zero recusa, nenhuma chamada ao chat/sugestões; no celular (390). A Equipe cadastra uma pessoa nova e troca o cargo dela, zero erro. O Vendedor sem as listas e sem o dashboard (ajuste pela ficha): o Painel de recompra abre sem o seletor e sem pedir as listas; o Admin vê o seletor. O cargo "Administrativo de PCP e Logística" **não abre** Configurações › Avisos (volta para a casa) — o João Lucas não consegue desligar o aviso pela tela: pendência registrada, nenhuma tela inventada.

## 7 · Erros e lições

- [[Memoria - Acesso Seguranca e Credenciais#E-431|E-431]] (a reserva desfez a decisão do cargo), [[Memoria - Git Shell e Windows 2#E-432|E-432]] (heredoc com barra invertida duas vezes e um `cd` para dentro do cofre), [[Memoria - Acesso Seguranca e Credenciais#A-324|A-324]], A-325, A-326, A-327.
- A primeira bateria de base rodou enquanto os arquivos novos eram escritos (pegou o gatilho novo pela metade): ignorada; as rodadas que contam são as de depois.

## 8 · Resultados finais

- `npm run test:banco` **duas rodadas seguidas verdes** (TUDO VERDE; permissões 195 conferências e 6066 chamadas da matriz; espião 109; varredura de escrita 36). As rodadas anteriores caíram em dois blocos antigos que montam gente num banco irmão sem a ponte (SESSAO-69 e o armário da SESSAO-73) — consertados para cadastrar pelo cargo ali.
- lint, tipos, `npm test` (194 arquivos, 1623 testes) e build verdes; JS inicial 175 KB comprimido; o gerador das permissões confere "igual" nos dois arquivos.
- ×100 (A/B no mesmo banco: antes desta sessão × depois; `desempenho.mjs --corte 20261214100000`, opção nova): quadro admin 68,9→60,5 ms, operador 62,4→61,9; PCP admin 25,9→24,0; programação admin 204,4→196,9 (acima do orçamento já antes — dívida antiga); chat 6,0→6,2 / 5,3→5,3; abertura 14,6→14,1 / 12,3→12,9. Sem piora.

## Rodada 2 (a revisão r1)

- **O botão "Listas" do quadro Clientes** continuava aparecendo para quem não podia criar nem pôr na lista: abria "Nova lista" e "Adicionar a uma lista existente", que não faziam nada (o Painel passava as duas ações vazias). Agora o botão só aparece com pelo menos uma das ações, e cada ação dentro dele só se ela existir (`CustomersTable.tsx`). Três testes novos do site (sem as duas; só pôr na lista; só criar). Conferido no ambiente local: o Admin vê o botão com as duas ações (print `r2-01-…`); o Vendedor sem as listas abre o painel sem o seletor, sem o botão "Listas" e sem nenhuma leitura das listas, zero erro (`r2-02-…`). `npm test` (1626), lint e build verdes. Nada mudou no banco nem nas baterias dele.
