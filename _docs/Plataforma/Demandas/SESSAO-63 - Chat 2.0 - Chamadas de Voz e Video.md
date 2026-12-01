---
titulo: "SESSAO-63 — Chat 2.0 · Chamadas de voz e vídeo (particular e em grupo)"
tipo: demanda
status: em desenvolvimento
data: 2026-12-01
atualizado: 2026-12-01
tags: [plataforma, demanda, area/painel-chat-automacoes]
---

# 🎯 SESSAO-63 — Chat 2.0 · Chamadas de voz e vídeo (particular e em grupo)

> Gravada pela fila do Escritório na noite de 01/12/2026, a partir do pedido do dono (02:11) e do guia comum da noite do Chat 2.0 (`_escritorio/handoffs/chat2-guia-comum.md`). Status: `🔨 em desenvolvimento`. Corre em paralelo com a fundação do chat (SESSAO-60); nasce da main.

## O pedido do dono (texto fiel)

Do pedido de 01/12/2026, 02:11 (item 7 do resumo do guia): **"Ligação de voz e vídeo, particular e em grupo, leve para o sistema e para a rede, com gravação nos dois modos"** — a gravação é a SESSAO-64. E: **"TODAS AS FUNCIONALIDADES NECESSÁRIAS, SEM FALTAR NENHUMA"** (benchmark no WhatsApp e nos apps de mercado). Sessão noturna: **nada publicado** no site nem no banco.

## O que é

Ligar por voz ou vídeo de dentro do chat da plataforma — para uma pessoa ou para um grupo —, sem pesar o tablet, o celular, a rede do galpão nem o banco.

## Leitura da sessão

- Mapas: [[MOC - Meu Painel Chat e Automacoes]]
- Banco: [[Banco - Chat Tarefas Automacoes e Configuracoes]]
- Design: [[Design - Meu Painel Chat Automacoes e Tech]]
- Desempenho: [[PLT - Lei de Desempenho e Escala]]
- Guia comum da noite (fora do cofre): `_escritorio/handoffs/chat2-guia-comum.md` — §2.6 (benchmark das chamadas), §3 P16 (o servidor de chamadas), §4 (contratos), §5 (rubrica), §6 (validação)

## Requisitos cobertos

RF-? (novo, a junção numera): chamadas de voz e vídeo no chat, particulares e em grupo.

## Comportamento esperado

**A escolha técnica (decidida — P16 do guia):** servidor de mídia LiveKit (código aberto; nuvem gratuita para começar — 5.000 minutos-participante/mês, 100 pessoas ao mesmo tempo, corte ao passar; o mesmo código roda num servidor próprio). Endereço por variável pública. **Nada de mídia passa pela Supabase**: ela guarda quem ligou para quem, toca o telefone pelo websocket que já existe e emite a credencial (pela função do servidor).

1. **Banco** — a chamada (conversa, quem iniciou, voz/vídeo, situação `tocando | em_andamento | encerrada | perdida | recusada | cancelada`, horários) e os participantes (quem foi chamado, entrou/saiu e quando, resposta). RLS por participação na conversa; leitura só por porta paginada por cursor (as chamadas de uma conversa e "minhas chamadas"). Ao nascer, o banco toca cada participante pelo canal pessoal que já existe (evento `chamada`: tocar, atendida, recusou, encerrar). Uma chamada viva por conversa (quem liga num grupo com chamada viva entra nela). Perdida: 45 s sem atender, decidida pelo fato (o tempo esgotado no navegador de quem liga ou o aviso de sala vazia do LiveKit, o que vier primeiro) — sem relógio no banco.
2. **Função do servidor `chat-chamada`** — iniciar (cria e devolve a credencial numa resposta só), entrar, recusar, encerrar, e os avisos do LiveKit com a assinatura conferida. Pessoa conferida pelo token, localmente. Credencial curta, com permissão mínima, assinada com a Web Crypto. Segredos só por nome. Limite do plano vira "As chamadas atingiram o limite do mês. Fale com o administrador."
3. **Telas** — 📞 e 🎥 no cabeçalho da conversa (particular e grupo; não nos canais de avisos — regra num lugar só). Janela "recebendo" em qualquer tela autenticada (inclusive o tablet do setor — provisória), com toque e vibração; atendeu numa aba, para nas outras. "Chamando…" com cancelar. Na chamada: grade de vídeo (até 16 com câmera, paginada; quem fala em destaque), lista de quem está só no áudio, microfone, câmera, trocar câmera, alto-falante, compartilhar tela (computador), sair, cronômetro, rede ruim, quem fala. Leve na rede: camadas, qualidade pelo tamanho do quadro, 640×360 no celular/tablet e 1280×720 no computador, áudio Opus com supressão de silêncio e redundância, "Economia de dados" e queda automática para só áudio com aviso. Minimizar numa janelinha arrastável, navegando pela plataforma. Permissão negada explicada, com entrar só com áudio ou só ouvindo. A biblioteca das chamadas só baixa quando a chamada toca ou começa. Tudo solto ao sair.
4. **Validação local** — servidor LiveKit local em modo dev + abas do navegador com câmera e microfone falsos; prints em 375/768/1280. O caminho de credencial de teste não vai para o site publicado.

## Fora do escopo

Gravação (SESSAO-64 — deixar o encaixe do botão "Gravar" e o acesso aos fluxos da sala) · notificação com a aba fechada (junção, SESSAO-66) · a mensagem da chamada na linha do tempo (junção — esta frente deixa pronta a função que monta o texto) · fundo desfocado. Não tocar as mensagens do chat nem as funções da fundação; no painel da conversa, só um encaixe de 1–2 linhas.

## Critérios de aceite

- [ ] 1:1 voz, 1:1 vídeo, grupo voz e grupo vídeo funcionando localmente com abas, com prints.
- [ ] Tocar, atender, recusar, cancelar, perdida, entrar depois numa chamada em andamento.
- [ ] Minimizar e navegar sem cair a chamada.
- [ ] Qualidade adaptativa e "Economia de dados" ligados e demonstrados (estatística da conexão no reporte).
- [ ] Credencial só para quem participa; aviso do LiveKit com assinatura conferida; segredos só por nome.
- [ ] Pacote inicial sem crescimento além de 5 kB; pedaço das chamadas medido.
- [ ] Rubrica do crítico (guia §5) inteira com prova.
- [ ] Checklist de desempenho das Regras de Ouro cumprido; verificador do cofre com zero erro.

## Notas para o Claude Code

- Faixa de migration: `20261201140000`–`20261201149999`. Cofre: só arquivos próprios + o pacote do cofre (guia §1.5).
- Ninguém publica nesta noite (guia §1.1): o publicador roda só a conferência e grava "parado".

## Resultado (preencher ao entregar)

Ver o handoff da sessão e o reporte da fila.
