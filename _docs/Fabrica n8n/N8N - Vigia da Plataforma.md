---
titulo: n8n — Vigia da plataforma (alarme de queda)
tipo: workflow
atualizado: 2026-11-30
tags: [n8n, plataforma, alarme, saude, sessao-58]
---

# n8n · Vigia da plataforma (alarme de queda)

**Criado em:** 30/11/2026 ([[SESSAO-58 - Login Honesto e Alarme de Queda|SESSAO-58]], frente 3). **Status: ⏳ só no repositório — importar, preencher e ligar é com o dono** (passo a passo no handoff da sessão, "Para ligar com o dono").

**Arquivo para importar:** `_docs/Fabrica n8n/domoby-vigia-saude-plataforma.json`

## Por que existe

Em 29/11 o servidor de dados da Supabase ficou ~16 h recusando a chave de serviço e **ninguém soube** — os tablets, os disparos do Comercial e a renovação do Tiny pararam. O vigia roda **no n8n da Hostinger, fora da Supabase**, para avisar mesmo quando ela cai.

## O que faz

- **A cada 5 minutos** chama o termômetro do sistema (`{SUPABASE_FABRICA_URL}/functions/v1/saude` — a função do servidor `saude`, sem chave).
- **2 falhas seguidas** (resposta 503, erro, sem resposta ou fora do tempo de 15 s) → **alarme**: *"⚠️ Plataforma Domoby com problema desde HH:MM: [partes que falharam]. Se ninguém consegue entrar: Supabase → projeto Fabrica → Settings → General → Restart project."*
- **Enquanto durar:** no máximo **1 lembrete por hora** (nunca a cada 5 min).
- **Ao voltar** (depois de um alarme): *"✅ Plataforma Domoby voltou ao normal às HH:MM (ficou X min com problema)."*
- Uma falha só, que volta na rodada seguinte, **não avisa**.

## Os nós

1. **A cada 5 minutos** (agendamento).
2. **Configuração (preencha)** — `email_do_dono`, `email_remetente`, `whatsapp_numero`, `whatsapp_endereco` (vazios no arquivo: **nenhum e-mail ou telefone fica no repositório**) e `simular_falha` (para testar o alarme uma vez).
3. **Chamar o termômetro** — GET, 15 s, resposta completa sem estourar erro; falha de rede segue adiante como falha.
4. **Decidir (2 falhas, volta, lembrete)** — código; a memória das rodadas fica nos dados do próprio fluxo (**só é guardada com o fluxo ATIVO** — execução manual não guarda).
5. **Enviar e-mail ao dono** — SMTP; a conta de e-mail se escolhe na importação.
6. **WhatsApp (desligado — ligue se quiser)** — POST genérico `{ number, text }` para o endereço do serviço de WhatsApp preenchido na configuração.

## Provisórias (o dono pode mudar)

O canal (e-mail; WhatsApp pronto e desligado), **2 falhas seguidas**, intervalo de **5 min**, lembrete de **1 h** e o limite de **60 s** do relógio no termômetro — ver [[D-403 - O alarme de queda da plataforma e-mail 2 falhas 5 min lembrete de 1 h|D-403]].

## Provado no repositório

`src/saude/vigia.test.ts` roda **o mesmo código** do nó de decisão, rodada a rodada: 1 falha não avisa; 2 seguidas dão alarme com a hora de Brasília; 3 h fora = 1 alarme + 2 lembretes; a volta avisa uma vez com a duração; o arquivo não tem e-mail nem telefone; o WhatsApp vem desligado.

## Ver também

[[MOC - Tiny e n8n]] · [[MOC - Publicacao e Infra]] · [[N8N - Infraestrutura VPS]]
