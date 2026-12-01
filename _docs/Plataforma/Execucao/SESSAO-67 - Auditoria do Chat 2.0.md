---
titulo: "SESSAO-67 — Auditoria do Chat 2.0 (o crítico de tudo)"
tipo: execucao
data: 2026-12-01
atualizado: 2026-12-01
tags: [execucao, sessao-67, chat, auditoria, area/chat]
---

# 🔎 SESSAO-67 — Auditoria do Chat 2.0 (a lista de achados)

Demanda: [[SESSAO-67 - Chat 2.0 - Auditoria Final]] · diário: [[SESSAO-67]] · handoff consolidado: [[handoff_2026_12_01_sessao66_chat2_juncao_notificacoes]] (seção 8, da auditoria) · handoff desta sessão: [[handoff_2026_12_01_sessao67_chat2_auditoria_final]].

**Como foi feita:** primeiro a lista, sem consertar (rubrica do crítico, guia da noite §5, no chat inteiro como se fosse a primeira vez): banco (as 11 atualizações juntas, num PGlite com as permissões da Supabase simuladas e ataques de verdade), rede e websocket (o roteiro contado no código), front (pontas soltas, textos, acessibilidade, renderização), funções do servidor (tentar quebrar cada uma), telas na vitrine em 375/768/1280. Depois as correções, do mais grave ao menos; cada uma provada de novo (teste de componente, teste da função, ou verificação nova na bateria do banco — bloco `supabase/testes/blocos/sessao-67-auditoria.mjs`).

Gravidade: 🔴 crítico · 🟠 importante · 🟡 detalhe. Situação: ✅ corrigido · ⏸️ pendente (com o porquê) · 💡 sugestão (recurso novo, fora do escopo).

## 1. Críticos

| # | Onde | O que está errado | Prova | Correção | Situação |
|---|---|---|---|---|---|
| AUD-01 🔴 | `supabase/functions/chat-gravacao/nucleo.ts` (concluir/falhar) + fluxo n8n `domoby-gravacao-concluir.json` | O **id do arquivo do Drive vinha do navegador** e o n8n confiava nele: quem está numa chamada começa a gravar com destino `qualquer@gmail.com`, conclui com o id de **qualquer arquivo do Drive da empresa** e o n8n compartilha esse arquivo com o e-mail e manda o link. "Falhar" repetia sem limite (um e-mail por pedido). | Leitura do fluxo: o nó "Já tem o id do arquivo?" pula a conferência pela sessão; "Compartilhar (leitura) com o e-mail digitado" usa a credencial da empresa no id recebido. | A **sessão de envio fica ligada à gravação** (resumo sha-256 guardado no banco ao iniciar, coluna nova `plt_chat_gravacoes.sessao_resumo`, porta `plt_fn_chat_gravacao_sessao`, só a chave de serviço, uma vez só); concluir, falhar e cada parte só valem com a **mesma** sessão; o id do navegador é **ignorado** (o n8n acha o arquivo pela sessão); "falhar" só chama o n8n se a gravação ainda estava viva. | ✅ 5 testes novos em `funcaoGravacao.test.ts` (sessão alheia 403, id sozinho 400, falhar repetido sem n8n, iniciar liga o resumo) + bateria |
| AUD-02 🔴 | `20261201110000…:663` (`plt_fn_chat_orfaos`) + `chat-limpar-orfaos/index.ts` | A **limpeza da madrugada apagava a foto de todo grupo** no dia seguinte (a foto mora no mesmo armário e não é anexo de mensagem); e a função aceitava GET/POST sem login e devolvia a mensagem técnica. | PGlite: objeto `2/grupo/…webp` com 2 dias aparece em `plt_fn_chat_orfaos(500)` (auditoria do banco, prova reproduzida no bloco novo). | A foto **atual** nunca é órfã (`not exists … foto_caminho = o.name`); a trocada continua sendo limpa. Função: só POST, erro só no registro. | ✅ bateria: "a limpeza deixa a foto atual e leva só a trocada" |
| AUD-03 🔴 | `src/chat/ProvedorChat.tsx:87-103` + gatilho `fn_chat_transmitir_mensagem` | Conversa **arquivada e silenciada**: a cada mensagem a lista inteira era relida (`resetQueries`) e o **som e o aviso do navegador tocavam apesar do silêncio** (a conversa não estava no cache → "silenciada = falso"). O mesmo para toda conversa fora das 15 carregadas. | Leitura do código: `acharConversa` → `undefined` → `relerLista()`; `silenciada: conversa ? … : false`. | O sinal pessoal leva a situação **de cada pessoa** (`arquivada`, `silenciada`); a arquivada e silenciada não relê nada nem toca; fora das páginas, lê **só aquela conversa** (`buscarConversa`) e põe no topo. | ✅ bateria: o sinal carimba as duas marcas |

