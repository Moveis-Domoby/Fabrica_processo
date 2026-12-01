---
titulo: Handoff — 2026-12-01 · SESSAO-63 chamadas de voz e vídeo
tipo: handoff
data: 2026-12-01
atualizado: 2026-12-01
tags: [handoff, sessao, sessao-63, area/painel-chat-automacoes]
---

# 📋 Handoff — 01/12/2026 · SESSAO-63: chamadas de voz e vídeo no chat

Demanda: [[SESSAO-63 - Chat 2.0 - Chamadas de Voz e Video]] · diário: [[SESSAO-63]] · pacote do cofre: [[SESSAO-63 - pacote do cofre]] · executada pela fila do Escritório na noite do Chat 2.0 (sem o dono na conversa; **nada publicado**).

## 1. O que o dono pediu

"Ligação de voz e vídeo, particular e em grupo, leve para o sistema e para a rede" (01/12, 02:11) — a gravação é a SESSAO-64. Benchmark: "todas as funcionalidades necessárias, sem faltar nenhuma".

## 2. O que foi feito

- **Banco** (só na branch): a chamada e quem participou, com a situação (tocando, em andamento, encerrada, perdida, recusada, cancelada) e as horas. Uma chamada viva por conversa. O telefone toca pelo canal pessoal que já existe. Nada se apaga.
- **Função do servidor `chat-chamada`**: ligar (cria a chamada e já devolve a credencial), entrar, recusar, encerrar, e os avisos do servidor de chamadas com a assinatura conferida. A pessoa é conferida pelo token, sem ir ao servidor de login; a participação, no banco.
- **Telas**: 📞 e 🎥 no cabeçalho da conversa (particular e grupo; nos avisos, não); "Entrar na chamada" no grupo com chamada viva; janela "chamada entrando" em qualquer tela (inclusive no tablet), com toque e vibração; "Chamando…"; a chamada em tela cheia (vídeo em grade, quem fala em destaque, quem está só no áudio, microfone, câmera, virar câmera, onde ouvir, mostrar a tela no computador, economia de dados, sair, cronômetro, rede fraca, dados da conexão); janelinha arrastável para navegar com a chamada viva. Leve: camadas de vídeo, qualidade pelo tamanho do quadro, áudio no perfil de voz, economia de dados e queda para só áudio quando a rede não aguenta.
- Detalhes técnicos, arquivos e medições: [[SESSAO-63]].

## 3. Como testar, passo a passo

**Hoje (sem conta nenhuma, no computador de desenvolvimento):**
1. Rodar o servidor de chamadas local em modo de desenvolvimento (`livekit-server --dev --bind 127.0.0.1`) e o site local (`npm run dev`).
2. Abrir `/vitrine-s63/index.html?quem=ana` numa aba e `?quem=bia` noutra (e `?quem=caio` numa terceira para o grupo). A câmera e o microfone da vitrine são falsos (um quadro colorido com o nome e um tom baixinho).
3. Na aba da Ana, tocar 🎥 na conversa com a Bia → na aba da Bia aparece "Ana Souza · Chamada de vídeo" com Recusar / Só voz / Atender. Atender → as duas se veem; o cronômetro anda.
4. Na chamada: microfone, câmera, "Economia" (o vídeo para, o som continua), "Dados da conexão" (o que sobe e o que desce), minimizar e ir para "Outra tela" (a janelinha fica e arrasta), voltar à tela cheia, Sair.
5. Recusar, cancelar antes de atenderem, deixar tocar 45 s (vira "Ninguém atendeu" de um lado e "Chamada perdida" do outro), grupo com 3 abas (uma recusa e depois toca "Entrar na chamada"), `?quem=bia&negar=camera` ou `&negar=microfone` (a explicação do que fazer aparece).

**Depois de ligar de verdade (seção 6):** o mesmo, entre duas pessoas reais na plataforma, pelo celular e pelo computador.

Prints: ![[sessao63-03-bia-recebendo-video-1280.png]] ![[sessao63-04-ana-na-chamada-video-1280.png]] ![[sessao63-07-ana-economia-de-dados-ligada-1280.png]] ![[sessao63-11-ana-minimizada-navegando-1280.png]] ![[sessao63-22-caio-grupo-3-pessoas-video-375.png]] ![[sessao63-30-bia-microfone-negado-so-ouvindo-375.png]]

## 4. Critérios de aceite

- ✅ 1:1 voz, 1:1 vídeo, grupo vídeo e **grupo voz** (3 abas cada, rodada 2) com a mídia passando pelo servidor local. Prints na pasta da sala.
- ✅ Tocar, atender, recusar, cancelar, perdida (46 s), entrar depois numa chamada em andamento, atendida em outra aba — na vitrine e, as regras do banco, na bateria.
- ✅ Minimizar e navegar sem cair a chamada (arrastar incluso).
- ✅ Qualidade adaptativa e economia de dados — estatísticas no diário (ex.: celular sobe 640×360 + 320×180; com a economia, o vídeo chega a 0 kbps). A queda **automática** para só áudio (rede fraca 6 s) está provada em teste com a sala simulada (rodada 2); não foi provocada com rede ruim de verdade.
- ✅ Credencial só para quem participa (bateria + testes da função); aviso do LiveKit com a assinatura conferida (corpo trocado, segredo errado e vencido são recusados); segredos só por nome.
- ✅ Pacote inicial +2,9 KB (teto 5); a tela da chamada com o LiveKit é pedaço próprio (152 KB comprimidos, só quando toca ou liga).
- ✅ Rubrica do crítico — prova no reporte da fila.

