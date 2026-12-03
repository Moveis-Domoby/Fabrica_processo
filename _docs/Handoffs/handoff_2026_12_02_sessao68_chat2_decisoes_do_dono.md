---
titulo: Handoff — 2026-12-02 · SESSAO-68 Chat 2.0 · as decisões do dono e o portão de qualidade
tipo: handoff
data: 2026-12-02
atualizado: 2026-12-03
tags: [handoff, sessao, sessao-68, chat, area/chat]
---

# 📋 Handoff — 02/12/2026 · Chat 2.0 · as decisões do dono e o portão de qualidade

Demanda: [[SESSAO-68 - Chat 2.0 - Decisoes do Dono e Portao de Qualidade]] · diário: [[SESSAO-68]] · portão: [[SESSAO-68 - Portao de qualidade]]. Branch `sessao-68-chat-decisoes-do-dono` (contém a auditoria 67 e a junção 66 — **é ela que sobe**). **Nada publicado.** O "Como testar" do chat inteiro continua no consolidado [[handoff_2026_12_01_sessao66_chat2_juncao_notificacoes]] (§2) — com as mudanças desta sessão (§3 aqui).

## 1. O que o dono pediu

As respostas da noite (02/12, 04:03–04:04), como **decisões do dono**: apagar é apagar de verdade; quem criou o grupo é administrador para sempre; funcionários criam grupos; arquivar é pessoal e fica; figurinhas só dentro da plataforma, limpeza aos sábados; 10 mensagens e 7 conversas com o teto no banco; online seguindo o "ausente" da plataforma; tablet só no grupo, chamada em espera, chamadas do grupo (todos/admins/desligadas); código por e-mail para gravar para fora, com limite por pessoa; tudo que depende de conta externa escondido atrás de chaves. E: *"Só depois de rodar path gate… com TUDO validado sobe."*

## 2. O que foi feito

**🟢 PORTÃO VERDE — pronto para publicar** (rodada 2). As oito frentes prontas e testadas; o roteiro do navegador inteiro em 375/768/1280 com o console limpo, o teclado de ponta a ponta, e de novo lint, montagem, testes 2× e bateria 2× — prova em [[SESSAO-68 - Portao de qualidade]].

- **Apagar** some de verdade: texto, foto, arquivo, áudio, reações, favoritas, fixação, votos, ciências, histórico de edições. Fica "🚫 Mensagem apagada"; a citação também. O autor apaga também arquivo, áudio, figurinha e enquete.
- **Grupos:** "Criador" na lista; ninguém rebaixa nem tira quem criou; qualquer admin promove/rebaixa os outros; "Quem pode criar grupos" vem em **Todos**; sai o "arquivar o grupo para todos".
- **Arquivar** (pessoal): a conversa fica na pasta com mensagem nova, sem som, aviso, push nem contador; a pasta (agora no topo da lista) mostra quantas têm não lida.
- **Figurinhas:** armário privado, links assinados em lote; a limpeza das sem dono aos sábados de madrugada.
- **Páginas:** 10 mensagens, 7 conversas (+ fixadas), o teto no banco.
- **Online / ausente** (verde / âmbar) pelo mesmo tempo de "ausente" da plataforma (15 min sem mexer); sai quando fecha.
- **Chamadas:** tablet só toca em chamada do grupo dele; **chamada em espera** (atender outra põe a atual em espera, dá para alternar e encerrar qualquer uma; quem fica vê "Fulano colocou a chamada em espera"); "Chamadas" nos dados do grupo: Todos · Só administradores · Desligadas.
- **Gravar para e-mail de fora:** código de 6 números no próprio e-mail (vale 10 min, 5 tentativas, só naquela chamada); 2 pedidos a cada 30 s, a espera cresce 30 s a cada 2 erros/vencidos e volta a 30 s à meia-noite ou ao confirmar.
- **Configurações → Chat:** chaves **Chamadas**, **Gravação**, **Avisos com o sistema fechado** — desligadas; ligar só depois que o servidor confere a conta.
- **De quebra (portão):** a busca geral ficou 6× mais rápida; o pacote inicial ficou menor (237,4 KB); contraste e nomes de acessibilidade do chat acertados; no computador, abrir a conversa já põe o cursor no campo; o painel dos dados do grupo fecha com Esc; a prévia da foto não some antes da hora.

## 3. Como testar, passo a passo (depois de ligar — §6)

