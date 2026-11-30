---
titulo: Handoff — 2026-11-30 · SESSAO-58 o login honesto e o alarme de queda
tipo: handoff
data: 2026-11-30
atualizado: 2026-11-30
tags: [handoff, sessao, sessao-58, area/acesso-usuarios, area/publicacao-infra]
---

# 📋 Handoff — 30/11/2026 · SESSAO-58: o login não mente quando o servidor cai, e um alarme avisa o dono

Demanda: [[SESSAO-58 - Login Honesto e Alarme de Queda]] · diário: [[SESSAO-58]] · executada pela fila do Escritório (sem o dono na conversa).

## 1. O que o dono pediu

Depois da queda de 29 e 30/11 (quase 16 h com o servidor de dados recusando tudo, a tela dizendo "senha incorreta" e ninguém sabendo): *"manda para a fila os ajustes sugeridos, pois isso não pode mais acontecer"*. Quatro frentes: o login honesto, o termômetro, o vigia com alarme e o cofre aprender.

## 2. O que foi feito

- **O login honesto.** Quando o banco ou o servidor de login não respondem, a entrada não diz mais "senha incorreta": aparece um **aviso âmbar** — *"O sistema está com instabilidade para entrar. Sua senha não foi recusada — tente de novo em alguns minutos."* — o botão vira **"Tentar de novo"** e a senha digitada fica. Vale no computador, no modo tablet (PIN do setor) e no "quem é você?" do tablet (PIN da pessoa). Nessa situação **ninguém é travado** por tentativa errada. A senha errada de verdade continua em vermelho e continua contando para a trava das 5 tentativas.
- **O termômetro.** Um endereço novo que qualquer um abre no navegador e diz se a plataforma está de pé: testa os dados, o servidor de login e o relógio do banco. Tudo bem = página com `"ok": true`; problema = aponta a parte que falhou.
- **O vigia.** Um fluxo do n8n (que roda fora da Supabase) chama o termômetro a cada 5 min: 2 falhas seguidas mandam um **e-mail de alarme** com o caminho do conserto; enquanto durar, no máximo um lembrete por hora; quando volta, avisa quanto tempo ficou fora. Está **pronto para importar** — ligar é com o dono (seção 6).
- **O cofre aprendeu:** a lição do incidente (o sintoma, a causa e o remédio), a lição do código que lia sem olhar o erro, uma linha nas Regras de Ouro e o roteiro abaixo.
- Técnico, em uma linha: a função de entrada ganhou um ajudante único que separa "não achei" de "o banco recusou" (detalhe no [[SESSAO-58|diário]]).

## 3. Como testar, passo a passo

**Antes:** o publicador liga as três coisas da seção 6 (a atualização do banco, as duas funções e o site).

1. Abrir o termômetro no navegador: `https://<endereço da Supabase da fábrica>/functions/v1/saude` → aparece `{"ok":true,"partes":{"dados":"ok","login":"ok","relogio":"ok"},…}`.
2. Na tela de entrada, digitar o usuário e uma **senha errada** → aparece em vermelho "Usuário ou senha incorretos." (print 1).
3. Entrar com a senha certa → abre o Meu painel (print 8).
4. O aviso de instabilidade **não se provoca de verdade** (não derrube nada). Ele foi visto com a resposta de queda simulada no navegador: prints 2 a 7.

![[sessao58-01-senha-errada-continua-vermelho.png]]
![[sessao58-02-instabilidade-computador.png]]
![[sessao58-03-instabilidade-768.png]]
![[sessao58-04-instabilidade-375.png]]
![[sessao58-05-tablet-375.png]]
![[sessao58-06-tablet-768.png]]
![[sessao58-07-tablet-computador.png]]
![[sessao58-08-entrou-normal.png]]

## Quando ninguém consegue entrar

O roteiro curto (a casa não tinha um lugar de roteiros de operação — mora aqui, ligado nos [[000 - PROXIMOS PASSOS|Próximos Passos]]):

1. **Abrir o termômetro** no navegador (endereço do passo 1 acima). Se disser `"ok": true`, o problema não é o servidor — é senha, internet ou o aparelho. Se apontar `dados`, `login` ou `relogio`, siga.
2. **Olhar os registros das funções** no painel da Supabase (Edge Functions → Logs; e Logs → API/PostgREST). A assinatura de 29/11 era `PGRST303 — JWT issued at future` em toda leitura.
3. **Restart project:** Supabase → projeto Fabrica → Settings → General → Restart project. Esperar uns minutos e abrir o termômetro de novo.
4. **Se não resolver:** abrir chamado no suporte da Supabase colando a frase do erro do passo 2 e a hora em que começou.

