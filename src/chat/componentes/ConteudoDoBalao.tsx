import { ListaConversas } from './ListaConversas'
import { PainelConversa } from './PainelConversa'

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
