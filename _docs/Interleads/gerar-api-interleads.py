"""Gera as notas de referência da API (base Chatwoot) para o cofre da Domoby.

Uso: python3 -I gerar_ild.py <swagger.json> <pasta de saída> <commit> <data>
"""
import json
import re
import sys
from pathlib import Path

SPEC, SAIDA, COMMIT, DATA = sys.argv[1], Path(sys.argv[2]), sys.argv[3], sys.argv[4]
s = json.load(open(SPEC))
COMP = s["components"]
SCHEMAS = COMP["schemas"]
PARAMS = COMP["parameters"]

NOTAS = {
    "ILD - API - Contatos": {
        "tags": ["Contacts", "Contact Labels", "Custom Attributes", "Custom Filters"],
        "titulo": "Contatos, etiquetas do contato, atributos personalizados e filtros salvos",
        "resumo": "buscar, criar, atualizar e mesclar contatos; ligar contato a uma caixa (`contact_inboxes`); conversas do contato; etiquetas do contato; definições de atributos personalizados; filtros salvos.",
    },
    "ILD - API - Conversas e Mensagens": {
        "tags": ["Conversations", "Conversation", "Conversation Assignments", "Conversation Labels", "Messages"],
        "titulo": "Conversas, atribuição, etiquetas da conversa e mensagens (inclui envio de modelo do WhatsApp)",
        "resumo": "listar, filtrar, abrir conversa (inclusive já com a mensagem de modelo), mudar status e prioridade, atribuir a pessoa ou time, etiquetas da conversa, listar e criar mensagens.",
    },
    "ILD - API - Conta, Caixas, Agentes e Times": {
        "tags": ["Account", "Profile", "Agents", "Teams", "Inboxes", "Inbox API", "Labels", "Canned Responses", "Account AgentBots"],
        "titulo": "Conta, perfil, agentes, times, caixas de entrada, etiquetas, respostas prontas e robôs da conta",
        "resumo": "dados da conta e do perfil do dono do token; agentes; times e membros; caixas de entrada (de onde saem os modelos do WhatsApp: `GET /inboxes/{id}` traz `message_templates`); etiquetas da conta; respostas prontas; robôs.",
    },
    "ILD - API - Automacoes, Webhooks, Integracoes e Campanhas": {
        "tags": ["Webhooks", "Automation Rule", "Integrations", "Campaigns", "Audit Logs", "Help Center"],
        "titulo": "Webhooks da conta, regras de automação, integrações, campanhas, auditoria e central de ajuda",
        "resumo": "cadastrar e manter webhooks (é por aqui que as respostas chegam ao sistema), regras de automação nativas, integrações (hooks), campanhas nativas, trilha de auditoria e central de ajuda.",
    },
    "ILD - API - Relatorios": {
        "tags": ["Reports"],
        "titulo": "Relatórios (v1 e v2)",
        "resumo": "métricas de conversas, agentes, caixas, etiquetas e times; resumos por período.",
    },
    "ILD - API - Plataforma e Cliente Publico": {
        "tags": ["Accounts", "Account Users", "AgentBots", "Users", "Contacts API", "Conversations API", "Messages API", "CSAT Survey Page"],
        "titulo": "API de Plataforma (super admin) e API pública do cliente (canal API e widget)",
        "resumo": "**não serve para a Domoby no dia a dia**: a de Plataforma exige token de super admin da instalação (que é da Interleads, não nosso); a pública do cliente é para canais do tipo API e para o widget do site.",
    },
}

METODOS = ["get", "post", "put", "patch", "delete"]
CURTO = 700  # tamanho máximo das descrições comuns


def ref_nome(ref):
    return ref.split("/")[-1]


def resolver(x):
    seen = 0
    while isinstance(x, dict) and "$ref" in x and seen < 10:
        r = x["$ref"]
        if r.startswith("#/components/schemas/"):
            x = SCHEMAS[ref_nome(r)]
        elif r.startswith("#/components/parameters/"):
            x = PARAMS[ref_nome(r)]
        else:
            break
        seen += 1
    return x


def limpar(t, n=CURTO):
    if not t:
        return ""
    t = re.sub(r"\s+", " ", str(t)).strip().replace("|", "\\|")
    return t if len(t) <= n else t[: n - 1].rstrip() + "…"