Com mais uma pessoa (B). Antes: Configurações → Chat → ligue **Chamadas** (e **Gravação**) — só liga quando as contas existirem (§9).
1. **Apagar:** mande uma foto, apague → "Mensagem apagada" para os dois; B responde a ela antes → a citação vira "Mensagem apagada".
2. **Criador:** B (funcionária) cria um grupo, promove você; você tenta "Deixar de ser administrador" nela → a opção não aparece.
3. **Arquivar:** B arquiva o grupo; você manda 2 mensagens → em B nada toca, a conversa continua em "Arquivadas" com o número 1.
4. **Páginas:** numa conversa longa, só 10 mensagens aparecem; rolar ao topo traz mais 10.
5. **Online:** B parada 15 min → bolinha âmbar "ausente"; mexeu → verde.
6. **Chamadas do grupo:** "Só administradores iniciam" → B não vê ligar, mas entra na que você começar; "Desligadas" → nenhum botão.
7. **Espera:** você em chamada com B; C liga → "Atender põe a chamada em que você está em espera" → B vê "…colocou a chamada em espera"; "Voltar" alterna.
8. **Gravar para fora:** na chamada, Gravar → um e-mail de fora → "Mandar código" → chega no e-mail → digite → "E-mail confirmado" → Começar a gravar.
9. **Tablet:** a conta do tablet de um setor dentro de um grupo toca na chamada do grupo; na particular com o tablet não há botão de ligar.

Prints da vitrine (dados de mentira): `telas/domoby/sessao-68-chat-decisoes-do-dono/01…22` e `r2-*` (rodada 2, nas três larguras).

## 4. Critérios de aceite

- ✅ Frentes A–H no banco (13ª e 14ª atualizações, bateria 2× verde) e nas telas (1.230 testes 2× verdes).
- ✅ Decisões do dono registradas (D-491 a D-503; as provisórias revisadas marcadas) + provisórias novas D-504 a D-506.
- ✅ Portão inteiro verde: os nove itens com prova (rodada 2: navegador nas três larguras com console limpo, teclado de ponta a ponta).
- ✅ Ordem de ligar, conferências e autorizações de dados (§6).

## 5. Decisões

Do dono: [[D-491 - Apagar mensagem apaga de verdade|D-491]] · [[D-492 - Quem criou o grupo e administrador para sempre|D-492]] · [[D-493 - Funcionarios tambem criam grupos|D-493]] · [[D-494 - Arquivar e so pessoal e a conversa fica arquivada|D-494]] · [[D-495 - Figurinhas so dentro da plataforma|D-495]] · [[D-496 - Limpeza das figurinhas sem dono aos sabados|D-496]] · [[D-497 - Paginas do chat 10 mensagens e 7 conversas no banco|D-497]] · [[D-498 - Online segue o temporizador de ausente da plataforma|D-498]] · [[D-499 - O tablet so toca em chamada de grupo|D-499]] · [[D-500 - Chamada em espera|D-500]] · [[D-501 - Chamadas no grupo todos so administradores ou desligadas|D-501]] · [[D-502 - Gravar para e-mail de fora pede codigo de confirmacao|D-502]] · [[D-503 - O que depende de conta externa fica escondido ate ligar|D-503]]; [[D-487 - A leitura direta das mensagens e conversas sai da API|D-487]] confirmada. Provisórias: [[D-504 - O criador que sai do grupo|D-504]] · [[D-505 - Conversa arquivada nao avisa nem com mencao|D-505]] · [[D-506 - O codigo da gravacao dura 10 minutos e aceita 5 tentativas|D-506]] + as listadas no reporte (pasta "Arquivadas" no topo; atender uma nova enquanto a sua ainda chama cancela a sua; encerrar a ativa não traz a em espera sozinha; uma aba por navegador anuncia a presença).

## 6. O que está no ar e o que não está — a ORDEM DE LIGAR

✅ **No ar desde 03/12/2026** (fim desta seção). **Banco, funções e site juntos, fora do expediente.** Aplicador sempre com `--so <arquivo>`, um por vez, nesta ordem. Conferências são **só leitura**.

**A. Banco — as 14 atualizações**

