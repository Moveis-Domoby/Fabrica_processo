import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { AlertTriangle, Megaphone } from 'lucide-react'
import type { Room } from 'livekit-client'
import { Botao, Campo, Modal, useNotificacao } from '@/componentes/ui'
import { useChamadas } from '../contexto'
import { comecarGravacao } from './gravador'
import { ehDaEmpresa, emailValido, normalizarEmail } from './regras'
import { servicoGravacao } from './servico'
import type { ConfigGravacao } from './servico'

/**
 * A janela "Gravar esta chamada?" (SESSAO-64) — pedaço próprio, baixa no
 * toque em "Gravar" junto com o gravador. Pede a configuração (o e-mail
 * padrão e a regra de fora da empresa) NO CLIQUE — 1 leitura, nunca ao abrir
 * a chamada.
 */
export default function JanelaGravar({
  sala,
  chamadaId,
  video,
  aoFechar,
}: {
  sala: Room
  chamadaId: number
  video: boolean
  aoFechar: () => void
}) {
  const ch = useChamadas()
  const notificar = useNotificacao()
  const idForm = useId()
  const [config, setConfig] = useState<ConfigGravacao | null>(null)
  const [erroConfig, setErroConfig] = useState<string | null>(null)
  const [tentativa, setTentativa] = useState(0)
  const [email, setEmail] = useState('')
  const [tocado, setTocado] = useState(false)
  const [confirmarFora, setConfirmarFora] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    servicoGravacao()
      .config()
      .then((c) => {
        if (!vivo) return
        setConfig(c)
        setEmail(c.email_padrao)
      })
      .catch(
        () =>
          vivo &&
          setErroConfig('Não consegui abrir a gravação agora. Confira a internet e tente de novo.'),
      )
    return () => {
      vivo = false
    }
  }, [tentativa])

  const limpo = normalizarEmail(email)
  const valido = emailValido(limpo)
  const deFora = !!config && valido && !ehDaEmpresa(limpo, config.dominio_empresa)
  const proibido = deFora && !!config && !config.permitir_externo
  const erroCampo = !tocado
    ? undefined
    : !valido
      ? 'Confira o e-mail: ele não parece um endereço válido.'
      : proibido
        ? 'O administrador não permite enviar gravações para e-mail de fora da empresa.'
        : undefined

  const comecar = async (e?: FormEvent) => {
    e?.preventDefault()
    setTocado(true)
    setErro(null)
    if (!config || !valido || proibido || enviando) return
    if (deFora && !confirmarFora) {
      setConfirmarFora(true)
      return
    }
    setEnviando(true)
    try {
      await comecarGravacao({
        sala,
        chamadaId,
        video,
        destino: limpo,
        confirmouExterno: deFora,
        eu: ch?.eu ?? '',
        avisar: (titulo, tom = 'informativo') => notificar({ titulo, tom }),
      })
      aoFechar()
    } catch (x) {
      setErro(
        x instanceof Error
          ? x.message
          : 'Não consegui iniciar a gravação agora. A chamada continua normalmente.',
      )
      setEnviando(false)
    }
  }

  const rodape = confirmarFora ? (
    <>
      <Botao variante="secundaria" onClick={() => setConfirmarFora(false)} disabled={enviando}>
        Trocar o e-mail
      </Botao>
      <Botao type="submit" form={idForm} carregando={enviando}>
        Enviar mesmo assim
      </Botao>
    </>
  ) : (
    <>
      <Botao variante="secundaria" onClick={aoFechar} disabled={enviando}>
        Cancelar
      </Botao>
      <Botao type="submit" form={idForm} carregando={enviando} disabled={!config}>
        Começar
      </Botao>
    </>
  )

  return (
    <Modal
      aberto
      aoFechar={(aberto) => !aberto && !enviando && aoFechar()}
      titulo="Gravar esta chamada?"
      descricao={
        video
          ? 'Grava o vídeo da chamada (quem fala em destaque) e o som de todos.'
          : 'Grava o som de todos na chamada.'
      }
      camada="chamada"
      rodape={rodape}
    >
      {!config && !erroConfig && <p className="text-sm text-texto-suave">Carregando…</p>}
      {erroConfig && (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-sm text-danificado-texto">{erroConfig}</p>
          <Botao
            variante="secundaria"
            tamanho="sm"
            onClick={() => {
              setErroConfig(null)
              setTentativa((n) => n + 1)
            }}
          >
            Tentar de novo
          </Botao>
        </div>
      )}
      {config && (
        <form id={idForm} onSubmit={comecar} className="flex flex-col gap-4" noValidate>
          <Campo
            rotulo="Enviar a gravação para"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setConfirmarFora(false)
            }}
            onBlur={() => setTocado(true)}
            erro={erroCampo}
            ajuda={
              limpo === config.email_padrao
                ? 'O arquivo fica no Google Drive da empresa e o link chega por e-mail.'
                : 'O arquivo continua no Drive da empresa e é compartilhado com este e-mail, que recebe o link.'
            }
            disabled={enviando}
          />
          {confirmarFora && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-dm bg-atencao-fundo px-3 py-2 text-sm text-atencao-texto"
            >
              <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>
                <b>Este e-mail não é da Domoby.</b> Enviar mesmo assim?
              </span>
            </p>
          )}
          <p className="flex items-start gap-2 text-sm text-texto">
            <Megaphone aria-hidden className="mt-0.5 size-4 shrink-0 text-texto-suave" />
            <span>Todos na chamada serão avisados de que ela está sendo gravada.</span>
          </p>
          {erro && (
            <p
              role="alert"
              className="rounded-dm bg-danificado-fundo px-3 py-2 text-sm text-danificado-texto"
            >
              {erro}
            </p>
          )}
        </form>
      )}
    </Modal>
  )
}