def tipo(sch):
    if not isinstance(sch, dict):
        return "?"
    if "$ref" in sch:
        return f"`{ref_nome(sch['$ref'])}`"
    if "allOf" in sch:
        return " + ".join(tipo(x) for x in sch["allOf"])
    if "oneOf" in sch or "anyOf" in sch:
        return " ou ".join(tipo(x) for x in sch.get("oneOf", sch.get("anyOf", [])))
    t = sch.get("type", "object" if "properties" in sch else "?")
    if isinstance(t, list):
        t = "/".join(t)
    if t == "array":
        return f"lista de {tipo(sch.get('items', {}))}"
    if "enum" in sch:
        vals = ", ".join(f"`{v}`" for v in sch["enum"][:12])
        return f"{t} ({vals}{'…' if len(sch['enum']) > 12 else ''})"
    if sch.get("format"):
        return f"{t} ({sch['format']})"
    return t


def campos(sch, prefixo="", profundidade=0, obrig=None, linhas=None):
    """Achata as propriedades de um schema em linhas (campo, tipo, obrigatório, descrição)."""
    if linhas is None:
        linhas = []
    sch = resolver(sch)
    if not isinstance(sch, dict):
        return linhas
    if "allOf" in sch:
        for parte in sch["allOf"]:
            campos(parte, prefixo, profundidade, None, linhas)
        return linhas
    req = set(sch.get("required", []))
    for nome, prop in (sch.get("properties") or {}).items():
        nome_full = f"{prefixo}{nome}"
        p = prop
        linhas.append((nome_full, tipo(p), "sim" if nome in req else "", limpar(resolver(p).get("description") if isinstance(resolver(p), dict) else "", 260)))
        alvo = resolver(p)
        if profundidade < 2 and isinstance(alvo, dict):
            if alvo.get("type") == "object" or "properties" in alvo:
                if "$ref" not in p or profundidade < 1:
                    campos(alvo, nome_full + ".", profundidade + 1, None, linhas)
            elif alvo.get("type") == "array" and isinstance(alvo.get("items"), dict):
                it = resolver(alvo["items"])
                if isinstance(it, dict) and "properties" in it and ("$ref" not in alvo["items"] or profundidade < 1):
                    campos(it, nome_full + "[].", profundidade + 1, None, linhas)
    return linhas


def tabela(linhas, cab):
    if not linhas:
        return ""
    out = ["| " + " | ".join(cab) + " |", "|" + "---|" * len(cab)]
    for l in linhas:
        out.append("| " + " | ".join(f"`{l[0]}`" if i == 0 else (l[i] or "") for i in range(len(cab))) + " |")
    return "\n".join(out)


def exemplo_de(conteudo):
    for mt, c in conteudo.items():
        if "example" in c:
            return mt, c["example"]
        sch = c.get("schema", {})
        r = resolver(sch)
        if isinstance(r, dict) and "example" in r:
            return mt, r["example"]
    return None, None


def operacao(caminho, metodo, op, longas):
    o = [f"### {metodo.upper()} `{caminho}`"]
    seg = op.get("security") or s.get("security") or []
    auth = sorted({k for d in seg for k in d})
    o.append(f"**{op.get('summary','')}** · `{op.get('operationId','')}` · etiqueta: {', '.join(op.get('tags', []))}" + (f" · autenticação: {', '.join(auth)}" if auth else " · sem autenticação"))
    desc = op.get("description")
    if desc:
        lim = 6000 if longas else CURTO
        d = str(desc).strip()
        if len(d) > lim:
            d = d[: lim - 1].rstrip() + "…"
        o.append("")
        o.append("\n".join("> " + linha for linha in d.splitlines()))
    params = []
    for p in op.get("parameters", []):
        p = resolver(p)
        params.append((p.get("name"), p.get("in", ""), tipo(p.get("schema", {})), "sim" if p.get("required") else "", limpar(p.get("description"), 260)))
    if params:
        o.append("")
        o.append(tabela(params, ["Parâmetro", "Onde", "Tipo", "Obrig.", "Descrição"]))
    rb = op.get("requestBody")
    if rb:
        cont = rb.get("content", {})
        for mt, c in cont.items():
            sch = c.get("schema", {})
            nome = ref_nome(sch["$ref"]) if "$ref" in sch else "inline"
            linhas = campos(sch)
            o.append("")
            o.append(f"**Corpo** (`{mt}`, esquema `{nome}`{', obrigatório' if rb.get('required') else ''}):")
            if linhas:
                o.append("")
                o.append(tabela(linhas, ["Campo", "Tipo", "Obrig.", "Descrição"]))
        mt, ex = exemplo_de(cont)
        if ex is not None:
            txt = json.dumps(ex, ensure_ascii=False, indent=2)
            if len(txt) > 2500 and not longas:
                txt = txt[:2500] + "\n…"
            o.append("")
            o.append(f"Exemplo (`{mt}`):")
            o.append("```json\n" + txt + "\n```")
    resp = []
    for cod, r in (op.get("responses") or {}).items():
        sch = None
        for mt, c in (r.get("content") or {}).items():
            sch = c.get("schema")
            break
        resp.append(f"`{cod}` {limpar(r.get('description'), 80)}" + (f" → {tipo(sch)}" if sch else ""))
    if resp:
        o.append("")
        o.append("**Respostas:** " + " · ".join(resp))
    return "\n".join(o)


