---
titulo: "Memória de aprendizado — Chat 2.0 (continuação)"
tipo: memoria-tema
tema: chat
atualizado: 2026-12-03
tags: [memoria, aprendizado, tema/chat, chat-2]
---

# 🧠 Memoria - Chat 2.0 (continuacao)

> Continuação de [[Memoria - Chat 2.0 (noite de 01-12-2026)]] (aquela chegou ao teto de tamanho). As lições do Chat 2.0 depois da publicação de 03/12; cada entrada diz o tema.

#### Contato e evento no clipe (SESSAO-70)

### E-395

- [2026-12-03] **E-395** (Claude Code, SESSAO-70, fila — tema: Migrations) · (Migrations, Aplicador e Ensaio) · **Gerador de migration em JS comeu os `$$` das funções**: o roteiro que copia as funções vigentes para a migration nova usava `texto.replace(marcador, corpo)` — no JavaScript, `$$` na troca vira `$`, e todas as funções saíram com `$` no lugar de `$$` ("syntax error at or near $" na bateria). **Correção:** trocar com função (`replace(marcador, () => corpo)`) ou `split/join`. Regra: texto de SQL nunca vai como 2º argumento de `replace` em texto.

### A-300

- [2026-12-03] **A-300** (Claude Code, SESSAO-70, fila — tema: Migrations) · (Migrations, Aplicador e Ensaio) · **Recriar portas vivas por roteiro, não à mão**: um roteiro lê a ÚLTIMA definição de cada função nos arquivos (`extrair(arquivo, 'create or replace function …')`), aplica trocas pequenas que conferem ter achado o trecho **exatamente uma vez** e escreve a migration; o diff mostra só as linhas "SESSAO-70". Sete funções grandes recriadas sem erro de cópia. Numeração pulada ([[D-511 - O contato da plataforma guarda so a pessoa o de fora guarda o nome|D-511]], [[Memoria - Chat 2.0 (continuacao)#E-395|E-395]], A-300) para não bater com a sessão paralela 69.
