import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router'
import { format } from 'date-fns'
import { Download, BarChart2 } from 'lucide-react'
import { Toaster, toast } from 'react-hot-toast'
import { KPICards } from '../components/KPICards'
import { FilterBar } from '../components/FilterBar'
import { CustomersTable } from '../components/CustomersTable'
import { ItemsModal } from '../components/ItemsModal'
import { CriarListaModal } from '../components/ListasDisparo/CriarListaModal'
import { AdicionarListaModal } from '../components/ListasDisparo/AdicionarListaModal'
import { ListasDropdown } from '../components/ListasDropdown'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { ModalConfirmacao } from '../components/ModalConfirmacao'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { useDisparosData } from '../hooks/useDisparosData'
import { useFilterOptions } from '../hooks/useFilterOptions'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import type { GroupedCustomer, FilterState } from '../types'
import { usePermissao } from '@/permissoes/usePermissao'
import { Pode } from '@/permissoes/Pode'

/**
 * SESSAO-81: as listas de disparo só se leem com uma destas (a mesma regra da leitura no
 * banco, que recusa com a frase quem não tem). Quem abre o painel só com o Painel de
 * recompra não vê o seletor de listas nem o histórico de disparos dos clientes — e a
 * tela não pede ao banco o que ele vai recusar.
 */
const VE_LISTAS = ['comercial.listas.ver', 'comercial.dashboard.ver'] as const

/** SESSAO-76c (B-002): a exportação diária ainda não existe nesta versão (defeito antigo). */
const EXPORTACAO_DIARIA_EXISTE = false

/**
 * O painel principal do módulo Comercial — o `view === 'main'` do App.tsx do
 * recompra, portado 1:1 (SESSAO-20/D-46). O que mudou, e SÓ isto:
 *   · o view-state virou rota: Dashboard → /comercial/dashboard, lista →
 *     /comercial/listas/{id};
 *   · o alternador Sol/Lua local saiu — o tema agora é o da plataforma
 *     (Meu Perfil, D-41), com os temas esmeralda herdados do recompra;
 *   · a casca (sidebar, voltar, sino) vem do Layout da casa (D-36).
 * Filtros, KPIs, tabela, modais e textos são os do painel antigo.
 */
