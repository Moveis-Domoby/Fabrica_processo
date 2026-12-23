import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { AlertTriangle, MailCheck, Megaphone } from 'lucide-react'
import type { Room } from 'livekit-client'
import { Botao, Campo, Modal, useNotificacao } from '@/componentes/ui'
import { useChamadas } from '../contexto'
import { comecarGravacao, prepararFormato } from './gravador'
import { ehDaEmpresa, emailValido, normalizarEmail } from './regras'
import { ErroDaFuncao, servicoGravacao } from './servico'
import type { ConfigGravacao, RespostaCodigo } from './servico'
import { useRelogioDaTela } from './useRelogioDaTela'

/**
 * A janela "Gravar esta chamada?" (SESSAO-64) — pedaço próprio, baixa no
 * toque em "Gravar" junto com o gravador. Pede a configuração (o e-mail
 * padrão e a regra de fora da empresa) NO CLIQUE — 1 leitura, nunca ao abrir
 * a chamada.
 *
 * ↩️ SESSAO-68 (o dono, 02/12): e-mail de FORA da Domoby só com o código de 6
 * dígitos que a plataforma manda para o próprio e-mail. "Mandar código" →
 * digitar → "Confirmar" → só então "Começar a gravar". O limite de pedidos é
 * do banco; a tela só mostra quanto falta (a contagem é do relógio da TELA,
 * não busca nada). E-mail da Domoby segue direto.
 */
type FaseCodigo = 'nenhum' | 'enviado' | 'confirmado'

const segundos = (s: number) => (s === 1 ? '1 segundo' : `${s} segundos`)

