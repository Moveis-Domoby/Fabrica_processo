---
titulo: PLT - API Aberta
tipo: nota
atualizado: 2026-09-17
tags: [plataforma, api, integracao]
---

> [!info] Origem
> Nota absorvida de `docs/api.md` do repo em 17/09/2026 (unificação dos docs no cofre). Escrita na SESSAO-11; continua válida. Handoff: [[handoff_2026_08_28_sessao11_api_rotas]] · Memória de execução: [[SESSAO-11]].

# API aberta da Plataforma de Produção (SESSAO-11)

A porta de integrações da plataforma. O n8n — ou qualquer sistema — chama a
Edge Function `api`; ninguém de fora toca as tabelas direto. Todas as regras
do domínio (append-only, um card de pedido por pedido, DANIFICADO automático,
movimentação sem qualidade para origem `api`) são TRIGGERS no banco e valem
para esta porta igualzinho.

- **Base:** `https://<projeto>.supabase.co/functions/v1/api`
- **Autenticação:** header `X-Chave-API: pltk_…` — chave gerada em
  *Administração → API e integrações* (o valor aparece UMA vez; revogar corta
  o acesso na hora). Escopo `leitura` só faz GET; `escrita` faz tudo.
- Chave inválida/ausente → `401` (e a tentativa fica nos logs da função).
- **Execução (iniciar/finalizar) NÃO existe na API:** tempo de execução é
  gesto de pessoa, não de integração.

## Endpoints

| Método | Rota | O que faz |
|---|---|---|
| GET | `/setores` | setores ativos |
| GET | `/etapas?setor_id=N` | etapas ativas de um setor |
| GET | `/cards?setor_id=&tipo=&limite=&deslocamento=` | cards (sem os arquivados) |
| GET | `/cards/:id` | um card |
| GET | `/cards/:id/eventos` | a história completa do card |
| POST | `/cards` | criar card de pedido ou de unidade (nasce no PCP) |
| POST | `/cards/:id/mover` | mover para setor/etapa — sem estado de qualidade |
| DELETE | `/cards/:id` | arquivar (exclusão lógica — nada se apaga) |
| POST | `/automacoes/:id/disparar` | **SESSAO-27:** dispara uma automação do canvas cujo QUANDO é "Chamada de fora" (precisa estar LIGADA). Corpo opcional: `{ "card_id": 123 }` ou `{ "pedido": 13541 }` e `{ "dados": {…} }` livres. Responde `{ execucao_id, situacao, resultado }`. Chave de **escrita**. |

Todo evento desta porta sai com `origem: "api"` e `dados.integracao` com o
nome da chave — a linha do tempo do card conta quem foi. (Os gestos da
automação disparada saem com `origem: "automacao"` e o nome dela como o porquê;
o nome da chave vai no contexto da execução.)

**↪️ SESSAO-27 — o caminho de volta (plataforma → n8n):** o bloco "Chamar
endereço de fora" de uma automação faz `POST` no endereço escolhido com
`{ automacao, execucao_id, gatilho, contexto, card, pedido, enviado_em }` e os
cabeçalhos `X-Domoby-Automacao` (o id) e `X-Assinatura` (HMAC-SHA256 do corpo
com a chave da automação — visível ao super admin no painel do bloco).

## Exemplos (validados na entrega da sessão)

```bash
# Setores
curl -H "X-Chave-API: $CHAVE" "$BASE/setores"

# Criar card de UNIDADE para um pedido que já existe no banco
curl -X POST -H "X-Chave-API: $CHAVE" -H "Content-Type: application/json" \
  -d '{"pedido_numero":13098,"tipo":"unidade","item_seq":1,"item_codigo":"061",
       "item_descricao":"Guarda-roupa Master","indice_unidade":1,"total_unidades":2}' \
  "$BASE/cards"
# → {"card_id":10}

# Mover o card para a SECC (sem qualidade — atestação é gesto humano)
curl -X POST -H "X-Chave-API: $CHAVE" -H "Content-Type: application/json" \
  -d '{"setor_codigo":"secc"}' "$BASE/cards/10/mover"
# → {"evento_id":47}

# A história do card
curl -H "X-Chave-API: $CHAVE" "$BASE/cards/10/eventos"

# Arquivar (o "excluir": some das telas, a história fica)
curl -X DELETE -H "X-Chave-API: $CHAVE" "$BASE/cards/10"
# → {"arquivado":true}
```