def cabecalho(nome, titulo, tags_fm, extra=""):
    return (
        "---\n"
        f"titulo: \"Interleads — {titulo}\"\n"
        "tipo: referencia\n"
        f"data: {DATA}\n"
        f"atualizado: {DATA}\n"
        f"origem: \"especificação OpenAPI oficial do Chatwoot (repositório chatwoot/chatwoot, pasta swagger/, commit {COMMIT}), gerada por script; a Interleads roda sobre o Chatwoot\"\n"
        f"tags: [interleads, api, chatwoot, referencia{', ' + tags_fm if tags_fm else ''}]\n"
        "---\n\n"
        f"# 📘 {nome}\n\n"
        "> [!info] De onde vem e como ler\n"
        "> **Gerada da especificação oficial do Chatwoot** (a base da Interleads), não escrita à mão. "
        f"Fonte: `chatwoot/chatwoot`, pasta `swagger/`, commit `{COMMIT}` (versão 4.20.3 do Chatwoot, de {DATA}). "
        "A nossa instância diz `5.6.0` em `GET /api` — é a numeração da própria Interleads por cima do Chatwoot. "
        "Rotas que a Interleads acrescentou estão em [[ILD - Recursos Proprios da Interleads]].\n"
        "> - **Na conta da Domoby, `{account_id}` = `48`.** Base: `https://appchat01.interleads.chat`.\n"
        "> - Autenticação, paginação e erros: [[ILD - Como Chamar a API]]. Ids da nossa conta: [[ILD - Conta Domoby]].\n"
        "> - Os esquemas citados (`contact`, `conversation`…) estão em [[ILD - API - Esquemas]].\n"
        "> - Textos das rotas em inglês, como na fonte. ✅ = rota que a plataforma já usa e foi provada na conta 48 (09/12/2026).\n"
        + (extra and f"\n{extra}\n")
        + "\n"
    )


USADAS = {
    ("get", "/api/v1/accounts/{account_id}/inboxes/{id}"),
    ("get", "/api/v1/accounts/{account_id}/agents"),
    ("get", "/api/v1/accounts/{account_id}/teams"),
    ("get", "/api/v1/accounts/{account_id}/labels"),
    ("get", "/api/v1/accounts/{account_id}/custom_attribute_definitions"),
    ("get", "/api/v1/accounts/{account_id}/contacts/search"),
    ("get", "/api/v1/accounts/{account_id}/contacts/{id}"),
    ("post", "/api/v1/accounts/{account_id}/contacts"),
    ("post", "/api/v1/accounts/{account_id}/contacts/{id}/contact_inboxes"),
    ("get", "/api/v1/accounts/{account_id}/contacts/{id}/conversations"),
    ("get", "/api/v1/accounts/{account_id}/conversations/{conversation_id}/messages"),
    ("post", "/api/v1/accounts/{account_id}/conversations"),
    ("post", "/api/v1/accounts/{account_id}/conversations/{conversation_id}/messages"),
    ("get", "/api/v1/accounts/{account_id}/conversations/{conversation_id}/labels"),
    ("post", "/api/v1/accounts/{account_id}/conversations/{conversation_id}/labels"),
    ("post", "/api/v1/accounts/{account_id}/conversations/{conversation_id}/assignments"),
    ("get", "/api/v1/accounts/{account_id}/webhooks"),
    ("post", "/api/v1/accounts/{account_id}/webhooks"),
    ("patch", "/api/v1/accounts/{account_id}/webhooks/{webhook_id}"),
    ("delete", "/api/v1/accounts/{account_id}/webhooks/{webhook_id}"),
}

