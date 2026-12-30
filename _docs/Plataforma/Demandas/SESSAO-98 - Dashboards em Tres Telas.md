---
titulo: "SESSAO-98 — Dashboards em três telas"
tipo: demanda
status: entregue no ramo
data: 2026-12-28
atualizado: 2026-12-28
tags: [plataforma, demanda, area/tempos-paineis, area/interface]
---

> Gravada pela fila do Escritório em 28/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-98-dashboards-em-tres-telas-prompt-claude-code.md`), copiado aqui sem reescrever (os títulos rebaixados um nível). Diário: [[SESSAO-98]] · handoff: [[handoff_2026_12_28_sessao98_dashboards_em_tres_telas]] · mapas: [[MOC - Tempos e Paineis]] · [[MOC - Interface e Navegacao]] · decisões: [[D-840 - Os Dashboards ficam com tres telas|D-840]] … [[D-846 - Abrir a aba que veio de outra tela grava a navegacao com a aba|D-846]].

# 🎯 SESSAO-98 — Dashboards em três telas

**Origem:** a segunda entrega do pedido do dono de 17/12/2026 sobre Configurações e Dashboards. A primeira, a de Configurações, é a SESSAO-87, no ar desde 22/12. A ordem de fazer veio em 28/12/2026, às 21:28: "Ajuste os 3 pontos ai".
**Desenho aprovado (mapa "depois"):** https://claude.ai/artifact/6PcteycX7CjQMeJkGpV2h5
**Número:** 98. Se estiver ocupado na Ordem ou na fila, use o próximo livre e diga no reporte.
**Frente:** `sessao-98-dashboards-em-tres-telas`. Nasce da main mais nova (`origin/main`).
**A demanda não existe no cofre.** Este pedido é a demanda inteira. Grave-a em `_docs/Plataforma/Demandas/SESSAO-98 - Dashboards em Tres Telas.md` e acrescente a linha na Ordem.

### O pedido do dono (texto fiel)
> **17/12, 15:57** — "vamos refatorar as rotas do sistema, precisamos ajustar principalmente a tela de configurações e as dashs, as dusa possuem muitas telas inuteis […]"
>
> **18/12, 02:39** — "manda para fila o ajuste primeiro das configurações, depois fazemos as outras"
>
> **28/12, 21:28** — "Ajuste os 3 pontos ai" (um deles: os Dashboards de 7 telas para 3)

### Por quê (uso real, registro de navegação de 45 dias até 17/12)
| Tela | Aberturas | Última vez |
|---|---|---|
| Tempos de produção | 78 | 11/12 |
| Tempos por pessoa | 16 | 25/11 |
| Visão do dia | 11 | 25/11 |
| Pessoas | 8 | 25/11 |
| Meu desempenho | 7 | 25/11 |
| Motivos | 5 | 06/11 |
| Qualidade | 3 | 06/11 |

- **Qualidade nunca teve dado:** nenhum setor pede o estado da peça, e não há nenhum registro.
- **Metas:** só uma foi criada, e já está encerrada. O quadro de metas aparece em Pessoas e também no Meu painel.

### Leitura da sessão
- **Mapas:** [[MOC - Tempos e Paineis]] · [[MOC - Interface e Navegacao]] · [[MOC - Acesso e Usuarios]]
- **O handoff da SESSAO-87:** o catálogo de telas, as palavras da busca ao lado do catálogo, os redirecionamentos de endereço e o teste que cobre cada endereço antigo. **Use o mesmo padrão.**
- **No código:** `src/permissoes/telas.ts` (com `telasPalavras.ts`), `src/navegacao/pedacos.ts`, `src/App.tsx`, `src/auditoria/rotulos.ts`, `src/paginas/dashboards/*`, `src/paginas/Afazeres.tsx`.
- [[PLT - Lei de Desempenho e Escala]] · [[PLT - Como Funcionam as Permissoes]]

### O que fazer

#### Frente 1 · O grupo Dashboards com três telas
| Hoje | Depois |
|---|---|
| Visão do dia | fica, como **a primeira** do menu |
| Tempos de produção | fica, e ganha duas abas (Frente 2) |
| Motivos | fica |
| Tempos por pessoa | vira a aba **"Presença"** de Tempos de produção |
| Pessoas | a lista "Execuções detalhadas" vira a aba **"Execuções"** de Tempos de produção; o quadro "Peças atendidas por pessoa" sai; as metas já estão no Meu painel |
| Meu desempenho | vira a aba **"Meu desempenho"** de Meus afazeres |
| Qualidade | sai do menu (o que tinha já existe em Motivos, na parte "Onde a peça sai com problema") |

- **O Modo TV não muda.**
- **O Comercial › Dashboard não muda.**

#### Frente 2 · As abas novas
- **Tempos de produção ganha duas abas:**
  - **"Presença":** tudo o que Tempos por pessoa mostra hoje, com os filtros de hoje.
  - **"Execuções":** a lista detalhada de Pessoas, com os filtros e a paginação de hoje.
- **Meus afazeres ganha a aba "Meu desempenho",** com o que a tela mostra hoje.
- **Cada aba busca os dados só quando é aberta** (Lei §4). A aba que abre por padrão continua com uma leitura.
- **Cada aba segue a permissão da tela de onde veio:**
  - Presença: `dashboards.tempos_pessoas.ver` (a própria) e `ver_todos` (de todos);
  - Execuções: `dashboards.pessoas.ver`;
  - Meu desempenho: `dashboards.meu_desempenho.ver`.
  - A aba some para quem não tem a permissão dela.
- **Quem hoje só via Tempos por pessoa** (os operadores, o João Lucas) continua chegando nela.
  - Tempos de produção passa a aparecer para quem tem a permissão de Tempos de produção **ou** a de Presença.
  - Quem tiver só Presença abre direto nela.
  - Se a tela de Tempos de produção precisar de uma regra a mais para isso, diga como resolveu.

#### Frente 3 · Endereços e busca
- **Todo endereço antigo redireciona,** com o mesmo padrão da 87:
  - `/dashboards/tempos-por-pessoa` → Tempos de produção, aba Presença;
  - `/dashboards/pessoas` → Tempos de produção, aba Execuções;
  - `/dashboards/meu-desempenho` → Meus afazeres, aba Meu desempenho;
  - `/dashboards/qualidade` → Motivos, na parte "Onde a peça sai com problema".
  - O redirecionamento que já existe para `/dashboards/tempo-por-setor` continua.
- **Um teste cobre cada endereço antigo.**
- **A Auditoria** continua mostrando os nomes antigos e passa a mostrar os novos.
- **A busca geral e as palavras do catálogo** apontam para o lugar novo.

#### Permissões
- **Nenhuma permissão sai do catálogo** nesta sessão. Isso mexeria nos cargos sem a autorização do dono.
- **A de Qualidade fica sem tela.** Registre como pendência para o dono decidir se tira.

### O que esta sessão pode mudar no banco
- **Nada.** É só o site. Se achar que precisa de uma porta nova, pare e diga no reporte.

### Armadilhas
1. **O Modo TV e o tablet** não podem ganhar nem perder nada. O Modo TV abre `/dashboards/modo-tv`, que fica.
2. **O teto do pacote inicial:** nenhuma das abas novas pode puxar telas para o pacote inicial. Meça do jeito da SESSAO-90 (o método único do `index.html`).
3. **Tempos de produção já tem a aba "Pessoas"/"Montadores"** (o tempo de cada um por móvel). **Ela fica.** "Presença" é outra coisa: o tempo e a presença de cada pessoa no setor. Os nomes não podem confundir: se achar outro nome melhor que "Presença", use e diga.
4. **Os gráficos de Pessoas e Qualidade que saem:** apague o código que ficar sem uso, mas não as portas do banco.

### Fora do escopo
- Configurações (feito na 87), a Fábrica e o Comercial.
- Mudar o que cada painel calcula.
- Tirar permissão, cargo ou dado.
- O ClickUp: o dono não usa mais.

### Critérios de aceite
- [ ] O menu Dashboards mostra só Visão do dia, Tempos de produção e Motivos, nessa ordem, para quem tem as permissões.
- [ ] Tempos de produção tem as abas Presença e Execuções, com os mesmos números de antes. Prova: os prints de antes e de depois da mesma pessoa e do mesmo período batem.
- [ ] Meus afazeres tem a aba Meu desempenho, com os mesmos números de antes.
- [ ] Um operador e o João Lucas continuam vendo a própria presença. O Admin vê a de todos. Quem não tem a permissão da aba não a vê.
- [ ] Os quatro endereços antigos redirecionam para a aba certa, e um teste cobre cada um.
- [ ] Cada aba nova faz só a leitura dela, ao ser aberta (prova na aba Rede).
- [ ] O Modo TV abre igual.
- [ ] tsc, lint, testes, build dentro do teto e a bateria do banco verdes. Verificador do cofre com zero erro.
- [ ] Prints:
  - o menu;
  - Tempos de produção com Presença e com Execuções;
  - Meus afazeres com Meu desempenho;
  - tudo a 1440 e a 375.

### Cofre
- A demanda, a linha na Ordem, o diário e o handoff com "como testar passo a passo".
- [[MOC - Tempos e Paineis]] e o mapa das telas em [[MOC - Interface e Navegacao]] atualizados.
- **Decisão do dono (vigente):** os Dashboards ficam com três telas (Visão do dia, Tempos de produção, Motivos); o que servia nas outras virou aba (28/12).
- **Provisórias (⏳):**
  - o nome "Presença";
  - "Meu desempenho" em Meus afazeres;
  - Qualidade fora do menu, com a permissão parada esperando o dono;
  - o ranking "Peças atendidas por pessoa" fora.

### Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.** O que faltar e for reversível vira decisão provisória registrada. O que for irreversível ou mexer em dado fica parado, com a pergunta no reporte.
- **Ciclo do `CLAUDE.md`:** a lista de tarefas espelha as frentes; o diário fica em `_docs/Plataforma/Execucao/SESSAO-98.md`; um commit por frente.
- **Reporte:** `_escritorio/handoffs/sessao-98-dashboards-em-tres-telas-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

### Para o publicador
- **Quando:** só entre 22h e 5h. Fora disso, pare e diga "fora da janela".
- **Antes:** traga a main mais nova para a frente e rode o portão de novo. Conflito que não seja trivial: pare e diga onde.
- **Só o site.** Nenhum banco e nenhuma função.
- **Conferência no ar:**
  - o menu com as três telas;
  - Tempos de produção abrindo nas abas novas;
  - `/dashboards/tempos-por-pessoa` levando à Presença;
  - o Modo TV abrindo.

Texto para o dono sempre em português de gente, sem códigos.