**Rodada 2 (revisão):** entrar pelo cabeçalho com a chamada tocando agora fecha a janela e para o toque; "cancelada" para quem ligou e desistiu; testes da queda automática e das permissões; grupo só de voz validado com 3 abas. Detalhe no diário.

## 5. Decisões

Todas provisórias, redigidas no [[SESSAO-63 - pacote do cofre]] (a junção numera): o servidor LiveKit; onde se liga (particular e grupo, avisos não); uma chamada viva por conversa; perdida em 45 s pelo fato; particular acaba quando um sai, grupo quando o último sai; o tablet do setor toca (o Modo TV não); 16 quadros por página e 50 pessoas; atender a nova encerra a atual; economia de dados automática com a rede fraca; toque sintetizado no navegador (sem arquivo).

## 6. O que está no ar e o que não está

**Nada no ar** (noite de 01/12: o dono pediu para validar antes de publicar). Publicador: rodar só a conferência e gravar `status: parado` — "o dono pediu para validar antes de publicar (noite de 01/12)".

**Para ligar com o dono, quando ele validar (nesta ordem):**
1. **Conta no LiveKit Cloud** (gratuita): criar a conta em livekit.io → "Create project" → em Settings → Keys, criar uma chave. Anotar o endereço do projeto (começa com `wss://…livekit.cloud`), a chave e o segredo — **o segredo nunca vai para chat, nota ou print**.
2. **Segredos na Supabase** (painel → Edge Functions → Secrets): `LIVEKIT_URL` (o endereço `wss://…`), `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`. Conferência: a lista mostra os três nomes.
3. **Banco**: aplicar só `20261201140000_plt_chat_chamadas.sql` (`--so`). Só estrutura (tabelas novas, funções, índices, permissões) — **não grava, não muda nem apaga dado existente**. Antes: `select to_regclass('public.plt_chat_chamadas')` → nulo. Depois: as duas tabelas existem, vazias; `select has_function_privilege('authenticated','public.plt_fn_chat_chamada_iniciar(uuid,bigint,boolean,text)','execute')` → falso; o mesmo para `service_role` → verdadeiro. ⚠️ Se a junção já tiver aplicado a fundação, nada muda aqui (não tocamos nas funções dela).
4. **Função**: publicar `chat-chamada` com a conferência de token do portão **desligada** (está no `config.toml`). Conferência: `POST` sem token → 401 "Entre de novo…"; com `?aviso=livekit` sem assinatura → 401.
5. **Aviso do LiveKit (webhook)**: no projeto do LiveKit → Settings → Webhooks → endereço `https://<projeto>.supabase.co/functions/v1/chat-chamada?aviso=livekit`, com a mesma chave. Conferência: uma chamada de teste encerrada aparece como "encerrada" no banco mesmo fechando a aba.
6. **Site** (junto com o banco — E-73): subir a branch. Não há variável pública nova: o endereço do servidor vem da função (o segredo `LIVEKIT_URL`). Conferência: os botões 📞 🎥 aparecem numa conversa particular; uma ligação de teste entre duas pessoas toca, atende e encerra.
7. **Se o limite gratuito apertar** (5.000 minutos-participante por mês; ao passar, as chamadas param com "As chamadas atingiram o limite do mês. Fale com o administrador."): instalar o servidor LiveKit (código aberto) na Hostinger onde já roda o n8n, com domínio e certificado; trocar só os três segredos (endereço, chave, segredo) e o webhook. Nenhuma linha de código muda.

## 7. Desempenho

Abrir o chat e abrir uma conversa: nenhuma requisição nova (os botões usam o que o cabeçalho já tem; as chamadas vivas chegam pelo canal pessoal). Ligar/atender/recusar/sair = 1 ida à função. Sem relógio buscando dado (os únicos relógios são o cronômetro da tela, os 45 s de quem liga e o painel "Dados da conexão", que lê a própria conexão). Portas com volume ×100: 0,04 a 1,51 ms; as 4 escritas de uma chamada inteira 18 ms. Tabelas: ~5 MB por ano. Pacote inicial 233,3 → 236,2 KB. Dívida nova: no tablet, 1 assinatura de canal a mais (o chat não está montado lá).

## 8. O cofre

Só arquivos próprios + o pacote (regra da noite). Resumo do verificador no reporte da fila.

## 9. Ficou pendente

- **Junção (SESSAO-66):** transformar as chamadas em mensagens do tipo `chamada` na linha do tempo (a função `textoDaChamada` está pronta); mostrar o histórico (`lerChamadasDaConversa`, `lerMinhasChamadas`); notificação com a aba fechada; ligar o tipo "canal de avisos" da SESSAO-65 na regra de onde se liga (já recusa qualquer tipo que não seja particular/canal/grupo).
- **Gravação (SESSAO-64):** o encaixe do botão "Gravar" e o acesso à sala (`encaixeGravacao.ts`).
- Provocar de verdade a queda automática para só áudio (rede ruim real) e testar no tablet e num iPhone.

### Aguardando decisão do dono
As provisórias da seção 5; e criar a conta do LiveKit (seção 6).

### Próximo passo sugerido
Validar na vitrine (seção 3) e, com o OK, ligar na ordem da seção 6 junto com a junção.