# índice: operações por tag
por_tag = {}
for caminho, item in s["paths"].items():
    for m in METODOS:
        if m in item:
            op = item[m]
            for t in op.get("tags", ["(sem etiqueta)"]):
                por_tag.setdefault(t, []).append((caminho, m, op))

SAIDA.mkdir(parents=True, exist_ok=True)
resumo_indice = []
cobertas = set()
for nome, cfg in NOTAS.items():
    corpo = [cabecalho(nome, cfg["titulo"], ", ".join(t.lower().replace(" ", "-") for t in cfg["tags"][:3]))]
    corpo.append(f"**O que tem aqui:** {cfg['resumo']}\n")
    # sumário
    sumario = []
    for t in cfg["tags"]:
        for caminho, m, op in sorted(por_tag.get(t, []), key=lambda x: (x[0], METODOS.index(x[1]))):
            marca = " ✅" if (m, caminho) in USADAS else ""
            sumario.append(f"| {t} | `{m.upper()}` | `{caminho.replace('/api/v1/accounts/{account_id}', '…')}` | {limpar(op.get('summary'), 80)}{marca} |")
    corpo.append("## Sumário\n\n`…` = `/api/v1/accounts/{account_id}`.\n\n| Grupo | Método | Rota | O que faz |\n|---|---|---|---|\n" + "\n".join(sumario) + "\n")
    n_ops = 0
    for t in cfg["tags"]:
        ops = sorted(por_tag.get(t, []), key=lambda x: (x[0], METODOS.index(x[1])))
        if not ops:
            continue
        corpo.append(f"## {t}\n")
        for caminho, m, op in ops:
            longas = op.get("operationId") in ("create-a-new-message-in-a-conversation", "newConversation") or "template" in str(op.get("description", "")).lower()
            bloco = operacao(caminho, m, op, longas)
            if (m, caminho) in USADAS:
                bloco = bloco.replace("\n", " ✅\n", 1)
            corpo.append(bloco + "\n")
            n_ops += 1
            cobertas.add((m, caminho))
    corpo.append("## Ver também\n\n[[000 - INTERLEADS (indice)]] · [[ILD - Como Chamar a API]] · [[ILD - API - Esquemas]] · [[ILD - Conta Domoby]]\n")
    texto = "\n".join(corpo)
    (SAIDA / f"{nome}.md").write_text(texto)
    resumo_indice.append((nome, n_ops, len(texto.encode())))

# esquemas
linhas = [cabecalho("ILD - API - Esquemas", "esquemas (objetos) da API", "esquemas")]
linhas.append("Cada esquema com os seus campos (até 2 níveis). Os pedidos e respostas das notas de rotas citam estes nomes.\n")
nomes = sorted(SCHEMAS)
linhas.append("## Sumário\n\n" + " · ".join(f"`{n}`" for n in nomes) + "\n")
for n in nomes:
    sch = SCHEMAS[n]
    linhas.append(f"## `{n}`\n")
    d = limpar(resolver(sch).get("description") if isinstance(resolver(sch), dict) else "", 400)
    if d:
        linhas.append(f"> {d}\n")
    rs = resolver(sch)
    if isinstance(rs, dict) and rs.get("type") == "array":
        linhas.append(f"Lista de {tipo(rs.get('items', {}))}.\n")
        continue
    fl = campos(sch)
    if fl:
        linhas.append(tabela(fl, ["Campo", "Tipo", "Obrig.", "Descrição"]) + "\n")
    else:
        linhas.append(f"Tipo: {tipo(sch)}.\n")
linhas.append("## Ver também\n\n[[000 - INTERLEADS (indice)]] · [[ILD - Como Chamar a API]]\n")
texto = "\n".join(linhas)
(SAIDA / "ILD - API - Esquemas.md").write_text(texto)
resumo_indice.append(("ILD - API - Esquemas", len(nomes), len(texto.encode())))

todas = {(m, c) for c, it in s["paths"].items() for m in METODOS if m in it}
faltam = todas - cobertas
print("operações:", len(todas), "cobertas:", len(cobertas), "fora das notas:", sorted(faltam))
for n, k, b in resumo_indice:
    print(f"{b/1024:7.1f} KB  {k:4d}  {n}")
print("usadas não encontradas na especificação:", sorted(USADAS - todas))
