---
titulo: "SESSAO-69 — diário: correções do primeiro teste do dono no Chat 2.0"
tipo: execucao
data: 2026-12-03
atualizado: 2026-12-03
tags: [execucao, sessao-69, chat, area/chat]
---

# 📓 SESSAO-69 — diário

Demanda: [[SESSAO-69 - Chat 2.0 - Correcoes do Primeiro Teste do Dono]] · portão: [[SESSAO-69 - Portao de qualidade]] · handoff: [[handoff_2026_12_03_sessao69_chat_correcoes_do_teste]]. Fila do Escritório, branch `sessao-69-chat-correcoes-do-teste` (nasce da main `3783763`). Mesa: worktree própria. Em paralelo: SESSAO-70 (contato e evento) — numeração pulada por ela: D-507…510, E-391…394, A-297…299 ficaram para esta sessão.

## Entendimento

Seis queixas do dono ao abrir o chat no ar (03/12 02:56). Três delas (imagem, download, foto do grupo) têm a mesma causa, já corrigida no banco pelo orquestrador: a permissão de `plt_privado.fn_chat_figurinha_pode_ler` que a `20261202100000` tirou de `authenticated`. Faltava registrar e pôr no portão o teste que pega. As outras: altura da tela, áudio cortando o começo, papel de parede, botão de ligar (escondido de propósito), controles nativos. Nenhuma dúvida de negócio que pedisse o dono: o pedido detalha tudo; as escolhas que sobraram viraram provisórias (D-507 a D-510).

## 1 · O banco — `20261203100000` e o teste que pega (E-391, A-297)

- A migration: só o `grant`, guardado por `to_regprocedure` (idempotente). Já aplicado em produção (~03:01, orquestrador, OK do dono).
- Por que o portão não viu: o harness não tinha `storage` (as regras do armário nem nasciam — os blocos das migrations são guardados por `to_regclass('storage.objects')`) e roda como dono.
- Bloco `supabase/testes/blocos/sessao-69-permissoes.mjs`: (a) a varredura no banco principal; (b) um **banco irmão** (PGlite novo) com o ambiente da Supabase + o mínimo do `storage` **antes** das migrations, que recebe as 181 migrations em ordem (~6 s) — aí nascem as regras dos 4 armários privados; a varredura = 0; a leitura como `authenticated` (ponto de volta, E-161) por armário: sem erro e só o que a pessoa lê (Bia vê a foto do grupo, não vê o arquivo que a Ana ainda não mandou nem o da conversa em que não está; Ana, a autora, vê o dela; sem pessoa = 0 linhas). Prova que pega: `revoke` num ponto de volta → a varredura acha `fn_chat_figurinha_pode_ler`/`plt_figurinhas_ler` e o **armário do chat** e os **anexos dos cards** dão "permission denied for function fn_chat_figurinha_pode_ler" — o incidente reproduzido.
- Primeira rodada do bloco: 1 falha minha (eu esperava a Bia vendo o arquivo da Ana antes de ele virar mensagem — a regra só deixa o autor ou quem participa **depois** de a mensagem existir). Corrigida a expectativa.
- Chamada no `testar-migrations.mjs` depois do bloco 68.

## 2 · As telas

