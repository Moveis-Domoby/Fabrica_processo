---
titulo: Handoff — 2026-12-09 · SESSAO-74 · permissões por nível, área e cargo
tipo: handoff
data: 2026-12-09
atualizado: 2026-12-09
tags: [handoff, sessao, sessao-74, area/acesso-usuarios]
---

# 📋 Handoff — 09/12/2026 · SESSAO-74 · a base nova das permissões

> ⛔ **NÃO SUBA AINDA.** É a parte 1 de 3: sobe junto com a SESSAO-75 (modo espião e convidados) e a SESSAO-76 (testes de navegador por área), quando a 76 estiver 100% verde. Diário: [[SESSAO-74]]. Inventário: [[SESSAO-74-inventario]].

## 1. O que o dono pediu

Trocar por completo a lógica de permissões (08/12/2026): níveis Super admin › Admin › Gestor › Administrativo › Operador, áreas da empresa, cargos montados numa lista Área › Tela › Ação, ajuste por pessoa, só o super admin/admin/gestores mexendo em permissões (o gestor só no time dele), o super admin invisível para quem está abaixo, telas à parte (tablet, TV) como permissão, tudo que nascer já modularizado, a conversão das pessoas sem ninguém perder o que usa — e "teste o funcionamento de LITERALMENTE TODAS antes de subir". Texto fiel: [[SESSAO-74 - Permissoes por Nivel Area e Cargo]].

## 2. O que foi feito

- **No banco:** uma tabela de cargos (e as áreas), as colunas novas na pessoa, um motor único que toda porta, política, regra do armário e sinal ao vivo passou a perguntar, a hierarquia com frases claras, o dono invisível (as colunas de acesso fecharam para o navegador) e a conversão das 26 contas.
- **Na tela:** **Configurações › Cargos e permissões** (lista com filtro por nível e área e quantas pessoas, a árvore com busca, "marcar tudo desta tela", o contador, o que quem edita não tem aparece apagado; áreas da empresa só para o dono) e a **Gestão da equipe** refeita (cargo, nível, áreas, setores, "personalizado", última atividade, filtros; a ficha com Cadastro, Permissões — o que vem do cargo, o acrescentado e o tirado, "Voltar ao cargo" — e "Ver como esta pessoa vê"). O menu e o guarda de cada endereço saem de uma lista só; os botões de ação perguntam a permissão.
- **Os modos de tela:** o tablet do setor continua no `/tablet` com os PINs; quem digita o PIN age com as permissões dele; a conta da TV só abre a TV; o entregador, as Entregas do dia.
- **Para a 75:** o motor e "quem é a pessoa" (`fn_usuario_atual`) são o único lugar que sabe quem age; "Modo espião" e "Convidados de teste" já estão no catálogo, reservados ao dono.

## 3. Como testar, passo a passo (depois que as três sessões subirem)

1. Entre como **dono** → Configurações → **Cargos e permissões**: 14 cargos; o "Super admin" aparece só para você; "Áreas da empresa" abre a lista. Abra "Gestor de Produção" → a árvore → "Produção" → as caixas marcadas.
2. Entre com um **admin** (ex.: o Augusto) → a mesma tela: **não existe** a linha "Super admin"; o "Admin" conta você junto. Em **Gestão da equipe**, você aparece como "Admin", com o olho (só ver), sem lápis.
3. Ainda como admin, abra o **Daniel** → aba **Permissões**: "18 de 37" em Produção; marque "Ver o quadro de qualquer setor" → aparece "acrescentada"; **Salvar ajustes** → a linha dele ganha "personalizado"; **Voltar ao cargo** desfaz.
4. Aba **Ver como esta pessoa vê** → as telas que ele abre e o que pode fazer.
5. Entre com o **Daniel** (gestor da SECC) → Gestão da equipe: só ele e quem está abaixo nos setores dele; "Cargos e permissões" **não existe** no menu; "Novo usuário" só oferece cargos de Produção abaixo de gestor e só os setores que ele gere.
6. No **tablet da Limpeza**: o Kleber, o João Pedro e o Geovane continuam trabalhando pelo PIN; o Andson continua dando saída nas peças da Limpeza e abrindo o tablet na conta dele.
7. Com o **Vinícius**: Rotas → Entregas → "Entregue" em qualquer pedido programado (sem estar na equipe do caminhão).

