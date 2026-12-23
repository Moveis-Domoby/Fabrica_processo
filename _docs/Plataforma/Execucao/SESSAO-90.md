---
titulo: "SESSAO-90 — diário de execução (a dieta do pacote inicial)"
tipo: execucao
data: 2026-12-23
atualizado: 2026-12-23
tags: [execucao, sessao-90, desempenho, pacote-inicial, area/publicacao-infra]
---

# 📓 SESSAO-90 — diário (23/12/2026, fila do Escritório)

Demanda: [[SESSAO-90 - Dieta do Pacote Inicial]] · handoff: [[handoff_2026_12_23_sessao90_dieta_do_pacote_inicial]] · mapas: [[MOC - Publicacao e Infra]] · [[MOC - Interface e Navegacao]] · lei: [[PLT - Lei de Desempenho e Escala]] §9 · dados (o mapa inteiro, antes e depois): [[SESSAO-90 - pacote inicial antes e depois]].

## Entendimento e decisões técnicas

- Sessão de bastidor: só site, nenhum banco, nenhuma função. Ramo `sessao-90-dieta-do-pacote-inicial` nascido de `origin/main` `0c7bfd4` (a publicação da 89). Número 90 livre (a 83 em paralelo usa D-727…D-732, E-472 e A-373 — esta sessão usou **D-733…D-735, E-473, A-374**).
- Leitura: CLAUDE.md, Regras de Ouro, regras do revisor, Lei §1/§9, A-372, E-471, o código da casca (`main.tsx`, `App.tsx`, `Layout.tsx`, o barril, `pedacos.ts`, `supabase.ts`).
- Decisão técnica: o método único mora num arquivo só (`vite-pacote-inicial.ts`), importado pelo `vite.config.ts` (o portão) e pelo roteiro `scripts/medir-inicial.mjs` (o Node 26 roda `.ts` direto). Gzip **9** (o número que a 89 já usava pelo `index.html`).

## O "antes" (mesma máquina, `.env.local` preenchido)

| Método | Número |
|---|---|
| Portão antigo (entrada + o que ela importa, gzip 6) | 242,8 KB em 17 arquivos |
| `index.html` (script + `modulepreload`, gzip 9) — **o método novo** | **250,0 KB** (826 KB brutos) em 17 arquivos |

O Cowork mediu 250,8 KB pelo mesmo método (diferença de ambiente; vale o número desta máquina). Maiores: entrada 171,6 KB, Supabase 52,5 KB. O que sobrava na casca (bruto): o barril inteiro (Radix Select 15,9 KB + floating-ui ~21 KB + coleção, popper, Dialog e companhia), `App.tsx` 17 KB, `Layout` 12,7, `kanban/api` 8,2, `ModalTarefa` 7,9, `SinoNotificacoes` 6,5, `BolhaSugestao` 5,4, `BolhaExecucao` 4,6, `Entrar` 4,6, frases do sistema 3,6, `RecuperarSenha` 3,4. Tabelas completas: [[SESSAO-90 - pacote inicial antes e depois]].

## Frente 1 · um método só de medir (commit `a86f910`)

- `vite-pacote-inicial.ts`: `arquivosIniciais(html)` (script de entrada + `modulepreload`, sem repetir, sem CSS), `medirInicial`, gzip 9, a linha do mapa de fonte fora da conta. Teto 250, aviso 225.
- `vite.config.ts`: o plugin `teto-do-pacote-inicial` passa a rodar em `generateBundle` com `order: 'post'` (o `index.html` já está no pacote), mede pelo `index.html` e: >250 falha; >225 aviso amarelo; senão a linha de sempre. Cita arquivo que não existe → falha.
- `npm run medir:inicial`: monta numa pasta temporária com `--sourcemap`, imprime total, arquivos, pastas e pacotes (o mapa de fonte decodificado no roteiro, sem dependência), `--dist` para medir uma montagem pronta, `--json` para gravar. Avisa se faltar `VITE_SUPABASE_URL` (A-372).
- `CLAUDE.md` da raiz, regra 18: o portão e o roteiro.
- Conferido: `npm run build` e `medir:inicial -- --dist dist` dão o mesmo número (208,6 KB).

