---
titulo: "Chat 2.0 — benchmark de mercado e as decisões da noite (01/12/2026)"
tipo: inspiracao
data: 2026-12-01
atualizado: 2026-12-01
tags: [plataforma, inspiracao, chat, area/chat]
---

# 🔎 Chat 2.0 — benchmark de mercado (01/12/2026)

> Cópia fiel das seções 2 e 3 do guia comum da noite do Chat 2.0 (escrito pelo orquestrador a partir do pedido do dono de 01/12/2026, 02:11). É a referência que o dono consulta para validar: o que o mercado tem, o que a plataforma adota e as **decisões provisórias** da noite (P1–P20). A fundação é a [[SESSAO-60 - Chat 2.0 - Fundacao Lista e Mensagens]].

## 2. Benchmark — o que o mercado tem e o que adotamos

Apps comparados: **WhatsApp** (referência do dono), **Telegram**, **Slack**, **Microsoft Teams**, **Google Chat**, **Discord**. Legenda: ✅ adotado nesta noite · ⚠️ adotado com ajuste · ❌ fora (com o porquê) · 🟰 já existe na plataforma.

### 2.1 Lista de conversas
| Recurso | Mercado | Decisão |
|---|---|---|
| Fixar conversas no topo | WhatsApp 3 (testando 5), Telegram 5, Slack ilimitado (estrela) | ✅ **até 5**, pela ordem de fixação (seção 3) |
| Arquivar conversa | WhatsApp, Telegram | ✅ (volta sozinha se chegar mensagem, como no WhatsApp; canais obrigatórios não arquivam) |
| Silenciar (8 h, 1 semana, sempre) | todos | ✅ |
| Marcar como não lida | WhatsApp, Slack, Teams | ✅ |
| Filtros rápidos (Todas, Não lidas, Grupos, Canais, Menções) | WhatsApp (listas), Telegram (pastas), Slack | ✅ |
| Busca de conversas e pessoas | todos | ✅ |
| Contador de não lidas e badge | todos | 🟰 (balão) + ✅ no título da aba |
| Rascunho guardado por conversa | WhatsApp, Slack, Telegram | ✅ (no aparelho) |

### 2.2 Mensagens
| Recurso | Mercado | Decisão |
|---|---|---|
| Responder citando | todos | ✅ (toque na citação rola até a original) |
| Reações com emoji | todos | ✅ 1 por pessoa por mensagem, 6 rápidas + qualquer emoji |
| Encaminhar | WhatsApp, Telegram, Teams | ✅ marca "Encaminhada"; anexo encaminhado **não duplica o arquivo** |
| Editar e apagar | todos | 🟰 (já existe; o admin vê o histórico) |
| Favoritar mensagem + lista "Mensagens favoritas" | WhatsApp, Slack (salvos), Teams | ✅ |
| Fixar mensagem na conversa | WhatsApp 3→4, Telegram, Slack | ⚠️ **até 3** por conversa |
| Menções @pessoa e @todos | todos | ✅ (@todos só admins nos grupos grandes — seção 3) |
| Confirmação de entrega/leitura | WhatsApp ✓✓ azul, Teams | ✅ ✓ enviada · ✓✓ lida; em grupo "lida por todos" + "Dados da mensagem" (quem leu) |
| "Digitando…" e "gravando áudio…" | todos | ✅ efêmero pelo websocket, sem gravar nada |
| Online agora | Slack, Teams, WhatsApp | ⚠️ só a bolinha **online agora**; **sem "visto por último às…"** (vira vigilância no trabalho) |
| Formatação (*negrito* _itálico_ ~tachado~ ```código```, listas, citação) e link clicável | WhatsApp, Slack | ✅ |
| Separador de data e "N mensagens não lidas" | todos | ✅ |
| Enquetes | WhatsApp, Telegram, Teams | ✅ (grupos e canais) |
| Busca dentro da conversa e geral | todos | ✅ (busca em português no banco, por página) |
| "Mídia, links e documentos" da conversa | WhatsApp, Telegram | ✅ |
| Prévia de link (cartão com imagem) | todos | ❌ exige o servidor buscar qualquer endereço da internet (risco de segurança e custo). Link continua clicável. |
| Mensagem agendada / lembrar depois | Slack, Teams, Telegram | ❌ nesta noite (vira ideia no handoff) |
| Mensagem urgente que repete o aviso | Teams | ❌ nesta noite (a "ciência obrigatória" dos canais cobre o caso crítico) |
| Mensagens temporárias / visualização única | WhatsApp, Telegram | ❌ empresa precisa de registro (histórico honesto, regra da casa) |
| Criptografia ponta a ponta | WhatsApp | ❌ impede busca e auditoria; a plataforma protege por login, permissões no banco e conexão cifrada |
| Tradução / transcrição de áudio | WhatsApp, Teams | ❌ exige serviço pago de voz para texto (ideia futura) |