## 2. Importantes

| # | Onde | O que está errado | Prova | Correção | Situação |
|---|---|---|---|---|---|
| AUD-04 🟠 | `fn_chat_consulta_busca` (`20261201100500`) | **Busca geral levava 2,6 s** com volume ×100 quando a palavra tinha hífen ("guarda-roupa") ou aspas: virava "frase" e o banco recalculava o texto de cada mensagem achada. | Bancada: mediana 2.596 ms → EXPLAIN: Bitmap Heap Scan 36.000 linhas, 1.627 ms no recheck. | Frase vira "todas as palavras" (`&`), por prefixo; função `stable`. | ✅ 2.596 → 204 ms no pior caso (a palavra em TODAS as 36 mil mensagens); palavra rara 1,7 ms; dentro da conversa 17 ms. O pior caso segue acima de 50 ms → dívida (§6) |
| AUD-05 🟠 | `plt_fn_chat_chamada_iniciar` (`20261201140000:430`) | Chamada **furava "grupo arquivado" e "só administradores enviam"** (só a particular conferia a regra de escrever), e a chamada grava mensagem na conversa. | PGlite: membro comum inicia chamada no grupo arquivado → mensagem `chamada` gravada. | Começar chamada em grupo segue a regra de escrever; **entrar** na chamada que um administrador começou continua livre. | ✅ bateria (3 verificações) — decisão provisória D-486 |
| AUD-06 🟠 | grant de setembro (`20260927180000:388`) | **"Apagar" não apagava para a API:** quem participa lia direto da tabela o texto de mensagem apagada, o `dados` (caminho dos arquivos) e o id do aparelho de quem enviou. | PGlite: `select texto from plt_chat_mensagens where id = <apagada>` como a Bia → "segredo da montagem". | Atualização nova `20261201170000_plt_chat2_auditoria.sql`: sai a leitura direta de mensagens e conversas (o site não lê essas tabelas: `.from('plt_chat_` dá zero na main e na branch). | ✅ bateria — **é mudança de permissão: o dono confirma** (D-487) |
| AUD-07 🟠 | `20261201100500` (validadores "recusa") e `…101000`/`…110000`/`…131000` (portas) | **Reaplicar sozinha** uma atualização do meio (o aplicador com `--so`) depois das 11 desliga anexo/áudio/figurinha/enquete/chamada e encolhe a lista. | PGlite: reaplicar só a `100500` → "Este tipo de mensagem ainda não está ligado…". | Regra escrita no handoff: as 11 sobem **uma vez, na ordem**; nunca reaplicar uma do meio (se precisar, reaplicar da que falhou até a última). | ⏸️ justificado: mudar a forma das 11 para "recusa só se não existe" mexe em todas as frentes sem ganho para a subida, que é única |
| AUD-08 🟠 | `src/chat/rede.ts:22` + ~15 telas | **Erro técnico cru na tela** (inglês, nome de função/tabela: "Could not find the function public.plt_fn_chat_…", "JWT expired", "new row violates row-level security policy"). Chamadas e gravação nem passavam pelo filtro. | Leitura: `mensagemDeErro` só traduzia "Failed to fetch". | Filtro novo: só passa a frase em português das portas; o resto vira "Não deu certo agora. Tente de novo em instantes."; chamadas, gravação, figurinhas e avisos passam por ele; a recusa do próprio navegador ao ligar os avisos diz o que fazer. | ✅ `rede.test.ts` (8 casos) |
| AUD-09 🟠 | `chat-push/nucleo.ts:217` | Push **sem teto de envios simultâneos** (Avisos gerais × até 10 aparelhos por pessoa); o registro de erro imprimia a mensagem do Deno (com o endereço do aparelho). | Leitura do código. | Lotes de 20; o registro leva só o nome do erro. | ✅ teste: 45 aparelhos, pico ≤ 20, todos entregues |
| AUD-10 🟠 | `chat-chamada/livekit.ts:57-77` | Quem é **tirado do grupo ou desativado continua na chamada em curso** (a credencial vale 10 min e o LiveKit a renova); credencial ainda válida recria a sala depois de encerrada (sem registro). | Busca: nenhuma chamada à API de salas do LiveKit no código. | Tirar a pessoa da sala viva e encerrar a sala ao fechar no banco, pela API de salas do LiveKit. | ⏸️ precisa da API de administração de salas do LiveKit (conta, chave) e de teste com o servidor de verdade — não dá para provar esta noite sem rede/conta; risco baixo (a pessoa já estava na chamada). Fica para a validação com o dono |
| AUD-11 🟠 | `ProvedorChat.tsx:145`, `acoesDaConversa.tsx:37`, `ListaDeMembros.tsx:64` | **Releituras inteiras depois de evento/gesto:** o sinal "entrou" relia a lista; desarquivar relia **duas** vezes (o gesto e o eco); mudar papel/remover membro = 2 leituras em cascata. | Leitura do código. | "entrou" e desarquivar leem **só a conversa** (ou a tiram do cache "Arquivadas", sem leitura); papel e remoção mudam a lista **no lugar**. | ✅ |
| AUD-12 🟠 | presença, "digitando", gatilho das mensagens | **Realtime ≈ 2,7 milhões de mensagens/mês** para 30 pessoas × 200 mensagens/dia (o plano gratuito tem 2 milhões). | Conta no §5. | Presença: sai só 5 min depois da aba escondida (era 30 s); "digitando": 1 aviso a cada 5 s (era 3) e o freio vale para qualquer aviso; a conta de tablet não recebe o sinal de mensagem. | ✅ → ≈ 1,6 mi/mês (§5). A mensagem que chega duas vezes a quem está com a conversa aberta (canal da conversa + pessoal) ficou: ⏸️ mexer nisso muda o contrato do websocket das 6 frentes |
| AUD-13 🟠 | `PainelConversa.tsx:167-181` | Conversa aberta marcava como lida **a cada mensagem recebida** (espera de 400 ms) = 1 POST + 2 sinais por mensagem por leitor. | Leitura do código. | Espera de 2 s; ao esconder a aba ou trocar de conversa, envia na hora. | ✅ |
| AUD-14 🟠 | cabeçalho da conversa | **No celular (375) e no balão o nome corta para "Mo…"** (ligar + vídeo + busca + menu). | Prints `a02` (375) e `a09` (balão). | A lupa vai para o menu "⋮" no celular e no balão; continua no cabeçalho do computador. | ✅ print depois |
| AUD-15 🟠 | `BalaoChat.tsx:56` | **Esc fechava o balão inteiro** junto com o menu/resposta/busca que a pessoa queria fechar. | Leitura do código. | O balão ignora o Esc já tratado. | ✅ teste |
| AUD-16 🟠 | `TelaChamada.tsx`, `JanelaRecebendo.tsx`, `Visualizador.tsx`, `TelaDeEnvio.tsx` | **Foco:** a tela da chamada e a janela "chamada chegando" não punham o foco em nada; visualizador e envio não devolviam o foco. | Leitura do código. | Foco no botão principal ao abrir; devolvido ao fechar. | ✅ |
| AUD-17 🟠 | `PainelConversa.tsx:660` | **Leitor de tela lia a página inteira** ao abrir a conversa e a cada "ver anteriores" (`aria-live` na lista toda); não havia anúncio próprio de mensagem nova. | Leitura do código. | Lista vira `role="log"` sem live; região própria anuncia "Nova mensagem de Fulano: …" só para mensagem nova de outra pessoa. | ✅ |
| AUD-18 🟠 | `src/estilos/global.css` | **Nenhuma animação respeitava "reduzir movimento"** (pulsar da chamada, gravação, rolagem suave). | `grep prefers-reduced-motion src/estilos` → 0. | Regra global + rolagem sem animação quando pedido. | ✅ |
| AUD-19 🟠 | 8 alvos (✕ do anexo 24 px, chips de reação 28 px, velocidade do áudio, filtros, limpar busca…) | **Alvos de toque menores que 44 px** no celular/tablet. | Classes `size-6`, `min-h-7`, `min-h-8`, `size-9`. | `toque-seguro`/`min-h-toque-md`. | ✅ |
| AUD-20 🟠 | `chamadas/sala.ts:77` | **Microfone ocupado por outro programa aparecia como "bloqueado"** (instrução errada: "toque no cadeado"). | Leitura: tudo que não é "NotFound" virava `negado`. | Caso "ocupado" com o que fazer. | ✅ `sala.test.ts` |
| AUD-21 🟠 | `Compositor.tsx:134` | No **celular/tablet não dava para quebrar linha** (Enter sempre envia e o teclado de tela não tem Shift). | Leitura. | No aparelho de toque Enter quebra a linha e envia-se pelo botão (como o WhatsApp do celular); no computador continua Enter envia. | ✅ D-488 provisória |
| AUD-22 🟠 | `midia/limites.ts:27` + `fn_chat_arquivo_bloqueado` | **Arquivo perigoso passava:** "script.bat." (ponto no fim — o Windows tira ao baixar), `.hta .wsf .vbe .jse .msc .reg .cpl .pif .scf` fora da lista, atalho `.lnk` renomeado; Enter durante a conferência enviava antes do resultado. | `fn_chat_arquivo_bloqueado('script.bat.', null)` → falso. | Ponto/espaço do fim tirados nos dois lados; lista completa; atalho pelo conteúdo; envio travado enquanto confere. | ✅ bateria + `midia.test.ts`. Conferir o **conteúdo** no servidor: ⏸️ precisa de função no envio (fora desta noite) |
| AUD-23 🟠 | tamanho do banco | **No cenário pesado o banco estoura em ~5 meses**: 30 pessoas × 200 mensagens/dia = 6.000/dia × 420 B (tabela 175 B + busca 128 B + índice da conversa 83 B + resto) ≈ 2,5 MB/dia ≈ 650 MB/ano + reações/arquivos. O banco já está em 232 MB de 500. | Bancada ×100 (tabela §4). | Nenhuma correção de código resolve: é decisão de retenção ou de plano (pergunta para o dono no handoff). No cenário realista (40 mensagens/pessoa/dia) são ~150 MB/ano. | ⏸️ decisão do dono (P19: "mensagens para sempre") |