export function PainelRecompra() {
  const navigate = useNavigate()
  // SESSAO-75: exportar, criar lista e pôr na lista perguntam ao motor
  const { pode, podeAlguma } = usePermissao()
  const veListas = podeAlguma(...VE_LISTAS)
  const { disparosMap } = useDisparosData(veListas)
  const { availableItems, availablePurchaseCounts } = useFilterOptions()

  // SESSAO-32 (pedido do dono, 16/10): "a busca inicial seja apenas para o mês
  // atual, não para todo o período" — o painel abre em "Do mês" (o atual); o
  // "Todo o período" vem pronto do banco, quase instantâneo.
  const [filters, setFilters] = useState<FilterState>({
    dateFilter: 'specificMonth',
    customDateStart: '',
    customDateEnd: '',
    selectedItems: ['all'],
    purchaseCount: ['all'],
    specificMonth: format(new Date(), 'yyyy-MM'),
    specificDay: format(new Date(), 'yyyy-MM-dd'),
    specificYear: format(new Date(), 'yyyy'),
    searchQuery: '',
    inactiveBeforeDate: '',
    recompraMinDays: '',
    recompraMaxDays: '',
    spendAmount: '',
    spendType: 'total',
    spendMode: 'above',
    // SESSAO-101: o padrão do Comercial é só venda (sem cancelados nem devolvidos)
    situacao: 'vendas',
  })

  // [DT-F5] O input de busca atualiza `filters` a cada tecla (a UI responde na
  // hora), mas quem consome dados (KPIs, tabela, modal) recebe uma versão com o
  // searchQuery segurado por 350ms — as RPCs só disparam quando o usuário para
  // de digitar.
  const debouncedSearchQuery = useDebouncedValue(filters.searchQuery, 350)
  const effectiveFilters = useMemo(
    () => ({ ...filters, searchQuery: debouncedSearchQuery }),
    [filters, debouncedSearchQuery],
  )

  const [modalCustomer, setModalCustomer] = useState<GroupedCustomer | null>(null)
  const [isCriarListaOpen, setIsCriarListaOpen] = useState(false)
  const [isAdicionarListaOpen, setIsAdicionarListaOpen] = useState(false)
  const [selectedForLista, setSelectedForLista] = useState<GroupedCustomer[]>([])
  // SESSAO-101: criar lista a partir de "Cancelados e devolvidos" pergunta antes
  const [confirmarListaFora, setConfirmarListaFora] = useState<GroupedCustomer[] | null>(null)

  // SESSAO-76c (B-002): a exportação diária não existe na versão paginada (defeito antigo,
  // anterior às permissões). O botão fica escondido até ela existir; a permissão continua no
  // catálogo e a pergunta fica no lugar, para o botão voltar sozinho quando a exportação nascer.
  const exportacaoDiariaExiste = EXPORTACAO_DIARIA_EXISTE
  const handleExportDailySummaryCSV = async () => {
    toast.error('Exportação diária indisponível na nova versão paginada. Refatoração pendente.')
  }

  return (
    <div className="comercial w-full">
      <Toaster position="top-right" />
      {/* Ajuste de 06/11 (cabeçalhos compactos): o topo no padrão de todas as
          telas — a explicação foi para o ?, as ações na mesma linha. */}
      <CabecalhoDaTela
        titulo="Painel de recompra"
        rotuloAjuda="O que é este painel"
        ajuda="Análise de métricas e exportação de leads para marketing."
        className="mb-4"
      >
        <Pode permissao={VE_LISTAS}>
          <ListasDropdown
            isActive={false}
            onSelectLista={(id) => navigate(`/comercial/listas/${id}`)}
          />
        </Pode>
        <button
          onClick={() => navigate('/comercial/dashboard')}
          className="bg-primary text-primary-foreground flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium transition-colors text-sm hover:bg-primary/90 shadow-sm"
          title="Abrir Dashboard Analítico"
        >
          <BarChart2 size={16} />
          <span className="hidden sm:inline">Dashboard</span>
        </button>
        {exportacaoDiariaExiste && pode('comercial.recompra.exportar') && (
        <button
          onClick={handleExportDailySummaryCSV}
          className="bg-primary/10 text-primary hover:bg-primary/20 flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium transition-colors text-sm"
          title="Exportar resumo diário (Auditoria)"
        >
          <Download size={16} />
          <span className="hidden sm:inline">Auditoria Diária</span>
        </button>
        )}
      </CabecalhoDaTela>

      <ErrorBoundary>
        <FilterBar
          filters={filters}
          setFilters={setFilters}
          availableItems={availableItems.length ? availableItems : ['all']}
          availablePurchaseCounts={availablePurchaseCounts}
        />

        <KPICards filters={effectiveFilters} />

        <CustomersTable
          filters={effectiveFilters}
          onViewItems={(customer) => setModalCustomer(customer)}
          disparosMap={disparosMap}
          // SESSAO-81: criar e pôr na lista também leem a lista (o modal escolhe entre elas)
          onCriarLista={!pode('comercial.listas.criar') || !veListas ? undefined : (customers) => {
            if (effectiveFilters.situacao === 'fora') {
              setConfirmarListaFora(customers)
              return
            }
            setSelectedForLista(customers)
            setIsCriarListaOpen(true)
          }}
          onAdicionarALista={!pode('comercial.listas.membros') || !veListas ? undefined : (customers) => {
            setSelectedForLista(customers)
            setIsAdicionarListaOpen(true)
          }}
        />
      </ErrorBoundary>

      {modalCustomer && (
        <ItemsModal
          isOpen={true}
          onClose={() => setModalCustomer(null)}
          customerName={modalCustomer?.nome || modalCustomer?.telefone || 'Cliente'}
          telefone={modalCustomer?.telefone}
          filters={effectiveFilters}
        />
      )}

      <ModalConfirmacao
        aberto={confirmarListaFora !== null}
        titulo="Criar a lista mesmo assim?"
        descricao="Estes clientes cancelaram ou devolveram."
        rotuloConfirmar="Criar a lista"
        aoCancelar={() => setConfirmarListaFora(null)}
        aoConfirmar={() => {
          setSelectedForLista(confirmarListaFora ?? [])
          setConfirmarListaFora(null)
          setIsCriarListaOpen(true)
        }}
      />

      <CriarListaModal
        isOpen={isCriarListaOpen}
        onClose={() => setIsCriarListaOpen(false)}
        filteredData={selectedForLista}
        onListasCriadas={(listas) => {
          setIsCriarListaOpen(false)
          if (listas.length > 0) {
            navigate(`/comercial/listas/${listas[0].id}`)
          }
        }}
      />
      <AdicionarListaModal
        isOpen={isAdicionarListaOpen}
        onClose={() => setIsAdicionarListaOpen(false)}
        filteredData={selectedForLista}
        onListaAdicionada={(listaId) => {
          setIsAdicionarListaOpen(false)
          navigate(`/comercial/listas/${listaId}`)
        }}
      />
    </div>
  )
}
