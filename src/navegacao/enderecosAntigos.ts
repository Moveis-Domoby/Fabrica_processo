/**
 * SESSAO-87 (Frente 5): os endereços antigos de Configurações e do Super admin
 * levam ao lugar novo, com a aba. Avisos já gravados no sino, links do chat, das
 * atualizações do banco e os favoritos apontam para eles — nenhum pode quebrar.
 * O resto do endereço (`?a=` da automação, a volta da autorização do Tiny) segue junto.
 */
export const ROTAS_ANTIGAS_DE_CONFIGURACOES = [
  '/configuracoes/chat',
  '/configuracoes/chamadas',
  '/configuracoes/api',
  '/configuracoes/interleads',
  '/configuracoes/espaco',
  '/configuracoes/estoque',
  '/configuracoes/utilitarios',
  '/administracao/api',
  '/admin/auditoria',
  '/super-admin',
  '/super-admin/*',
] as const

/**
 * SESSAO-98 (o dono, 28/12): os Dashboards ficaram com três telas — as que saíram
 * viraram aba (ou parte de outra tela) e o endereço antigo leva lá, com o resto do
 * endereço junto (o período e a visualização salva de "Pessoas"). O de "Tempo por
 * setor" continua com o redirecionamento dele (App.tsx).
 */
export const ROTAS_ANTIGAS_DE_DASHBOARDS = [
  '/dashboards/tempos-por-pessoa',
  '/dashboards/pessoas',
  '/dashboards/meu-desempenho',
  '/dashboards/qualidade',
] as const

/** A parte de Motivos que respondia o que a tela Qualidade mostrava. */
export const PARTE_DA_QUALIDADE = 'qualidade'

const ESTOQUE_MINIMOS = '/fabrica/logistica/estoque?aba=minimos'

/** Utilitários tinha oito abas: as seis de motivos e as duas de etiquetas e campos. */
const ABA_DE_MOTIVOS: Record<string, string> = {
  motivos: 'entrega',
  pausa: 'pausa',
  saida: 'saida',
  standby: 'standby',
  mover: 'mover',
  conferencia: 'conferencia',
}

function comParametros(base: string, parametros: URLSearchParams): string {
  const texto = parametros.toString()
  return texto ? `${base}?${texto}` : base
}

/** Integrações no bloco certo; o que mais vier no endereço segue junto. */
function integracoes(bloco: string, parametros: URLSearchParams): string {
  const novos = new URLSearchParams(parametros)
  novos.delete('aba')
  // a volta da autorização da fábrica no Tiny (que partiu da tela antiga) cai no bloco do Tiny
  novos.set('aba', novos.has('tiny_fabrica') ? 'tiny' : bloco)
  return comParametros('/configuracoes/integracoes', novos)
}

/** A tela nova na aba certa; o que mais vier no endereço segue junto. */
function naAba(base: string, aba: string, parametros: URLSearchParams): string {
  const novos = new URLSearchParams(parametros)
  novos.delete('aba')
  novos.set('aba', aba)
  return comParametros(base, novos)
}

/** O endereço novo de um endereço antigo (ou `null`, se o endereço não é antigo). */
export function destinoDoEnderecoAntigo(pathname: string, search = ''): string | null {
  const parametros = new URLSearchParams(search)
  const caminho = pathname.replace(/\/+$/, '') || '/'
  switch (caminho) {
    case '/configuracoes/chat':
    case '/configuracoes/chamadas':
      return integracoes('chat', parametros)
    case '/configuracoes/api':
    case '/administracao/api':
      return integracoes('outros', parametros)
    case '/configuracoes/interleads':
      return integracoes('whatsapp', parametros)
    case '/configuracoes/espaco':
      return integracoes('espaco', parametros)
    case '/configuracoes/estoque':
    case '/configuracoes/minimos-e-reposicao':
      return ESTOQUE_MINIMOS
    case '/configuracoes/utilitarios': {
      const aba = parametros.get('aba')
      const novos = new URLSearchParams(parametros)
      novos.delete('aba')
      if (aba && ABA_DE_MOTIVOS[aba]) {
        novos.set('aba', ABA_DE_MOTIVOS[aba])
        return comParametros('/configuracoes/motivos', novos)
      }
      if (aba === 'campos') novos.set('aba', 'campos')
      return comParametros('/configuracoes/etiquetas-e-campos', novos)
    }
    case '/admin/auditoria':
      return comParametros('/configuracoes/auditoria', parametros)
    case '/super-admin':
      return '/configuracoes'
    // SESSAO-98: os Dashboards em três telas
    case '/dashboards/tempos-por-pessoa':
      return naAba('/dashboards/tempos-de-producao', 'presenca', parametros)
    case '/dashboards/pessoas':
      return naAba('/dashboards/tempos-de-producao', 'execucoes', parametros)
    case '/dashboards/meu-desempenho':
      return naAba('/inicio/afazeres', 'meu-desempenho', parametros)
    case '/dashboards/qualidade':
      return `${comParametros('/dashboards/motivos', parametros)}#${PARTE_DA_QUALIDADE}`
  }
  if (caminho.startsWith('/super-admin/')) {
    return comParametros(caminho.replace('/super-admin/', '/configuracoes/'), parametros)
  }
  return null
}