## 3. Detalhes

| # | Onde | O que | Correção | Situação |
|---|---|---|---|---|
| AUD-24 🟡 | `20261201140000`, `…160000` | Sem `lock_timeout` (as outras nove têm). | `set local lock_timeout = '5s'`. | ✅ |
| AUD-25 🟡 | `20261201100500:54` | Comentário dizia que `not valid` + `validate` "não segura trava" — na mesma transação segura. | Comentário corrigido (por isso a ligação é fora do expediente). | ✅ |
| AUD-26 🟡 | 7 índices em `plt_chat_mensagens` | Criados sem `concurrently` (bloqueiam a escrita durante a criação). | Hoje a tabela é pequena; subir fora do expediente. | ⏸️ dívida registrada (§6) |
| AUD-27 🟡 | `fn_chat_validar_dados`, `fn_chat_consulta_busca` | `immutable` mas leem tabela/configuração. | `stable`. | ✅ |
| AUD-28 🟡 | `dados` da chamada, figurinha e gravação | Guarda cópia de `video/situacao/duracao_s` (já em `plt_chat_chamadas`) e `sha256/animada`. | Mantido: a prévia da lista e o aviso do celular leem só a mensagem (sem junção por linha); o gatilho mantém igual. | ⏸️ justificado (custo de leitura menor) |
| AUD-29 🟡 | `plt_chat_figurinhas.tamanho/largura/altura`, `…atualizado_por` | Colunas gravadas e nunca devolvidas. | Mantidas como registro (quem mudou a configuração; a medida da figurinha serve à limpeza futura). | ⏸️ justificado |
| AUD-30 🟡 | `plt_chat_votos_opcao_idx`, `plt_chat_conversas_abertas_idx` | Provavelmente redundante / sem uso (não provado com plano). | — | ⏸️ não provado; volume mínimo |
| AUD-31 🟡 | gatilho `plt_chat_mensagens_push` | Chamava a função em toda mensagem (o filtro estava dentro). | `when (…)` no próprio gatilho. | ✅ |
| AUD-32 🟡 | reagir, votar, favoritar, ciente | Funcionam em grupo arquivado. | — | ⏸️ decisão do dono (o "ninguém escreve mais" inclui reação?) |
| AUD-33 🟡 | `fn_chat_figurinha_visivel` | Não olha `saiu_em`. | — | ⏸️ efeito mínimo (só a figurinha já vista) |
| AUD-34 🟡 | balde `plt-figurinhas` | Aceita qualquer conteúdo com nome de sha (o sha não é conferido no servidor). | — | ⏸️ precisa de função no envio |
| AUD-35 🟡 | `plt_fn_chat_enviar_v2` | Selo "Encaminhada" forjável pela porta de envio. | Sempre falso por ali (só a porta de encaminhar marca). | ✅ |
| AUD-36 🟡 | tópico dos efêmeros | Quem participa forja qualquer evento/remetente (limitação do websocket). | A tela só aceita `digitando`/`gravando_audio`/`parou`. | ⏸️ limitação da plataforma; risco baixo |
| AUD-37 🟡 | `livekit.ts:128` | Assinatura em base64 malformado → erro 500. | Vira recusa. | ✅ |
| AUD-38 🟡 | `livekit.ts:134` | Aviso do LiveKit sem `exp` nunca vence; sem registro contra repetição. | — | ⏸️ exige o aviso assinado (só trafega cifrado) |
| AUD-39 🟡 | fluxos n8n da gravação | Guardam a execução com erro (e-mail de destino e nomes) no n8n da empresa. | — | ⏸️ justificado: o n8n é da empresa e o registro do erro ajuda a consertar; o dono decide |
| AUD-40 🟡 | plano B da gravação | Parte sem teto de tamanho. | Teto de 8 MB (a tela manda 4 MB). | ✅ |
| AUD-41 🟡 | `plt_fn_chat_push_assinar` | Quem conhece o endereço do aparelho tomava a assinatura. | Só o mesmo navegador (mesmas chaves) troca de dono. | ✅ bateria |
| AUD-42 🟡 | `TelaChamada.tsx:371`, `ListaConversas.tsx:448` | Contraste: faixa "Rede fraca" (3,6:1) e contador cinza (2,5:1). | Tokens de atenção / cinza escuro. | ✅ |
| AUD-43 🟡 | `EspacoArquivos.tsx` | Nome cru do armário ("plt-figurinhas"). | Nomes em português + "Outros arquivos". | ✅ |
| AUD-44 🟡 | `midia/armario.ts:87` | "O armário recusou…" (jargão). | Frase de gente. | ✅ |
| AUD-45 🟡 | `midia/reprodutor.ts:73` | Áudio em formato que o aparelho não toca dizia "confira a internet". | "Este aparelho não toca este formato… baixe". | ✅ |
| AUD-46 🟡 | listas de quem leu/votou/membros/figurinhas | Erro sem "Tentar de novo". | — | ⏸️ fechar e abrir resolve; barato mas espalhado em 8 telas — próxima sessão do chat |
| AUD-47 🟡 | `TelaChamada.tsx:742` | Interruptores sem `aria-pressed=false`. | Sempre informado. | ✅ |
| AUD-48 🟡 | `public/sw-avisos.js:70` | O service worker abriria qualquer endereço vindo do aviso. | Só a mesma origem. | ✅ |
| AUD-49 🟡 | `ModalMidiaDaConversa.tsx:164` | Links sem o filtro de endereço; pontuação grudada no fim. | `enderecoSeguro` + limpar o fim. | ✅ |
| AUD-50 🟡 | `ConfigChat.tsx:11` | "Como é hoje: …" (vai envelhecer). | "Padrão: …". | ✅ |
| AUD-51 🟡 | região de avisos (toast) | Leitor de tela anunciava "Notifications (F8)" em inglês. | "Avisos (F8)". | ✅ |
| AUD-52 🟡 | `midia/envios.ts:184`, `CorpoAnexo.tsx:91`, `links.ts` | Foto e miniatura sobem em série; link assinado da própria mídia logo depois de enviar; dois agrupadores de link. | — | ⏸️ 1 ida a mais só para quem envia; mexer no armário de envio de 3 frentes sem ganho de tela |
| AUD-53 🟡 | `presenca.ts:47` | Presença fora do registro de canais (voltar à aba durante a saída não reassinava). | Espera a saída terminar antes de entrar de novo. | ✅ |
| AUD-54 🟡 | `consultas.ts:210` | Painel "Dados do grupo" aberto fica desatualizado se outra pessoa muda o nome/foto. | — | ⏸️ fechar e abrir mostra o novo; o cabeçalho e a lista já mudam na hora |
| AUD-55 🟡 | `midia/reprodutor.ts` | Áudio continuava tocando depois de sair da conta. | Fecha junto com o chat. | ✅ |
| AUD-56 🟡 | `PainelConversa.tsx:221`, `ListaConversas.tsx:369` | Temporizadores sem limpeza ao desmontar (inofensivos). | O do painel limpo. | ✅/⏸️ (o do "segurar" da lista é de 0,5 s) |
| AUD-57 🟡 | botão "↓ N novas" | Cobre o "⋮"/"Ligar de volta" da mensagem que estiver no canto (print `a09`). | — | ⏸️ igual ao WhatsApp; rolar um pouco libera; tirar espaço da conversa para ele seria pior no celular |
| AUD-58 🟡 | `grupos/desenhos.tsx` | Aviso da gravação com dois ícones (ⓘ + ⏺). | Um ícone só. | ✅ |
| AUD-59 🟡 | botão de ligar | No grupo onde a pessoa não pode começar chamada, o botão aparecia (o banco recusa). | Botão escondido quando não pode escrever. | ✅ |
| AUD-60 💡 | — | **Aviso de reação para o autor** (WhatsApp avisa "Fulano reagiu 👍 à sua mensagem"): não existe. | Recurso novo — sugestão. | 💡 |