## 4. Critérios de aceite

- ✅ Banco recusando → a entrada responde 503 com a frase de instabilidade, não conta tentativa, não diz "senha incorreta" — testes com o banco de mentira recusando (busca da trava, busca da pessoa, servidor de login 5xx e sem resposta).
- ✅ Senha errada de verdade continua "Usuário ou senha incorretos." e conta tentativa; a trava das 5 tentativas igual (o 5º erro bloqueia; o bloqueado ouve "muitas tentativas") — testes + vista na tela (função no ar).
- ✅ O mesmo para PIN, tablet, convite e troca de senha — testes ação por ação (as 8 ações; PIN errado e convite inexistente seguem como antes).
- ✅ Tela de entrada (computador e tablet): aviso âmbar com "Tentar de novo", sem limpar senha/PIN — testes de tela + prints em computador, 375 e 768 (queda simulada no navegador). O "quem é você?" do tablet: só por teste de tela (precisa do PIN de um setor).
- ✅ O termômetro devolve 200 com tudo bem e 503 apontando a parte; testes com dados, login e relógio falhando um de cada vez.
- ✅ O fluxo do n8n no repositório: 2 falhas dão alarme, a volta avisa, sem repetir a cada 5 min, sem e-mail ou telefone gravado — teste que roda o próprio código do fluxo.
- ✅ Lição e roteiro no cofre.

## 5. Decisões (provisórias — valem até o dono dizer o contrário)

- [[D-403 - O alarme de queda da plataforma e-mail 2 falhas 5 min lembrete de 1 h|O alarme]]: por **e-mail** (WhatsApp pronto e desligado), **2 falhas seguidas**, a cada **5 min**, lembrete de **1 h**, relógio com folga de **60 s**. Mudar = editar os números no nó de decisão do fluxo (e o do relógio na função do termômetro).
- [[D-404 - O login honesto queda do servidor e aviso de instabilidade nunca senha incorreta|O login honesto]], os detalhes: as telas de PIN dizem "Seu PIN não foi recusado"; o "muitas tentativas" do próprio servidor de login também conta como instabilidade; a falta de resposta (internet ou servidor) aparece no mesmo âmbar, pedindo para conferir a internet; o que é só registro (a trilha depois do acerto) não derruba quem já entrou; a hora do banco do termômetro vem de uma **função mínima nova no banco** (só estrutura).

## 6. O que está no ar e o que não está

**Nada foi publicado.** Tudo está só no ramo da mesa. Ordem para o **publicador**:

**Passo 1 · banco** — `supabase/migrations/20261130100000_plt_saude_hora.sql` (aplicador com `--so`). ✅ ligado pela fila em 30/11/2026 01:35 (antes: 0; depois: 1, anon/logado/serviço = false/false/true, devolve a hora).
- **Só estrutura** (uma função nova): **não grava, não muda e não apaga dado nenhum.** Não precisa de autorização de dados.
- Antes (só leitura): `select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='plt_fn_saude_hora';` → **0**.
- Depois (só leitura): a mesma → **1**; `select has_function_privilege('anon','public.plt_fn_saude_hora()','execute') as anon, has_function_privilege('authenticated','public.plt_fn_saude_hora()','execute') as logado, has_function_privilege('service_role','public.plt_fn_saude_hora()','execute') as servico;` → **false, false, true**; `select public.plt_fn_saude_hora();` → a hora de agora.

**Passo 2 · funções (antes do site)** ✅ ligado pela fila em 30/11/2026 01:50 (as duas; termômetro no ar → 200 com as três partes "ok"; usuário de teste: senha errada → "Usuário ou senha incorretos.", senha certa → entrou)
- `autenticacao`: publicar **os dois arquivos juntos** — `supabase/functions/autenticacao/index.ts` e `nucleo.ts` — com a conferência de token **ligada, como sempre**. Antes: anotar a versão no ar (era a 18). Depois: a versão sobe 1.
- `saude` (nova): publicar `supabase/functions/saude/index.ts` e `termometro.ts`, com a conferência de token **DESLIGADA** (`verify_jwt = false`, está em `supabase/config.toml`).
- Conferência no ar: (a) abrir `…/functions/v1/saude` → **200** e as três partes "ok"; (b) entrar com o usuário de teste → funciona; (c) uma senha errada de propósito com o usuário de teste → "Usuário ou senha incorretos." (depois, entrar certo de novo limpa a contagem).