1–11 · as do consolidado (§3 B) com as conferências de lá, **com uma troca:** a **8ª** (`20261201139000_plt_chat2_grupos_dados_existentes`) **virou só conferência de leitura** (o dono: não há grupos) — ela só conta e avisa. Antes/depois (só leitura): `select count(*) from plt_chat_conversas c where c.tipo='canal' and not exists (select 1 from plt_chat_participantes p join plt_usuarios u on u.id=p.usuario_id and u.ativo where p.conversa_id=c.id and p.saiu_em is null and p.papel='administrador')` → esperado **0**. **Se der mais que 0: não aplique nada para eles, anote e avise o dono.**

12 · `20261201170000_plt_chat2_auditoria` (só permissão — **confirmada pelo dono**, [[D-487 - A leitura direta das mensagens e conversas sai da API|D-487]]). Antes `select has_table_privilege('authenticated','public.plt_chat_mensagens','select')` → true; depois → false.

13 · `20261202100000_plt_chat2_decisoes_do_dono` (estrutura). Não grava dado de usuário. Mexe em configuração criada pelas de cima no mesmo pacote: o armário `plt-figurinhas` passa a **privado** e o relógio da limpeza passa a **sábado**. Antes: `select to_regclass('public.plt_chat_gravacao_codigos')` → nulo. Depois: `select chamadas_ligadas, gravacao_ligada, criar_grupos from plt_chat_config` → **false, false, todos** · `select public from storage.buckets where id='plt-figurinhas'` → **false** · `select schedule from cron.job where jobname='plt-chat-figurinhas-limpar'` → **`40 4 * * 6`** · `select to_regprocedure('public.plt_fn_chat_arquivar_conversa(bigint)')` → **nulo** · `select count(*) from pg_proc where proname in ('plt_fn_chat_apagar_v2','plt_fn_chat_gravacao_codigo_pedir','plt_fn_chat_recurso_ligar')` → **3**.

14 · `20261202109000_plt_chat2_apagadas_sem_conteudo` — **AJUSTE DE DADOS ✅ AUTORIZADO PELO DONO** (02/12 04:03: *"apagar uma mensagem de fato delete ela da existência"* + o pedido: "as mensagens que já estão apagadas em produção têm o conteúdo e o histórico apagados também. Autorizado pelo dono"). Antes (anote os 3): `select count(*) from plt_chat_mensagens where apagada_em is not null and (texto <> '' or dados is not null)` · `select count(*) from plt_chat_versoes v join plt_chat_mensagens m on m.id=v.mensagem_id where m.apagada_em is not null` · `select count(*) from plt_chat_mensagens where apagada_em is not null`. Depois: os dois primeiros = **0**; o terceiro = **o mesmo de antes**.

**B. Funções do servidor** (depois do banco): as cinco do consolidado (`chat-limpar-orfaos`, `chat-figurinhas-limpar`, `chat-chamada`, `chat-gravacao`, `chat-push`) **na versão desta branch** — mudaram `chat-chamada` (conferir a conta), `chat-gravacao` (código + conferir) e `chat-push` (conferir). Sem os segredos, cada uma responde com a frase humana e **as chaves ficam desligadas** (é o esperado).

**C. Dados autorizados — só estes dois:** (a) a 14ª acima; (b) a **linha de configuração da limpeza das figurinhas** em `plt_webhooks` (nome, endereço da função `chat-figurinhas-limpar`, evento `figurinhas_limpar`, segredo gerado — o passo 4 do §6 do handoff da SESSAO-62) — **✅ AUTORIZADO PELO DONO** (02/12 04:04: *"Essa limpeza deve ser apenas uma vez por semana, todo sábado"* + "Ligada — autorizado pelo dono"). Depois: `select count(*) from plt_webhooks where ativo and 'figurinhas_limpar' = any(eventos)` → 1. **Nada mais de dados:** os avisos com o sistema fechado o dono liga na chave dele (não gravar `ligado` à mão).

**D. Site:** esta branch, junto com o banco. Depois: abrir o chat → sem erro no console → Configurações → Chat mostra **Chamadas, Gravação e Avisos desligadas**; nenhum botão de ligar nas conversas.

**Se algo der errado:** pare; nada depois do passo que falhou; o site antigo convive com o banco novo (as portas antigas continuam). Não desfaça o banco sozinho.

### A fila tentou ligar em 02/12/2026 ~07:35 — ⏸️ nada ligado (o dono: só depois do expediente)