## 4. Números (volume ×100 no PGlite — `supabase/testes/bancada-chat-auditoria.mjs`)

As 10 portas mais chamadas (mediana / p90 de 31 chamadas; a pessoa em 122 conversas, 36 mil mensagens, 5 mil reações):

| Porta | Antes | Depois |
|---|---|---|
| abertura do app | 32,1 / 40,2 ms | 30,6 / 36,5 ms |
| lista de conversas | 25,7 / 32,3 ms | 27,9 / 37,0 ms |
| lista "Não lidas" | 29,4 / 31,3 ms | 28,9 / 34,7 ms |
| mensagens, 1ª página | 5,3 / 11,3 ms | 6,1 / 12,6 ms |
| mensagens, página seguinte | 4,5 / 5,7 ms | 4,9 / 6,0 ms |
| enviar texto | 3,7 / 9,6 ms | 5,6 / 11,3 ms |
| marcar lida | 1,3 / 2,0 ms | 1,4 / 2,4 ms |
| reagir | 2,2 / 3,3 ms | 2,1 / 3,1 ms |
| **busca geral (palavra com hífen, em todas as mensagens)** | **2.596 / 3.129 ms** | **204 / 760 ms** |
| busca geral, palavra rara | 2,3 ms | 1,7 ms |
| busca dentro da conversa | 43 ms | 17 ms |
| mídia da conversa | 1,9 ms | 1,0 ms |
| favoritas | 4,8 ms | 5,1 ms |
| figurinhas ao abrir o seletor | 1,5 ms | 1,5 ms |