- **Imagem** (`CorpoAnexo.tsx`, `links.ts`, `Visualizador.tsx`): o espaço reservado já vinha da largura/altura (teto 16:9, piso 9:16); o fundo sem prévia era `bg-black/10` → `bg-superficie-sutil` + o ícone da foto. A 1ª falha do link tenta de novo **uma vez** depois de 1,5 s (não é relógio); a 2ª mostra "Não deu para abrir esta imagem" + "Tentar de novo" (também no visualizador, no lugar do círculo girando sem fim); erro ao carregar a `<img>` também. Teste `imagemFalha.test.tsx` (proporção, teto/piso, 1 falha = aparece sozinho, 2 falhas = a mensagem e não fica pedindo, "Tentar de novo" funciona, baixar com o nome original).
- **Download**: já pedia o link com `download: nome` (o armário devolve o nome no cabeçalho). Provado no teste e no Chromium (o arquivo "Orçamento Guarda-roupa 6 portas (rev 2).pdf" baixou com esse nome).
- **Foto do grupo** (`fotoGrupo.ts`, `DadosDaConversa.tsx`): o link é guardado por caminho e toda foto nova tem caminho novo — não havia foto velha presa; o que não voltava era o link que falhou (só tentava de novo ao recarregar). Agora: 1 nova tentativa sozinha; e trocar/remover põe o caminho novo na lista e no cabeçalho na hora (`espalharFotoDoGrupo`), sem depender do aviso ao vivo (que já levava o caminho novo). Teste `fotoDoGrupo.test.tsx`.
- **Altura** (`Layout.tsx`, `paginas/Chat.tsx`): a faixa era o `pb-24` (96 px) que a casca deixa em toda tela para as bolinhas flutuantes, somado à altura chumbada `calc(100dvh-9rem)`. Na rota `/inicio/chat` a casca vira `h-dvh` sem rolagem e o `main` fica coluna flexível com `pb-3`; a grade do chat é `flex-1`. Medido: `scrollHeight === clientHeight` em 1920×1080, 1366×768, 1280×720, 768×1024 e 375×812. A bolinha das sugestões caiu em cima do campo → `useFolgaDoChat` (96 px só no chat) nas duas bolinhas e o respiro no fim da lista (D-508). A barra "não está mais ativa" ficou `min-h-toque-md` com `py-2`.
- **Papel de parede** (`global.css` `.chat-papel`, D-507): SVG próprio de 1,1 kB (533 B gzip) como **máscara** de uma camada da cor do texto a 7% — segue os 10 temas sem duas imagens; a camada está no envoltório, não na área que rola. Contraste: texto direto sobre o papel ≥ 10,5:1 (claro 11,4 · grafite 10,5 · meia-noite 15,1 · areia 10,7); nada caiu abaixo de 4,5 **por causa** do papel. Achado no caminho: o botão "Entrar" da chamada (verde com letra branca) dava 1,2:1 nos temas escuros → `bg-perfeito-fundo text-perfeito-texto` (8,3 claro, 12,3 escuros). Ficou de fora (anterior, de token): no tema grafite o texto suave sobre o cinza das pílulas dá 4,18:1 (dívida, ver handoff).
- **Rolagem** (375, processador ×4 mais lento, 5.298 px em 2 s): com o papel 77/63 quadros/s e p95 20,9 ms; sem o papel 68 e p95 20,9 ms — a mesma coisa.
- **Botão de ligar** (`chamadas/ChamadasDesligadas.tsx`): o telefone apagado só para `papel === 'admin'` com a chave Chamadas desligada, em particular e grupo (nunca na conta do tablet); o toque abre um painel com a explicação e o link para Configurações → Chat; Esc fecha e devolve o foco. Não importa nada das chamadas (teste confere). A recusa ao ligar a chave sem a conta já existia (mensagem humana da função do servidor) — print 05c.
- **Controles próprios** (`componentes/ui/Interruptor.tsx`, `CaixaDeMarcar.tsx`, `EscolhaUnica.tsx`, D-510): papel certo (`switch`, `checkbox`, `radiogroup`/`radio`), setas no grupo (andam e marcam), espaço marca, Enter não marca a caixa, "ocupado" sem desabilitar (E-390), 44 px, tokens. Trocados: criar grupo (privado/aberto + só administradores), dados do grupo (3 interruptores + chamadas), enquete, tela de envio (enviar como arquivo), avisos do chat (som), Configurações → Chat (quem cria grupos) e a configuração das chamadas (e-mail de fora). Zero `input type=radio|checkbox` em `src/chat` e nas duas telas de configuração do chat. Teste `Controles.test.tsx`.

## 3 · O áudio (E-392, D-509, A-298)

