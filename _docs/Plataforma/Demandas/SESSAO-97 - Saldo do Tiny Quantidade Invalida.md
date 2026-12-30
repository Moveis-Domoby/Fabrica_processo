---
titulo: "SESSAO-97 — O saldo que não chega ao Tiny (\"Campo quantidade inválido\") e o nome do aviso de teste"
tipo: demanda
status: entregue no ramo
data: 2026-12-28
atualizado: 2026-12-28
tags: [plataforma, demanda, area/tiny-n8n, area/estoque]
---

> Gravada pela fila do Escritório em 28/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-97-saldo-do-tiny-quantidade-invalida-prompt-claude-code.md`), copiado aqui sem reescrever (os títulos rebaixados um nível). Diário: [[SESSAO-97]] · handoff: [[handoff_2026_12_28_sessao97_saldo_do_tiny_quantidade_invalida]] · mapa: [[MOC - Tiny e n8n]] · [[MOC - Estoque]] · decisão: [[D-820 - Alvo zero no ajuste do Tiny vai por entrada ou saida|D-820]] · lição: [[Memoria - Tiny n8n e Integracoes 2#E-520|E-520]].

# 🎯 SESSAO-97 — O saldo que não chega ao Tiny ("Campo quantidade inválido") e o nome do aviso de teste

**Origem:** o dono, no chat com o Cowork, em 28/12/2026 às 21:28: "Ajuste os 3 pontos ai". Os três pontos eram estes:
- o erro do saldo do Tiny (esta sessão);
- o aviso "Estoque de peças - teste" (esta sessão);
- os Dashboards (SESSAO-98, à parte).

**Número:** 97. Se estiver ocupado na Ordem ou na fila, use o próximo livre e diga no reporte.
**Frente:** `sessao-97-saldo-do-tiny-quantidade-invalida`. Nasce da main mais nova (`origin/main`; em 28/12 era `2ffb2925`, de 24/12).
**A demanda não existe no cofre.** Este pedido é a demanda inteira. Grave-a em `_docs/Plataforma/Demandas/SESSAO-97 - Saldo do Tiny Quantidade Invalida.md` e acrescente a linha na Ordem.

### O que acontece hoje (lido no banco vivo em 28/12)
- **Seis produtos estão parados na fila do saldo do Tiny** com "Gravar no Tiny: Campo quantidade inválido":
  - Estante Basic 15 nichos branca;
  - Estante 4 nichos semi aberta branca;
  - Estante Basic larga 4 nichos branca;
  - Penteadeira camarim (até o chão) branca;
  - Balcão / cantinho do café Ponta Negra;
  - Cadeira Tiffany Eames rosa.
- **O erro vem desde 06/11.** Foram 32 falhas nos últimos 5 dias; a última, hoje às 17:28. A varredura da madrugada põe esses produtos de novo na fila, e eles falham de novo.
- **Esses produtos estão com o saldo errado no Tiny.**

### A causa (já achada pelo Cowork, confira)
A conta está na leitura do saldo (`plt_fn_tiny_estoque_leitura`), no ramo **"(2) A PLATAFORMA MANDA"**:

```
v_qtd := v_dep_saldo + (v_livres - v_saldo);
if v_qtd >= 0 then  tipo 'B' (balanço), quantidade v_qtd
else                tipo 'S' (saída),   quantidade v_saldo - v_livres
```

- **Quando o balanço do depósito daria negativo e a plataforma tem MAIS que o total do Tiny** (`v_livres > v_saldo`), a saída sai com quantidade **negativa**. O Tiny recusa.
- **Os seis casos são todos esse.** O depósito "Fábrica" da loja está negativo (a loja vendeu sem saldo), e o total do Tiny fica abaixo das livres. Dois exemplos, com a leitura de hoje:
  - **Estante 4 nichos:** Tiny total −5 · depósito Fábrica da loja −7 · livres 0. A conta dá −7 + 5 = −2, então "saída de **−5**".
  - **Cadeira Tiffany rosa:** Tiny total 6 · depósito Fábrica da loja −3 · livres 8. A conta dá −3 + 2 = −1, então "saída de **−2**".
- **O fluxo do n8n não é o problema:** o nó "Tiny · gravar estoque" manda o objeto `estoque` do jeito que a porta devolve, sem filtrar o tipo. O conserto é só no banco. **Não mexa no n8n.**

### O que fazer

#### Frente 1 · A conta certa
Na mesma leitura, no ramo "A PLATAFORMA MANDA", troque a escolha do tipo por:

| Situação | Tipo | Quantidade |
|---|---|---|
| `alvo = saldo do depósito + (livres − total do Tiny)` dá ≥ 0 | B (balanço) | o alvo (como hoje) |
| o alvo dá < 0 e a diferença (livres − total) é **positiva** | **E (entrada)** | a diferença |
| o alvo dá < 0 e a diferença é **negativa** | S (saída) | total − livres (como hoje) |

- **A quantidade nunca sai zero nem negativa.** Diferença zero já termina antes, em "já igual".
- **A escolha do depósito não muda** (o "Fábrica" da loja quando existe, senão o "Geral" da fábrica), nem o texto das observações.
- **Parta do corpo VIVO da função no banco,** não das atualizações antigas. Recrie só ela, com a mesma assinatura e as mesmas permissões.
- **Diga no reporte se mais algum caminho** que grava saldo no Tiny tem a mesma conta. Se tiver, corrija igual.

#### Frente 2 · O nome do aviso "Estoque de peças - teste"
- **Ele não é um teste esquecido.** É o aviso que o sistema de estoque de peças assina desde 06/11, a pedido do dono (está na atualização do banco de 06/11, a do aviso com etapa e produto).
  - Mandou 190 avisos nos últimos 7 dias, todos entregues.
  - Desligar quebraria esse sistema.
- **O ajuste é só o nome:** "Estoque de peças - teste" passa a ser **"Estoque de peças - troca de etapa"**, ao lado do "Estoque de peças - troca de setor".
- **Nada mais muda nele:** continua ligado, com o mesmo endereço, os mesmos eventos e o mesmo segredo.
- **É mudança de dado autorizada pelo dono** ("Ajuste os 3 pontos ai", 28/12). Vai escrita na atualização do banco, aplicada só pelo publicador.

### O que esta sessão pode mudar no banco
- **A função de leitura do saldo,** recriada.
- **Um dado:** o nome desse único aviso. Nada mais.
- **Os produtos parados não são mexidos à mão.** A varredura da madrugada põe os seis de volta na fila sozinha, como faz todo dia.

### Armadilhas
1. **Teste sem chamar o Tiny.** Na bateria do banco, monte as respostas falsas do Tiny com os números de cada caso:
   - os 6 de hoje;
   - um caso de balanço normal;
   - um caso em que a saída é a certa.
   - Prove o tipo e a quantidade de cada um.
2. **Modo espião:** nada muda; a fila do saldo já não roda dentro de um teste.
3. **O teto de peças e o ponto de partida** (os ramos 1 e 3 da função) ficam exatamente como estão.

### Fora do escopo
- O fluxo do n8n, os tokens do Tiny e o renovador.
- O depósito da loja negativo: é a loja vendendo sem saldo, assunto de processo, não de sistema.
- Qualquer outro aviso para outros programas.

### Critérios de aceite
- [ ] Os 6 casos reais, na bateria, devolvem tipo E com a quantidade positiva certa:
  - Estante 4 nichos → E 5;
  - Cadeira Tiffany → E 2;
  - os outros, pela mesma conta.
- [ ] Balanço positivo e saída verdadeira continuam iguais a hoje.
- [ ] Nenhuma quantidade zero ou negativa sai da função, em nenhum caso: prova com uma varredura de combinações na bateria.
- [ ] O aviso renomeado: o mesmo id, ligado, com o mesmo endereço e os mesmos eventos.
- [ ] tsc, lint, testes, build e a bateria do banco (permissões, espião e varredura de escrita) verdes. Verificador do cofre com zero erro.

### Cofre
- A demanda, a linha na Ordem, o diário e o handoff com "como testar passo a passo".
- Uma lição na nota do Tiny: balanço negativo não é aceito, e saída com quantidade negativa também não; quando o alvo negativo vem de faltar saldo, a escrita certa é entrada.
- Atualize a observação do aviso "teste" no handoff de 06/11, se ela estiver em alguma nota viva.

### Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.** O que faltar e for reversível vira decisão provisória registrada. O que for irreversível ou mexer em dado fica parado, com a pergunta no reporte.
- **A atualização do banco** fica só escrita em arquivo, com carimbo depois da última da main (`20261223210000_` em 24/12) e das frentes aprovadas e ainda não publicadas que você encontrar.
- **Reporte:** `_escritorio/handoffs/sessao-97-saldo-do-tiny-quantidade-invalida-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.
- **ClickUp:** o dono não usa mais. Não abra nem mova tarefa.

### Para o publicador
- **Quando:** só entre 22h e 5h. Fora disso, pare e diga "fora da janela".
- **Ordem:** só o banco. Nenhuma função do servidor muda, e o site não muda (se mudar algo do site, suba depois do banco).
- **Antes de aplicar:**
  - confira que o corpo vivo da função de leitura é o mesmo de origem. Se for diferente, pare;
  - anote quantos produtos estão parados na fila.
- **Dado autorizado:** trocar o nome do aviso "Estoque de peças - teste" para "Estoque de peças - troca de etapa". Nenhum outro dado muda.
- **Depois:**
  - a função recriada;
  - o aviso com o nome novo, ligado, com o mesmo endereço;
  - a porta não executável por visitante.
- **Não reenvie os parados à mão:** a varredura da madrugada faz isso. O dono confere no dia seguinte, em Integrações › Tiny.

Texto para o dono sempre em português de gente, sem códigos.
