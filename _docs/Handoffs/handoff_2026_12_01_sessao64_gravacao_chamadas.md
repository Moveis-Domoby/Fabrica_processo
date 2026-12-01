---
titulo: Handoff — 2026-12-01 · SESSAO-64 gravação das chamadas
tipo: handoff
data: 2026-12-01
atualizado: 2026-12-01
tags: [handoff, sessao, sessao-64, area/painel-chat-automacoes]
---

# 📋 Handoff — 01/12/2026 · SESSAO-64: gravar as chamadas para o Google Drive

Demanda: [[SESSAO-64 - Chat 2.0 - Gravacao das Chamadas]] · diário: [[SESSAO-64]] · pacote do cofre: [[SESSAO-64 - pacote do cofre]] · nasce das chamadas ([[handoff_2026_12_01_sessao63_chamadas_voz_video]]). Executada pela fila do Escritório (sem o dono na conversa; **nada publicado**).

## 1. O que o dono pediu

Gravar as chamadas, de voz e de vídeo, salvando por padrão na conta da empresa ou num e-mail que a pessoa digitar (01/12, 02:11).

## 2. O que foi feito

- **Na chamada**: botão **● Gravar**. Abre "Gravar esta chamada?" com o e-mail da empresa já preenchido; dá para trocar (o e-mail é conferido; de fora da Domoby pede "Enviar mesmo assim?"); avisa que todos serão avisados. Gravando, **todos** veem o selo vermelho "● Gravando · Fulano" (quem entra depois também) e um aviso ao começar e ao parar. Quem grava vê o tempo, o quanto já subiu e o botão **Parar**; ao parar, "Terminando de enviar…" e "Gravação enviada para … ✓". Uma gravação por vez. Sair da chamada gravando para e termina de enviar; fechar a aba antes do fim faz o navegador perguntar "sair mesmo?".
- **O arquivo** é gravado no próprio navegador (vídeo: a grade com quem fala em destaque, os nomes, a hora e o selo "Gravado na plataforma Domoby"; voz: só o som) e **sobe para o Google Drive da empresa durante a chamada**, em partes. Se a internet cair, continua de onde parou. MP4 quando o navegador consegue; WebM senão.
- **Ao fim**, uma automação do n8n põe o arquivo em "Gravações de chamadas/AAAA-MM", com o nome "data hora · conversa · voz/vídeo", compartilha com o e-mail digitado (se for outro) e manda o e-mail com o link, quem gravou, quando, a duração e quem participou.
- **Configurações → Chamadas** (só admin): o e-mail que recebe as gravações e "Permitir enviar gravação para e-mail de fora da empresa".
- Tudo fica no registro de atividade (quem gravou e para onde; nada do conteúdo).

## 3. Como testar, passo a passo

**Hoje, sem conta nenhuma (computador de desenvolvimento):**
1. Ligar o servidor de chamadas local (`livekit-server --dev --bind 127.0.0.1`), o "Drive falso" (`node vitrine-s64/servidorGoogleFalso.ts 8764 <pasta>`) e o site local (`npm run dev`).
2. Abrir `/vitrine-s64/index.html?quem=ana` e `?quem=bia` (e `?quem=caio` para o grupo). Câmera e microfone são falsos.
3. Ana liga com vídeo para a Bia; Bia atende. Ana toca **Gravar** → a janela aparece com o e-mail da empresa. Testar um e-mail errado (aparece "Confira o e-mail…") e um de fora (aparece "Este e-mail não é da Domoby. Enviar mesmo assim?"). Voltar para o da empresa e **Começar**.
4. Na aba da Bia: o selo "● Gravando · Ana Souza" e o aviso. Na da Ana: o tempo e "enviado X MB" subindo.
5. Ana toca **Parar** → "Gravação enviada para contato@… ✓". O arquivo aparece na pasta escolhida no passo 1 e abre em qualquer tocador.
6. Variações: `?formato=webm` (força WebM), `?plano=b` (partes pelo "servidor"), grupo por voz com o Caio entrando depois (ele já entra vendo o selo).

**Depois de ligado de verdade — o teste de 2 minutos do dono:**
1. Fazer uma chamada com alguém pelo chat, tocar **Gravar**, deixar o e-mail da empresa e **Começar**. Falar 1 minuto. **Parar**.
2. Conferir no Google Drive da conta da empresa: pasta "Gravações de chamadas" → mês atual → o arquivo toca com som e imagem. Conferir o e-mail com o link.
3. Repetir mandando para **outro e-mail** (de fora, confirmando): esse e-mail recebe o link e vê o arquivo em "Compartilhados comigo".

## 4. Para ligar (ordem, com as conferências) — ⛔ não nesta noite

> **Publicador:** o dono pediu para validar antes de publicar (noite de 01/12). Rodar só `conferir` e gravar `status: parado`.

Pré-requisito: as **chamadas** (a frente anterior) ligadas primeiro — esta gravação usa as tabelas delas.

