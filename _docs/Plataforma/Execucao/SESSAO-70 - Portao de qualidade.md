---
titulo: "SESSAO-70 — o portão de qualidade do contato e do evento no clipe"
tipo: execucao
data: 2026-12-03
atualizado: 2026-12-03
tags: [execucao, sessao-70, chat, portao, area/chat]
---

# 🚦 SESSAO-70 — o portão de qualidade

> Vale o portão inteiro da [[SESSAO-68 - Portao de qualidade|SESSAO-68]] (itens 1–9) + os itens desta demanda. Qualquer item vermelho, intermitente ou sem prova = não passa.

## Resultado: 🟢 PORTÃO VERDE — pronto para publicar (depois da SESSAO-69, fora do expediente)

Registros dos comandos (fora do repositório): `C:\Users\wccau\AppData\Local\Temp\s70\` (`g-*.txt`, `build-antes.txt`, `build-depois.txt`) · prints: `C:\Users\wccau\.escritorio\telas\domoby\sessao-70-chat-contato-e-evento\`. Commit medido: `4cf184f` (o último de código).

| # | Item | Comando | Resultado | Prova |
|---|---|---|---|---|
| 1 | Código | `npm run lint` · `npx tsc -b` | ✅ 0 erro, 0 aviso · 0 erro | `g-lint.txt`, `g-tsc.txt` |
| 2 | Montagem e peso | `npm run build` (main × branch) | ✅ ok — **JS inicial 237,5 KB** (main 237,4; teto do portão 240) | `build-antes.txt`, `g-build.txt`; pedaços abaixo |
| 3 | Testes | `npm test -- --maxWorkers 3` ×2 | ✅ **166 arquivos · 1.283 testes** verdes nas duas (+4 arquivos, +38 testes desta sessão) | `g-test1.txt`, `g-test2.txt` |
| 4 | Banco | `npm run test:banco` ×2 (a atualização nova roda 2× dentro do bloco) | ✅ **2.931 ✔ · 0 ✘ · TUDO VERDE** nas duas; a atualização nova roda 2× sem erro; portas ≤ 50 ms (a maior: 10,9 ms) | `g-banco1.txt`, `g-banco2.txt` |
| 5 | Caminhos no navegador | vitrine `vite.vitrine70.config.ts` (dados de mentira, websocket simulado) | ✅ roteiro inteiro (abaixo) em 375, 768, 1280 e 1920×1080, claro e escuro; console **0 erro, 0 aviso** depois de cada carga | prints 01–41 |
| 6 | Acessibilidade | `axe-core` (teste `acessibilidade.test.tsx`) + teclado | ✅ 0 falha grave/crítica no clipe, nos 2 formulários (com o calendário aberto) e nos 2 cartões; teclado: setas/Enter/Esc no clipe e no calendário (testes e navegador); interruptores `role=switch`; contraste: pares dos tokens de etiqueta (texto escuro sobre fundo claro, > 7:1) | testes + print 07/10 |
| 7 | Segurança | bloco 70 da bateria · busca de segredo no diff · `npm audit --omit=dev` | ✅ ataques recusados (quem não participa não lê, não responde, não edita, não cancela, não vê quem vai; marcação de página, link de script, pessoa inativa/tablet, campos a mais: recusados); nenhum segredo no que mudou; `npm audit`: 1 alta **antiga** (a mesma do portão da SESSAO-68), nenhuma nova | abaixo |
| 8 | Peso no banco | bateria (×100) | ✅ 138 B por resposta → 1 ano (100 eventos × 30) ≈ **400 kB**; contato/evento são mensagens comuns (dados ≤ 1,3 kB); nenhuma tabela nova; ao vivo: 1 aviso por resposta, só no canal da conversa | `g-banco1.txt` |
| 9 | Cofre | `verificar.mjs --gerar` + `verificar.mjs` | ✅ zero erro (13 avisos, todos de história ou de antes) | o handoff |
| 10 | Varredura de permissão das funções de política | a consulta da SESSAO-69 §0, no bloco 70 | ✅ **0 linhas** (a permissão da figurinha, já em produção desde 03/12 ~03:01, é posta no teste enquanto o arquivo da 69 não está neste ramo) | `g-banco1.txt` |
| 11 | Prévia e aviso dos dois tipos | testes `contatoEvento.test.tsx` + bloco 70 | ✅ "👤 Contato: nome" (o da plataforma pelo cadastro) · "📅 Evento: nome" · "📅 Evento cancelado: nome" — na lista, na citação e no aviso com o sistema fechado | testes |

## 2 · Pedaços (comprimidos, KB) — main → branch

JS inicial **237,4 → 237,5** (+0,1: as frases "Contato"/"Evento" da prévia na lista, que mora no pacote inicial). Novos, **fora do inicial**: MensagemEvento 2,9 · MensagemContato 2,0 · ModalEvento 4,8 · ModalContato 1,7 · ModalQuemVai 1,1 · pessoasEscolhidas 0,3. Cresceram com motivo: PainelConversa 30,4 → 31,1 (o clipe novo e os encaixes) · `formato` (pedaço compartilhado do chat) 3,5 → 5,5 (datas, telefone, agenda). Nada de vitrine no `dist/`.

## 4 · Banco ×100 (bloco 70: 10 mil eventos, 315 mil respostas)

Responder: as minhas 0,10 ms · o resultado 0,82 ms · a porta inteira gravando 1,97 ms · quem vai (30) 0,88 ms · página com 10 eventos 10,93 ms · editar 6,37 ms · cancelar 4,57 ms. Nenhuma varredura sequencial. Papel simulado: quem não participa não lê a página, não responde, não edita, não cancela, não vê quem vai; ninguém lê a tabela das respostas nem as ajudantes direto.

## 5 · O roteiro no navegador (vitrine)

Abrir o clipe (ordem e cores) → Contato da plataforma (seletor, enviar, cartão com setor) → "Conversar" (abriu a particular) → contato de fora ("Vai como +55…", cartão com Copiar/WhatsApp `wa.me` com `noopener noreferrer`) → criar evento (calendário: PageDown, setas, Enter; hora pela seleção) → responder "Vou", trocar para "Talvez" → outra pessoa responde ao vivo (`vitrine70.responde`: a contagem mudou sem reler) → "Quem vai" (1 leitura no clique) → editar ("editada") → cancelar (confirmação, riscado) → evento passado ("Encerrado", congelado) → "Adicionar à agenda" (o `.ics` baixou: 18:00 de Brasília = 21:00Z, lembrete 30 min antes) → conversa só de leitura e grupo "só administradores enviam": **sem o clipe**. Larguras: 1280 (prints 01–18), 375 (20–24), 768 (30), 1920 escuro (40–41). Sem rolagem lateral em nenhuma.

**Não visto de verdade:** o `.ics` aberto no Calendário do Windows (conferido o conteúdo) e o "Ligar" chamando de verdade (sem conta de chamadas; o botão pede a ligação pelo mesmo caminho dos outros).
