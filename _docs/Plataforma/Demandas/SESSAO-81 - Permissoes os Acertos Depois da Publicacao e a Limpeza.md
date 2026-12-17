---
titulo: "SESSAO-81 — Permissões: os acertos depois da publicação e a limpeza das colunas antigas"
tipo: demanda
status: entregue no ramo
data: 2026-12-14
atualizado: 2026-12-14
tags: [plataforma, demanda, permissoes, limpeza, area/acesso-usuarios]
---

# 🎯 SESSAO-81 — Permissões: os acertos depois da publicação e a limpeza

> Gravada pela fila do Escritório em 14/12/2026, a partir da avaliação de antes e depois das permissões feita pelo Cowork em 14/12 (04:15–05:10), logo depois da publicação da 74 + 75 + 76 + 76c (14/12, 03:23–03:45). O dono decidiu no chat do Cowork às **04:56** e mandou para a fila **com a permissão de publicar** (na janela da madrugada). O pedido completo, com as frases do dono letra por letra, está na pasta da fila (`_escritorio/handoffs/sessao-81-permissoes-acertos-e-limpeza-prompt-claude-code.md`).

## As autorizações do dono (14/12/2026, 04:56)

1. "Nao se preocupe com isso, ele entra quando quiser" — o Raphael (Interleads) continua Admin ([[D-621 - O Raphael da Interleads continua Admin|D-621]]).
2. "Pode tirar" — tirar o chat e as sugestões das 6 contas de tablet.
3. "Confirmo, mas pode colocar para joao lucas tambem essa permissao, ele nao pode perder" — as provisórias levadas a ele confirmadas; o João Lucas recebe "Peça pronta na Expedição" ([[D-618 - Peca pronta na Expedicao tem publico proprio e o Joao Lucas recebe|D-618]]).
4. "Pode avaliar a limpeza agora, nao teremos volta por enquanto, salva num backup aqui na minha maquina" — a limpeza das quatro colunas antigas ([[D-619 - A limpeza das colunas antigas o que sai e o que fica|D-619]]).
5. "Depois vejo isso" — a volta pelas telas com ele, fora desta sessão.

## Leitura da sessão

- [[MOC - Acesso e Usuarios]] · [[MOC - Tablet e TV]] · [[MOC - Meu Painel Chat e Automacoes]] · [[MOC - Comercial]] · [[PLT - Como Funcionam as Permissoes]] · [[Banco - Usuarios Acesso e Logs]].
- O que está no ar: [[handoff_2026_12_11_sessao76c_juiz_e_publicacao]] e [[SESSAO-76c]].
- Decisões: [[D-545 - As colunas antigas ficam ate uma sessao de limpeza|D-545]], [[D-553 - O cargo e generico e os setores sao da pessoa|D-553]], [[D-556 - Entregador Modo TV e pode ajudar sairam do cadastro viram cargo e|D-556]], [[D-558 - Os acessos por acidente que saem na conversao|D-558]], D-606 a D-615.

## O que fazer

**Bloco A · os acertos** — (1) as contas de tablet sem os 7 ajustes de chat e sugestões que a regra de reserva devolveu; (2) "Peça pronta na Expedição" com permissão e público próprios, e o João Lucas com ela como ajuste individual; (3) a marca do modo espião fechada para quem não está logado, e nenhuma função security definer nova executável pelo visitante; (4) o Painel de recompra não lê as listas de disparo para quem não pode vê-las; (5) o cofre em dia (Ordem das Sessões, o mapa, o handoff da 76c, as decisões confirmadas).

**Bloco B · a limpeza** — sai de `plt_usuarios`: `papel`, `modulos`, `super_admin` e `pode_auxiliar` (com o índice, a restrição, os padrões e as permissões de coluna). **Ficam** `conta_tablet` (a marca de aparelho) e `lider_do_setor` (a marca de gestor do setor). O gatilho do cadastro e a máquina da conversão param de ler; a função de login para de gravar; a última atualização, sozinha, apaga — e falha sem apagar se alguém ainda citar as colunas. O plano de volta de 14/12 deixa de valer.

## Fora do escopo

A conta do Raphael; trocar ou apagar as marcas de tablet e de gestor; as funções antigas que viraram casca; os 6 produtos que o Tiny recusa e a porta antiga do DataCrazy; a regra das tarefas; n8n, ClickUp, tela nova.

## Entrega

Diário: [[SESSAO-81]] · Handoff: [[handoff_2026_12_14_sessao81_permissoes_acertos_e_limpeza]].
