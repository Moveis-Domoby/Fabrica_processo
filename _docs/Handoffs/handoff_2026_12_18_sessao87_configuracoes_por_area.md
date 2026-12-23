---
titulo: Handoff — 2026-12-18 — SESSAO-87 Configurações por área e Integrações
tipo: handoff
data: 2026-12-18
atualizado: 2026-12-22
tags: [handoff, sessao, area/interface]
---

# 📋 Handoff — 2026-12-18 · SESSAO-87 (fila do Escritório)

Demanda: [[SESSAO-87 - Configuracoes por Area e Integracoes]] · diário: [[SESSAO-87]] · decisões: [[D-660 - Configuracoes tem pagina principal por area e o menu segue as areas|D-660]]…[[D-673 - Em Integracoes cada linha segue a permissao de ver e de mudar de hoje|D-673]].

## 1. O que o dono pediu

Arrumar Configurações por área, com uma página principal que mostra tudo e um menu que segue as áreas; cartões sem espaço em branco; juntar num lugar só tudo o que só liga e desliga, com um mapa das telas; o Tech fica como está; o Super admin vira uma área de Configurações. Configurações primeiro, os Dashboards depois (17/12 15:57, 16:32, 17:39, 18:14; 18/12 02:39).

## 2. O que foi feito

- **Página principal de Configurações:** seis áreas em cartões (Pessoas e acesso · Entregas · Produção · Sistema · Estoque e produtos · Super admin, com "Só você vê"), cada tela com ícone, nome e a linha do que faz; os cartões com a altura do próprio conteúdo, em três colunas no computador, duas no tablet e uma no celular. A busca ignora acento e maiúscula e leva direto à aba ("pausa" → Motivos › De pausa).
- **Menu:** "Ver tudo" primeiro; as áreas como títulos que abrem e fecham, só a da tela atual aberta. O grupo Super admin saiu; Fábrica e Tech iguais.
- **Integrações** (Sistema): Tiny (saldo do estoque, entregue vai ao Tiny, consulta de hora em hora, acesso da fábrica) · WhatsApp (chave da Interleads, respostas, mensagem da véspera) · O sistema faz sozinho (reposição automática) · Chat e chamadas (as três chaves, e-mail da gravação, quem cria grupos) · Outros programas (avisos e chaves de acesso, com tudo o que a tela de API fazia) · Espaço usado. Cada chave pergunta antes e chama a mesma porta de hoje. As telas Chat, Chamadas, API e integrações, Interleads e Espaço dos arquivos deixaram de existir.
- **Onde as chaves moravam** (Caminhões, Auditoria › Carga do Tiny, Mensagens de entrega, Estoque) fica o estado e o link "Mudar em Integrações", sem botão.
- **Utilitários** virou **Motivos** (as seis listas, com a recusa do pedido de vaga) e **Etiquetas e campos**. "Gestão da equipe" virou "Equipe".
- **Estoque:** a aba "Configurações" virou **"Mínimos e reposição"**, com o Top X e o pedido fora do comum. Quem só configura o estoque abre o Estoque nesta aba.
- **Endereços antigos** redirecionam, com a aba; os avisos do sino de saldo do Tiny parado e de aviso que falhou abrem Integrações; a Auditoria mostra os nomes das telas antigas e das novas.

## 3. Como testar, passo a passo

Antes: o publicador liga a atualização do banco e sobe o site (seção 6).

1. Menu › **Configurações**: abre a página com as áreas. Como dono, a última é "Super admin" com "Só você vê". Diminua a janela: três, duas e uma coluna, sem espaço em branco dentro dos cartões.
2. Na busca, digite **pausa**: aparece "Motivos › De pausa"; toque e a lista de pausa abre. Teste também **PIN**, **gravação**, **Tiny**, **WhatsApp** e **motivo de recusa**.
3. No menu, toque em "Produção" e "Sistema": abrem e fecham. Entre numa tela: só a área dela fica aberta. "Fábrica" e "Tech" continuam iguais; não há mais o grupo "Super admin".
4. Configurações › Sistema › **Integrações**: os seis blocos. Toque em "Ligar" ou "Desligar" de qualquer chave: aparece a pergunta com o que muda. **Toque em "Voltar"** (não ligue nem desligue nada no teste).
5. Ainda em Integrações, toque em "Ver os produtos parados e a fila", "Ver, criar, ligar e desligar" e "Medir o espaço": cada um abre só no toque.
6. Configurações › Entregas › **Caminhões**: a faixa "Entregue vai ao Tiny" com o estado e o link "Mudar em Integrações", sem botão. O mesmo em Mensagens de entrega (Situação) e em Auditoria › Carga do Tiny.
7. Configurações › Estoque e produtos › **Mínimos e reposição**: abre a aba do Estoque, com o estado do saldo do Tiny e da reposição (com o link), o Top X e o corte, a cobertura e os mínimos.
8. Digite endereços antigos: `/configuracoes/chat`, `/configuracoes/utilitarios?aba=pausa`, `/super-admin/auditoria`: cada um cai no lugar novo.