## Frente 2 · a casca leva só o que aparece na primeira tela (commit `46f31d1`)

1. **Por que o barril não era podado (a causa):** o `package.json` não tinha `sideEffects`. A montagem trata todo módulo do site como "pode ter efeito" e segue as reexportações do barril como ligações: todo componente que alguma tela usa (Seleção, Modal, Tabela…) fica preso ao pedaço de quem importa o barril — a casca. Prova: só uma regra dizendo "a pasta `ui` não tem efeito colateral" levou de 250,0 a 235,6 KB. A correção definitiva é a do mercado: `"sideEffects": ["*.css", "./src/main.tsx", "./src/chat/chamadas/gravacao/registrar.ts"]` (a varredura dos módulos com código solto no topo achou só esses que são importados pelo efeito; os outros com código no topo — rótulos da auditoria, `sala.ts`, `pdf.ts`, `supabase.ts` — são importados pelo nome e continuam inteiros). Mesmo número da regra (212,6 KB nesse passo). Teste novo `src/lib/pacoteInicial.test.ts`: reprova `import './x'` para módulo fora da lista e prova o método de medir. As 320 importações das telas não mudaram; a casca passou a importar cada componente do seu arquivo (`AvisoVersaoNova`, `AvisoAoVivoPausado`, `guardas`, `SeletorTemaRapido`, `FaixaEspiao`, `App`).
2. **Pedaços próprios** (`src/lib/pedacoDaCasca.ts`: `pedacoDaCasca` = `lazy` + `baixar()`, `baixarQuandoParado` = `requestIdleCallback` com teto de 4 s, `useJaPrecisou` = monta quando há o que mostrar e fica montado; a lista num lugar só, `src/componentes/pedacosDaCasca.ts`; o `Layout` pede todos com o navegador parado depois da abertura):
   - **painel do sino** → `PainelDoSino.tsx` (o botão, o número, o canal ao vivo e a leitura ficam em `SinoNotificacoes`);
   - **bolinha de execução + janela da tarefa** → `BolhaExecucaoNaCasca` (o "existe?" vem do MESMO `useMeuTrabalho`, e o canal ao vivo da pessoa continua na casca); a bolinha completa deixou de assinar o canal de novo;
   - **bolinha de sugestões** (fixa no canto: chega logo depois, sem empurrar nada);
   - **troca de senha** e **card esquecido** → `AlertasNaCasca.tsx` (o mesmo cache do sino; montam com pedido em aberto ou `?senhas=1` / `?esquecidos=1`, como os avisos urgentes da 86);
   - **confirmação do espião** (a faixa fica; a janela só no "Encerrar e apagar", pedida parada para quem pode encerrar);
   - **tela de entrar** (com a recuperação e o teclado do PIN): `pagina()` no `App`; o `main.tsx` pede o pedaço junto com a casca quando não há sessão guardada no aparelho (`sb-*-auth-token`) ou no `/entrar` — quem está logado não baixa;
   - **o texto do aviso de mensagem do chat** (prévia + frases do sistema) → `chat/notificacoes/avisoDaMensagem.ts`, por `import()` só quando um aviso do navegador sai;
   - **o fechar do reprodutor** ao sair da conta: só se algum áudio tocou (`miniLigado()`), aí o pedaço já está baixado.
3. **A busca dos setores do menu** → `src/kanban/setores.ts` (`kanban/api` reexporta; as telas não mudaram). `tarefaRodando` → `afazeres/rodando.ts` (reexportado de `afazeres/api`).
4. Passos medidos: barril 235,6 → pedaços 212,6 → chat 212,0 → sem a reexportação do aviso 208,6 KB.