- **Nada aplicado** (banco, funções, site). A main mais nova (a troca de peças 59b) foi juntada na mesa; depois dela: lint 0, montagem 0 (237,4 KB), testes 2× (163 arquivos · 1.245 verdes), bateria do banco 2× (TUDO VERDE).
- **Conferências de antes (só leitura):** a abertura é a `926de6a7…`; nenhuma tabela nova do chat nem os armários `plt-chat`/`plt-figurinhas`; leitura direta das mensagens → true; 21 mensagens, **0 apagadas** (a 14ª não vai mudar linha nenhuma).
- **Grupos sem administrador: 1, não 0** — o grupo "Teste do chat (pode ignorar) - renomeado" (28/09, 13 mensagens, o único membro já saiu). **O dono respondeu no chat da sala (02/12): seguir e deixar esse grupo quieto.** A 8ª continua só leitura.
- **A linha da limpeza das figurinhas em `plt_webhooks` não está em nenhum arquivo de atualização** — a porta da fila só aplica arquivo; falta um arquivo pequeno para ela (ou o dono grava). Sem a linha, a limpeza de sábado só não roda.
- Duas atualizações com o mesmo início `20261202100000` (a da troca de peças, no ar, e a do chat): o aplicador vai pelo nome do arquivo, não se confundem.

### ✅ Ligado pela fila em 03/12/2026, 02:21–02:35 (o dono: "pode publicar", 03/12 01:24)

- **A. Banco — ✅ ligado pela fila em 03/12/2026 02:21–02:26:** as 14, na ordem; as conferências de antes e depois bateram ([[Banco - Chat 2.0]], bloco de 03/12). A 14ª não mudou linha; o grupo de teste antigo não foi mexido.
- **B. Funções — ✅ ligadas pela fila em 03/12/2026 02:27:** as cinco. Sem segredos, as três chaves ficam desligadas.
- **C. Dados:** (a) ✅ a 14ª; (b) ⏳ **a linha da limpeza das figurinhas NÃO foi gravada** — fica com o dono.
- **D. Site — ✅ enviado pela fila em 03/12/2026**.
- Um teste do chat tinha corrida (falhou 2× com a máquina cheia): acertado só no teste; a suíte passou 2× depois.

## 7. Desempenho

Pacote inicial **237,4 KB** (antes 238,6). Abrir o app = 1 leitura (+ as três chaves, na mesma); abrir conversa = 1 (+1 de links só com mídia/figurinha). Portas ×100 todas ≤ 50 ms (busca geral 155 → 27 ms). Realtime ≈ 1,8 de 2 milhões/mês. Tabela e pedaços: [[SESSAO-68 - Portao de qualidade]]. Dívida nova: a chave "Chamadas" ligada só aparece nos outros aparelhos quando reabrem o app — [[PLT - Lei de Desempenho - Dividas e Andamento 4]].

## 8. O cofre

`node scripts/cofre/verificar.mjs --gerar` e `node scripts/cofre/verificar.mjs`: **✅ zero erro (13 avisos, todos antigos: os índices de decisões e de lições acima do teto, demandas/handoffs/diários de antes da dieta, citações de id em texto, A-52 inexistente, ligações para títulos internos e notas de história)**; camada 1 = 31,4 KB de 40 KB. Notas: decisões D-491…D-506 (+ as revisadas marcadas), lições E-387, E-388, A-295 em [[Memoria - Chat 2.0 (noite de 01-12-2026)]] e E-389, E-390, A-296 (rodada 2) em [[Memoria - Front Telas e React 2]], bloco da SESSAO-68 em [[Banco - Chat 2.0]], dívidas da lei, mapa e ordem das sessões.

## 9. Ficou pendente

- `npm audit`: uma falha alta **antiga** no `react-router` (não é desta sessão) — `npm audit fix` numa sessão própria.
- Teste com contas de verdade: serviço de chamadas, Google no n8n (o fluxo novo do código), chaves dos avisos.

### Aguardando o dono (depois de publicar)
1. **Contas e segredos** (handoff 63 §"Para ligar" 1; handoff 64 §4; consolidado §3 A): serviço de chamadas, Google da contato@ no n8n + importar os **4** fluxos (os 3 da gravação + o novo `domoby-gravacao-codigo.json`: Import from File → no nó do Webhook a mesma credencial de segredo dos outros → no nó do Gmail a conta da empresa → salvar e ativar), chaves dos avisos.
2. Ligar as três chaves em **Configurações → Chat**.
3. As provisórias D-504 a D-506 e as do reporte; o tamanho do banco no uso pesado; quem sai do grupo no meio da chamada (continuam da 67).
