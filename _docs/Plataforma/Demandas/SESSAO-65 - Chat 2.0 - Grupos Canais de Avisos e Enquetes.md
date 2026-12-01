---
titulo: "SESSAO-65 — Chat 2.0 · Grupos completos, canais de avisos e enquetes"
tipo: demanda
status: em desenvolvimento
data: 2026-12-01
atualizado: 2026-12-01
tags: [plataforma, demanda, chat, area/chat]
---

# 🎯 SESSAO-65 — Chat 2.0 · Grupos completos, canais de avisos e enquetes

> Gravada pela fila do Escritório em 01/12/2026 a partir do pedido da noite do Chat 2.0. Nasce da fundação ([[SESSAO-60 - Chat 2.0 - Fundacao Lista e Mensagens]], branch `sessao-59-chat-base`). Branch desta frente: `sessao-65-chat-grupos-e-canais`. Faixa de atualizações do banco: `20261201130000`–`20261201139999`. Status: `🔨 em desenvolvimento` (nada publicado — ordem do dono para a noite).

## O pedido do dono (texto fiel)

Do dono, 01/12/2026 02:11: *"Criação de grupos com adição de gente, exclusão de gente ou editar grupo adicionando ou removendo pessoas mesmo depois de criado, favoritar mensagens, adicionar descrição e imagem de grupo, privar para que apenas admins enviem mensagens e coisas do tipo, grupos privados e abertos"* e *"Criação de canais abertos de comunicação, na intenção de avisos para toda a empresa"*. Benchmark e decisões provisórias da noite (P2, P4, P10–P13): [[Chat 2.0 - Benchmark de Mercado (01-12-2026)]].

## O que é

- **Grupos completos:** descrição (até 500), foto (512 px, comprimida no navegador, no armário do chat), "só admins enviam", "só admins editam", aberto/privado, vários administradores, adicionar/remover depois, sair, último admin passa a vez, arquivar, "Explorar grupos", mensagens de sistema, menções `@pessoa` e `@todos`.
- **Canais de avisos:** vários, criados só pelo administrador; os Avisos gerais são o canal padrão; público "empresa toda" ou setores (entra/sai sozinho pelo cadastro e pelo setor); obrigatório ou opcional; quem publica; reações sim, respostas não; "pedir ciência" com quem confirmou, quem falta e lembrete; "visto por N".
- **Enquetes:** escolha única ou múltipla, mudar o voto até encerrar, resultado ao vivo, quem votou em quê.
- **Configurações → Chat:** quem pode criar grupos (líderes e admins, ou todos).

## Leitura da sessão

- Guia da noite: `_escritorio/handoffs/chat2-guia-comum.md` (regras, benchmark §2.5, P2/P4/P10–P13, contratos §4, rubrica §5)
- Fundação: [[handoff_2026_12_01_sessao60_chat2_fundacao]] · [[SESSAO-60 - pacote do cofre]]
- Mapas: [[MOC - Meu Painel Chat e Automacoes]] · Banco: [[Banco - Chat Tarefas Automacoes e Configuracoes]]
- Demanda de origem do chat: [[SESSAO-26 - Chat Interno]] (canais, Avisos gerais, escritores, aniversários)

## Fora do escopo

Comunidades e tópicos · pedido para entrar em grupo aberto (aberto = entra direto) · link de convite externo · anexos/áudio (frente de arquivos) · emojis (frente de emojis) · chamadas · notificações (junção).

## Critérios de aceite (o resultado está no handoff)

- [x] Criar grupo (respeitando quem pode), nome, foto, descrição, aberto/privado, só admins enviam, só admins editam; adicionar e remover depois; promover e rebaixar; sair; último admin; arquivar.
- [x] Explorar e entrar em grupo aberto; privado não aparece para quem não é membro (bateria).
- [x] Vários canais de avisos com público por setor, obrigatório/opcional, quem publica, reações sem respostas, "visto por N", ciência com quem falta e lembrete.
- [x] Avisos gerais e grupos antigos continuam; parabéns continuam (data forjada); ajuste de dados existentes separado e marcado para autorização.
- [x] Menções @pessoa e @todos com o filtro "Menções".
- [x] Enquete única e múltipla, mudar voto, encerrar, resultado ao vivo.
- [x] Mensagens de sistema de cada ação.
- [~] Prints em 375/768/1280: os estados principais (lista no handoff); não todos os estados em todos os tamanhos.

## Resultado

Ver [[handoff_2026_12_01_sessao65_chat2_grupos_canais]] · diário [[SESSAO-65]] · pacote [[SESSAO-65 - pacote do cofre]].
