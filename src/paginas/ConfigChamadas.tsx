import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PhoneCall } from 'lucide-react'
import { Botao, Campo, useNotificacao } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { emailValido, normalizarEmail } from '@/chat/chamadas/gravacao/regras'
import { salvarConfigGravacao, servicoGravacao } from '@/chat/chamadas/gravacao/servico'
import type { ConfigGravacao } from '@/chat/chamadas/gravacao/servico'

/**
 * Configurações → Chamadas (SESSAO-64, só admin): para onde vão as gravações
 * das chamadas e se pode enviar para e-mail de fora da empresa. Uma leitura
 * ao abrir; salvar vai para a trilha de atividade (a porta do banco grava).
 */
export function ConfigChamadas() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['config-gravacao'],
    queryFn: () => servicoGravacao().config(),
  })
  return (
    <div className="flex flex-col gap-4">
      <CabecalhoDaTela
        titulo="Chamadas"
        icone={<PhoneCall />}
        rotuloAjuda="Sobre as chamadas"
        ajuda={
          <>
            As chamadas de voz e vídeo do chat podem ser gravadas por quem está nelas. A gravação
            vai direto para o Google Drive da conta escolhida aqui, e o link chega por e-mail. Todos
            na chamada veem que ela está sendo gravada.
          </>
        }
      />

      <section className="flex max-w-xl flex-col gap-4 rounded-dm border border-borda bg-superficie p-4 sm:p-5">
        <h2 className="font-semibold text-texto">Gravação das chamadas</h2>
        {isPending && <p className="text-sm text-texto-fraco">Carregando…</p>}
        {isError && (
          <div role="alert" className="flex flex-col items-start gap-2">
            <p className="text-sm text-danificado-texto">
              Não consegui carregar agora. Confira a internet.
            </p>
            <Botao variante="secundaria" tamanho="sm" onClick={() => void refetch()}>
              Tentar de novo
            </Botao>
          </div>
        )}
        {data && <FormGravacao key={data.atualizado_em ?? ''} config={data} />}
      </section>
    </div>
  )
}

function FormGravacao({ config }: { config: ConfigGravacao }) {
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const [email, setEmail] = useState(config.email_padrao)
  const [permitir, setPermitir] = useState(config.permitir_externo)
  const [tocado, setTocado] = useState(false)

  const salvar = useMutation({
    mutationFn: () => salvarConfigGravacao(normalizarEmail(email), permitir),
    onSuccess: (novo) => {
      clienteQuery.setQueryData(['config-gravacao'], novo)
      notificar({ titulo: 'Gravação das chamadas salva', tom: 'perfeito' })
    },
    onError: (e) =>
      notificar({
        titulo: 'Não deu certo',
        descricao: e instanceof Error ? e.message : 'Tente de novo.',
        tom: 'danificado',
      }),
  })

  const valido = emailValido(email)
  const mudou =
    normalizarEmail(email) !== config.email_padrao || permitir !== config.permitir_externo
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    setTocado(true)
    if (valido && mudou) salvar.mutate()
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
      <Campo
        rotulo="E-mail que recebe as gravações"
        type="email"
        inputMode="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        onBlur={() => setTocado(true)}
        erro={
          tocado && !valido ? 'Confira o e-mail: ele não parece um endereço válido.' : undefined
        }
        ajuda="As gravações ficam no Google Drive desta conta. Quem grava pode trocar por outro e-mail na hora; o arquivo continua aqui e é compartilhado."
      />
      <label className="flex min-h-toque-md items-start gap-3 text-sm text-texto">
        <input
          type="checkbox"
          className="mt-0.5 size-5 shrink-0 accent-marca-500"
          checked={permitir}
          onChange={(e) => setPermitir(e.target.checked)}
        />
        <span>
          <b>Permitir enviar gravação para e-mail de fora da empresa</b>
          <span className="block text-texto-suave">
            Quem grava confirma antes (“Este e-mail não é da Domoby. Enviar mesmo assim?”). Fica
            tudo no registro de atividade.
          </span>
        </span>
      </label>
      <div>
        <Botao type="submit" carregando={salvar.isPending} disabled={!mudou}>
          Salvar
        </Botao>
      </div>
    </form>
  )
}