Prints (vitrine, banco de mentira): `Handoffs/imagens/sessao74/` — 01 cargos (dono), 02 cargos (admin, sem o nível do dono), 03 equipe (admin, o dono como Admin), 04 a ficha com os ajustes, 05 equipe do gestor no celular, 06 novo cargo no tablet, 07 cargos no celular, 08 o operador mandado de volta para a casa.

## 4. Critérios de aceite

- ✅ Inventário 100% (414 portas, 82 privadas, 11 gatilhos, 84 políticas, 18 regras do armário, 4 sinais ao vivo, as funções do servidor e 50 telas) — [[SESSAO-74-inventario]].
- ✅ O guarda verde no banco (1.046 funções, 84 políticas, o armário) e na tela (teste que reprova nível, módulo e marca de líder fora do motor).
- ✅ Catálogo do código = catálogo do banco (184 campo a campo); rota sem permissão e código fora do catálogo reprovam.
- ✅ A matriz completa, gerada do catálogo (~5.600 chamadas na porta de verdade; o número exato no reporte).
- ✅ "Ninguém perdeu nada": 26 contas × 184 permissões contra as funções antigas de verdade; os acessos por acidente que saem estão em [[D-558 - Os acessos por acidente que saem na conversao|D-558]] para o dono aprovar.
- ✅ Os 7 casos da investigação, um teste com o nome de cada um.
- ✅ Os públicos de aviso iguais (admin 6, liderança 7, logística 11, PCP 7).
- ✅ Hierarquia e o dono invisível (36 provas + todas as portas chamadas como admin, gestor e operador).
- ✅ Os modos de tela como antes.
- ✅ As telas novas com prints em 1280, 768 e 375.
- ✅ Desempenho: abaixo.
- ✅ tsc, lint, vitest (174 arquivos, 1.366 — conferido de novo na rodada 2 da revisão, depois de as ações de cargo e permissão entrarem no filtro da Auditoria), build e a bateria do banco (3.039 + as provas).

## 5. Decisões

Do dono (vigentes): [[D-540 - Nivel area e cargo a base nova das permissoes|D-540]] · [[D-541 - Quem mexe em permissoes a hierarquia e o super admin invisivel|D-541]] · [[D-542 - Modos de tela tablet TV e entregador viram permissao e cargo|D-542]] · [[D-543 - A conversao das pessoas de 08 12 ninguem perde o que usa|D-543]] · [[D-544 - Toda tela botao e porta nova nasce no catalogo com area e|D-544]]. Substituídas na parte de acesso (com a marca na nota): D-46, D-52, D-91, D-100, D-115, D-146, D-147.

⏳ Provisórias (D-545 a D-558): as nove da demanda e mais cinco minhas — **D-554** (a chamada do sistema passa, o visitante não), **D-555** (o admin não mexe mais em outro admin; a senha do dono é decidida por ele mesmo — se esquecer, pelo painel da Supabase), **D-556** (entregador, Modo TV e "pode ajudar" saíram do cadastro: viram cargo e ajuste), **D-557** ("espiar pelo PIN" só para quem tinha o nível "linha de produção" — ninguém), **D-558** (a lista do que sai por acidente).

## 6. O que está no ar e o que não está

**Nada está no ar.** Tudo está só na branch. Banco: 5 atualizações (a última é a única que grava dados). Funções do servidor: `autenticacao` mudou. Site: mudou.

### A ordem de ligar (quando a 76 mandar)

1. **Antes de tudo (só leitura):** a conferência "ninguém perdeu nada" no banco real — ver o bloco no reporte da fila; e conferir que as funções que a atualização 3 troca ainda são as de onde ela partiu (a própria atualização tem a trava; se parar, é rodar `npm run permissoes:gerar` na main nova e reaplicar).
2. **As 5 atualizações do banco, seguidas e na ordem** (100000 → 110000 → 120000 → 130000 → 190000), cada uma com `--so`. Entre a 3 e a 5 ninguém tem permissão (a conversão vem por último): aplicar as cinco juntas, num horário sem gente usando, **e o site e a função `autenticacao` logo em seguida** (E-73: o site antigo lê colunas que a atualização 4 fecha).
3. **A função `autenticacao`** (arquivo inteiro).
4. **O site.**
5. **Depois (só leitura):** as 26 contas com cargo; a contagem por cargo; o público dos avisos; um login de cada nível.

