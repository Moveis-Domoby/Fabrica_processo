import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useState } from 'react';
import { ehVenda, filtrosParaOBanco, SeloEstadoVenda } from './estadoVenda';
import { FilterBar } from '../components/FilterBar';
import type { FilterState } from '../types';

// SESSAO-101: venda é o que não foi cancelado nem devolvido; "Cancelados e
// devolvidos" desliga os filtros da vida do cliente.
describe('estado da venda', () => {
  it('sem estado (porta antiga) e "venda" contam; cancelado e devolvido não', () => {
    expect(ehVenda(undefined)).toBe(true);
    expect(ehVenda(null)).toBe(true);
    expect(ehVenda('venda')).toBe(true);
    expect(ehVenda('cancelado')).toBe(false);
    expect(ehVenda('devolvido')).toBe(false);
  });

  it('o selo: nada para venda, "Cancelado" e "Devolvido" com texto (nunca só cor)', () => {
    const { container, rerender } = render(<SeloEstadoVenda estado="venda" />);
    expect(container.textContent).toBe('');
    rerender(<SeloEstadoVenda estado="cancelado" />);
    expect(screen.getByText('Cancelado')).toBeTruthy();
    rerender(<SeloEstadoVenda estado="devolvido" />);
    expect(screen.getByText('Devolvido')).toBeTruthy();
  });

  it('em "Cancelados e devolvidos" os filtros da vida não vão ao banco; no padrão vão como estão', () => {
    const f = { situacao: 'fora', purchaseCount: ['3'], inactiveBeforeDate: '2026-01-01', recompraMinDays: '5', recompraMaxDays: '9',
                spendAmount: '100', searchQuery: 'ana', selectedItems: ['Mesa'] };
    expect(filtrosParaOBanco(f)).toEqual({ ...f, purchaseCount: [], inactiveBeforeDate: '', recompraMinDays: '', recompraMaxDays: '', spendAmount: '' });
    const v = { ...f, situacao: 'vendas' };
    expect(filtrosParaOBanco(v)).toBe(v);
  });
});

const BASE: FilterState = {
  dateFilter: 'specificMonth', customDateStart: '', customDateEnd: '', selectedItems: ['all'], purchaseCount: ['all'],
  specificMonth: '2026-12', specificDay: '2026-12-29', specificYear: '2026', searchQuery: '', inactiveBeforeDate: '',
  recompraMinDays: '', recompraMaxDays: '', spendAmount: '', spendType: 'total', spendMode: 'above', situacao: 'vendas',
};

function Barra({ inicial }: { inicial: FilterState }) {
  const [f, setF] = useState(inicial);
  return <FilterBar filters={f} setFilters={setF} availableItems={['all', 'Mesa']} availablePurchaseCounts={['1', '2']} />;
}

describe('o filtro "Situação" na barra do Painel de recompra', () => {
  it('abre em "Vendas", com os filtros da vida ligados', () => {
    vi.stubGlobal('scrollTo', () => {});
    render(<Barra inicial={BASE} />);
    const sel = screen.getByLabelText('Situação dos pedidos') as HTMLSelectElement;
    expect(sel.value).toBe('vendas');
    expect(screen.getByPlaceholderText('Mín.')).not.toBeDisabled();
  });

  it('em "Cancelados e devolvidos": a explicação aparece e os filtros da vida ficam desligados; a busca segue ligada', () => {
    render(<Barra inicial={{ ...BASE, situacao: 'fora' }} />);
    expect(screen.getByText(/ficam desligados/)).toBeTruthy();
    expect(screen.getByPlaceholderText('Mín.')).toBeDisabled();
    expect(screen.getByPlaceholderText('Ex: 150,00')).toBeDisabled();
    expect(screen.getByPlaceholderText('Nome ou telefone…')).not.toBeDisabled();
  });
});
