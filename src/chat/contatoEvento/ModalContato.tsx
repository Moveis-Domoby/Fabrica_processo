import { useState } from 'react'
import { Building2, Mail, Phone, Send, UserRound } from 'lucide-react'
import { Abas, Botao, Campo, Modal } from '@/componentes/ui'
import { AvatarChat } from '../componentes/AvatarChat'
import { SeletorPessoas } from '../componentes/SeletorPessoas'
import type { EnvioDoEncaixe } from '../compositor/contrato'
import type { Pessoa } from '../tipos'
import { emailValido, normalizarTelefone, telefoneNaTela, temMarcacao } from './formato'
import { lembrarPessoa } from './pessoasEscolhidas'

type Aba = 'plataforma' | 'fora'

/**
 * Enviar um contato (SESSAO-70) — dois jeitos, na aba do topo:
 * 1. Pessoa da plataforma: o seletor de pessoas do chat (busca no servidor,
 *    só ativos). Grava só a pessoa — nome, foto e setor vêm do cadastro.
 * 2. Contato de fora (fornecedor, cliente, transportadora): nome, telefone
 *    e/ou e-mail e empresa. O telefone é guardado só com números, com o
 *    código do país.
 * Um contato por mensagem. Carregado só no clique do clipe.
 */
export default function ModalContato({
  eu,
  aberto,
  aoFechar,
  enviar,
}: {
  eu: string
  aberto: boolean
  aoFechar: () => void
  enviar: (envio: EnvioDoEncaixe) => Promise<void>
}) {
  const [aba, setAba] = useState<Aba>('plataforma')
  const [pessoa, setPessoa] = useState<Pessoa | null>(null)
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [email, setEmail] = useState('')
  const [empresa, setEmpresa] = useState('')
  const [erros, setErros] = useState<Partial<Record<'nome' | 'telefone' | 'email' | 'empresa' | 'pessoa', string>>>({})

  function limpar() {
    setPessoa(null)
    setNome('')
    setTelefone('')
    setEmail('')
    setEmpresa('')
    setErros({})
  }
  function fechar() {
    limpar()
    aoFechar()
  }

  function mandar() {
    if (aba === 'plataforma') {
      if (!pessoa) {
        setErros({ pessoa: 'Escolha a pessoa da plataforma.' })
        return
      }
      lembrarPessoa(pessoa)
      // o envio cuida do "não enviada — tocar para reenviar" se a rede cair
      void enviar({ tipo: 'contato', texto: '', dados: { usuario_id: pessoa.id } }).catch(() => undefined)
      fechar()
      return
    }
    const novos: typeof erros = {}
    const n = nome.trim()
    if (!n) novos.nome = 'Escreva o nome do contato.'
    else if (n.length > 80) novos.nome = 'O nome tem no máximo 80 caracteres.'
    else if (temMarcacao(n)) novos.nome = 'Tire os sinais < e > do nome.'
    const tel = telefone.trim() ? normalizarTelefone(telefone) : null
    if (telefone.trim() && !tel) novos.telefone = 'Telefone com o DDD, ex.: (84) 99999-8888. De fora do Brasil, comece com +.'
    const em = email.trim()
    if (em && !emailValido(em)) novos.email = 'E-mail inválido, ex.: nome@empresa.com.br.'
    if (!telefone.trim() && !em) novos.telefone = 'Informe o telefone ou o e-mail.'
    const emp = empresa.trim()
    if (emp.length > 80) novos.empresa = 'A empresa tem no máximo 80 caracteres.'
    else if (temMarcacao(emp)) novos.empresa = 'Tire os sinais < e > da empresa.'
    setErros(novos)
    if (Object.keys(novos).length > 0) return
    const dados: Record<string, string> = {}
    if (tel) dados.telefone = tel
    if (em) dados.email = em
    if (emp) dados.empresa = emp
    void enviar({ tipo: 'contato', texto: n, dados }).catch(() => undefined)
    fechar()
  }

  const telNormal = telefone.trim() ? normalizarTelefone(telefone) : null

  return (
    <Modal
      aberto={aberto}
      aoFechar={(v) => !v && fechar()}
      titulo="Enviar contato"
      descricao="Uma pessoa da plataforma ou um contato de fora (fornecedor, cliente, transportadora)."
      rodape={
        <>
          <Botao variante="secundaria" onClick={fechar}>
            Cancelar
          </Botao>
          <Botao icone={<Send />} onClick={mandar} disabled={aba === 'plataforma' && !pessoa}>
            Enviar contato
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Abas
          rotulo="De onde é o contato"
          idBase="chat-contato"
          valor={aba}
          aoMudar={(v) => {
            setAba(v)
            setErros({})
          }}
          abas={[
            { valor: 'plataforma', rotulo: 'Pessoa da plataforma' },
            { valor: 'fora', rotulo: 'Contato de fora' },
          ]}
        />
        <div role="tabpanel" id="chat-contato-painel" aria-labelledby={`chat-contato-aba-${aba}`} className="flex flex-col gap-3">
          {aba === 'plataforma' ? (
            <>
              {pessoa && (
                <div className="flex items-center gap-3 rounded-dm border-2 border-acao-ativa bg-superficie-sutil p-2">
                  <AvatarChat nome={pessoa.nome} foto={pessoa.foto_caminho} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-texto">{pessoa.nome}</p>
                    <p className="text-xs text-texto-suave">Vai no cartão com foto, nome e setor</p>
                  </div>
                  <Botao variante="fantasma" tamanho="sm" onClick={() => setPessoa(null)}>
                    Trocar
                  </Botao>
                </div>
              )}
              {!pessoa && (
                <SeletorPessoas
                  eu={eu}
                  multiplo={false}
                  selecionados={[]}
                  aoAlternar={(p) => {
                    setPessoa(p)
                    setErros({})
                  }}
                />
              )}
              {erros.pessoa && <p className="text-sm text-danificado-texto">{erros.pessoa}</p>}
            </>
          ) : (
            <>
              <Campo
                rotulo="Nome"
                prefixo={<UserRound />}
                maxLength={80}
                value={nome}
                onChange={(e) => {
                  setNome(e.target.value)
                  setErros((x) => ({ ...x, nome: undefined }))
                }}
                erro={erros.nome}
                autoComplete="off"
                autoFocus
              />
              <Campo
                rotulo="Telefone"
                prefixo={<Phone />}
                type="tel"
                inputMode="tel"
                maxLength={25}
                value={telefone}
                onChange={(e) => {
                  setTelefone(e.target.value)
                  setErros((x) => ({ ...x, telefone: undefined }))
                }}
                erro={erros.telefone}
                ajuda={telNormal ? `Vai como ${telefoneNaTela(telNormal)}` : 'Com o DDD. De fora do Brasil, comece com +.'}
                autoComplete="off"
              />
              <Campo
                rotulo="E-mail"
                prefixo={<Mail />}
                type="email"
                inputMode="email"
                maxLength={254}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setErros((x) => ({ ...x, email: undefined, telefone: x.telefone === 'Informe o telefone ou o e-mail.' ? undefined : x.telefone }))
                }}
                erro={erros.email}
                ajuda="Telefone, e-mail ou os dois."
                autoComplete="off"
              />
              <Campo
                rotulo="Empresa (opcional)"
                prefixo={<Building2 />}
                maxLength={80}
                value={empresa}
                onChange={(e) => {
                  setEmpresa(e.target.value)
                  setErros((x) => ({ ...x, empresa: undefined }))
                }}
                erro={erros.empresa}
                autoComplete="off"
              />
            </>
          )}
        </div>
      </div>
    </Modal>
  )
}
