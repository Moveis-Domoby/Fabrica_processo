---
titulo: Handoff — 2026-12-03 — SESSAO-69 · Chat 2.0, correções do primeiro teste do dono
tipo: handoff
data: 2026-12-03
atualizado: 2026-12-03
tags: [handoff, sessao, sessao-69, chat, area/chat]
---

# 📋 Handoff — 03/12/2026 — SESSAO-69 · Chat 2.0: correções do primeiro teste do dono

Demanda: [[SESSAO-69 - Chat 2.0 - Correcoes do Primeiro Teste do Dono]] · diário (o detalhe técnico): [[SESSAO-69]] · portão: [[SESSAO-69 - Portao de qualidade]]. Branch `sessao-69-chat-correcoes-do-teste` (da main `3783763`). **Nada aplicado nem publicado por esta sessão.**

## 1. O que o dono pediu

03/12 02:56, depois de abrir o chat no ar (Opera GX, Windows, 1920 px): rodapé grande e desnecessário · o áudio corta o primeiro segundo mesmo mostrando que já grava · um plano de fundo ("está muito seco") · imagens não enviam · não consigo baixar arquivos · cadê o botão de ligação? · tirar os controles do navegador ("vamos utilizar um próprio") · a foto do grupo não aparece nem recarregando.

## 2. O que foi feito