function mensagemDoCodigo(r: RespostaCodigo): string {
  switch (r.motivo) {
    case 'errado':
      return r.restam && r.restam > 0
        ? `Código errado. ${r.restam === 1 ? 'Resta 1 tentativa' : `Restam ${r.restam} tentativas`}.`
        : 'Código errado. Peça um código novo.'
    case 'vencido':
      return 'Este código venceu (vale 10 minutos). Peça um código novo.'
    case 'esgotado':
      return 'Tentativas esgotadas para este código. Peça um código novo.'
    case 'espera':
      return `Espere ${segundos(r.espera_s)} para pedir outro código.`
    case 'sem_codigo':
      return 'Peça o código primeiro.'
    default:
      return 'Não deu para conferir o código agora. Tente de novo em instantes.'
  }
}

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
  // SESSAO-72: o teste do formato roda enquanto a pessoa lê a janela (o "Começar" liga na hora)
  useEffect(() => prepararFormato(video), [video])
  const [config, setConfig] = useState<ConfigGravacao | null>(null)
  const [erroConfig, setErroConfig] = useState<string | null>(null)
  const [tentativa, setTentativa] = useState(0)
  const [email, setEmail] = useState('')
  const [tocado, setTocado] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  // SESSAO-68 · o código do e-mail de fora
  const [fase, setFase] = useState<FaseCodigo>('nenhum')
  const [codigo, setCodigo] = useState('')
  const [pedindo, setPedindo] = useState(false)
  // até quando esperar e o instante em que a espera chegou (marcado no gesto)
  const [espera, setEspera] = useState({ ate: 0, desde: 0 })
  const [avisoCodigo, setAvisoCodigo] = useState<string | null>(null)
  const [agoraTela, setAgoraTela] = useState(0)
  const relogio = useRelogioDaTela(espera.ate > Math.max(agoraTela, espera.desde))
  const agora = Math.max(relogio, espera.desde)
  const faltaS = Math.max(0, Math.ceil((espera.ate - agora) / 1000))
  if (relogio !== agoraTela) setAgoraTela(relogio)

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
  const precisaCodigo = deFora && !proibido && fase !== 'confirmado'

  const guardarEspera = (espera_s: number | null | undefined) => {
    if (typeof espera_s === 'number' && espera_s > 0) {
      const desde = Date.now()
      setEspera({ ate: desde + espera_s * 1000, desde })
    }
  }

  const pedirCodigo = async () => {
    setErro(null)
    setAvisoCodigo(null)
    if (pedindo || faltaS > 0) return
    setPedindo(true)
    try {
      const r = await servicoGravacao().pedirCodigo({ chamada_id: chamadaId, email: limpo })
      guardarEspera(r.espera_s)
      if (r.ok) {
        setFase('enviado')
        setCodigo('')
        setAvisoCodigo(`Mandamos um código de 6 números para ${limpo}. Ele vale 10 minutos.`)
      } else {
        setErro(mensagemDoCodigo(r))
      }
    } catch (x) {
      if (x instanceof ErroDaFuncao) guardarEspera(x.esperaS)
      setErro(x instanceof Error ? x.message : 'Não deu para mandar o código agora. Tente de novo em instantes.')
    } finally {
      setPedindo(false)
    }
  }

  const conferirCodigo = async () => {
    setErro(null)
    const digitos = codigo.replace(/\D/g, '')
    if (digitos.length !== 6) {
      setErro('Digite os 6 números do código.')
      return
    }
    setPedindo(true)
    try {
      const r = await servicoGravacao().conferirCodigo({ chamada_id: chamadaId, email: limpo, codigo: digitos })
      guardarEspera(r.espera_s)
      if (r.ok) {
        setFase('confirmado')
        setAvisoCodigo('E-mail confirmado. Agora é só começar a gravar.')
      } else {
        if (r.motivo === 'vencido' || r.motivo === 'esgotado') setFase('nenhum')
        setErro(mensagemDoCodigo(r))
      }
    } catch (x) {
      setErro(x instanceof Error ? x.message : 'Não deu para conferir o código agora. Tente de novo em instantes.')
    } finally {
      setPedindo(false)
    }
  }

  const comecar = async (e?: FormEvent) => {
    e?.preventDefault()
    setTocado(true)
    setErro(null)
    if (!config || !valido || proibido || enviando || pedindo) return
    if (precisaCodigo) {
      if (fase === 'nenhum') return void pedirCodigo()
      return void conferirCodigo()
    }
    setEnviando(true)
    try {
      await comecarGravacao({
        sala,
        chamadaId,
        video,
        destino: limpo,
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

  const textoPrincipal = !precisaCodigo
    ? 'Começar a gravar'
    : fase === 'nenhum'
      ? faltaS > 0
        ? `Mandar código (em ${faltaS} s)`
        : 'Mandar código para este e-mail'
      : 'Confirmar'

  const rodape = (
    <>
      <Botao variante="secundaria" onClick={aoFechar} disabled={enviando}>
        Cancelar
      </Botao>
      <Botao
        type="submit"
        form={idForm}
        carregando={enviando || pedindo}
        disabled={!config || (precisaCodigo && fase === 'nenhum' && faltaS > 0)}
      >
        {textoPrincipal}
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
              // outro e-mail: o código de antes não vale para ele
              setFase('nenhum')
              setCodigo('')
              setAvisoCodigo(null)
              setErro(null)
            }}
            onBlur={() => setTocado(true)}
            erro={erroCampo}
            ajuda={
              limpo === config.email_padrao
                ? 'O arquivo fica no Google Drive da empresa e o link chega por e-mail.'
                : 'O arquivo continua no Drive da empresa e é compartilhado com este e-mail, que recebe o link.'
            }
            disabled={enviando || fase === 'enviado'}
          />
          {deFora && !proibido && fase === 'nenhum' && (
            <p className="flex items-start gap-2 rounded-dm bg-atencao-fundo px-3 py-2 text-sm text-atencao-texto">
              <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>
                <b>Este e-mail não é da Domoby.</b> Para enviar a gravação a ele, mandamos um código de 6
                números para esse e-mail; quem tem acesso a ele digita aqui.
              </span>
            </p>
          )}
          {deFora && fase === 'enviado' && (
            <div className="flex flex-col gap-2">
              <Campo
                rotulo="Código que chegou no e-mail"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={6}
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
                ajuda="São 6 números. Vale 10 minutos, só para esta chamada."
                disabled={pedindo}
                autoFocus
              />
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Botao
                  variante="secundaria"
                  tamanho="sm"
                  onClick={() => void pedirCodigo()}
                  disabled={pedindo || faltaS > 0}
                >
                  {faltaS > 0 ? `Pedir outro código em ${faltaS} s` : 'Pedir outro código'}
                </Botao>
                <Botao
                  variante="secundaria"
                  tamanho="sm"
                  onClick={() => {
                    setFase('nenhum')
                    setCodigo('')
                    setAvisoCodigo(null)
                    setErro(null)
                  }}
                  disabled={pedindo}
                >
                  Trocar o e-mail
                </Botao>
              </div>
            </div>
          )}
          {avisoCodigo && (
            <p
              role="status"
              className="flex items-start gap-2 rounded-dm bg-info-fundo px-3 py-2 text-sm text-texto"
            >
              <MailCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>{avisoCodigo}</span>
            </p>
          )}
          {deFora && fase === 'nenhum' && faltaS > 0 && (
            <p className="text-sm text-texto-suave tabular-nums" aria-live="polite">
              Você pode pedir outro código em {segundos(faltaS)}.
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