Prints em `Handoffs/imagens/sessao87/` (01–04 e 11 no app de verdade, como o usuário de testes, que é Admin; 05–10 na vitrine local de Integrações, porque a porta nova ainda não está no banco).

## 4. Critérios de aceite

- ✅ 6 áreas na ordem, cartões sem espaço em branco a 1440, 768 e 375 (medido no navegador: 3, 2 e 1 colunas; a borda de baixo de cada cartão a 1 px da lista; nenhuma rolagem lateral).
- ✅ O Admin não vê a área Super admin nem as duas chaves do dono no Tiny (app de verdade e vitrine). O João Lucas: na vitrine, com só "cuidar dos caminhões", vê só a situação da entrega no Tiny, sem a chave. ⏳ Conferir com o cargo real dele na tela "Ver como esta pessoa vê" (o teste só entra com o usuário de testes).
- ✅ Busca: "pausa", "PIN", "gravação", "Tiny", "WhatsApp", "motivo de recusa" (teste automático + navegador).
- ✅ Menu: Ver tudo, só a área atual aberta, abre e fecha, Fábrica e Tech iguais, sem o grupo Super admin.
- ✅ Integrações abre com 1 leitura + a conferência da Interleads (vitrine: contagem 1 + 1; teste automático).
- ✅ Cada chave pergunta antes e chama a porta de hoje (testes automáticos). Nenhuma chave mudou no banco real (no navegador só abri a pergunta e toquei em "Voltar", e só na vitrine).
- ✅ Caminhões, Carga do Tiny, Mensagens de entrega e Estoque: estado com o link, sem botão (Estoque: o estado aparece depois da atualização do banco).
- ✅ A aba Mínimos e reposição tem o Top X e o corte; quem só configura o estoque abre o Estoque nela.
- ✅ Todos os endereços antigos redirecionam, com a aba (um teste por endereço).
- ✅ Os links dos avisos de saldo do Tiny e de aviso que falhou abrem Integrações.
- ✅ A Auditoria mostra os nomes das telas antigas e das novas.
- ✅ Tipos, lint, testes, build (248,9 KB, teto 250), banco (migrations, permissões e espião), varredura 0, cofre sem erro — números na seção 7 e 8.

## 5. Decisões

Do dono (vigentes): [[D-660 - Configuracoes tem pagina principal por area e o menu segue as areas|D-660]] página principal e menu por área (exceção à lei do pai) · [[D-661 - Os cartoes de Configuracoes nao tem espaco em branco|D-661]] sem espaço em branco · [[D-662 - Tudo o que so liga e desliga vai para um lugar so Integracoes|D-662]] um lugar só · [[D-663 - O Tech continua no menu com a Sugestao de melhoria dentro|D-663]] o Tech fica · [[D-664 - O Super admin deixa de ser grupo do menu e vira area de Configuracoes|D-664]] Super admin vira área (revisa a D-100) · [[D-665 - Configuracoes primeiro os Dashboards depois|D-665]].

Provisórias ⏳: [[D-666 - Os nomes e a ordem das areas de Configuracoes|D-666]] áreas · [[D-667 - Gestao da equipe vira Equipe e Utilitarios vira Motivos e Etiquetas e campos|D-667]] nomes · [[D-668 - A situacao da mensagem da vespera mora em Integracoes|D-668]] véspera · [[D-669 - O Top X e o pedido fora do comum vao para a aba Minimos e reposicao do Estoque|D-669]] Top X · [[D-670 - Os enderecos de Configuracoes continuam de dois niveis|D-670]] endereços · [[D-671 - As areas que abrem e fecham valem so para Configuracoes|D-671]] menu · [[D-672 - Quem so configura o estoque alcanca o Top X pela aba do Estoque|D-672]] quem só configura · [[D-673 - Em Integracoes cada linha segue a permissao de ver e de mudar de hoje|D-673]] permissão por linha.

## 6. O que está no ar e o que não está — a ordem do publicador

