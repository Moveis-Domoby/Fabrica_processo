---
titulo: "SESSAO-64 — Chat 2.0 · Gravação das chamadas (voz e vídeo) direto para o Google Drive"
tipo: demanda
status: em desenvolvimento
data: 2026-12-01
atualizado: 2026-12-01
tags: [plataforma, demanda, area/painel-chat-automacoes]
---

# 🎯 SESSAO-64 — Chat 2.0 · Gravação das chamadas (voz e vídeo) direto para o Google Drive

> Gravada pela fila do Escritório na noite de 01/12/2026, a partir do pedido do dono (02:11) e do guia comum da noite do Chat 2.0 (`_escritorio/handoffs/chat2-guia-comum.md`). Status: `🔨 em desenvolvimento`. Nasce das chamadas ([[SESSAO-63 - Chat 2.0 - Chamadas de Voz e Video]]); corre em paralelo com as frentes de mensagens.

## O pedido do dono (texto fiel)

Do pedido de 01/12/2026, 02:11: **"podendo também gravar as chamadas, os dois modos podem ser gravados, salvando por padrão na conta contato@domoby.com.br, ou caso o usuário queira gravar para alguma outra conta, ele pode digitar um outro email pra que seja salvo diretamente lá; pode criar uma automação no n8n para isso, ou usa o banco mesmo para enviar o email"**. Sessão noturna: **nada publicado**.

## O que é

Quem está numa chamada (de voz ou de vídeo) toca **● Gravar**, confirma para onde vai (a conta da empresa já vem preenchida; dá para digitar outro e-mail) e a chamada passa a ser gravada. Todos na chamada veem **"● Gravando · Fulano"**. A gravação sobe para o **Google Drive da conta da empresa** durante a própria chamada; ao parar, chega um e-mail com o link (e o arquivo é compartilhado com o e-mail digitado, se for outro).

## Leitura da sessão

- Mapas: [[MOC - Meu Painel Chat e Automacoes]]
- Banco: [[Banco - Chat Tarefas Automacoes e Configuracoes]] e [[Banco - Usuarios Acesso e Logs]] (a trilha de atividade)
- Design: [[Design - Meu Painel Chat Automacoes e Tech]]
- Desempenho: [[PLT - Lei de Desempenho e Escala]]
- A frente das chamadas: [[SESSAO-63]] e [[handoff_2026_12_01_sessao63_chamadas_voz_video]] (o encaixe do botão "Gravar")
- Guia comum da noite (fora do cofre): `_escritorio/handoffs/chat2-guia-comum.md` — §2.6, §3 P17 (a arquitetura), §4.5 (segredos), §5 (rubrica), §6 (validação)

## Requisitos cobertos

RF-? (novo, a junção numera): gravar as chamadas de voz e vídeo do chat para o Google Drive da empresa, com aviso a todos.

## Comportamento esperado (arquitetura decidida — P17)

1. **Grava no navegador de quem apertou "Gravar"** (sem custo de servidor, sem mídia na Supabase). Áudio: o microfone de todos misturado num fluxo só. Vídeo: a grade da chamada num canvas 1280×720, até 24 quadros, ~1,2 Mbit/s (quem fala em destaque, miniaturas, nomes, hora e o selo "Gravado na plataforma Domoby") + o áudio. Chamada de voz grava só o áudio (~48 kbit/s). MP4 quando o navegador grava MP4; senão WebM.
2. **Envia em partes durante a chamada** direto para o Drive, pela **sessão de envio retomável** (partes múltiplas de 256 kB); caiu a rede, retoma de onde parou.
3. **Quem abre a sessão de envio é o n8n** (credencial do Google da conta da empresa), pedido pela função do servidor `chat-gravacao`, que antes confere a pessoa (token, localmente), que ela está na chamada, a chamada em andamento e o e-mail. A função passa ao n8n a **origem do site** (para o Google aceitar o envio vindo do navegador). **Plano B** atrás de uma chave: as partes passam pela função e pelo n8n.
4. **Ao terminar**, o n8n põe o arquivo em "Gravações de chamadas/AAAA-MM", nome `AAAA-MM-DD HHhMM · <conversa> · <voz|vídeo>.mp4`, **compartilha** com o e-mail digitado (se não for o padrão) e **manda o e-mail** com o link, quem gravou, quando, a duração e quem participou. O arquivo continua da empresa.
5. Configuração do admin: **"Permitir enviar gravação para e-mail de fora da empresa"** (padrão: permite, com confirmação) e o **e-mail padrão** (padrão: a conta da empresa, guardado em configuração).
6. Telas: botão **● Gravar** na barra da chamada; janela "Gravar esta chamada?" (destino preenchido, outro e-mail validado, confirmação para fora da empresa, "Todos na chamada serão avisados", Começar); selo vermelho para todos (quem entra depois também vê); aviso ao começar e ao parar; quem grava vê cronômetro, **Parar gravação** e o andamento ("enviado 120 MB"); "Terminando de enviar…" e "Gravação enviada para … ✓". Sair da chamada gravando = para e termina de enviar (o navegador pergunta "sair mesmo?" só nesse caso). Uma gravação por vez em cada chamada. Navegador que não grava: botão desabilitado com a explicação. Tudo solto ao parar.

## Fora do escopo

Gravação no servidor (LiveKit Egress), transcrição, cortar/editar, tocar a gravação dentro da plataforma (abre no Drive). O aviso "Fulano gravou a chamada" na linha do tempo é da junção (SESSAO-66) — o texto já sai pronto desta frente.

## Critérios de aceite

- [ ] Gravar chamada de voz e de vídeo localmente, arquivo final tocável (MP4 quando o navegador permitir, WebM senão), com prints.
- [ ] Envio em partes durante a chamada, retomando depois de queda (provado com o simulado).
- [ ] Destino padrão contato@, outro e-mail validado, confirmação para fora da empresa, registro no log.
- [ ] Todos veem "Gravando"; só uma gravação por vez; parar ao sair.
- [ ] Fluxos do n8n no repositório, sem segredo, com a explicação de importação; plano B pronto.
- [ ] Pacote inicial sem crescimento; o gravador só baixa ao tocar "Gravar".
- [ ] Rubrica do crítico inteira com prova.

## Execução

Diário: [[SESSAO-64]] · pacote do cofre: [[SESSAO-64 - pacote do cofre]] · handoff: [[handoff_2026_12_01_sessao64_gravacao_chamadas]].