Peso por mensagem: 420 B com os índices (tabela 175 B, índice da busca 128 B, índice da conversa 83 B, chave 23 B, autor 7 B). Reação 132 B · favorita 228 B · arquivo 264 B.

## 5. Contas

**Tamanho do banco em 1 ano (30 pessoas usando todo dia, 300 dias):**

| Cenário | Mensagens/ano | Mensagens | Reações (10%) | Arquivos (5%) | Chamadas + gravações + push | Total/ano |
|---|---|---|---|---|---|---|
| Realista (40 mensagens/pessoa/dia) | 360 mil | 151 MB | 5 MB | 5 MB | ~3 MB | **~165 MB** |
| Pesado (200 mensagens/pessoa/dia) | 1,8 milhão | 756 MB | 24 MB | 24 MB | ~3 MB | **~800 MB** |

O banco já está em 232 MB de 500 MB: o realista cabe por ~1,5 ano; o pesado estoura em ~4–5 meses → decisão do dono (§2 AUD-23). A mídia fica no armário (1 GB), fora desta conta.

**Mensagens do Realtime por mês** (30 pessoas, 6.000 mensagens/dia, 70% particular / 30% grupo de 8, metade com a conversa aberta, 22 dias úteis):

| Fatia | Antes | Depois |
|---|---|---|
| a mensagem (pessoal + conversa aberta) | 0,82 mi | 0,82 mi |
| "digitando" | 0,74 mi | ~0,44 mi (1 a cada 5 s) |
| presença | 0,78 mi | ~0,16 mi (sai só depois de 5 min escondida) |
| "lida" | 0,36 mi | ~0,18 mi (espera de 2 s junta as lidas) |
| reações | 0,04 mi | 0,04 mi |
| **total** | **≈ 2,7 mi** | **≈ 1,6 mi** (cabe nos 2 mi com folga de ~20%) |

