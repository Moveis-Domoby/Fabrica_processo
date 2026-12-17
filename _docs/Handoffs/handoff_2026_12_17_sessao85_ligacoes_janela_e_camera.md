---
titulo: Handoff — 2026-12-17 · SESSAO-85 ligações (a janela fantasma e a câmera e o microfone)
tipo: handoff
data: 2026-12-17
atualizado: 2026-12-17
tags: [handoff, sessao, sessao-85, area/painel-chat-automacoes]
---

# 📋 Handoff — 17/12/2026 · SESSAO-85: ligações — a janela que voltava sozinha e a câmera e o microfone que não ligavam

Demanda: [[SESSAO-85 - Ligacoes - Janela Fantasma e Camera e Microfone]] · diário: [[SESSAO-85]] · executada pela fila do Escritório (sem o dono na conversa; **nada publicado**).

## 1. O que o dono pediu

17/12, 01:04 (e o adendo das 01:40: o computador do Guilherme é um **Mac**): na ligação do Guilherme para o Lucas a pergunta do Google não apareceu e ele não conseguia nem mostrar a câmera nem falar; para o João Lucas apareceu, mas a câmera não ligava; e a janela "está ligando" continuou aparecendo depois que a ligação acabou, até hoje.

## 2. O que foi feito

- **A janela só toca de verdade.** Quando a internet cai e volta, o sistema recebe de novo os avisos de antes. Antes, isso reabria a janela de ligações que já tinham acabado (era a janela fantasma do print). Agora: ligação que acabou não toca mais; aviso repetido nunca abre a janela direto — o sistema confere **uma vez** se aquela ligação ainda está tocando para a pessoa, e só abre se ainda estiver e tiver menos de 45 segundos (tocando só o que falta). Se não conseguir conferir, não abre. A "Chamada perdida de Fulano" de horas atrás não aparece mais no canto; o "Entrar na chamada" não aparece para ligação encerrada.
- **A volta da internet traz só o que faltou** (antes trazia de novo os avisos desde a abertura da página, a cada queda). Vale para todos que ouvem pelo mesmo canal: sino, chat, perfil, troca de senha, quadros.
- **Câmera e microfone pedidos no clique.** Ao tocar em Ligar ou Atender, o navegador pergunta na hora (uma pergunta só para os dois). Se a câmera falhar, o microfone é pedido sozinho. "Só voz" nunca pede a câmera.
- **Mac e Windows (rodada 2).** O bloqueio pelo sistema do computador segue o computador da pessoa: no **Mac**, "Ajustes do Sistema → Privacidade e Segurança → Câmera / Microfone, ligue o navegador e abra o navegador de novo"; no **Windows**, "Configurações do Windows → Privacidade e segurança". Quem está no Mac nunca lê "Windows", e o contrário. O Safari, o Chrome, o Edge e o Firefox do Mac são reconhecidos.
- **A tela explica.** Sem resposta em 2 segundos: "O navegador está pedindo para usar o microfone e a câmera. Toque em **Permitir**, no alto da janela", com o caminho no nome do navegador da pessoa (Chrome, Edge, Opera, Firefox, Safari). O botão diz "Esperando você permitir" e nunca marca ligado sem estar. Cada falha com o seu texto: bloqueado no navegador, bloqueado pelo sistema (Windows ou Mac), sem aparelho, em uso por outro programa, ou "A câmera não ligou. Tente de novo."
- **Liberou, ligou.** Ao liberar no navegador, conectar o aparelho ou voltar do outro programa, liga sozinho, sem sair da ligação — só o que a pessoa queria ligado.
- **Nada aceso depois.** Cancelou, recusou ou saiu com a pergunta aberta: nada fica ligado, nem se a pessoa permitir depois.
- **O registro:** quando não liga, o motivo vai para a Auditoria ("Microfone ou câmera não ligou numa chamada"), com o navegador e o sistema (Windows ou Mac) — uma vez por ligação, aparelho e motivo.

## 3. Como testar, passo a passo

