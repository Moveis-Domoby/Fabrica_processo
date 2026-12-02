import { cn } from '@/lib/cn'
import { textoPresenca, usePresencaDe } from './presenca'

/**
 * SESSAO-68 · a bolinha de presença no canto da foto: verde cheia = online;
 * âmbar com o miolo vazado = ausente (a forma muda junto com a cor — estado
 * nunca só por cor); nada = fora. O texto ("online agora" / "ausente") vem de
 * `textoPresenca` para o cabeçalho e para o leitor de tela.
 */
export function BolinhaPresenca({ usuarioId, className }: { usuarioId: string | null | undefined; className?: string }) {
  const estado = usePresencaDe(usuarioId)
  if (!estado) return null
  return (
    <span
      role="img"
      aria-label={textoPresenca(estado) ?? undefined}
      title={estado === 'online' ? 'Online agora' : 'Ausente'}
      className={cn(
        'absolute right-0 bottom-0 size-3 rounded-full border-2 border-superficie',
        estado === 'online' ? 'bg-perfeito-forte' : 'bg-atencao-forte',
        className,
      )}
    >
      {estado === 'ausente' && <span aria-hidden className="absolute inset-[2px] rounded-full bg-superficie" />}
    </span>
  )
}
