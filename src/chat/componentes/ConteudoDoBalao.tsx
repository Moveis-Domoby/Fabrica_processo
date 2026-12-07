import { ListaConversas } from './ListaConversas'
import { PainelConversa } from './PainelConversa'

/**
 * SESSAO-72: o painel de emojis das reações, para as REAÇÕES DA CHAMADA — pela
 * mesma porta do chat (o pedaço dele já traz as preferências e as bandeiras;
 * importado direto da chamada, eles virariam pedaços novos que pesam na
 * abertura do app). É só o CARREGADOR: quem usa faz o `lazy` (um `lazy` dentro
 * de outro derruba a tela inteira — revisão r1).
 */
// eslint-disable-next-line react-refresh/only-export-components -- o carregador de um pedaço, não um componente
export const carregarPainelEmoji = () => import('../emojis/PainelEmoji')

/**
 * O que o balão mostra quando abre (SESSAO-60): a lista compacta ou a
 * conversa. É um pedaço próprio do pacote (o balão fechado não o baixa).
 */
export default function ConteudoDoBalao({
  conversa,
  aoEscolher,
}: {
  conversa: number | null
  aoEscolher: (conversaId: number | null) => void
}) {
  return conversa === null ? (
    <ListaConversas selecionada={null} aoEscolher={aoEscolher} compacta />
  ) : (
    <PainelConversa key={conversa} conversaId={conversa} aoVoltar={() => aoEscolher(null)} aoAbrirConversa={aoEscolher} compacto />
  )
}