1. **Credenciais no n8n** (o dono): *Google Drive OAuth2* e *Gmail OAuth2* da conta da empresa; *Header Auth* com o nome `x-plt-segredo` e um valor forte novo (o segredo — nunca em chat, nota ou print).
2. **Importar os 3 fluxos** de `_docs/Fabrica n8n/`: `domoby-gravacao-abrir-sessao.json`, `domoby-gravacao-concluir.json`, `domoby-gravacao-repassar-parte.json`. Em cada um, escolher as credenciais do passo 1 nos nós indicados (a nota amarela de cada fluxo diz quais) e **ativar** os dois primeiros (o do plano B só se for usar). Eles não guardam as execuções que deram certo.
   - Conferir depois: o endereço do webhook "abrir" é `…/webhook/plt-gravacao/abrir` (os outros: `/concluir`, `/parte`).
3. **Segredos na Supabase** (Edge Functions → Secrets): `N8N_GRAVACAO_URL` = `https://<n8n>/webhook/plt-gravacao` (sem a barra final) e `N8N_GRAVACAO_SEGREDO` = o mesmo valor do passo 1.
4. **Banco**: aplicar **só** `20261201150000_plt_chat_gravacao.sql` (`--so`). É estrutura (2 tabelas, funções, índices, permissões). **Única linha gravada:** a semente da configuração (a linha 1 com `contato@domoby.com.br`, de fora permitido) — **é linha nova numa tabela nova**, não muda nem apaga nada que existe.
   - Antes (só leitura): `select to_regclass('public.plt_chat_gravacoes')` → nulo; `select to_regclass('public.plt_chat_chamadas')` → existe (as chamadas já ligadas).
   - Depois: `select * from public.plt_chat_gravacao_config` → 1 linha; `select count(*) from public.plt_chat_gravacoes` → 0; `select has_function_privilege('authenticated','public.plt_fn_chat_gravacao_iniciar(uuid,bigint,text,boolean)','execute')` → falso.
5. **Função `chat-gravacao`** com o portão de token desligado (já está no `config.toml`). Conferir: sem token → 401 "Entre de novo na plataforma para gravar."; com os segredos faltando → 503 "A gravação das chamadas ainda não foi ligada…".
6. **Site** junto com o banco (nunca o banco antes do site). Nenhuma variável pública nova.
7. **O teste de 2 minutos** (seção 3).

**Se o Drive recusar o envio direto** (o navegador mostra a gravação caindo logo no começo e o registro da função/n8n não tem erro): ligar o **plano B** — na Supabase, segredo `GRAVACAO_ENVIO` = `n8n`; ativar o fluxo "Gravação — repassar parte (plano B)". Sem publicar nada. Para voltar: apagar o segredo. Custo: cada parte (4 MB) passa pela função e pelo n8n (≈ 70 pedidos por meia hora de vídeo).

## 5. Pendências e decisões para o dono

- **Provisórias** (no pacote do cofre): de fora da empresa permitido com confirmação; uma gravação por vez; só quem grava para; o e-mail de destino só aparece para quem gravou; o plano B pronto e desligado.
- **Não testado de verdade:** o Google Drive e o Gmail reais (sem credencial nesta noite), o n8n real (os fluxos foram conferidos por teste do código de cada nó, não importados), Safari/iPhone (pode não gravar: o botão então aparece desabilitado com a explicação).
- O arquivo WebM (só em navegador sem MP4) sai **sem a duração no cabeçalho** (limite do gravador do navegador): toca, mas a barra de tempo pode não pular. O MP4 sai com a duração certa.
- Se o navegador **travar de vez** (sem fechar a aba), o pedaço que subiu fica guardado no Google por uma semana mas o arquivo não é fechado; a próxima pessoa que gravar aquela chamada libera a vez. Fechar a aba normalmente fecha o envio com o que chegou.
- **Junção (SESSAO-66):** pôr o aviso "Fulano gravou a chamada" na linha do tempo (texto pronto: `textoDaGravacao` em `src/chat/chamadas/gravacao/regras.ts`; histórico: `lerGravacoesDaConversa`); colar este pacote. Os rótulos da trilha das **chamadas** (`chat_chamada_*`) não existem em `auditoria/rotulos.ts` — os da gravação já estão.

## 6. Verificação

- `npm run lint` limpo · `npm run build` ok (JS inicial 237,0 KB; +0,8) · testes: as 6 suítes novas (57 testes) verdes; a suíte inteira com a máquina carregada teve falhas de tempo em telas antigas que passam sozinhas (ver o reporte).
- Bateria do banco: o bloco da gravação inteiro verde em 2 rodadas; EXPLAIN ×100 ≤ 1 ms.
- Cofre: `node scripts/cofre/verificar.mjs --gerar` e depois `node scripts/cofre/verificar.mjs` → **✅ zero erro, 11 avisos, todos antigos** (handoffs e diários de antes da dieta acima do teto, ligações de história, o índice da memória com 64 KB, um id A-52 citado que não existe). Nenhum aviso é desta frente.

![[sessao64-gravando-quem-grava.png]]
![[sessao64-quadro-do-arquivo.png]]