**Passo 3 · o site** (subir na main). ✅ ligado pela fila em 30/11/2026 01:52. Compatível nos dois sentidos: site novo com função antiga funciona como hoje (conferido na tela); site antigo com função nova mostra a frase de instabilidade como erro comum.

**Passo 4 · o fluxo do n8n — NÃO é com o publicador:** "Para ligar com o dono", abaixo.

### Para ligar com o dono (o vigia no n8n)

1. No n8n, **Workflows → Import from File** e escolher `_docs/Fabrica n8n/domoby-vigia-saude-plataforma.json`.
2. Abrir o passo **"Configuração (preencha)"** e escrever o seu e-mail em `email_do_dono` e o e-mail que envia em `email_remetente`.
3. Abrir **"Enviar e-mail ao dono"** e escolher a conta de e-mail (SMTP) que o n8n já usa (ou criar uma).
4. **Testar o alarme uma vez:** em "Configuração", ligar `simular_falha`; salvar e **ativar** o fluxo; em ~10 min chega o e-mail "⚠️ Plataforma Domoby com problema…". Voltar `simular_falha` para desligado e salvar: em até 5 min chega "✅ Plataforma Domoby voltou ao normal…".
5. Deixar o fluxo **ativo**. (A memória do vigia só funciona com ele ativo — rodar à mão no editor não conta as falhas.)
6. WhatsApp (se quiser): preencher `whatsapp_numero` e `whatsapp_endereco` (o endereço do serviço de envio) e ligar o passo "WhatsApp".

## 7. Desempenho

- Telas tocadas (entrada, PIN do tablet): **nenhuma requisição nova** — a mesma chamada de sempre; o "Tentar de novo" é 1 chamada por clique. Nenhum relógio buscando dado, nenhum `postgres_changes`.
- A função de entrada faz as **mesmas leituras** de antes (mesmas colunas e filtros), agora com tempo-limite de 10 s.
- O termômetro: 3 requisições pequenas a cada 5 min (1 linha de uma tabela de ~10 linhas, a hora, a saúde do login), 5 s de limite cada. A função nova do banco é `select now()`.
- Pacote do site: ver a seção 8. **Dívida nova:** nenhuma.

## 8. O cofre e os testes

- Lint ✅ · tipos ✅ · montagem ✅ (JS inicial 233,3 KB de 250) · testes ✅ 129 arquivos / 919 testes (antes: 124 / 864) · bateria do banco ✅ TUDO VERDE (com o bloco novo).
- Verificador do cofre (`--gerar` e depois a verificação): **✅ zero erro**, 11 avisos, todos de antes (handoffs e diários antigos acima do teto, o índice da memória já passava do teto na main, 4 ligações para trechos, um id A-52 citado). Camada 1: 31,4 KB de 40.
- Notas: [[D-403 - O alarme de queda da plataforma e-mail 2 falhas 5 min lembrete de 1 h|D-403]], [[D-404 - O login honesto queda do servidor e aviso de instabilidade nunca senha incorreta|D-404]], [[Memoria - Acesso Seguranca e Credenciais]] (E-332, A-268), [[Memoria - Publicacao Vercel e Funcoes]] (E-333), [[Banco - Usuarios Acesso e Logs]] (bloco novo), [[N8N - Vigia da Plataforma]], os mapas de Acesso, Publicação e Tiny/n8n, Regras de Ouro (1 linha).

## 9. Ficou pendente

- **As outras funções** leem do mesmo jeito (o erro vira "não achei"): a API aberta (6 leituras — numa queda, a chave da API pareceria inválida), o cálculo de rota (2) e a busca de endereço (3). Listadas no diário, **não corrigidas** (fora do escopo). As funções do Comercial e do Tiny que caíram em 29/11 não estão no repositório.
- O "quem é você?" do tablet não foi visto na tela (só no teste).
- **Ideia:** um painel de saúde dentro da plataforma (Configurações), lendo o mesmo termômetro.

### Aguardando decisão do dono

As provisórias da seção 5 (canal do alarme, 2 falhas, 5 min, 1 h, 60 s; as frases e os detalhes do login).

### Próximo passo sugerido

Publicar (seção 6) e, em seguida, o dono importar e ligar o vigia; depois, uma demanda curta para levar o mesmo cuidado às outras funções.
