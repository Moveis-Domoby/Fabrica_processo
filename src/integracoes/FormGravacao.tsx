import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Botao, Campo, Interruptor, useNotificacao } from '@/componentes/ui'
import { emailValido, normalizarEmail } from '@/chat/chamadas/gravacao/regras'
import { salvarConfigGravacao } from '@/chat/chamadas/gravacao/servico'
import type { ConfigGravacao } from '@/chat/chamadas/gravacao/servico'
import { usePermissao } from '@/permissoes/usePermissao'

/**
 * A gravação das chamadas (SESSAO-64, só admin): para onde vão as gravações e se
 * pode enviar para e-mail de fora da empresa. ↪️ SESSAO-87: era a tela
 * Configurações › Chamadas; mora em Integrações › Chat e chamadas — a mesma porta
 * de gravar (que registra na trilha de atividade). O estado vem na leitura de
 * Integrações; salvar avisa quem abriu (`aoSalvar`).
 */
export function FormGravacao({ config, aoSalvar }: { config: ConfigGravacao; aoSalvar?: (novo: ConfigGravacao) => void }) {
  // a mesma permissão da porta de gravar (quem configura o chat)
  const podeSalvar = usePermissao().pode('configuracoes.chat.gerir')
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const [email, setEmail] = useState(config.email_padrao)
  const [permitir, setPermitir] = useState(config.permitir_externo)
  const [tocado, setTocado] = useState(false)

  const salvar = useMutation({
    mutationFn: () => salvarConfigGravacao(normalizarEmail(email), permitir),
    onSuccess: (novo) => {
      clienteQuery.setQueryData(['config-gravacao'], novo)
      aoSalvar?.(novo)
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
  const mudou = normalizarEmail(email) !== config.email_padrao || permitir !== config.permitir_externo
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    setTocado(true)
    if (podeSalvar && valido && mudou) salvar.mutate()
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
        erro={tocado && !valido ? 'Confira o e-mail: ele não parece um endereço válido.' : undefined}
        ajuda="As gravações ficam no Google Drive desta conta. Quem grava pode trocar por outro e-mail na hora; o arquivo continua aqui e é compartilhado."
      />
      <Interruptor
        rotulo="Permitir enviar gravação para e-mail de fora da empresa"
        ajuda="Quem grava confirma antes (“Este e-mail não é da Domoby. Enviar mesmo assim?”). Fica tudo no registro de atividade."
        ligado={permitir}
        aoMudar={setPermitir}
      />
      <div>
        <Botao type="submit" carregando={salvar.isPending} disabled={!mudou || !podeSalvar}>
          Salvar
        </Botao>
      </div>
    </form>
  )
}