1. **Reproduzir:** `scripts/teste-audio/gravacao-audio.mjs` com o código de antes: microfone na hora passava; com o "microfone que acorda devagar" (900 ms de silêncio digital) **os 4 caminhos falharam** com os primeiros 300 ms mudos (energia 0,000) — a tela já mostrava "gravando". Suspeitos conferidos: (1) sim — o "gravando" vinha logo depois do `getUserMedia`/`start`, e no dedo o ponto vermelho aparecia antes até do microfone; (2) não — nenhum pedaço é descartado (os pedaços somam o tempo do gravador, medido); (3) não há aquecimento que segure; (4) sim, o microfone é pedido a cada gravação (e precisa ser solto no fim — rubrica), por isso a espera honesta.
2. **Conserto:** estado `preparando` + `ouvirEstado`; espera a trilha sem mudo e o 1º sinal (`getFloatTimeDomainData`, qualquer amostra ≠ 0, até 2,5 s); `start()` e o "gravando" juntos (o evento `start` chega ~100–350 ms depois da captura — medido); o painel vem do módulo já carregado (o `React.lazy` segurava a 1ª aparição ~300 ms); terminar pausa na hora e depois para. `descartar` no meio do preparo desiste e solta o microfone.
3. **A medição honesta:** o "tempo segurado" é medido dentro da página (o atributo `data-gravacao` observado + o clique/soltura em captura) — o clique do robô levava ~400 ms para sair do Node e acusava diferença que não existia (as marcas do próprio `MediaRecorder` batem com o arquivo decodificado ±25 ms).
4. **10× seguidas:** a 1ª tentativa caiu na 4ª rodada porque eu editei a vitrine no meio (a recarga automática derrubou a página) — não é defeito; a rodada do portão roda sem mexer em nada.

## 4 · Arquivos

Banco: `supabase/migrations/20261203100000_plt_chat_permissao_leitura_figurinhas.sql`, `supabase/testes/blocos/sessao-69-permissoes.mjs`, `supabase/testes/testar-migrations.mjs`. Telas: `src/componentes/ui/{Interruptor,CaixaDeMarcar,EscolhaUnica}.tsx` (+ `index.ts`, `Controles.test.tsx`), `src/componentes/Layout.tsx`, `src/paginas/{Chat,ConfigChat,ConfigChamadas}.tsx`, `src/lib/folgaDoChat.ts`, `src/estilos/global.css`, `src/afazeres/BolhaExecucao.tsx`, `src/tech/BolhaSugestao.tsx`, `src/chat/componentes/PainelConversa.tsx`, `src/chat/chamadas/{ChamadasDesligadas(.test),MensagemChamada,BotoesChamada}.tsx`, `src/chat/compositor/EncaixeAudio.tsx`, `src/chat/midia/{gravador.ts,PainelGravacao.tsx,CorpoAnexo.tsx,Visualizador.tsx,links.ts,TelaDeEnvio.tsx,audio.test.tsx,imagemFalha.test.tsx}`, `src/chat/grupos/{fotoGrupo.ts,DadosDaConversa.tsx,ModaisNovosGrupos.tsx,ModaisDaEnquete.tsx,fotoDoGrupo.test.tsx}`, `src/chat/notificacoes/AvisosDoChat.tsx`. Vitrine: `vitrine-s69/` + `vite.vitrine69.config.ts` (`?casca=real` = a casca de verdade; `?links=falham`; `window.ultimoEnvio`). Teste do áudio: `scripts/teste-audio/gravacao-audio.mjs`.

Registros (fora do repositório): `C:\Users\wccau\.escritorio\tmp-s69\` · prints: `C:\Users\wccau\.escritorio\telas\domoby\sessao-69-chat-correcoes-do-teste\`.

## 5 · Erros meus no caminho

- Um `cd` para a própria mesa no 1º comando de fundo (E-74, sem efeito — a pasta era a mesma); depois, só caminho absoluto.
- O peso medido com o meu roteiro deu 244 KB e assustou: a base de comparação montada numa pasta sem o `.env.local` saía sem a biblioteca do banco. O número oficial é o que a própria montagem imprime ("JS inicial … comprimidos em 15 arquivos"): 237,4 → 238,2 KB.
