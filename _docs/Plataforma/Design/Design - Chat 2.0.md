---
titulo: "Modelo de sistema — Chat 2.0"
tipo: design
assunto: chat
atualizado: 2026-12-01
tags: [plataforma, design-system, modelo-de-sistema, design/chat, chat-2]
---

# 🧩 Design - Chat 2.0

> Continuação de [[Design - Meu Painel Chat Automacoes e Tech]] para os componentes do Chat 2.0 (noite de 01/12/2026, SESSAO-60…66). Padrão novo do chat entra **aqui**.

## SESSAO-66 · junção e notificações

- **Mensagem de chamada** (`src/chat/chamadas/MensagemChamada.tsx`, registro `porTipo`, pedaço próprio): ícone redondo (36 px) + texto da chamada do ponto de vista de quem lê; perdida em `danificado` (fundo e texto); na minha bolha (escura) o texto herda a cor e o botão vira sublinhado. Ação à direita: **"Entrar"** (botão `perfeito-forte`, branco) enquanto a chamada está viva; **"Ligar de volta"** (texto `info`) depois. Alvo de toque ≥ 44 px.
- **Aviso da gravação**: mensagem de sistema no centro ("⏺ Ana gravou a chamada de vídeo (12 min) · enviada para …").
- **Convite dos avisos** (topo da lista de conversas): faixa `info-fundo`/`info-borda` com sino, a pergunta, botão "Ativar" (fundo `superficie`) e ✕ "Agora não". Não aparece sem suporte, com o aviso já ligado, nem depois de bloqueado (a explicação mora em Meu Perfil).
- **Meu Perfil → Avisos do chat**: cartão no padrão das seções do perfil; estado do aparelho numa frase (verde ligado, âmbar bloqueado); botão "Ativar/Desligar neste aparelho"; caixa "Tocar um som curto"; "Ver meus aparelhos com aviso ligado" abre a lista (só no clique) com "Desligar" por aparelho. No celular o texto vem em cima e o botão embaixo.
- **Clipe do compositor**: Foto ou vídeo · Documento · **Enquete** (grupos e canais).
- **Dados do grupo → Mídia da conversa**: linha "Mídia, links e documentos ›" que abre a tela da frente de arquivos.
- **Título da aba**: "(N) Sistema Domoby" (99+ no máximo).

## O que cada frente trouxe (copiado dos pacotes)

### SESSAO-60 · 6. Modelo de sistema (para [[Design - Meu Painel Chat Automacoes e Tech]])

Lista 2.0 (pílulas `acao`/borda; ⋮ por linha, botão direito, segurar 450 ms; fixada com alfinete; silenciada com sino cortado e contador cinza; não lida marcada = bolinha vermelha; menção = "@" azul; online = bolinha verde `perfeito-forte`; pasta "Arquivadas" no fim); Conversa 2.0 (faixa das fixadas; divisória "N não lidas" em `info-fundo`; ✓/✓✓ com o ✓✓ em `info-borda` sobre a bolha escura; chips de reação; "Encaminhada"; citação com borda `acao`; ↓ flutuante com contador `info-forte`); menu de ações próprio (caixinha no computador, folha de baixo no celular). O registro `porTipo` e os encaixes do compositor: ver o handoff.

### SESSAO-61 · 5. Modelo de sistema (Design)

Componentes novos (não havia equivalente): bolha de áudio com onda, mosaico de fotos, visualizador em tela cheia, tela de envio de arquivos, painel de gravação sobre o compositor, mini reprodutor. Todos com tokens, alvos ≥ 44 px, rótulos em português e foco visível.

### SESSAO-62 · Modelo de Sistema

Painel do emoji (abas Emojis/Figurinhas) em cima do campo de escrever; no celular, da largura da tela. "+" das reações: o mesmo seletor no meio da tela. Emoji solto: classe `.emoji-nativo`. Bolha sem balão: `semBalao` no registro dos tipos.

### SESSAO-63 · Modelo de sistema (`Design - Meu Painel Chat Automacoes e Tech`)

- **Tela da chamada**: fundo `grafite-950` (vídeo aparece melhor), botões redondos de 56 px com legenda embaixo (44 px nos pequenos), sair em `danificado-forte`, "ligado" em `acao` (amarelo é ação: a economia ligada), "desligado" em branco com o ícone riscado. Quem fala: anel `acao`. Janelinha minimizada no alto à direita (longe do balão do chat e dos botões do rodapé), arrastável. Janela "recebendo" no alto, centralizada, `alertdialog`.
- Camadas: minimizada 52 · tela cheia 58 · recebendo 59 · avisos passageiros 60.

### SESSAO-64 · Modelo de sistema (Design do chat)

- O selo vermelho "● Gravando · Fulano" (pílula `bg-danificado-forte`, ponto pulsando + texto — nunca só cor), no cabeçalho da chamada; no celular desce para uma linha própria; compacto ("Gravando") na janelinha.
- O botão da barra segue o "Controle" da chamada (56 px, legenda embaixo); desabilitado = opacidade + `aria-disabled` e o toque **explica** o porquê (nunca botão mudo).
- `Modal` ganhou `camada="chamada"` para abrir por cima da tela da chamada.

### SESSAO-65 · 5. Modelo de sistema / Design

Painel "Dados do grupo" (lateral ≥ 640 px, tela inteira no celular e no balão), "Explorar" com abas, menu "+" da lista (novo grupo, explorar, novo canal de avisos), compositor com "Pedir ciência" e o botão da enquete, bolha da enquete com barras, aviso com o botão grande "Li e estou ciente".
