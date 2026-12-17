---
titulo: "SESSAO-72 — Chat 2.0 · Chamadas: correções do primeiro teste real e recursos dentro da chamada"
tipo: demanda
status: entregue no ramo
data: 2026-12-04
atualizado: 2026-12-04
tags: [plataforma, demanda, chat, area/chat]
---

# 🎯 SESSAO-72 — Chat 2.0 · Chamadas: correções do primeiro teste real e recursos dentro da chamada

> Gravada pela fila do Escritório em 04/12/2026. Nasce da branch da [[SESSAO-71 - Chat 2.0 - Excluir Grupo e Avisos de 5 Segundos|SESSAO-71]] (aprovada, esperando subir). Branch: `sessao-72-chat-chamadas-recursos`. Atualização do banco: `20261204100000`, depois da 71. O número 72 estava livre na main e nas outras mesas.

## O pedido (o dono, 04/12/2026 04:48, depois do primeiro teste real às 04:37)

- "Minha voz está dando retorno no meu fone mesmo."
- "Quando compartilho uma tela, ele me redireciona para a tela que estou compartilhando, ao invés de apenas ficar na chamada e abrir o mini quadrado da tela como no Meet."
- "Para quem está assistindo um compartilhamento, está tendo que rolar o scroll para conseguir ver o resto da tela."
- "Analise as gravações" (o orquestrador analisou: mono duplicado a 96 kbit/s, o envio em partes não andou, ~5 s de começo a menos, câmera ligada no meio ficou só no áudio).
- "Estou sentindo falta de alguns recursos de chamada: abrir um chat ali dentro mesmo (as mensagens ficam salvas nas mensagens do grupo mesmo, ou no chat privado, para não ter que criar novas dependências), reações, possibilidade de quem está apresentando liberar para que os outros façam rabiscos temporários na tela, levantar a mão e coisas assim também. Coloque algumas outras ações dentro da chamada, não apenas essas."
- Pelo chat da sala (04/12): a voz gravada em WebM, com a troca para MP4 preparada no n8n e desligada até o servidor ter o programa de conversão ([[D-522 - A voz da gravacao em WebM e a troca para MP4 no n8n|D-522]]).

## Critérios de aceite

- [x] Retorno da voz: o microfone nunca toca na própria página (teste automático e na vitrine), pedido com cancelamento de eco/ruído/ganho, "Ouvir em" sem saída dupla; a causa do teste (mesmo PC) explicada ao dono.
- [x] Quem apresenta fica na chamada (o navegador é pedido para não pular para a tela; a própria aba fora da lista) e vê a própria tela num quadradinho "Você está apresentando", com Parar e Ver grande.
- [x] Quem assiste vê a tela inteira ajustada (sem rolar) em 1920, 1366, celular em pé e deitado; zoom (Ajustar, −, 100%, +) e tela cheia (botão e dois cliques).
- [x] Gravação: partes durante a gravação (256 kB na voz, 1 MB no vídeo) — 3 min com 94% enviado antes de parar; mono; vídeo ~700 kbit/s; grava vídeo se há câmera ligada, com aviso se ligar no meio; liga no clique (o começo não se perde).
- [x] Chat da chamada (a própria conversa), reações, mão (ordem, abaixar todas, abaixa ao falar), rabiscos (somem em 6 s, mesmo ponto em telas diferentes), pessoas (rede, microfone, câmera, mãos; silenciar, silenciar todos e tirar para quem administra), fixar, Grade × Quem fala, foto ou inicial, atalhos e "?", sons com preferência; e "Você está no mudo".
- [x] Pacote inicial sem crescer (+29 bytes comprimidos; o número do portão segue 239,3 KB); nenhuma biblioteca nova.
- [x] O portão de qualidade inteiro: [[SESSAO-72 - Portao de qualidade]].

## Leitura da sessão

- O pedido da fila: `_escritorio/handoffs/sessao-72-chat-chamadas-recursos-prompt-claude-code.md` · guia comum §4 e §5 · os pedidos da 63, 64 e a §0 da 69
- [[SESSAO-71 - Portao de qualidade]] · [[SESSAO-68 - Portao de qualidade]] · [[handoff_2026_12_03_sessao71_chat_excluir_grupo_e_avisos]]
- [[Banco - Chat 2.0]] · [[MOC - Meu Painel Chat e Automacoes]]

## Decisões