**Canais por pessoa:** fixos 2 (pessoal + presença); com uma conversa aberta 4; pior caso ao trocar rápido entre 3 conversas, 8 por 1,5 s (a saída do anterior espera 1,5 s); nada vaza (todo canal sai por `removeChannel`; os ouvintes saem do registro).

**Requisições do roteiro real:**

| Passo | Requisições | Lei |
|---|---|---|
| abrir o app | 1 (`plt_fn_abertura` traz a 1ª página do chat) + websocket | ✅ |
| abrir o chat (balão) | 0 (lista do cache) + 0–1 links das fotos de grupo | ✅ |
| abrir uma conversa | 1 de dados (+1 de links só com mídia na página; +1 POST de lida se houver não lida) | ✅ |
| voltar a uma conversa | 1 (o cache sai ao fechar; links reaproveitados por 1 h) | ✅ |
| mandar texto | 1 | ✅ |
| mandar foto | 2 envios (foto + miniatura, em série) + 1 envio da mensagem + 1 link assinado da própria foto | ⚠️ AUD-52 |
| mandar áudio | 1 envio + 1 mensagem + 1 link | ⚠️ AUD-52 |
| mandar figurinha | 1 (+1 no toque da aba de figurinhas, guardado 5 min; o JSON dos emojis uma vez por aba) | ✅ |
| reagir | 1 | ✅ |
| dados do grupo | 1 (já traz os primeiros membros) | ✅ |
| ligar / desligar | 1 / 1 (a mídia vai direto ao LiveKit) | ✅ |