Erros de regra vêm com `422` e a mensagem do banco em português (ex.: mover
card arquivado, iniciar sem parecer).

## Webhooks de saída (RF-52)

Cadastrados em *Administração → API e integrações*: URL + tipos de evento
assinados (+ segredo opcional → header `X-Assinatura` com HMAC-sha256 do
corpo). Quando o evento acontece, entra na fila `plt_webhook_entregas` e o
POST sai em até 1 minuto (pg_cron + pg_net), com até 5 tentativas.

Payload:

```json
{
  "evento_id": 47,
  "tipo": "movimentacao_setor",
  "ocorrido_em": "2026-08-28T07:08:54Z",
  "origem": "api",
  "card_id": 10,
  "setor_origem": "PCP",
  "setor_destino": "SECC",
  "etapa_origem": null,
  "etapa_destino": { "id": 12, "nome": "A CORTAR" },
  "estado_qualidade": null,
  "observacao": null,
  "dados": { "integracao": "n8n produção" },
  "card": {
    "tipo": "unidade",
    "pedido_numero": 13098,
    "item_codigo": "061",
    "produto_tiny_id": 123456789,
    "item_descricao": "Guarda-roupa Master",
    "indice_unidade": 1,
    "total_unidades": 2
  }
}
```

**↪️ 06/11/2026 (ajuste do dono, a pedido do sistema de estoque de peças):**
o aviso passou a levar `etapa_origem` e `etapa_destino` (`{id, nome}` da
coluna; `null` quando o evento não tem a etapa — card que nasce, entrada vinda
do PCP sem coluna de origem) e, dentro de `card`, o `produto_tiny_id` (produto
do Tiny da fábrica: o gravado no card ou, se o card não guardou, o do código do
item — `fn_produto_do_item`; `null` em item personalizado e em card sem item).
Só acréscimos — nada mudou de nome nem de lugar. Migration
`20261106010000_plt_aviso_etapa_e_produto.sql`.

**Para quem assina (o que a `origem` quer dizer):** `interface` = gesto de
alguém na tela; `api` = chamada da API; `automacao` = a plataforma fez sozinha.
Em `movimentacao_etapa`, **todo** `automacao` é o card saindo da FILA do setor
(ex.: A MONTAR) para a primeira coluna de trabalho (ex.: MONTANDO) no instante
em que alguém o **inicia** — pelo botão ou arrastando para a coluna de
trabalho; vem junto um `execucao_iniciada` (`interface`) no mesmo milissegundo
(conferido em 06/11: 532 de 532 no último mês). É movimento real, conta igual
aos outros. **Atenção:** o card também troca de coluna em
`movimentacao_setor` (quando muda de setor) — ex.: PCP → MONTAGEM caindo direto
em MONTANDO, ou MONTANDO → LIMPEZA E EMBALAGEM; quem precisa de toda entrada e
saída de uma coluna assina os dois tipos.

## ↪️ SESSAO-88 — as rotas de modelos (o FACTORY)

| Método | Rota | O que faz |
|---|---|---|
| POST | `/modelos` | recebe o **pacote do móvel** (o contrato: [[PLT - Pacote do Movel (contrato com o Factory)]]): 201 novo (`pendente`), 200 repetido, 409 versão menor ou igual com outro conteúdo, 413 grande demais, 422 fora do contrato (com o `campo`), 429 envios demais (20 por minuto por chave, com `tente_em_segundos`) |
| GET | `/modelos/:codigo` | a situação: a última versão recebida com aquele código (e o motivo, se recusada) e a aprovada que vale; 404 se não existe |