[[D-522 - A voz da gravacao em WebM e a troca para MP4 no n8n|D-522]] (do dono) · ⏳ [[D-523 - Gravar video quando alguma camera esta ligada|D-523]] · [[D-524 - Recursos passageiros da chamada pelo canal de dados|D-524]] · [[D-525 - Moderar a chamada so quem administra o grupo|D-525]] · [[D-526 - O chat da chamada e a conversa de sempre|D-526]] · [[D-527 - Mais dois recursos de mercado e as preferencias da chamada|D-527]]

Lições: [[Memoria - Migrations Aplicador e Ensaio 2#E-398|E-398]] · [[Memoria - Front Telas e React 2#E-399|E-399]] · [[Memoria - Desempenho e Tempo Real#A-302|A-302]] · [[Memoria - Front Telas e React 2#A-303|A-303]] · [[Memoria - Git Shell e Windows 2#E-400|E-400]] · [[Memoria - Front Telas e React 2#E-401|E-401]] · [[Memoria - Front Telas e React 2#E-402|E-402]] · [[Memoria - Front Telas e React 2#E-403|E-403]]

Diário: [[SESSAO-72]] · Handoff: [[handoff_2026_12_04_sessao72_chat_chamadas_recursos]]

---

## Continuação 72b — Ligações: o último ajuste da 72 e a junção com o sistema de hoje (17/12/2026)

O dono mandou retomar a 72 depois da 85 ("Pode retomar", 17/12, 01:31). Pedido da fila: `_escritorio/handoffs/sessao-72b-ligacoes-recursos-prompt-claude-code.md`. Mesma frente, com o que a 72 já tinha feito.

- **Frente 1 · Juntar com o sistema de hoje:** a main de 17/12 (com a 85 publicada); nos arquivos das duas, a 85 manda em quando a janela toca, no que o canal reprisa e em como a câmera e o microfone são pedidos. As duas portas novas seguem as permissões e o modo espião (gravar pede `chat.gravar`; moderar = quem administra o grupo pela regra da main; quem age = a pessoa do login conferido; nada sai de um teste). A atualização do banco ganhou carimbo novo (`20261217210000`), partindo do corpo vivo.
- **Frente 2 · O chat da chamada não perde letra** (a revisão 3 da 72): o tempo virou uma peça separada; a conversa não se redesenha com o relógio, quem fala, reação, mão ou rede; continua atualizando sozinha.
- **Frente 3 · O que as duas juntas podiam quebrar:** silenciado continua silenciado (nem a permissão que chega depois reabre); Espaço e atalho com a permissão pendente mostram "Esperando você permitir" e não deixam o microfone ligado ao soltar; "Você está no mudo" só para quem tem o microfone; tirado da chamada apaga câmera e microfone na hora e a janela não toca de novo.
- **Frente 4 · Mac:** atalhos pela tecla física, ⌘+D e ⌘+E, a lista do "?" com as teclas do computador da pessoa; compartilhar a tela bloqueado pelo Mac diz o caminho dos Ajustes.

### Critérios de aceite (72b)

- [x] Processador 4× mais lento, 40 textos no chat da chamada com reações e troca de quem fala: **zero** letra perdida (e 10 no celular 390).
- [x] Teste automático: o relógio e a troca de quem fala (e reação, mão, rede) não redesenham a conversa.
- [x] Os testes da 85 continuam passando sem mudança (`sala.test`, `captura.test`, `janelaFantasma.test`).
- [x] Os da 72 refeitos na junção (tela compartilhada, chat, reação, mão, rabiscos, silenciar, tirar, fixar, atalhos): os 18 testes da tela inteira + vitrine. A gravação de 3 min não foi refeita (o código da gravação não mudou desde a prova da 72) — ver o portão.
- [x] Os quatro casos da Frente 3, cada um com teste.
- [x] Silenciado pelo administrador com a permissão pendente: permite depois e continua no mudo (teste e vitrine).
- [x] Atalhos com teclado de Mac simulado (o Mac de verdade fica para o teste do dono).
- [x] Quem não administra não silencia nem tira (nem pela porta direto); sem `chat.gravar`, não grava; de dentro de um teste do modo espião, nada.
- [x] tsc, lint, testes, build dentro do teto, bateria do banco 2×, verificador do cofre.

Decisões da 72b: ⏳ [[D-649 - Silenciado continua no mudo mesmo com a permissao chegando depois|D-649]] · ⏳ [[D-650 - No Mac os atalhos e a tela compartilhada falam a lingua do Mac|D-650]]. Lições: [[Memoria - Front Telas e React 2#E-442|E-442]] · [[Memoria - Front Telas e React 2#E-443|E-443]]. Handoff: [[handoff_2026_12_17_sessao72b_ligacoes_recursos]].
