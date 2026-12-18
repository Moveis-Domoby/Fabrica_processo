---
id: D-660
aliases: [D-660]
titulo: "Configurações tem uma página principal que mostra todas as telas, por área, e o menu segue as mesmas áreas"
tipo: decisao
data: 2026-12-18
status: vigente
revisa: []
revisada_por: []
complementa: ["[[D-036 - Lei de navegacao hierarquia pai filho pai nunca navega rota|D-36]]"]
area: [interface]
tags: [decisao, area/interface]
---
# D-660 · ✅ Configurações tem uma página principal que mostra todas as telas, por área, e o menu segue as mesmas áreas (17/12/2026, SESSAO-87)

✅ Decisão do dono, registrada pela SESSAO-87 (fila do Escritório).

Decisão do dono (17/12, 15:57): "a rota principal de configurações mostrando todas as rotas filhas que ela abre, categorizando por áreas". `/configuracoes` deixa de levar à Equipe e vira a página principal: as áreas como cartões, cada tela com ícone, nome e a linha do que faz, e uma busca que acha também pelo que existe dentro de cada tela. O menu de Configurações começa com "Ver tudo" e mostra as áreas como títulos.

É a **exceção** à lei "o pai nunca navega" ([[D-036 - Lei de navegacao hierarquia pai filho pai nunca navega rota|D-36]]): a lei continua valendo para os outros grupos do menu (Início, Fábrica, Comercial, Dashboards, Tech).

- Onde mora: `src/paginas/Configuracoes.tsx`, as áreas e as palavras no catálogo de telas (`src/permissoes/telas.ts`).

Demanda: [[SESSAO-87 - Configuracoes por Area e Integracoes]].
