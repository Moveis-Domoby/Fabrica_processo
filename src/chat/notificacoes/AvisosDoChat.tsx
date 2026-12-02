import { useEffect, useState } from 'react'
import { BellRing, Smartphone, Volume2, VolumeX, X } from 'lucide-react'
import { Botao, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { useRecursosChat } from '../recursos'
import { definirSom, somLigado } from './avisosNoApp'
import {
  MSG_IPHONE,
  MSG_NEGADO,
  ativarPush,
  conviteDispensado,
  desativarPush,
  desligarAparelho,
  dispensarConvite,
  estadoDoPush,
  lerMeusAparelhos,
} from './push'
import type { AparelhoAssinado, EstadoPush } from './push'

/** O estado do push neste aparelho (pergunta ao navegador; sem rede). */
function useEstadoPush(): [EstadoPush | null, (e: EstadoPush) => void] {
  const [estado, setEstado] = useState<EstadoPush | null>(null)
  useEffect(() => {
    let vivo = true
    void estadoDoPush().then((e) => vivo && setEstado(e))
    return () => {
      vivo = false
    }
  }, [])
  return [estado, setEstado]
}

/**
 * O CONVITE discreto no topo da lista do chat (SESSAO-66, P18): aparece só
 * quando dá para ligar e a pessoa ainda não decidiu. Nunca pede a permissão
 * do navegador sem o toque em "Ativar". "Agora não" some por 30 dias.
 * ↩️ SESSAO-68: com a chave "Avisos com o sistema fechado" desligada em
 * Configurações → Chat, não há convite nenhum (nem a pergunta ao navegador).
 */
export function ConviteAvisos() {
  const { avisos } = useRecursosChat()
  return avisos ? <ConviteAvisosLigado /> : null
}

function ConviteAvisosLigado() {
  const notificar = useNotificacao()
  const [estado, setEstado] = useEstadoPush()
  const [dispensado, setDispensado] = useState(() => conviteDispensado())
  const [ligando, setLigando] = useState(false)
  if (dispensado || estado === null || estado === 'ligado' || estado === 'sem-suporte') return null
  // negado: a explicação mora em Meu Perfil (o convite não insiste)
  if (estado === 'negado') return null

  const iphone = estado === 'iphone-sem-instalar'
  return (
    <div role="region" aria-label="Avisos do chat" className="flex items-start gap-2 border-b border-info-borda bg-info-fundo px-3 py-2 text-sm text-info-texto">
      <BellRing aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-medium">Receber avisos de mensagens e chamadas com o sistema fechado?</p>
        {iphone && <p className="mt-0.5 text-xs">{MSG_IPHONE}</p>}
        {!iphone && (
          <button
            type="button"
            disabled={ligando}
            onClick={async () => {
              setLigando(true)
              try {
                await ativarPush()
                setEstado('ligado')
                notificar({ titulo: 'Avisos ligados neste aparelho', tom: 'perfeito' })
              } catch (e) {
                setEstado(await estadoDoPush())
                notificar({ titulo: 'Não deu para ligar os avisos', descricao: (e as Error).message, tom: 'atencao' })
              } finally {
                setLigando(false)
              }
            }}
            className="toque-seguro mt-1 inline-flex min-h-toque-md items-center rounded-dm bg-superficie px-3 text-sm font-semibold text-info-texto shadow-sm hover:bg-superficie-sutil disabled:opacity-60"
          >
            {ligando ? 'Ligando…' : 'Ativar'}
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => {
          dispensarConvite()
          setDispensado(true)
        }}
        aria-label="Agora não"
        title="Agora não"
        className="toque-seguro inline-flex size-9 shrink-0 items-center justify-center rounded-dm hover:bg-superficie/60"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  )
}

function quando(iso: string | null): string {
  if (!iso) return 'ainda sem aviso'
  return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}

/**
 * Meu Perfil → "Avisos do chat" (SESSAO-66): ligar/desligar NESTE aparelho,
 * o som, a explicação para quem bloqueou e para o iPhone, e "Meus aparelhos"
 * (só no clique) para desligar um aparelho perdido ou trocado.
 */
export function SecaoAvisosDoChat() {
  const notificar = useNotificacao()
  // SESSAO-68: a chave da empresa (Configurações → Chat). Desligada: nada de
  // "Ativar"; quem já tinha ligado ainda pode desligar neste aparelho.
  const { avisos: daEmpresa } = useRecursosChat()
  const [estado, setEstado] = useEstadoPush()
  const [ocupado, setOcupado] = useState(false)
  const [som, setSom] = useState(() => somLigado())
  const [aparelhos, setAparelhos] = useState<AparelhoAssinado[] | null>(null)
  const [lendo, setLendo] = useState(false)

  async function alternar() {
    setOcupado(true)
    try {
      if (estado === 'ligado') {
        await desativarPush()
        setEstado('desligado')
        notificar({ titulo: 'Avisos desligados neste aparelho', tom: 'informativo' })
      } else {
        await ativarPush()
        setEstado('ligado')
        notificar({ titulo: 'Avisos ligados neste aparelho', tom: 'perfeito' })
      }
      if (aparelhos) setAparelhos(await lerMeusAparelhos())
    } catch (e) {
      setEstado(await estadoDoPush())
      notificar({ titulo: 'Não deu para mudar os avisos', descricao: (e as Error).message, tom: 'atencao' })
    } finally {
      setOcupado(false)
    }
  }

  const texto: Record<EstadoPush, string> = {
    ligado: 'Ligados neste aparelho: chegam mensagens e chamadas mesmo com o sistema fechado.',
    desligado: 'Desligados neste aparelho. Com o sistema aberto, o chat continua avisando com som e com o número no título da aba.',
    negado: MSG_NEGADO,
    'iphone-sem-instalar': MSG_IPHONE,
    'sem-suporte': 'Este navegador não recebe avisos com o sistema fechado. Use o Chrome, o Edge ou o Firefox atualizados.',
  }

  return (
    <section aria-label="Avisos do chat" className="flex flex-col gap-4 rounded-dm-lg border border-borda bg-superficie p-5">
      <div>
        <h2 className="text-base">Avisos do chat</h2>
        <p className="mt-1 text-sm text-texto-suave">
          Conversa silenciada não avisa — a não ser que mencionem você.
        </p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <p
          role="status"
          className={cn(
            'min-w-0 text-sm sm:flex-1',
            estado === 'negado' ? 'text-atencao-texto' : estado === 'ligado' ? 'text-perfeito-texto' : 'text-texto',
          )}
        >
          {!daEmpresa
            ? 'Os avisos com o sistema fechado estão desligados pelo administrador. Com o sistema aberto, o chat continua avisando com som e com o número no título da aba.'
            : estado === null
              ? 'Conferindo este aparelho…'
              : texto[estado]}
        </p>
        {(estado === 'ligado' || (daEmpresa && (estado === 'desligado' || estado === 'negado'))) && (
          <Botao
            variante={estado === 'ligado' ? 'secundaria' : 'primaria'}
            icone={<BellRing />}
            carregando={ocupado}
            className="self-start sm:self-auto"
            onClick={() => void alternar()}
          >
            {estado === 'ligado' ? 'Desligar neste aparelho' : 'Ativar neste aparelho'}
          </Botao>
        )}
      </div>
      <label className="flex min-h-toque-md items-center gap-3 text-sm text-texto">
        <input
          type="checkbox"
          checked={som}
          onChange={(e) => {
            definirSom(e.target.checked)
            setSom(e.target.checked)
          }}
          className="size-5 accent-acao-ativa"
        />
        {som ? <Volume2 aria-hidden className="size-4" /> : <VolumeX aria-hidden className="size-4" />}
        Tocar um som curto quando chegar mensagem (com o sistema aberto)
      </label>
      {daEmpresa && (
      <div className="flex flex-col gap-2">
        <button
          type="button"
          aria-expanded={aparelhos !== null}
          disabled={lendo}
          onClick={async () => {
            if (aparelhos) return setAparelhos(null)
            setLendo(true)
            try {
              setAparelhos(await lerMeusAparelhos())
            } catch (e) {
              notificar({ titulo: 'Não deu para ler os aparelhos', descricao: (e as Error).message, tom: 'atencao' })
            } finally {
              setLendo(false)
            }
          }}
          className="flex min-h-toque-md items-center gap-2 self-start text-sm font-medium text-texto"
        >
          <Smartphone aria-hidden className="size-4" />
          {lendo ? 'Lendo…' : aparelhos ? 'Esconder meus aparelhos' : 'Ver meus aparelhos com aviso ligado'}
        </button>
        {aparelhos && aparelhos.length === 0 && <p className="text-sm text-texto-fraco">Nenhum aparelho com aviso ligado.</p>}
        {aparelhos && aparelhos.length > 0 && (
          <ul className="flex flex-col divide-y divide-borda rounded-dm border border-borda">
            {aparelhos.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-texto">
                    {a.aparelho ?? 'Aparelho'}
                  </span>
                  <span className="block text-xs text-texto-suave">
                    {a.este && <span className="font-semibold text-perfeito-texto">Este aparelho · </span>}
                    Último aviso: {quando(a.usada_em)}
                  </span>
                </span>
                <Botao
                  variante="fantasma"
                  onClick={async () => {
                    try {
                      await desligarAparelho(a)
                      setAparelhos((l) => (l ? l.filter((x) => x.id !== a.id) : l))
                      setEstado(await estadoDoPush())
                    } catch (e) {
                      notificar({ titulo: 'Não deu para desligar', descricao: (e as Error).message, tom: 'atencao' })
                    }
                  }}
                >
                  Desligar
                </Botao>
              </li>
            ))}
          </ul>
        )}
      </div>
      )}
    </section>
  )
}
