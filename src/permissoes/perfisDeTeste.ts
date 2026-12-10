/** Pessoas de mentira para os testes de tela (SESSAO-74). Não entra no pacote do site. */
import type { Perfil } from '@/autenticacao/tipos'
import type { Nivel } from './catalogo'

export function perfilDeTeste(p: Partial<Perfil> & { nivel?: Nivel; permissoes?: string[] } = {}): Perfil {
  return {
    id: 'p1',
    nome: 'Pessoa',
    usuario: 'pessoa',
    email: 'p@p',
    telefone: null,
    matricula: 'MDM-000-001',
    senha_padrao: false,
    ativo: true,
    arquivado_em: null,
    tema: 'claro',
    foto_caminho: null,
    nivel: 'operador',
    areas: [],
    cargo: null,
    modo: null,
    permissoes: [],
    ...p,
  }
}