- **Imagens, downloads e a foto do grupo:** a causa era uma permissão do banco tirada na publicação ([[Memoria - Acesso Seguranca e Credenciais#E-391|E-391]]) — já corrigida no ar pelo orquestrador às ~03:01. Aqui: a atualização `20261203100000` que registra o conserto; a bateria ganhou o teste que teria pegado (a varredura das funções das regras + a leitura do armário como quem está logado, num banco com o armário), agora item fixo do portão. Na tela: a imagem reserva o espaço na proporção certa com a prévia borrada (nada de quadro escuro); se o link falhar duas vezes, "Não deu para abrir esta imagem" + "Tentar de novo"; o baixar mantém o nome original (provado); a foto do grupo trocada ou removida vale na hora na lista, no cabeçalho e nos dados.
- **Altura:** a tela do chat ocupa a altura toda, sem a faixa vazia e sem a página rolar (só a lista e a conversa rolam). As bolinhas flutuantes ficam acima da caixa de escrever nessa tela ([[D-508 - Na tela do chat as bolinhas flutuantes ficam acima da caixa de escrever|D-508]]).
- **Áudio:** "Preparando o microfone…" até o som entrar de verdade; o ponto vermelho e o cronômetro só com o gravador já gravando ([[D-509 - O microfone tem ate 2,5 s para acordar antes de gravar|D-509]], [[Memoria - Front Telas e React 2#E-392|E-392]]). Provado decodificando o arquivo enviado, com o microfone na hora e com o que acorda devagar.
- **Papel de parede:** desenho nosso (cadeira, parafuso, trena, martelo, guarda-roupa, serrote, chapas, chave e porca), bem apagado, claro e escuro, meio kB, sem requisição ([[D-507 - O papel de parede do chat e desenho proprio sem opcao Liso|D-507]]).
- **Botão de ligar:** continua escondido de quem não é administrador; o administrador vê o telefone apagado que explica e leva a Configurações → Chat.
- **Controles próprios:** interruptor, caixa de marcar e escolha única da casa em todas as telas do chat ([[D-510 - Controles proprios configuracao e interruptor escolha do envio e caixa de marcar|D-510]]).
- De quebra: o botão "Entrar" da chamada ficava ilegível nos temas escuros (contraste 1,2) → 12,3.

## 3. Como testar, passo a passo (depois de publicado)

1. Abra **Chat** no computador: a conversa vai até embaixo da tela, sem faixa vazia, e a página não rola (só a lista e as mensagens). Atrás das mensagens, o desenho discreto. Troque o tema em Meu Perfil para um escuro: o desenho acompanha.
2. Mande um **print** (Ctrl+V) e uma **foto**: aparecem na hora, na proporção do print. Recarregue: continuam lá.
3. Mande um **PDF** e clique em baixar: o arquivo sai com o nome original.
4. Num grupo seu, **Dados do grupo → trocar a foto**: a foto nova aparece na lista, no cabeçalho e nos dados, sem recarregar. Remova: some dos três.
5. Toque no **microfone** e fale logo que aparecer o ponto vermelho (com o fone Bluetooth também): ouça o áudio enviado — a primeira palavra tem de estar lá. Se aparecer "Preparando o microfone…", espere o ponto vermelho.
6. Como administrador, numa conversa: o **telefone apagado** no cabeçalho; tocar mostra "Chamadas desligadas…" com o atalho para Configurações → Chat. Com outro usuário (não administrador): nenhum telefone.
7. **Novo grupo:** "Privado/Aberto" em cartões com a bolinha da casa; "Só administradores enviam mensagens" é um interruptor. Nos dados do grupo, os mesmos interruptores.

Prints: `C:\Users\wccau\.escritorio\telas\domoby\sessao-69-chat-correcoes-do-teste\` (altura 01–02, imagem 03, documento 04, ligar 05, grupo 06–07, configurações 08, enquete 09, tema escuro 10).

## 4. Critérios de aceite

Todos ✅ — o detalhe, a prova e o número de cada um estão no [[SESSAO-69 - Portao de qualidade|portão]] (itens 1 a 13). O que **não** se viu de verdade: o Opera GX do dono (o teste foi no Chromium/Chrome, mesmo motor), Firefox e Safari, e um microfone Bluetooth real (simulado com 900 ms de silêncio no começo).

## 5. Decisões

Provisórias desta sessão (o dono confirma ou troca): [[D-507 - O papel de parede do chat e desenho proprio sem opcao Liso|D-507]] (papel de parede, sem a opção "Liso") · [[D-508 - Na tela do chat as bolinhas flutuantes ficam acima da caixa de escrever|D-508]] (bolinhas acima da caixa de escrever) · [[D-509 - O microfone tem ate 2,5 s para acordar antes de gravar|D-509]] (até 2,5 s esperando o microfone) · [[D-510 - Controles proprios configuracao e interruptor escolha do envio e caixa de marcar|D-510]] (qual controle para quê).

## 6. A ordem de ligar (para o publicador) — e o que está no ar

**Hoje no ar:** o `grant` (o orquestrador aplicou às ~03:01 de 03/12, autorizado pelo dono: "Pode aplicar agora"). Todo o resto está só na branch.

1. **Horário e condições:** as do pedido (antes das 06:00 de Brasília ou com o "pode publicar" do dono; review `APROVADO`; portão inteiro verde; `atualizar` + lint, build, `npm test`, `npm run test:banco` 2×).
2. **Banco — só a `20261203100000_plt_chat_permissao_leitura_figurinhas.sql`.**
   - Antes (leitura): `select has_function_privilege('authenticated', 'plt_privado.fn_chat_figurinha_pode_ler(text)', 'execute')` → esperado `true` (o orquestrador já deu).
   - Registrar com `--ja-aplicada "grant aplicado pelo orquestrador às ~03:01 de 03/12, autorizado pelo dono"` (ou aplicar: o `grant` é idempotente).
   - **Dados:** nenhum. A atualização é só permissão; não grava, não muda nem apaga linha.
   - ✅ ligado pela fila em 03/12/2026 ~04:55 (Brasília): antes deu `true`; registrada como já aplicada (antes: lint, build 238,2 KB, `npm test` 1.261 verdes, `test:banco` 2× com 2.857 ✔ / 0 ✘).
3. **Conferência pós-banco OBRIGATÓRIA** (só leitura):
   - ✅ conferida pela fila em 03/12/2026 ~04:57: (a) **0 linhas**; (b) a porta só aceita um comando por vez, então a troca de papel não coube — no lugar: as regras do armário (`storage.objects`) para `authenticated`/`public` citam **0** funções sem `execute` (em `plt_privado`, `public`, `storage` e `auth`), e a contagem por balde bate com a do orquestrador (plt-anexos 251, plt-chat 4, plt-sugestoes 14).
   - (a) a varredura — tem de voltar **0 linhas**:
     ```sql
     select n.nspname, p.proname, pol.tablename, pol.policyname
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       join pg_policies pol on (coalesce(pol.qual,'')||' '||coalesce(pol.with_check,'')) ~ ('\m'||p.proname||'\M')
      where n.nspname in ('plt_privado','public')
        and not has_function_privilege('authenticated', p.oid, 'execute')
        and ('authenticated' = any(pol.roles) or 'public' = any(pol.roles));
     ```
   - (b) a leitura real, numa transação só de leitura: `set local role authenticated;` `select set_config('request.jwt.claims', '{"sub":"<auth_user_id de um usuário ativo>","role":"authenticated"}', true);` `select bucket_id, count(*) from storage.objects where bucket_id in ('plt-chat','plt-anexos','plt-sugestoes') group by 1;` → responde **sem erro**.
   - Erro em qualquer uma → **não suba o site** e avise.
4. **Funções do servidor:** nenhuma mudou nesta sessão.
5. **Site:** logo depois. Conferir: a tela de entrada abre sem erro no console.
   - ✅ ligado pela fila em 03/12/2026 (~05:00 de Brasília), junto na main com este registro.
6. **Depois:** a SESSAO-70 (contato e evento) sobe **depois** desta.

## 7. Desempenho

- Requisições: nada novo. A imagem que falha tenta de novo **uma** vez (depois de 1,5 s) e para; nenhum relógio buscando dado; o papel de parede não pede nada (vai no CSS).
- JS inicial **237,4 → 238,2 KB** (teto 240). Pedaços: painel da conversa 30,3 → 31,0 (papel, telefone apagado, folga), gravação 4,7 → 5,2 (o "preparando"), visualizador 3,0 → 3,2 (a mensagem de falha); dados do grupo, tela de envio, configurações caíram 0,1–0,3 (os controles comuns).
- Banco: só um `grant` — nenhuma porta nova, nenhum peso.
- Rolagem no celular (processador 4× mais lento): igual com e sem o papel (p95 20,9 ms por quadro).

## 8. O cofre

Verificador (`--gerar` e depois a verificação): **✅ zero erro** (13 avisos, todos de notas antigas: tetos de handoffs de novembro, índices grandes, citações como texto e um id pulado); camada 1 em 31,7 de 40 KB; 870 notas, 0 ligação quebrada em nota viva. Notas: as 4 decisões; lições [[Memoria - Acesso Seguranca e Credenciais#E-391|E-391]], [[Memoria - Front Telas e React 2#E-392|E-392]], [[Memoria - Testes e Validacao ao Vivo#A-297|A-297]], [[Memoria - Testes e Validacao ao Vivo#A-298|A-298]]; uma linha nova nas [[000 - REGRAS DE OURO]] (função de regra sem permissão); bloco novo em [[Banco - Chat 2.0]]; o esquema anotado; mapa da área e ordem das sessões.

## 9. Ficou pendente

- **Controles nativos fora do chat** (sem mexer, para o dono decidir): 37 em 16 telas — automações (bloco, 5), PCP/liberar pedido (4), voltar ao PCP (1), anexos do card (1), decidir devolução (1), afazeres (1), caminhões (1), equipe (2), estrutura (3), utilitários (5), modelos do controle de tempo (2), editar usuário (4), programar rotas (2), entrega (1), programação (2), entrega parcial (2).
- **Contraste do tema grafite** (anterior, não do papel de parede): o texto suave sobre o cinza das pílulas e balões dá 4,18:1 (abaixo de 4,5) — ajuste de cor do tema, para toda a plataforma.
- **Juntar o interruptor** do evento (SESSAO-70) com o interruptor comum desta sessão quando as duas estiverem na main.
- A linha da limpeza semanal das figurinhas (pendência da SESSAO-68) continua com o dono.

### Aguardando decisão do dono

As 4 provisórias (D-507 a D-510) e se troca os controles nativos fora do chat.

### Próximo passo sugerido

Publicar esta, depois a SESSAO-70; o dono refaz o teste dele (passos 1 a 7) no Opera com o fone Bluetooth.
