/**
 * SESSAO-70 · Contato e Evento — a lógica pura (testada): telefone, e-mail,
 * datas no horário de Brasília e o arquivo de agenda (.ics). Nada aqui fala
 * com o servidor.
 *
 * O horário de Brasília não tem horário de verão desde 2019: é sempre -03:00.
 * A tela mostra e escolhe em Brasília; o banco guarda o instante (timestamptz)
 * em ISO com o fuso.
 */

export const FUSO = 'America/Sao_Paulo'
const DESLOCAMENTO = '-03:00'

/** Os dados do contato como o banco guarda (formato da migration 20261203110000). */
export type DadosContato = { usuario_id: string } | { telefone?: string; email?: string; empresa?: string }

/** Os dados do evento como o banco guarda. */
export interface DadosEvento {
  inicio: string
  fim?: string
  dia_inteiro: boolean
  local?: string
  link?: string
  descricao?: string
  cancelado?: true
}

/** As três respostas do evento, na ordem do banco (opção 0, 1, 2). */
export const RESPOSTAS = ['Vou', 'Talvez', 'Não vou'] as const

// ------------------------------------------------------------------ telefone

/**
 * O telefone digitado vira só números, com o código do país (como o wa.me
 * pede): "(84) 99999-8888" → "5584999998888"; "+1 415 555 0100" →
 * "14155550100". Devolve null se não der para entender.
 */
export function normalizarTelefone(digitado: string): string | null {
  const bruto = digitado.trim()
  if (!bruto) return null
  const internacional = bruto.startsWith('+') || bruto.startsWith('00')
  let numeros = bruto.replace(/\D/g, '')
  if (bruto.startsWith('00')) numeros = numeros.slice(2)
  if (internacional) return /^[1-9]\d{7,14}$/.test(numeros) ? numeros : null
  numeros = numeros.replace(/^0+/, '') // o 0 da ligação de longa distância (0 84 …)
  if (numeros.length === 10 || numeros.length === 11) return `55${numeros}`
  if ((numeros.length === 12 || numeros.length === 13) && numeros.startsWith('55')) return numeros
  return null
}

/** Como o telefone aparece no cartão: "+55 (84) 99999-8888". */
export function telefoneNaTela(numeros: string): string {
  if (numeros.startsWith('55') && (numeros.length === 12 || numeros.length === 13)) {
    const ddd = numeros.slice(2, 4)
    const resto = numeros.slice(4)
    const meio = resto.length === 9 ? 5 : 4
    return `+55 (${ddd}) ${resto.slice(0, meio)}-${resto.slice(meio)}`
  }
  return `+${numeros}`
}

export function linkWhatsApp(numeros: string): string {
  return `https://wa.me/${numeros}`
}

export function emailValido(email: string): boolean {
  return email.length <= 254 && /^[^@\s<>"]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(email)
}

/** Texto livre que o banco recusa: marcação de página. */
export function temMarcacao(texto: string): boolean {
  return /<\s*[a-zA-Z!/?]/.test(texto)
}

// ------------------------------------------------------------------ datas

export interface DiaHora {
  ano: number
  /** 1 a 12 */
  mes: number
  dia: number
  hora: number
  minuto: number
}

/** O instante em Brasília, por partes. */
export function partesEmBrasilia(iso: string | Date): DiaHora {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: FUSO,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(d)
      .filter((x) => x.type !== 'literal')
      .map((x) => [x.type, Number(x.value)]),
  ) as Record<string, number>
  return { ano: p.year, mes: p.month, dia: p.day, hora: p.hour % 24, minuto: p.minute }
}

const dois = (n: number) => String(n).padStart(2, '0')

/** As partes (em Brasília) viram o ISO que o banco guarda: "2026-12-10T14:00:00-03:00". */
export function isoDeBrasilia(p: DiaHora): string {
  return `${p.ano}-${dois(p.mes)}-${dois(p.dia)}T${dois(p.hora)}:${dois(p.minuto)}:00${DESLOCAMENTO}`
}

/** A data (dia, mês, ano) existe no calendário? (31/02 não existe.) */
export function dataExiste(ano: number, mes: number, dia: number): boolean {
  const d = new Date(Date.UTC(ano, mes - 1, dia))
  return d.getUTCFullYear() === ano && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia
}

/**
 * Quando o evento termina (o mesmo cálculo do banco): com o fim, o fim; sem o
 * fim, o começo; dia inteiro, a meia-noite (Brasília) depois do último dia.
 */
export function terminaEm(d: Pick<DadosEvento, 'inicio' | 'fim' | 'dia_inteiro'>): Date {
  if (d.dia_inteiro) {
    const p = partesEmBrasilia(d.fim ?? d.inicio)
    const seguinte = new Date(Date.UTC(p.ano, p.mes - 1, p.dia + 1))
    return new Date(
      isoDeBrasilia({ ano: seguinte.getUTCFullYear(), mes: seguinte.getUTCMonth() + 1, dia: seguinte.getUTCDate(), hora: 0, minuto: 0 }),
    )
  }
  return new Date(d.fim ?? d.inicio)
}

export function encerrado(d: Pick<DadosEvento, 'inicio' | 'fim' | 'dia_inteiro'>, agora = new Date()): boolean {
  return terminaEm(d).getTime() <= agora.getTime()
}

const fmtDiaExtenso = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const fmtHora = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const fmtDiaCurto = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: 'numeric', month: 'short' })

/** "quarta-feira, 10 de dezembro de 2026" */
export function diaPorExtenso(iso: string): string {
  return fmtDiaExtenso.format(new Date(iso))
}