### Erros e como foram resolvidos
- **A reexportação traz de volta para a casca** (E-473, a segunda parte): `avisosNoApp` reexportava `avisoDaMensagem` para os testes; mesmo com `sideEffects`, o módulo pedido por `import()` voltou para a entrada (2 KB). Tirei a reexportação e o teste importa do arquivo novo.
- **`ComponentType<never>`** no tipo do pedaço quebrou o JSX (as props viram `never`); ficou `ComponentType<any>` num apelido com a exceção do lint numa linha só.
- **O teste do sino** abria o painel de forma síncrona; agora espera o pedaço (`findByRole`).
- Um `cd` no meio (regra 20) mudou a pasta do shell para `src`; a primeira montagem de investigação caiu na pasta errada. Daí em diante só caminho absoluto e `vite build <raiz>`.

## Frente 3 · a Supabase sem o que a abertura não usa — NÃO feita (números)

No pedaço da Supabase (52,2 KB): armário de arquivos 21,1 KB bruto (~5,4 KB compactado) + iceberg 5,2 (~1,3) + administrador do login 7,1 (~1,8) + webauthn 7,6 + erros 4,0 (~3,0). Achado: o administrador e o webauthn são criados **no construtor do cliente de login** da própria biblioteca (`new GoTrueAdminApi`, `new WebAuthnApi`) — tirar exige remendar a biblioteca (proibido: "a versão não muda"). O armário é criado no construtor do cliente (`this.storage = new StorageClient(...)`): tirar exige reescrever a montagem do cliente (login, renovação, tempo real e o `fetch` com o token) fora da biblioteca. **Ganho possível sem remendo: ~6,7 KB (< 8 KB) e risco alto** → não feito, como o pedido manda.

## O "depois" (mesmo ambiente)

**208,6 KB** (684 KB brutos) em 15 arquivos — meta ≤ 215 ✅, folga de 41 KB até o teto. Entrada 131,8 KB, Supabase 52,2. Pelo método antigo seria 200,1 KB. Tabelas completas: [[SESSAO-90 - pacote inicial antes e depois]].

## Validação (vitrine: a montagem servida em `127.0.0.1:5128`, banco de produção, usuário de teste)

- Deslogado: `/` → tela de entrar, **0 requisição de dados**, 0 erro no console; o pedaço da tela de entrar desce junto com a casca.
- Logado, abertura de `/inicio/meu-painel`: **1 requisição de dados** (`plt_fn_abertura`) + o websocket — também com uma tarefa contando tempo (a bolinha vem da mesma resposta). **CLS 0** no computador, **0,0137** no celular 390.
- Pré-carga parada medida: depois da abertura já estavam baixados o painel do sino, a bolinha de sugestões, a bolinha de execução e as duas janelas de aviso; a tela de entrar NÃO (logado). O clique no sino abriu o painel na hora (20 avisos), sem pedido de pedaço.
- Telas: sino com número e painel, bolinha de sugestões, busca geral (Ctrl+K), chat (lista, conversa aberta, figurinhas), Modelos (fotos do armário carregando, 0 erro) e o 3D do nicho com porta basculante, tarefa em execução com a bolinha → painel → "Ver detalhes". Computador, celular 390 e tablet 768.
- Não deu para ver sem disparar algo para fora ou sem dado que o teste não tem: mídia e figurinha numa conversa (o usuário de teste não tem nenhuma; mandar seria mensagem para uma pessoa de verdade), faixa do espião (sem teste aberto), troca de senha e card esquecido (sem pedido em aberto), aviso urgente.

## Testes
- `tsc -b` ✅ · `npm run lint` ✅ · `npm test` ✅ (212 arquivos, 1.924 testes; o do sino e os do chat de novo depois do ajuste: 7 arquivos, 68 testes) · `npm run build` ✅ (208,6 KB) · `npm run test:banco`: ver o handoff.

## Rastros no banco de produção
- Criada e **concluída** a tarefa privada "TESTE AGENTE - tarefa da bolinha (apagar)" do usuário de teste (21 s de tempo). O sistema não tem "apagar tarefa"; ela fica concluída, visível só ao usuário de teste. A abertura de telas gerou os registros de navegação de sempre (permanentes).