Ligada pela fila em 22/12/2026 (banco 23:3x, site na sequência). **Nenhuma função do servidor muda. Nenhum dado é gravado, mudado ou apagado** (a atualização só cria uma porta de leitura).

**Pré-condições:** a 82d e a 72b publicadas (se a 86 estiver aprovada e não publicada, esperar por ela também); só entre 22h e 5h; trazer a main mais nova e rodar o portão de novo (junção esperada: uma linha no fim de `supabase/testes/testar-migrations.mjs`).

**1. Banco** — `20261218100000_plt_87_integracoes_abrir.sql` (`--so`). — ✅ ligado pela fila em 22/12/2026, 23:3x (antes e depois idênticos: saldo do Tiny desde 30/09, reposição desligada, entregue vai ao Tiny desde 19/10, consulta de hora em hora ligada, respostas da Interleads ligadas, véspera "producao", chamadas e gravação ligadas, aviso com o sistema fechado ligado; visitante não executa a porta, quem está logado executa; integração do Tiny intacta).
- Antes (só leitura) — o estado das nove chaves:
  ```sql
  select (select tiny_sincronizado_desde from plt_setores where codigo='estoque') saldo_tiny,
         exists(select 1 from cron.job where jobname='plt-estoque-reposicao') reposicao,
         (select tiny_entrega_desde from plt_setores where codigo='rotas') entregue_tiny,
         exists(select 1 from cron.job where jobname='plt-tiny-mudancas') consulta_hora,
         (select segredo_webhook is not null and webhook_id is not null from plt_interleads_config where id=1) respostas,
         (select situacao from plt_avisos_entrega_config where id=1) vespera,
         (select row(chamadas_ligadas, gravacao_ligada) from plt_chat_config where id=1) chamadas_gravacao,
         (select ligado from plt_chat_push_config where id=1) avisos_fechado;
  ```
- Depois: a mesma consulta, idêntica; `select has_function_privilege('anon','public.plt_fn_integracoes_abrir()','execute')` = falso e `…('authenticated',…)` = verdadeiro; a varredura das funções de regra com 0 linhas.

**2. Site** — subir o ramo. — ✅ ligado pela fila em 22/12/2026, ~23:40 (conferência no ar: ver o relatório da publicação).
- Conferência no ar, sem mexer em nenhuma chave: `/configuracoes` abre; Integrações abre com os estados certos (os mesmos da consulta acima); `/configuracoes/chat`, `/super-admin/auditoria` e `/configuracoes/utilitarios` redirecionam.

## 7. Desempenho

- Integrações: 1 leitura na abertura + a conferência da Interleads fora (não trava). Listas, quadro e medida só no clique. Ao vivo pelo aviso da fila do Tiny; nenhum relógio.
- A porta nova com volume ×100 (5 mil avisos + 5 mil chaves): mediana 8,1 ms, p95 9,5 ms (teto 50).
- Página principal de Configurações: 0 leitura de dados (catálogo + sessão).
- Pacote inicial: main 248,2 KB → ramo 248,9 KB (teto 250). As palavras da busca ficaram fora dele ([[Memoria - Desempenho e Tempo Real#A-350|A-350]]). ⚠️ Somado à 72b pode chegar perto do teto: medir de novo na junção.
- Nenhuma dívida nova da lei.

## 8. O cofre

Resumo do verificador: no reporte da fila (rodado depois de gravar este handoff). Notas tocadas: demanda, Ordem, este handoff, o diário, 14 decisões, [[MOC - Interface e Navegacao]] (o mapa das telas), [[PLT - Como Funcionam as Permissoes]] (Integrações), [[Banco - Chat Tarefas Automacoes e Configuracoes]] (o bloco de 18/12), o esquema, as lições E-450 e A-350, [[MOC - Sessoes e Handoffs]].

## 9. Ficou pendente

- Quem só configura o estoque (sem ver o estoque) vê o Top X e o corte com os números padrão: a leitura dessa configuração só responde a quem vê o estoque. Era assim antes; mudar a porta ficou fora do escopo ([[D-672 - Quem so configura o estoque alcanca o Top X pela aba do Estoque|D-672]]).
- A 86 vai mexer no menu (`Layout.tsx`): a junção é simples (esta mexeu na montagem das seções; a 86 acrescenta o cartão de urgência perto dos alertas).

### Aguardando decisão do dono
As provisórias D-666…D-673.

### Próximo passo sugerido
Os Dashboards (de 7 telas para 3), a segunda entrega.