**Na vitrine (computador de desenvolvimento, sem conta nenhuma):** servidor de chamadas local (`livekit-server --dev --bind 127.0.0.1`) e `npm run dev`; abra `/vitrine-s63/index.html?quem=bia` numa aba e `?quem=ana&midia=pergunta` noutra.
1. Ana toca 🎥 na conversa com a Bia → a tela de chamada aparece, os botões dizem "Esperando você permitir" e, em 2 s, o aviso laranja "Toque em Permitir…".
2. Bia atende. Na Ana, tocar Câmera e Microfone → continuam "Esperando"; nada é marcado ligado.
3. Ana espera 30 s e toca "Permitir" no painel da simulação (canto de baixo) → câmera e microfone ligam sozinhos; a Bia vê e ouve a Ana.
4. Bia sai; tocar "Simular queda e volta da internet" 5 vezes → nenhuma janela de ligação, nenhum aviso.
5. `&midia=pergunta` + "Bloquear" → o texto de bloqueado; "Liberar no cadeado" → liga sozinho. `&midia=sistema`, `sem_aparelho`, `sem_camera`, `ocupado`, `outro` → cada um com o seu texto. Acrescente `&so=mac` (Safari no Mac) ou `&so=mac&nav=chrome` (Chrome no Mac): com `&midia=sistema`, o aviso fala dos Ajustes do Sistema do Mac e nunca do Windows.
6. Ligar com a pergunta aberta, cancelar e depois "Permitir" → nada fica ligado.

**Depois de subir (o teste de verdade, com o Guilherme e o João Lucas, cada um no seu computador):**
1. Antes: cada um confere se o computador tem câmera e microfone e se o sistema deixa o navegador usá-los. **No Mac:** Ajustes do Sistema → Privacidade e Segurança → Câmera e depois Microfone, com o navegador ligado (se mudar, feche e abra o navegador). **No Windows:** Configurações do Windows → Privacidade e segurança → Câmera e depois Microfone, com o acesso ligado para o navegador.
   ⚠️ **O Guilherme pode ter dois computadores**: o dono diz Mac, mas em 16/12 a conta dele entrou por um Windows com Chrome. O teste vale nos dois.
2. Abrir o sistema e o chat; o Guilherme liga com vídeo para o João Lucas.
3. Se o navegador perguntar, tocar em Permitir. Se não aparecer nada em 2 s, seguir o aviso laranja da tela.
4. Os dois devem se ver e se ouvir. Desligar.
5. Tirar o cabo de rede / desligar o Wi-Fi por uns segundos e voltar, várias vezes → a janela "está ligando" não pode aparecer.
6. Repetir com o João Lucas ligando (ele usa o Firefox). Se o Guilherme tiver o Mac e o Windows, repetir nos dois.
7. Se algo não ligar, a Auditoria mostra "Microfone ou câmera não ligou numa chamada" com o motivo, o navegador e o sistema.

Prints (pasta da sala): rodada 2 — bloqueado pelo Mac no Safari (computador e 375) e no Chrome, bloqueado pelo Windows, Safari esperando e bloqueado no navegador; rodada 1 — esperando a permissão (computador, 768, 375), na chamada ainda esperando, permitiu aos 30 s, a Bia vendo a Ana, 5 quedas sem janela, bloqueado (computador, 768, 375), liberou no cadeado, sem aparelho (computador, 768, 375), Windows, em uso, outra falha.

## 4. Critérios de aceite

- ✅ Os 11 avisos de 15/12 de uma vez: nenhuma janela, som ou aviso (teste automático; **falha no código de hoje**: 11 de 12 testes caem nele).
- ✅ 5 quedas e voltas depois de ligações encerradas: nenhuma janela (teste + vitrine).
- ✅ Tocando há 10 s → abre e toca o resto (35 s); há mais de 45 s → não abre (testes).
- ✅ Banco sem responder → não abre, a tela segue (teste).
- ✅ Ligação normal igual: os testes antigos (tocar, atender, recusar, cancelar, perdida, espera, grupo, tablet, duas abas) passam; vitrine 1:1 com vídeo de verdade pelo servidor local.
- ✅ Reconexão leva a hora do último aviso (teste com o canal simulado + teste com a biblioteca de verdade mostrando que a troca vale para a próxima entrada). ⏳ "1 minuto fora e o que saiu aparece" no servidor real: não provado aqui (sem login real); provado no simulado.
- ✅ Sem resposta: em 2 s a tela explica; os botões "Esperando você permitir", nada marcado ligado (teste + vitrine).
- ✅ Permitir aos 30 s liga os dois e a outra pessoa vê e ouve (vitrine).
- ✅ Bloqueado, sem aparelho, em uso, Windows, **Mac** e outro: cada um com o seu texto (testes + vitrine; o Mac **simulado** — o navegador se apresenta como Safari/Chrome no Mac). ⏳ **Falta o Mac de verdade** (teste do dono).
- ✅ PC sem câmera na ligação de vídeo: fala e ouve (teste + vitrine `sem_camera`).
- ✅ "Só voz" não pede a câmera (teste).
- ✅ Cancelar/recusar/sair com a pergunta aberta: nada ligado, nem permitindo depois (teste + vitrine: 0 faixas vivas).
- ✅ O motivo no registro, uma vez por ligação/aparelho/motivo, com o navegador e o sistema (teste, inclusive Safari + Mac).
- ⏳ **Chrome e Firefox de verdade, sem a opção que aceita sozinho:** a mesa só tem o Chrome automatizado, onde a pergunta do navegador não aparece — a vitrine simula a pergunta. **O Firefox não foi testado**; os textos do caminho em cada navegador não foram conferidos no navegador de verdade. Fica para o teste do dono.
- ✅ tsc, lint, 1675 testes, build; pacote inicial 248,4 → 248,7 KB (teto 250). Verificador do cofre: §8.
- ✅ Prints: esperando, bloqueada e sem aparelho em computador, 768 e 375.
- ⏳ A marca de reprise do servidor (`meta.replayed`) **não foi confirmada com mensagem real** (proibido login real nesta mesa); o sistema usa também a regra de reserva ("o que chega ao entrar no canal é reprise"), que funciona sem a marca.