### 2.3 Mídia
| Recurso | Mercado | Decisão |
|---|---|---|
| Qualquer arquivo | WhatsApp até 2 GB | ⚠️ **até 25 MB** (limite seguro do plano gratuito, igual aos anexos do card); executáveis bloqueados |
| Colar print (Ctrl+V) com prévia e legenda | Slack, Teams, WhatsApp Web | ✅ |
| Arrastar e soltar, várias imagens com legenda | todos | ✅ |
| Foto comprimida + opção "qualidade original" | WhatsApp (HD), Telegram | ✅ WebP até 1600 px por padrão; "enviar como arquivo" mantém o original |
| Visualizador de imagem (zoom, setas, baixar) | todos | ✅ |
| Vídeo tocando na conversa | todos | ✅ (arquivo até 25 MB) |
| Áudio: gravar, pausar, retomar, ouvir antes, descartar, enviar direto | WhatsApp | ✅ (cadeado: segurar e deslizar para cima trava; deslizar para a esquerda cancela; no computador, clique) |
| Onda do áudio, velocidade 1×/1,5×/2×, tocar o próximo em sequência, "ouvido" (microfone azul) | WhatsApp | ✅ |
| Áudio continua tocando ao trocar de tela | WhatsApp, Telegram | ✅ mini reprodutor |
| Câmera dentro do app / vídeo redondo | WhatsApp | ❌ (o celular já tem câmera; anexar foto cobre) |

### 2.4 Emojis e figurinhas
| Recurso | Mercado | Decisão |
|---|---|---|
| Todos os emojis (o mesmo conjunto Unicode do WhatsApp), busca em português, tons de pele, recentes | WhatsApp | ✅ com o desenho do próprio aparelho (zero peso) + bandeiras no Windows |
| Emoji sozinho fica grande | WhatsApp, Telegram | ✅ (1 a 3 emojis) |
| Figurinhas: enviar, salvar a recebida, favoritar, pacotes | WhatsApp, Telegram | ✅ |
| Importar figurinhas | Telegram (pacotes), WhatsApp (apps de terceiros) | ✅ arquivos WebP/PNG/JPG/GIF e pacote `.wastickers`/`.zip` |
| Criar figurinha de uma foto | WhatsApp | ✅ recorte quadrado (sem remover fundo: pesado) |
| Pacote da empresa | Slack (emoji próprio) | ✅ o admin publica |
| GIFs da internet | WhatsApp, Slack, Teams | ❌ exige chave de serviço externo; GIF como arquivo funciona |

### 2.5 Grupos e canais
| Recurso | Mercado | Decisão |
|---|---|---|
| Nome, descrição, foto | todos | ✅ |
| Adicionar e remover gente depois de criado | todos | ✅ |
| Vários admins (promover, rebaixar) | todos | ✅ |
| Só admins enviam / só admins editam os dados | WhatsApp | ✅ |
| Grupo **aberto** (aparece em "Explorar grupos", qualquer um entra) x **privado** (só admin adiciona) | Slack, Teams, Telegram | ✅ |
| Sair do grupo; último admin sai → o membro mais antigo vira admin | WhatsApp | ✅ |
| Mensagens de sistema ("Fulano adicionou Beltrano") | todos | ✅ |
| Canais de avisos (só quem publica escreve; todos leem; reações sim, respostas não) | WhatsApp Canais, Teams Anúncios | ✅ vários canais; "Avisos gerais" vira o canal padrão |
| Público por setor e canal obrigatório (não dá para sair) | Teams, Staffbase | ✅ |
| "Li e estou ciente" com quem confirmou e quem falta | Teams, intranets | ✅ (segurança do trabalho, regras da fábrica) |
| "Visto por N" no aviso | WhatsApp Canais, Teams | ✅ |
| Comunidades / tópicos | WhatsApp, Telegram | ❌ (grupos + canais bastam para uma empresa deste tamanho) |

### 2.6 Chamadas
| Recurso | Mercado | Decisão |
|---|---|---|
| Voz e vídeo, particular e em grupo | WhatsApp (até 32), Teams, Meet | ✅ até **16 com câmera** (grade paginada), áudio até 50 |
| Tocar, atender, recusar, chamada perdida, retornar | todos | ✅ |
| Chamada em andamento no grupo ("Entrar") | WhatsApp, Slack huddle | ✅ |
| Microfone, câmera, trocar câmera, alto-falante, compartilhar tela | todos | ✅ (compartilhar tela no computador) |
| Rede ruim: qualidade se adapta, cai para só áudio | todos | ✅ |
| Continuar na chamada navegando pelo sistema | Teams, Slack | ✅ janela minimizada |
| Toca mesmo com a aba fechada | todos (app instalado) | ✅ notificação no navegador (Android e computador; iPhone só com o app na tela inicial) |
| Gravar | Teams, Meet (pago), Zoom | ✅ aviso "Gravando" para todos; vai para o Google Drive |
| Fundo desfocado | Teams, Meet | ❌ pesado para o tablet e o celular do galpão |

---

## 3. Decisões provisórias da noite (o dono valida de manhã)

Cada frente que tocar no assunto registra a decisão no **pacote do cofre** como `D-?` provisória, com "↩️ revisa D-NN" quando mexer numa decisão antiga.