**Pacote (comprimido):** main 233,2 KB → junção 237,1 KB → **auditoria: ver o reporte** (medido no build final). Pedaços: conversa 30,3 kB · emoji 11,7 kB (+ dados 75,8 kB só no 1º toque) · figurinhas 7,8 + 4,6 + 5,9 kB · gravador 2,2 + 4,5 kB · visualizador 3,0 kB · dados do grupo 7,2 kB · chamada 154 kB (só ao ligar/tocar) · gravação 4,8 kB.

## 6. Dívidas que ficam (registradas)

- **Busca geral, palavra que está em quase todas as mensagens:** ~200 ms com ×100 (Lei: tela ≤ 50 ms, nenhuma > 300 ms). O normal (palavra que aparece em poucas) é 2 ms. Saída quando apertar: limitar a busca geral aos últimos N meses ou uma coluna de busca já calculada (custa ~100 B por mensagem).
- **Índices de `plt_chat_mensagens` sem `concurrently`:** subir fora do expediente; quando a tabela passar de ~1 milhão de linhas, índice novo vai numa atualização própria com `concurrently`.
- **A mensagem chega 2× a quem está com a conversa aberta** (canal da conversa + pessoal): ~0,3 mi/mês do Realtime. Juntar num canal só muda o contrato das 6 frentes.
