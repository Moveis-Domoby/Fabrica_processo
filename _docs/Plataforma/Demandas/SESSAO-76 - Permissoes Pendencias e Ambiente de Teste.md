---
titulo: "SESSAO-76 — Permissões, parte 3 (etapa 1 de 3): fechar as pendências e montar o ambiente de teste"
tipo: demanda
status: entregue no ramo
data: 2026-12-11
atualizado: 2026-12-11
tags: [plataforma, demanda, permissoes, espiao, testes, area/acesso-usuarios]
---

# 🎯 SESSAO-76 — Permissões, parte 3 (etapa 1 de 3)

> Gravada pela fila do Escritório em 11/12/2026 a partir do pedido do dono de 08/12/2026 (22:48) e das respostas dele de 11/12/2026 (04:58). Continua a [[SESSAO-75 - Permissoes Juncao Disparo e Modo Espiao]] e a [[SESSAO-74 - Permissoes por Nivel Area e Cargo]]. **Não sobe sozinha:** as etapas 76a e 76b testam no navegador e a 76c (o juiz) publica 74 + 75 + 76 juntas, só de madrugada ([[D-585 - A publicacao das permissoes sobe sozinha so de madrugada quando tudo estiver verde|D-585]]).

## As respostas do dono de 11/12 (04:58)

- **Sem atualização ao vivo dentro do teste:** aceito por enquanto ([[D-581 - Os sinais ao vivo de dentro do teste nao saem|D-581]] vigente).
- **As quatro decisões menores da 75, aprovadas:** a cópia do teste é card avulso ([[D-580 - A copia do teste e um card avulso ligado a peca real|D-580]]); o teste esquecido some ao abrir a tela ([[D-563 - O teste esquecido se apaga sozinho depois de 24 horas sem gravacao|D-563]]); os arquivos do teste sem pasta própria, a limpeza apaga todos ([[D-583 - Os arquivos do teste nao tem pasta propria a limpeza apaga todos|D-583]]); o corte das duas frases ([[D-584 - O corte das duas frases no arquivo de regras do projeto|D-584]]).
- **A publicação das três partes:** sobe sozinha, só entre 22h e 5h, com tudo 100% verde ([[D-585 - A publicacao das permissoes sobe sozinha so de madrugada quando tudo estiver verde|D-585]]).
- **O acompanhamento:** o Cowork manda cada etapa quando a anterior termina.

## A 76 inteira

| Etapa | O quê | Sobe? |
|---|---|---|
| **76 (esta)** | traz a main de hoje; zera as pendências da 75; monta o ambiente de teste (pessoas, dados, matriz gerada do catálogo) | não |
| 76a e 76b | dois agentes, cada um com metade da matriz, testando cada linha no navegador | não |
| 76c | o juiz: conserta o vermelho, traz a main, confere tudo e publica 74 + 75 + 76 de madrugada | sim |

## O que é (esta etapa)

1. **Frente 1 — a dívida do espião das portas que gravam:** as 105 portas fora do filtro, cada uma "recusa", "trabalha só no que é do teste" ou "ignora sem gravar"; a lista da dívida vazia e o guarda proibindo nomes novos; a **varredura de escrita** (de dentro com os ids reais nada real muda; de fora com os ids do teste nada do teste muda), discriminante; os números do estoque sem o teste; os sinais ao vivo "a conferir" fechados, um por um.
2. **Frente 2 — o `<Pode>` nos botões** de Comercial, Chat, Afazeres, Configurações e Dashboards, e o guarda do front.
3. **Frente 3 — o ambiente de teste das etapas 76a e 76b:** um comando só (`npm run teste:permissoes`), duas cópias ao mesmo tempo, as pessoas de teste de todos os níveis, os dados de mentira, a matriz de navegador em duas metades.
4. **Frente 4 — o cofre:** esta demanda, a linha na Ordem, o diário, o handoff, as decisões de 11/12 vigentes e a lição da varredura de escrita.

**Prioridade, se não couber tudo:** 1 → 3 → 2 → 4.

## Fora do escopo

Os testes de navegador da matriz (76a e 76b) · o ao vivo dentro do teste · a pasta própria dos arquivos do teste · apagar as colunas antigas · o ClickUp.

## Critérios de aceite

- [ ] A main de hoje inteira na mesa, por cherry-pick, com os dois geradores "igual" e o "ninguém perdeu nada" verde.
- [ ] A dívida do espião vazia, com o guarda que proíbe nomes novos.
- [ ] A varredura de escrita verde e discriminante.
- [ ] O estoque igual com e sem teste; os sinais "a conferir" fechados, com prova.
- [ ] O `<Pode>` em todos os botões de ação das telas que faltavam, com o guarda do front verde.
- [ ] O comando do ambiente sobe tudo, duas vezes ao mesmo tempo sem uma atrapalhar a outra (provado), e imprime os logins.
- [ ] As matrizes A e B geradas do catálogo, completas e na pasta da fila, com o guia.
- [ ] Uma linha de cada metade testada no navegador, com print.
- [ ] tsc, lint, vitest, build e `test:banco` verdes (duas vezes seguidas).

## Leitura da sessão

- Mapas: [[MOC - Acesso e Usuarios]]
- [[PLT - Como Funcionam as Permissoes]] (o modo espião) · o handoff da 75: [[handoff_2026_12_10_sessao75_permissoes_parte2]]
- O banco: [[Banco - Usuarios Acesso e Logs]]
