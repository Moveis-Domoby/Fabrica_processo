---
titulo: "Handoff — 2026-12-23 · SESSAO-90 (a dieta do pacote inicial)"
tipo: handoff
data: 2026-12-23
atualizado: 2026-12-23
tags: [handoff, sessao, sessao-90, desempenho, pacote-inicial, area/publicacao-infra]
---

# 📋 Handoff — 23/12/2026 · SESSAO-90

Demanda: [[SESSAO-90 - Dieta do Pacote Inicial]] · diário (o detalhe técnico e as medidas): [[SESSAO-90]] · dados: [[SESSAO-90 - pacote inicial antes e depois]] · mapa: [[MOC - Publicacao e Infra]] · lei: [[PLT - Lei de Desempenho e Escala]] §9.

## 1. O que o dono pediu

23/12, 18:35: entre as próximas opções, escolheu a **"Dieta do pacote inicial"**: "O site abre com 250 KB, bem no teto. A próxima mudança na casca reprova no portão. Sessão pequena, não depende do Factory." Sessão de bastidor: quem usa não nota nada, a não ser o site abrindo mais rápido. No mesmo momento confirmou a escolha do 3D da 89: **"Mostra, com o selo"**.

## 2. O que foi feito

- **Um número só para o peso da abertura.** Antes havia dois jeitos de medir e dois números diferentes. Agora a montagem do site e o roteiro de medida contam a mesma coisa: o que o navegador baixa para abrir. O teto continua 250 KB; acima de 225 a montagem avisa em amarelo.
- **O site abre com 208,6 KB em vez de 250,0** (−17%). A caixa de peças de tela (botões, listas, janelas) estava mandando para a abertura peças que só outras telas usam; a causa foi consertada na raiz, não peça por peça.
- **O que não aparece na primeira tela saiu da abertura** e chega logo depois, quando o navegador está parado: a lista do sino, a bolinha de execução e a janela da tarefa, a bolinha de sugestões, as janelas de troca de senha e de card esquecido, a confirmação do espião, a tela de entrar (quem está logado nem baixa) e o texto do aviso de mensagem do chat. O botão do sino com o número, o menu, a barra de cima, a faixa do espião, os avisos urgentes e o chat continuam na abertura.
- **A parte de arquivos da Supabase ficou como está**: tirar dava menos de 8 KB e exigia remontar o login por fora da biblioteca (risco alto). Os números estão no diário.
- Técnico: [[SESSAO-90#Frente 1 · um método só de medir (commit `a86f910`)|frente 1]] · [[SESSAO-90#Frente 2 · a casca leva só o que aparece na primeira tela (commit `46f31d1`)|frente 2]] · [[SESSAO-90#Frente 3 · a Supabase sem o que a abertura não usa — NÃO feita (números)|frente 3]].

## 3. Como testar, passo a passo

Depois de publicado (só site):
1. Abra o sistema sem estar logado: aparece a tela de entrar, igual. "Esqueci minha senha" e "Entrar com PIN" abrem na hora.
2. Entre. O Meu painel abre igual, com o menu, a lupa e o sino com o número.
3. Toque no sino: a lista abre na hora; "Ver todos" e "Marcar todas como lidas" funcionam.
4. Toque na bolinha amarela de sugestões: o painel abre ("Sugerir melhoria", o quadro).
5. Em Meus afazeres, inicie o tempo de uma tarefa: a bolinha de "em execução" aparece no canto; toque nela → "Ver detalhes" abre a janela da tarefa. Pause ou conclua.
6. Abra o Chat, uma conversa com foto, áudio ou figurinha: tudo aparece e toca como antes.
7. Fábrica › Produtos › Modelos: as fotos carregam; abra um modelo com o selo 3D → "Ver em 3D".
8. Ctrl+K (ou a lupa) abre a busca geral.
9. No celular e no tablet, o mesmo caminho: nada pula de lugar ao abrir.

## 4. Critérios de aceite

- ✅ O portão mede pelo `index.html`, gzip 9 único, avisa acima de 225 KB; `npm run medir:inicial` existe e está no `CLAUDE.md` (regra 18).
- ✅ Antes e depois por arquivo, pasta e pacote, na mesma máquina: [[SESSAO-90 - pacote inicial antes e depois]].
- ✅ **JS inicial 208,6 KB** (meta ≤ 215; era 250,0).
- ✅/⏳ Nada mudou para quem usa — conferido na vitrine (a montagem de verdade servida local contra o banco de produção, usuário de teste), no computador, no celular 390 e no tablet 768: abrir deslogado e logado, menu, sino com número e painel, chat (lista, conversa, figurinhas), tarefa em execução com a bolinha e a janela, sugestões, busca geral, lista de modelos e o 3D. ⏳ Não visto (sem dado ou só disparando algo para fora): mídia e figurinha dentro de uma conversa, faixa do espião, troca de senha, card esquecido, aviso urgente — o código deles não mudou, só a hora em que baixa.
- ✅ Primeiro clique sem espera: depois da abertura, os pedaços novos já estavam baixados (medido); o sino abriu na hora.
- ✅ Abertura: **1 requisição de dados** (a da abertura) + o websocket, também com tarefa contando. **CLS 0** no computador, **0,014** no celular.
- ✅ Frente 3 não feita; os números no diário.
- ✅ `tsc`, lint, testes (212 arquivos, 1.924), build · bateria do banco ✅.

## 5. Decisões

- ✅ [[D-722 - Qual 3D aparece a aprovada sem ela a mais nova com 3D|D-722]] virou **vigente** ("Mostra, com o selo", 23/12 18:35). D-721 e D-723…D-726 continuam provisórias.
- ⏳ [[D-733 - O aviso amarelo do JS inicial em 225 KB com o teto em 250|D-733]] — o aviso amarelo em 225 KB, teto 250. Desfazer: mudar o número em `vite-pacote-inicial.ts`.
- ⏳ [[D-734 - Um metodo so de medir o JS inicial o do index html|D-734]] — um método só: o do `index.html`, gzip 9.
- ⏳ [[D-735 - A casca leva so o que aparece na primeira tela ou roda desde a abertura|D-735]] — a regra do que fica na abertura.

## 6. O que está no ar e o que não está

Nada no ar: tudo só no ramo (commits `a86f910` e `46f31d1` + o do cofre). **Só site** — nenhuma atualização do banco, nenhuma função, nenhum dado gravado, mudado ou apagado pela subida.

**Para o publicador (só entre 22h e 5h; fora disso: "fora da janela"):**
1. Antes: trazer a main mais nova para a frente do ramo (se a 89 ou outra sessão subiu, uma por vez). Se aparecer atualização do banco ou função no ramo, **parar e dizer**.
2. `npm ci` (se preciso) e `npm run build` com as variáveis públicas: a linha "JS inicial" tem de ficar abaixo de 225 KB (hoje 208,6). Conferir também `npm run medir:inicial -- --dist dist`.
3. Subir o site (o ramo na main). ✅ ligado pela fila em 23/12/2026 por volta das 22h05 (só o site; antes: lint, montagem com JS inicial 208,6 KB, roteiro de medida 208,6 KB e 1.924 testes verdes).
4. Conferência no ar, sem login: medir o JS inicial do site publicado pelo método novo (o `index.html` publicado → o script e os `modulepreload`, gzip 9 — deve dar ~208 KB); abrir o site deslogado: tela de entrar, console sem erro.
5. **A troca de versão:** os nomes dos pedaços mudam nesta subida. Quem estiver com o site aberto recebe o aviso de versão nova (o arquivo de versão muda) e, se pedir um pedaço que não existe mais, a recarga de uma vez da SESSAO-48 entra (os pedaços novos usam o mesmo `import()` das telas). Os pedaços da casca são baixados logo depois da abertura, então quem abriu depois da publicação já os tem.
6. **Para o dono conferir logado:** o chat com mídia, o sino, a bolinha de tarefa e o 3D de um modelo.

Bateria do banco (`npm run test:banco`): ✅ verde (as migrations, as provas das permissões e as varreduras do espião).

## 7. Desempenho

- Pacote: **JS inicial 250,0 → 208,6 KB** (gzip 9, pelo `index.html`); entrada 171,6 → 131,8 KB; 17 → 15 arquivos. Os pedaços novos ficaram fora da abertura (o maior, a bolinha de execução com a janela da tarefa).
- Rede: abertura com 1 requisição de dados + websocket (medido, também com tarefa contando); nenhum pedido de dados novo (os pedaços leem o cache que já existe); pré-carga só de JS do próprio site, com o navegador parado.
- Nenhum relógio buscando dado, nenhum `postgres_changes` (o `setTimeout` novo é só a reserva da pré-carga quando o navegador não tem `requestIdleCallback`).
- CLS da primeira tela: 0 (computador), 0,014 (celular 390).
- Nenhuma porta nem tabela tocada. Nenhuma dívida nova.

## 8. O cofre

Demanda, linha na Ordem, diário, dados, este handoff, D-722 vigente, D-733…D-735, E-473 e A-374 na nota [[Memoria - Desempenho e Tempo Real]], Lei §9 (o método único, o aviso e a regra da casca). Verificador (depois de `--gerar`): **✅ zero erro** (23 avisos, todos de antes desta sessão).

## 9. Ficou pendente

- Ver na tela, com dado de verdade, a mídia e a figurinha numa conversa, a faixa do espião, a troca de senha e o card esquecido (o dono, logado).
- Se um dia precisar de mais folga: o que mais sairia, com o peso (compactado): as rotas e a lista das telas no `App` (~6 KB, difícil), o mapa de pré-carga (~3 KB), o armário de arquivos da Supabase (~6,7 KB, exige remontar o cliente).

### Aguardando decisão do dono
As três provisórias da §5.

### Próximo passo sugerido
Publicar só o site, na janela da noite, e o dono conferir logado os quatro itens da §6.