**Grava dados:** só a atualização 5 (áreas, cargos e as 26 pessoas). Autorização do dono, com todas as letras: *"Pode converter cada uma […]. Os admins terão quase permissão total, não irá mudar nada de hoje."* — 08/12/2026, no Cowork, confirmada na demanda.

## 7. Desempenho

- Rede: nenhuma tela ganhou requisição. A abertura continua uma leitura (o perfil vem com o nível, as áreas, o cargo, o modo e as permissões); Cargos e Equipe abrem com uma porta cada; a ficha da pessoa, uma no clique. A mudança de permissão chega pelo sinal ao vivo "perfil" de sempre (sem relógio).
- Banco: em política, sempre `(select plt_privado.fn_pode(...))`; o motor lê a linha da pessoa pela chave. A medição ×100 antes × depois (`supabase/testes/permissoes/desempenho.mjs`: 600 clientes, 5.000 peças, 300 conversas; mediana de 15 chamadas como o papel do navegador, no banco local):

| Porta · quem chama | Antes (ms) | Depois (ms) |
|---|---|---|
| quadro do setor · admin | 103,1 | 63,6 |
| quadro do setor · operador | 125,4 | 61,5 |
| PCP · admin | 27,7 | 27,2 |
| PCP · operador | 1,7 | 1,4 |
| programação · admin | 267,1 | 197,6 |
| programação · operador | 2,1 | 1,2 |
| chat (a lista) · admin | 6,6 | 10,8 |
| chat (a lista) · operador | 6,6 | 10,0 |
| abertura · admin | 12,1 | 20,2 |
| abertura · operador | 16,3 | 12,7 |

  As portas quentes da produção ficaram iguais ou mais rápidas (a regra virou uma pergunta só, avaliada uma vez por chamada: no plano do quadro ela aparece como `InitPlan`, 3,7 ms para 5.000 peças). O chat e a abertura do admin subiram de 4 a 8 ms: o perfil agora traz a lista de permissões, e no banco local a oscilação é grande (numa rodada anterior, o chat do operador caiu 47%). **A conferir no banco real** pela 76, com `EXPLAIN ANALYZE` nas duas.
- Pacote: o JS inicial ficou em 165,7 KB comprimido (teto 250); a árvore e o catálogo descem só com a tela de cargos e a ficha.

## 8. O cofre

`node scripts/cofre/verificar.mjs` — o resumo está no reporte da fila. Notas tocadas: as decisões D-540 a D-558 (e as marcas nas substituídas), [[Memoria - Acesso Seguranca e Credenciais]] (E-410, A-310, A-311), [[Memoria - Testes e Validacao ao Vivo]] (E-411, E-412), [[Banco - Usuarios Acesso e Logs]] (o bloco da SESSAO-74), [[PLT - Como Funcionam as Permissoes]] (nova), o `CLAUDE.md` (regra 11b).

## 9. Ficou pendente

- Os botões das telas que ainda não perguntam a permissão: os de Rotas, Programação, Expedição, Estoque, Danificados, PCP e Entregas do dia perguntam; nas outras telas o banco recusa (com a frase), mas o botão ainda aparece. A 76 lista tela por tela.
- A função `disparar-membro-individual` do Comercial não está neste repositório: o disparo é conferido pela regra da tabela (quem muda o andamento da lista precisa de "Pode disparar").
- Os textos de histórico antigos que dizem "super admin" (ex.: a observação "Marcado como entregue pelo super admin" de entregas já feitas) não se reescrevem (o histórico não se edita); só os novos mudaram.

### Aguardando decisão do dono

As provisórias D-545 a D-558 — em especial a D-555 (admin não mexe em admin) e a D-558 (o que sai por acidente).

### Próximo passo sugerido

A SESSAO-75 (modo espião e convidados) em cima desta branch; depois a 76.
