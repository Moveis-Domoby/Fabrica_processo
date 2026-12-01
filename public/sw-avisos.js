/*
 * Domoby · service worker MÍNIMO dos avisos do chat (SESSAO-66, P18).
 *
 * Escrito à mão, sem plugin: só cuida do push e do clique no aviso. NÃO guarda
 * o site em cache, NÃO intercepta pedido nenhum (sem "fetch") — o site segue
 * exatamente como antes. Nasce só quando a pessoa toca em "Ativar".
 *
 *   push  → se o app já está aberto e EM FOCO, não mostra nada (a própria tela
 *           avisa); senão mostra o aviso. A etiqueta é por conversa
 *           ("c-{id}"): mensagens seguidas da mesma conversa trocam o aviso
 *           anterior (um só, com a contagem). Chamada: "Atender" / "Recusar".
 *   clique → foca a aba aberta (e leva à conversa) ou abre uma nova.
 */
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (evento) => evento.waitUntil(self.clients.claim()))

async function abaEmFoco() {
  const abas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  return abas.some((a) => a.focused && a.visibilityState === 'visible')
}

self.addEventListener('push', (evento) => {
  let d = null
  try {
    d = evento.data ? evento.data.json() : null
  } catch {
    d = null
  }
  if (!d || !d.titulo) return
  evento.waitUntil(
    (async () => {
      if (d.tipo === 'chamada_fim') {
        const abertos = await self.registration.getNotifications({ tag: d.etiqueta })
        abertos.forEach((n) => n.close())
        if (!d.perdida) return
      } else if (await abaEmFoco()) {
        return
      }
      const chamada = d.tipo === 'chamada'
      await self.registration.showNotification(d.titulo, {
        body: d.corpo,
        icon: d.icone || '/icones/domoby-192.png',
        badge: '/icones/domoby-mascara-192.png',
        tag: d.etiqueta,
        renotify: true,
        requireInteraction: chamada,
        vibrate: chamada ? [400, 200, 400, 200, 400] : [120],
        data: { url: d.url, tipo: d.tipo },
        actions: chamada
          ? [
              { action: 'atender', title: 'Atender' },
              { action: 'recusar', title: 'Recusar' },
            ]
          : [],
      })
    })(),
  )
})

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  const dados = evento.notification.data || {}
  let url = dados.url || '/inicio/chat'
  if (dados.tipo === 'chamada') {
    // tocar no aviso da chamada = atender (o botão "Recusar" recusa)
    url += (url.includes('?') ? '&' : '?') + 'acao=' + (evento.action === 'recusar' ? 'recusar' : 'atender')
  }
  evento.waitUntil(
    (async () => {
      // SESSAO-67 (auditoria): o aviso só abre telas da própria plataforma
      let destino
      try {
        destino = new URL(url, self.location.origin)
        if (destino.origin !== self.location.origin) throw new Error('outra origem')
      } catch {
        url = '/inicio/chat'
        destino = new URL(url, self.location.origin)
      }
      destino = destino.href
      const abas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const aba = abas.find((a) => new URL(a.url).origin === self.location.origin)
      if (aba) {
        // a aba aberta troca de tela sem recarregar (uma chamada em curso continua)
        aba.postMessage({ tipo: 'domoby-abrir', url: url })
        return aba.focus()
      }
      return self.clients.openWindow(destino)
    })(),
  )
})