## 5. Decisões (todas provisórias, da demanda)

- [[D-641 - A ligacao comeca a tocar sem esperar a permissao|D-641]] · a ligação toca sem esperar a permissão.
- [[D-642 - Ligacao com mais de 45 s nunca toca|D-642]] · depois de queda, só toca o que ainda está tocando há menos de 45 s (hora do servidor).
- [[D-643 - Ligacao perdida com a internet fora nao gera aviso de canto|D-643]] · perdida durante a queda não vira aviso de canto.
- [[D-644 - O motivo da camera e do microfone vai para o registro de atividade|D-644]] · o motivo vai para o registro de atividade, com o navegador.

## 6. O que está no ar e o que não está

**Nada no ar.** **Só o site** — nenhuma atualização do banco, nenhuma função do servidor, nenhum dado gravado, mudado ou apagado.

**Para o publicador (só entre 22h e 5h; fora disso, parar e dizer "fora da janela"):**
1. **Antes (só leitura):** `select count(*) from plt_chat_chamadas where situacao in ('tocando','em_andamento')` → **0**. Diferente de 0: esperar ou parar. ✅ ligado pela fila em 17/12/2026 02:23 (0 ligações em curso).
2. **Conferir que a entrega não traz banco:** o ramo não tem arquivo novo em `supabase/` (`git diff --stat origin/main...sessao-85-ligacoes-janela-e-camera -- supabase` vazio). Se trouxer, **parar**. ✅ ligado pela fila em 17/12/2026 02:23 (nenhuma atualização do banco nem função).
3. **Subir o site** (o ramo na main). ✅ ligado pela fila em 17/12/2026 ~02:35.
4. **Depois, no ar:** entrar com o usuário de teste, abrir o chat, derrubar e voltar a conexão da aba (desligar a rede da aba nas ferramentas do navegador por ~10 s) e conferir que nenhuma janela de ligação aparece e que o console está sem erro. **Não ligar para ninguém.** Repetir a consulta do passo 1 → 0.
5. **Plano de volta:** subir de novo a versão anterior do site (nada no banco a desfazer).

## 7. Desempenho

Abertura e telas: nenhuma requisição nova. Depois de uma queda, **uma** leitura (a porta do histórico, limite 1) só se sobrar "tocar" sem "encerrar". Cada falha de aparelho: 1 registro (no máximo um por ligação/aparelho/motivo). Nenhum relógio buscando dado (os relógios novos: 2 s da explicação e 300 ms da rajada, só de tela). Nenhuma porta nova nem índice. Pacote inicial **248,4 → 248,7 KB**; motor das chamadas 3,3 → 5,8; tela da chamada 150,5 → 151,9. Nenhuma dívida nova.

## 8. O cofre

Notas novas: a demanda, este handoff, o diário, D-641…D-644. Lições: [[Memoria - Desempenho e Tempo Real#E-437|E-437]] (a reprise do canal se repete em toda reconexão) e [[Memoria - Chat 2.0 (continuacao)#E-438|E-438]] (espelho atualizado depois do desenho não serve para aviso em rajada). Linha na Ordem das Sessões e no mapa do chat. Verificador: ver o reporte da fila (rodado no fim, zero erro).

## 9. Ficou pendente

- O teste de verdade com o Guilherme e o João Lucas (Chrome, Firefox e o **Mac de verdade**; o Guilherme nos dois computadores, se tiver) — §3.
- Conferir no navegador de verdade os textos do "onde liberar" de cada navegador.
- Confirmar com mensagem real se o servidor manda a marca de reprise (a regra de reserva cobre).
- **A 72 (parada) toca os mesmos arquivos** — os trechos estão listados no fim do diário [[SESSAO-85]] para quem juntar.

### Aguardando decisão do dono
As quatro provisórias da §5.

### Próximo passo sugerido
Subir na janela da madrugada (só o site) e fazer o teste da §3 com os dois.
