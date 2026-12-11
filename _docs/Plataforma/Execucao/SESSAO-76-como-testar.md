---
titulo: "SESSAO-76 — como testar as permissões no navegador (o guia das etapas 76a e 76b)"
tipo: guia
data: 2026-12-11
tags: [plataforma, permissoes, testes, guia]
---

# 🧪 Como testar as permissões no navegador (76a e 76b)

> Tudo roda **neste computador**: o banco local (com todas as atualizações), um servidor que imita a Supabase e o app. **Nada sai daqui** e **ninguém entra no site publicado.** Cada mesa sobe a SUA cópia (o banco fica na memória dela; as portas são escolhidas sozinhas).

## 1. Subir

```
npm run teste:permissoes
```

Rode em segundo plano. Em uns 20 s ele imprime o endereço do app (`App: http://127.0.0.1:<porta>`), o do servidor e a **tabela de logins**. Para só conferir que sobe e derrubar: `npm run teste:permissoes -- --conferir`.

## 2. Desligar — SÓ assim

```
npm run teste:permissoes:desligar
```

Derruba só o que **esta mesa** subiu, pelos PIDs guardados em `.teste-permissoes/<porta>.pid`. ⚠️ **Nunca** derrube processo pelo nome ou por um pedaço do comando (`node`, `vite`, `npm`, o nome da mesa): o Escritório e o próprio agente também têm isso no comando — foi assim que a 76 caiu em 11/12, 05:53 ([[Memoria - Git Shell e Windows 2#E-422|E-422]]).

## 3. Os logins (senha de todos: `teste76`)

| Pessoa | Login | O que é |
|---|---|---|
| Super Admin | `teste.super` | o dono: modo espião e o que é só do super admin |
| Admin Completo | `teste.admin` | admin com tudo |
| Admin Financeiro | `teste.adminfin` | admin com área Financeiro e lista curta (Dashboards, Afazeres, Chat, Equipe) |
| Gestor Montagem | `teste.gestor` | gestor da MONTAGEM; o time: Operador e Personalizado · PIN 7603 |
| Adm PCP e Logística | `teste.pcp` | Administrativo de PCP e Logística |
| Adm Logística | `teste.logistica` | Administrativo da Logística |
| Vendedor | `teste.vendedor` | Comercial e disparo (a Interleads é falsa) |
| Operador 2 Setores | `teste.operador` | MONTAGEM e FITAMENTO · PIN 7601 |
| Operador Personalizado | `teste.personalizado` | MONTAGEM, com "+ criar card avulso" e "− comentar" · PIN 7602 |
| Operador Rotas | `teste.rotas` | equipe da rota de hoje e de amanhã |
| Entregador | `teste.entregador` | modo entregador, na equipe da rota |
| Modo TV | `teste.tv` | modo TV |
| Pessoa Arquivada | `teste.arquivado` | o login tem que ser recusado |
| Tablet da MONTAGEM | — | na tela de entrar, "Modo tablet do setor", PIN **76** |

Quem for criado pela tela entra com a senha padrão `trocar76` (e troca no 1º login).

**Os dados de mentira:** 3 pedidos no PCP, cards na fila e trabalhando em todos os setores de produção, estoque livre, um danificado, devolução, 5 prontos no aguardo, a rota de hoje (2 pedidos) e a de amanhã (1) no "TESTE Baú 1", 2 listas de disparo com 3 clientes, o grupo "TESTE Grupo da Fábrica", afazeres, metas, sugestões e um aviso para cada pessoa. Tudo começa com "TESTE".

**O que "teria saído" do sistema** (a Interleads falsa, as outras funções): abra `<servidor>/local/saidas`.

## 4. A matriz

- Metade A (operação): `_escritorio/handoffs/sessao-76-matriz-A.md` — a **76a** marca aqui.
- Metade B (escritório): `_escritorio/handoffs/sessao-76-matriz-B.md` — a **76b** marca aqui.
- Cópia que vai para o git (sem marcação): `_docs/Plataforma/Execucao/dados/SESSAO-76-matriz-A.md` e `-B.md`. Permissão nova? `npm run teste:permissoes:matriz` gera de novo.

**Como marcar a coluna Resultado:**
- ✅ deu certo;
- ❌ deu errado — com o nome do print (`a-012-gestor-ve-botao.png`) e a frase de erro que apareceu;
- ⏭️ pulei — com o motivo.

Cada linha tem os dois lados: **quem pode** (o botão aparece e funciona) e **quem não pode** (não aparece; o endereço direto leva para a casa; o banco recusa com a frase). Teste os dois.

## 5. Achou defeito?

**Anote na matriz; não conserte.** Quem conserta é a 76c (o juiz). Se o ambiente em si falhar (não sobe, uma tela dá erro que não é de permissão), anote ⏭️ com a frase e siga.

## 6. Limites conhecidos do ambiente

- O ao vivo funciona (o servidor tem o websocket), mas **sem** a regra de quem pode ouvir cada canal.
- Mapa, rota pelas ruas, chamadas de vídeo, aviso no celular e o Tiny não existem aqui (respondem "No ambiente de teste, nada sai do computador").
- A senha e os logins valem só neste computador.