/** "14:00" */
export function horaCurta(iso: string): string {
  return fmtHora.format(new Date(iso))
}

/** O horário do cartão: "14:00 – 16:00", "Dia inteiro", "14:00 – 11 de dez., 09:00". */
export function horarioDoEvento(d: Pick<DadosEvento, 'inicio' | 'fim' | 'dia_inteiro'>): string {
  const mesmoDia = (a: string, b: string) => {
    const x = partesEmBrasilia(a)
    const y = partesEmBrasilia(b)
    return x.ano === y.ano && x.mes === y.mes && x.dia === y.dia
  }
  if (d.dia_inteiro) {
    return d.fim && !mesmoDia(d.inicio, d.fim) ? `Dia inteiro · até ${fmtDiaCurto.format(new Date(d.fim))}` : 'Dia inteiro'
  }
  if (!d.fim) return horaCurta(d.inicio)
  if (mesmoDia(d.inicio, d.fim)) return `${horaCurta(d.inicio)} – ${horaCurta(d.fim)}`
  return `${horaCurta(d.inicio)} – ${fmtDiaCurto.format(new Date(d.fim))}, ${horaCurta(d.fim)}`
}

// ------------------------------------------------------------------ agenda (.ics)

function escaparIcs(texto: string): string {
  return texto.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

/** Linhas de no máximo 75 bytes (a regra do formato), quebrando por caractere. */
function dobrar(linha: string): string {
  const cod = new TextEncoder()
  if (cod.encode(linha).length <= 75) return linha
  const partes: string[] = []
  let atual = ''
  for (const ch of linha) {
    const limite = partes.length === 0 ? 75 : 74
    if (cod.encode(atual + ch).length > limite) {
      partes.push(atual)
      atual = ch
    } else {
      atual += ch
    }
  }
  partes.push(atual)
  return partes.join('\r\n ')
}

function utc(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

function diaIcs(iso: string, mais = 0): string {
  const p = partesEmBrasilia(iso)
  const d = new Date(Date.UTC(p.ano, p.mes - 1, p.dia + mais))
  return `${d.getUTCFullYear()}${dois(d.getUTCMonth() + 1)}${dois(d.getUTCDate())}`
}

/**
 * O arquivo de agenda (iCalendar) do evento — gerado no navegador, sem
 * servidor. Leva um lembrete (30 min antes; no dia inteiro, às 9 h da véspera)
 * — é ele que avisa no celular ou no computador.
 */
export function gerarIcs(evento: { id: number; nome: string; dados: DadosEvento; agora?: Date }): string {
  const d = evento.dados
  const linhas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Moveis Domoby//Plataforma de Producao//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:evento-${evento.id}@domoby.com.br`,
    `DTSTAMP:${utc(evento.agora ?? new Date())}`,
  ]
  if (d.dia_inteiro) {
    linhas.push(`DTSTART;VALUE=DATE:${diaIcs(d.inicio)}`, `DTEND;VALUE=DATE:${diaIcs(d.fim ?? d.inicio, 1)}`)
  } else {
    const inicio = new Date(d.inicio)
    const fim = d.fim ? new Date(d.fim) : new Date(inicio.getTime() + 60 * 60 * 1000)
    linhas.push(`DTSTART:${utc(inicio)}`, `DTEND:${utc(fim)}`)
  }
  linhas.push(`SUMMARY:${escaparIcs(evento.nome)}`)
  const descricao = [d.descricao, d.link].filter(Boolean).join('\n')
  if (descricao) linhas.push(`DESCRIPTION:${escaparIcs(descricao)}`)
  if (d.local) linhas.push(`LOCATION:${escaparIcs(d.local)}`)
  if (d.link) linhas.push(`URL:${d.link}`)
  if (d.cancelado) linhas.push('STATUS:CANCELLED')
  linhas.push(
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escaparIcs(evento.nome)}`,
    d.dia_inteiro ? 'TRIGGER:-PT15H' : 'TRIGGER:-PT30M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  )
  return linhas.map(dobrar).join('\r\n') + '\r\n'
}

/** Um nome de arquivo seguro para o .ics. */
export function nomeDoArquivoIcs(nome: string): string {
  const limpo = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 _-]+/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 60)
  return `${limpo || 'evento'}.ics`
}

/** Baixa o .ics (o sistema abre na agenda do Windows, do Android ou do iPhone). */
export function baixarIcs(evento: { id: number; nome: string; dados: DadosEvento }): void {
  const blob = new Blob([gerarIcs(evento)], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nomeDoArquivoIcs(evento.nome)
  document.body.appendChild(a)
  a.click()
  a.remove()
  // o navegador já pegou o arquivo: a URL sai da memória
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// ------------------------------------------------------------------ respostas

/** A conta do toque (otimista): a minha resposta sai de uma opção e entra noutra. */
export function respostaOtimista(
  antes: { contagem: number[]; votantes: number; minhas: number[] },
  nova: number | null,
): { contagem: number[]; votantes: number; minhas: number[] } {
  const contagem = [0, 1, 2].map((i) => antes.contagem[i] ?? 0)
  for (const o of antes.minhas) contagem[o] = Math.max(0, contagem[o] - 1)
  if (nova !== null) contagem[nova] += 1
  const votava = antes.minhas.length > 0
  return { contagem, votantes: antes.votantes + (nova !== null ? 1 : 0) - (votava ? 1 : 0), minhas: nova === null ? [] : [nova] }
}
