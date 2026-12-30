import { BadgeEstado } from '@/componentes/ui';
import type { EstadoVenda } from '../types';

/**
 * SESSAO-101 (regra do dono, 09/12/2026): venda é o que não foi cancelado nem
 * devolvido. Pedido sem estado (a porta antiga) conta como venda.
 */
export function ehVenda(estado?: EstadoVenda | string | null): boolean {
  return !estado || estado === 'venda';
}

/** O selo do pedido que ficou fora da conta ("Cancelado" / "Devolvido"); venda não tem selo. */
export function SeloEstadoVenda({ estado }: { estado?: EstadoVenda | string | null }) {
  if (ehVenda(estado)) return null;
  const cancelado = estado === 'cancelado';
  return (
    <BadgeEstado
      tamanho="sm"
      estado={cancelado ? 'danificado' : 'atencao'}
      rotulo={cancelado ? 'Cancelado' : 'Devolvido'}
    />
  );
}

/**
 * Os filtros que dependem da vida do cliente não valem em "Cancelados e
 * devolvidos": a tela os desliga e não os manda ao banco (que também os ignora).
 */
export function filtrosParaOBanco<T extends Record<string, any>>(f: T): T {
  if (f.situacao !== 'fora') return f;
  return {
    ...f,
    purchaseCount: [],
    inactiveBeforeDate: '',
    recompraMinDays: '',
    recompraMaxDays: '',
    spendAmount: '',
  };
}
