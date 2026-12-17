// ============================================================================
// PLATAFORMA DOMOBY · A data contada do dia do envio — as contas PURAS (SESSAO-84)
//
// "D (Hoje), D+1 (Amanhã)…": o dia em que a mensagem sai para AQUELE cliente,
// no fuso da fábrica (Natal: UTC−3 fixo, sem horário de verão). O LUGAR ÚNICO
// desta conta: a tela (a prévia), o servidor (o envio do disparo e da véspera)
// e o `npm test` usam este arquivo. O relógio entra sempre por parâmetro.
// Sem Deno, sem rede, sem banco.
// ============================================================================

const FUSO_MS = -3 * 3_600_000
const DIA_MS = 86_400_000

/** O maior dia à frente que dá para escolher (D+30). */
export const DIAS_MAX = 30

/**
 * O dia de hoje na fábrica, "AAAA-MM-DD" (SESSAO-47; mora aqui desde a 84 para
 * o servidor usar a mesma conta da tela).
 */
export function hojeNaFabrica(agora = Date.now()): string {
  return new Date(agora + FUSO_MS).toISOString().slice(0, 10)
}

/** '2026-12-15' + 1 → '2026-12-16' (só o calendário: nenhum fuso entra). */
export function somarDias(dia: string, dias: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dia)
  if (!m) return ''
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) + dias * DIA_MS).toISOString().slice(0, 10)
}

/** O dia da mensagem: D+`dias` contado do dia do envio (o de `agora`, em Natal). */
export const diaDoEnvio = (dias: number, agora = Date.now()) => somarDias(hojeNaFabrica(agora), dias)

/** 0 = domingo … 6 = sábado (−1 = data inválida). */
export function diaDaSemana(dia: string | null | undefined): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dia ?? '')
  return m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay() : -1
}
export const ehDomingo = (dia: string | null | undefined) => diaDaSemana(dia) === 0

const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado']
const CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

/** '2026-12-11' → 'sexta-feira (11/12)' (só a data, sem fuso). O formato que o cliente lê. */
export function dataPorExtenso(iso: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '')
  if (!m) return ''
  return `${DIAS[diaDaSemana(iso)]} (${m[3]}/${m[2]})`
}

/** '2026-12-16' → 'qua 16/12' (a lista de dias da tela). */
export function dataCurta(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  return m ? `${CURTOS[diaDaSemana(iso)]} ${m[3]}/${m[2]}` : ''
}

/** O dia escolhido é um inteiro de 0 a 30? (a leitura desconfiada usa esta). */
export const diasValidos = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= DIAS_MAX

/** 'D (Hoje)' · 'D+1 (Amanhã)' · 'D+2 (Depois de amanhã)' · 'D+3'. */
export function rotuloDoDia(dias: number): string {
  if (dias === 0) return 'D (Hoje)'
  if (dias === 1) return 'D+1 (Amanhã)'
  if (dias === 2) return 'D+2 (Depois de amanhã)'
  return `D+${dias}`
}

/** As opções do campo "Qual dia", com o dia já calculado: 'D+1 (Amanhã) · qua 16/12'. */
export function opcoesDeDia(agora = Date.now()): { valor: string; rotulo: string }[] {
  return Array.from({ length: DIAS_MAX + 1 }, (_, d) => ({
    valor: String(d),
    rotulo: `${rotuloDoDia(d)} · ${dataCurta(diaDoEnvio(d, agora))}`,
  }))
}

/** O que a prévia mostra quando não há quem receba (lista encerrada ou sem ninguém aguardando). */
export const semDiaDeEnvio = (dias: number) => `${dias === 0 ? 'D' : `D+${dias}`} do dia do envio`

/**
 * O valor da variável. `agora` null = ainda não se sabe o dia do envio (a
 * prévia da lista sem ninguém para receber): sai o "D+1 do dia do envio".
 */
export function valorDaDataDoEnvio(dias: number | undefined, agora: number | null): string {
  if (!diasValidos(dias)) return ''
  return agora === null ? semDiaDeEnvio(dias) : dataPorExtenso(diaDoEnvio(dias, agora))
}

export const AJUDA_DATA_ENVIO = 'Contada a partir do dia em que a mensagem sai para cada cliente.'
export const ROTULO_DATA_ENVIO = 'Data (a partir do dia do envio)'

/**
 * Os domingos que a mensagem promete, saindo em `agora`. D (Hoje) não conta:
 * só os dias à frente (D+1, D+2…). Sem repetir, em ordem.
 */
export function domingosPrometidos(dias: number[], agora: number): string[] {
  return [...new Set(dias.filter((d) => diasValidos(d) && d >= 1).map((d) => diaDoEnvio(d, agora)))]
    .filter(ehDomingo)
    .sort()
}

/** O intervalo real da fila: o maior entre o escolhido e 1 minuto (a fila anda de minuto em minuto). */
export const ritmoRealMs = (intervaloSegundos: number) => Math.max(intervaloSegundos, 60) * 1000

/**
 * Os dias (AAAA-MM-DD, em Natal) em que as mensagens de um disparo devem sair:
 * a 1ª agora, a última depois de (total − 1) intervalos reais.
 */
export function diasDoDisparo(agora: number, total: number, intervaloSegundos: number): string[] {
  if (total <= 0) return []
  const fim = agora + (total - 1) * ritmoRealMs(intervaloSegundos)
  const dias: string[] = []
  for (let d = hojeNaFabrica(agora); d <= hojeNaFabrica(fim); d = somarDias(d, 1)) dias.push(d)
  return dias
}

/**
 * O que o "Iniciar Disparo" avisa (sem bloquear): se passa da meia-noite e se
 * alguma data cai no domingo. `dias` = os dias das variáveis de data do modelo.
 */
export function avisosDoDisparo(
  dias: number[],
  agora: number,
  total: number,
  intervaloSegundos: number,
): { meiaNoite: string | null; domingo: string | null } {
  if (!dias.length || total <= 0) return { meiaNoite: null, domingo: null }
  const diasEnvio = diasDoDisparo(agora, total, intervaloSegundos)
  const meiaNoite =
    diasEnvio.length > 1
      ? 'Este disparo deve passar da meia-noite. Quem receber depois disso vai ler a data contada do dia seguinte.'
      : null
  const porDia = diasEnvio.map((d) => domingosPrometidos(dias, Date.parse(`${d}T15:00:00Z`)))
  const domingos = [...new Set(porDia.flat())].sort()
  if (!domingos.length) return { meiaNoite, domingo: null }
  const lista = domingos.map((d) => `domingo (${d.slice(8, 10)}/${d.slice(5, 7)})`).join(' e ')
  const todos = porDia.every((x) => x.length > 0)
  return {
    meiaNoite,
    domingo: `${todos ? 'Os clientes vão' : 'Parte dos clientes vai'} ler ${lista}. A logística será avisada.`,
  }
}