- **Escopo novo `modelos`** ([[D-705 - O escopo modelos na chave da API fechado nos dois sentidos|D-705]]), fechado nos dois sentidos (`supabase/functions/api/escopo.ts`): só a chave `modelos` usa `/modelos` (leitura e escrita → 403) e a chave `modelos` recebe 403 em **todas** as outras rotas, inclusive as de leitura. Sem chave → 401, como sempre.
- **A gravação:** o arquivo vai ao armário privado `plt-modelos` (compactado) **antes** da linha no banco; se a linha falha, o que subiu é apagado. O caminho do arquivo é o próprio conteúdo (código, versão e impressão): reenviar reaproveita. O validador e o caminho são **os mesmos** da carga inicial (`supabase/functions/_shared/pacote-do-movel.ts`).
- **O registro:** toda chamada de `/modelos` (e toda chamada barrada de uma chave `modelos`) vai para o registro de atividade (`modelo_api`: a chave, o método, o código, a versão, o status e o resultado — **nunca o corpo**). As tabelas: [[Banco - Produtos e Modelos]].

## O que a API NÃO faz (de propósito)

- Não lê nada do Tiny (a plataforma só recebe — D-31/D-33).
- Não marca qualidade nem executa (gestos humanos).
- Não cria nada no ClickUp — a ponte morreu (D-33); as entregas vivem na
  tela ROTAS da própria plataforma.
- Marcar "entregue" na plataforma não atualiza o Tiny (a automação do
  ClickUp que faz isso continua intocada — ligar os dois é decisão futura).

## ↪️ SESSAO-96 — a rota dos projetos de corte (o FACTORY)

| Método | Rota | O que faz |
|---|---|---|
| POST | `/cortes` | recebe o `.factorypcp` **inteiro no corpo** (como está no Drive), com `X-Factory-Pasta` (a pasta da tela do FACTORY, em `encodeURIComponent`; vazio = nenhuma) e `X-Factory-Hora` (a hora do arquivo, ISO). 201 versão nova (`{codigo, situacao: "nova_versao", versao, tipo, chapas, pecas, ligados}`) · 200 `repetido` (mesmo conteúdo, nada muda) · 200 `fora_do_sistema` (guardou só o código e o nome) · 413 grande demais (> 4 MB) · 422 cortado/não é JSON/outro formato/peça que não existe (com o `campo`) · 429 envios demais (60 por minuto por chave, com `tente_em_segundos`) |

- **Escopo novo `cortes`** ([[D-808 - O escopo cortes na chave da API fechado nos dois sentidos|D-808]] ⏳), fechado nos dois sentidos (`supabase/functions/api/escopo.ts`): só a chave `cortes` usa `/cortes`; a chave `cortes` recebe 403 em todas as outras rotas. Sem chave → 401. O dono cria a chave em Configurações › Integrações ("Só projetos de corte (FACTORY)").
- **O caminho:** o mesmo leitor e a mesma gravação do roteiro do PC (`supabase/functions/_shared/projeto-factory.ts`): lê e valida → classifica (número de pedido no nome; Minimarcenaria pela pasta ou pelo nome; o "JP" fica fora com a sugestão) → confere → o desenho no armário `plt-cortes` → as linhas no banco; falhou a linha, apaga o que subiu. Tabelas: [[Banco - Cortes do FACTORY]].
- **O registro** (`corte_api`): a chave, o método, o código, o status e o resultado — **nunca o nome do projeto nem o corpo** (o da Minimarcenaria pode ter nome de cliente).
- Quem chama: o fluxo do n8n `domoby-factory-cortes.json` e o roteiro `scripts/factory/cortes/enviar-projetos.mjs`.