- **P1 · Tamanho das páginas** — ↩️ revisa a regra de setembro (10 mensagens, 5 conversas): passa a **30 mensagens** e **15 conversas** por página (fora as fixadas, que vêm junto na 1ª página). Motivo: com 10 mensagens curtas a tela do computador não enche, e a tela pede a página seguinte na hora (2 a 3 idas ao servidor para abrir uma conversa — fere a regra de "uma requisição por tela"). Uma página de 30 é uma ida só, com custo de banco igual (índice por cursor). O total de leituras cai.
- **P2 · Quem cria grupos** — continua a regra de setembro (**líderes e admins**), agora com um ajuste em Configurações para o admin trocar para "todos".
- **P3 · Fixar conversas** — até **5** por pessoa. A **primeira fixada fica no topo**, depois a segunda… (ordem de fixação). A 6ª avisa: "Você já tem 5 conversas fixadas. Desafixe uma para fixar esta." Fixada não arquiva.
- **P4 · Fixar mensagens** — até **3** por conversa. Na particular, os dois podem. No grupo, quem pode editar os dados do grupo (padrão: admins). Nos canais, quem publica.
- **P5 · Reações** — 1 por pessoa por mensagem; tocar de novo tira; outra troca.
- **P6 · Arquivos** — até **25 MB** por arquivo. Bloqueados: `.exe .msi .bat .cmd .com .scr .ps1 .vbs .js .jar .apk .dll .lnk`. Foto vai comprimida (WebP, até 1600 px, ~80%) com miniatura de 320 px gerada **no navegador** (o plano gratuito não tem a transformação de imagem do armazenamento).
- **P7 · Áudio** — até **15 minutos** por áudio; Opus mono (~24 kbps: 1 minuto ≈ 180 kB).
- **P8 · Emojis** — o conjunto completo que o aparelho suporta (o mesmo padrão Unicode que o WhatsApp usa), com o desenho do aparelho; bandeiras no Windows por uma fonte pequena que só baixa no Windows. O desenho exato do WhatsApp é da Meta e não pode ser copiado.
- **P9 · Figurinhas** — WebP 512×512; até 100 kB parada e 500 kB animada (o mesmo limite do WhatsApp). Arquivo guardado **uma vez só** (pelo conteúdo), não importa quantas vezes seja enviado ou salvo.
- **P10 · Grupo aberto x privado** — aberto: aparece em "Explorar grupos" e qualquer pessoa entra sozinha. Privado: não aparece; só admin adiciona.
- **P11 · Canais de avisos** — vários; criados por admin; "Avisos gerais" vira o canal padrão (os parabéns de aniversário continuam lá). Público: empresa toda ou setores escolhidos. Canal obrigatório não deixa sair nem silenciar "para sempre" (no máximo 8 h). Reações sim, respostas não. Quem publica pode marcar o aviso com **"Pedir ciência"**: cada pessoa toca "Li e estou ciente"; quem publicou vê quem confirmou e quem falta.
- **P12 · @todos** — em grupo com mais de 10 pessoas, só admins. Em canal, só quem publica.
- **P13 · Enquetes** — escolha única ou múltipla; o voto é visível (como no WhatsApp); pode mudar o voto até quem criou encerrar.
- **P14 · Presença** — só "online agora" (bolinha), sem "visto por último".
- **P15 · Leitura** — sem opção de desligar a confirmação de leitura (é empresa).
- **P16 · Chamadas** — servidor de chamadas **LiveKit**: começa na nuvem gratuita deles (5.000 minutos-participante por mês e 100 pessoas ao mesmo tempo; passou do limite, o plano gratuito **corta**), com o mesmo código pronto para rodar num servidor próprio (a Hostinger onde já roda o n8n) se o uso crescer. Nada de mídia passa pela Supabase.
- **P17 · Gravação** — feita **no navegador de quem grava**, enviada em partes, durante a chamada, **direto para o Google Drive da contato@domoby.com.br** (nada passa pelo armazenamento da plataforma, que é pequeno). Todos na chamada veem "● Gravando" e uma mensagem fica na conversa. Outro e-mail: o arquivo continua da empresa (no Drive da contato@) e é **compartilhado** com o e-mail digitado, que recebe um e-mail com o link. Não dá para "salvar direto na conta de outra pessoa" sem a senha dela, e anexar no e-mail não funciona porque o Gmail limita anexos a 25 MB (meia hora de vídeo passa disso). E-mail de fora da empresa mostra um aviso de confirmação; tudo fica no registro de atividade.
- **P18 · Notificações** — dentro do app: som, contador no título da aba e aviso do navegador quando a aba está escondida. Com a aba fechada: notificação do navegador (o "push"), que a pessoa liga uma vez. Conversa silenciada não avisa (menção a você avisa).
- **P19 · Retenção** — mensagens para sempre (regra de setembro). Mídia também, **com painel de espaço** para o admin e alerta em 80% do 1 GB do plano gratuito.
- **P20 · Fora desta noite** — prévia de link, mensagem agendada, mensagem urgente que repete, mensagens temporárias, visualização única, criptografia ponta a ponta, status/stories, GIFs da internet, transcrição, ligação para telefone, fundo desfocado.
