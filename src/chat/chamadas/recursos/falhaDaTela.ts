import { nomeDoNavegador, nomeDoSistema } from '../captura'

/**
 * SESSAO-72b (Frente 4, o Mac do Guilherme) — por que a tela não foi
 * compartilhada.
 *
 * No Mac, o navegador só mostra a tela se estiver liberado em Ajustes do
 * Sistema → Privacidade e Segurança → Gravação de Tela. Sem isso, o Chrome (e
 * o Edge) recusam com "Permission denied by system" — antes a ligação tratava
 * isso como "a pessoa desistiu" e não dizia nada.
 *
 *  · null      → a pessoa fechou a janela de escolher (desistiu): nada a dizer;
 *  · 'sistema' → o sistema do computador bloqueou (Mac ou Windows);
 *  · 'outro'   → falhou por outro motivo.
 */
export type FalhaDaTela = 'sistema' | 'outro'

export function motivoDaFalhaDaTela(e: unknown): FalhaDaTela | null {
  const nome = (e as { name?: string } | null)?.name ?? ''
  const texto = (e as { message?: string } | null)?.message ?? ''
  if (nome === 'NotAllowedError' || nome === 'PermissionDeniedError' || nome === 'SecurityError') {
    // o Chrome e o Edge: "Permission denied by system" (o sistema) × "Permission denied" (fechou a janela)
    return /system|sistema|operating/i.test(texto) ? 'sistema' : null
  }
  // o Safari e o Firefox, quando a pessoa fecha a escolha
  if (nome === 'AbortError' && /cancel|abort|user/i.test(texto)) return null
  return 'outro'
}

/** O texto do aviso, no sistema e no navegador da pessoa (quem está no Mac nunca lê "Windows"). */
export function textoDaFalhaDaTela(
  motivo: FalhaDaTela,
  ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent,
): string {
  const sistema = nomeDoSistema(ua)
  const nav = nomeDoNavegador(ua) ?? 'navegador'
  if (sistema === 'Mac') {
    const inicio = motivo === 'sistema' ? `O Mac está bloqueando o ${nav} de mostrar a tela.` : 'A tela não foi compartilhada.'
    return `${inicio} Abra os Ajustes do Sistema → Privacidade e Segurança → Gravação de Tela (em alguns Macs, "Gravação de Tela e Áudio do Sistema"), ligue o ${nav}, feche e abra o ${nav} de novo e toque em Tela outra vez.`
  }
  if (motivo === 'sistema') {
    return sistema === 'Windows'
      ? 'O Windows não deixou o navegador mostrar a tela. Confira as Configurações do Windows → Privacidade e segurança e tente de novo.'
      : 'O computador não deixou o navegador mostrar a tela. Confira as configurações de privacidade do computador e tente de novo.'
  }
  return 'A tela não foi compartilhada. Toque em Tela e tente de novo.'
}
