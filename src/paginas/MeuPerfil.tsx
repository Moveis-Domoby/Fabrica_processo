import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { AtSign, Cake, Camera, Check, IdCard, KeyRound, Phone, Trash2, UserRound } from 'lucide-react'
import { Botao, Campo, useNotificacao } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { SecaoAvisosDoChat } from '@/chat/notificacoes/AvisosDoChat'
import { cn } from '@/lib/cn'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { lembrarLogin, lerUltimoLogin } from '@/autenticacao/ultimoLogin'
import { nivelDaTela } from '@/permissoes/motor'
import {
  alterarSenha,
  atualizarPerfil,
  definirNascimento,
  enviarFotoPerfil,
  lerNascimento,
  removerFotoPerfil,
  salvarTema,
  urlDaFoto,
} from '@/perfil/api'
import { AMOSTRA_TEMA, ROTULO_TEMA, TEMAS, aplicarTema, ehTema } from '@/perfil/tema'
import type { Tema } from '@/perfil/tema'

/**
 * Meu Perfil (SESSAO-13, D-41/D-43): abre pelo bloco do usuário no rodapé da
 * sidebar. Aqui a pessoa troca o nome de login (que é também o exibido a
 * todos), e-mail, telefone, senha (com a atual), a foto e o tema da
 * plataforma — 8 esquemas Domoby do claro ao escuro, aplicados na hora.
 */
export function MeuPerfil() {
  const { perfil, recarregarPerfil } = useSessao()
  const notificar = useNotificacao()
  const entradaFoto = useRef<HTMLInputElement>(null)

  const [nome, setNome] = useState(perfil?.nome ?? '')
  const [usuario, setUsuario] = useState(perfil?.usuario ?? '')
  const [email, setEmail] = useState(perfil?.email ?? '')
  const [telefone, setTelefone] = useState(perfil?.telefone ?? '')
  const [erroDados, setErroDados] = useState('')

  const [senhaAtual, setSenhaAtual] = useState('')
  const [senhaNova, setSenhaNova] = useState('')
  const [senhaConfirma, setSenhaConfirma] = useState('')
  const [erroSenha, setErroSenha] = useState('')

  const salvarDados = useMutation({
    mutationFn: () =>
      atualizarPerfil({
        nome: nome.trim(),
        usuario: usuario.trim().toLowerCase(),
        email: email.trim().toLowerCase(),
        telefone: telefone.trim(),
      }),
    onSuccess: async () => {
      // SESSAO-38: trocou o nome de usuário → o aparelho passa a lembrar o novo
      // (senão a próxima entrada viria preenchida com o antigo).
      const novo = usuario.trim().toLowerCase()
      const lembrado = lerUltimoLogin()
      if (lembrado && (lembrado === perfil?.usuario || lembrado === perfil?.email)) lembrarLogin(novo)
      await recarregarPerfil()
      notificar({ titulo: 'Dados atualizados', tom: 'perfeito' })
    },
    onError: (excecao) =>
      setErroDados(excecao instanceof Error ? excecao.message : 'Não deu certo. Tente de novo.'),
  })

  const trocarSenha = useMutation({
    mutationFn: () => alterarSenha(senhaAtual, senhaNova),
    onSuccess: () => {
      setSenhaAtual('')
      setSenhaNova('')
      setSenhaConfirma('')
      notificar({ titulo: 'Senha alterada', tom: 'perfeito' })
    },
    onError: (excecao) =>
      setErroSenha(excecao instanceof Error ? excecao.message : 'Não deu certo. Tente de novo.'),
  })

  const enviarFoto = useMutation({
    mutationFn: (arquivo: File) =>
      enviarFotoPerfil(perfil!.id, arquivo, perfil!.foto_caminho ?? null),
    onSuccess: async () => {
      await recarregarPerfil()
      notificar({ titulo: 'Foto atualizada', tom: 'perfeito' })
    },
    onError: (excecao) =>
      notificar({
        titulo: excecao instanceof Error ? excecao.message : 'Não consegui enviar a foto.',
        tom: 'danificado',
      }),
  })

  const removerFoto = useMutation({
    mutationFn: () => removerFotoPerfil(perfil!.id, perfil!.foto_caminho!),
    onSuccess: async () => {
      await recarregarPerfil()
      notificar({ titulo: 'Foto removida', tom: 'perfeito' })
    },
  })

  // Data de nascimento (SESSAO-26): o navegador não lê a coluna — só a porta
  // própria. Ninguém além da pessoa e do admin vê a data.
  const nascimento = useQuery({
    queryKey: ['perfil', perfil?.id, 'nascimento'],
    queryFn: () => lerNascimento(),
    enabled: perfil !== null,
    staleTime: Infinity,
  })
  const [nascimentoEditado, setNascimentoEditado] = useState<string | null>(null)
  const valorNascimento = nascimentoEditado ?? nascimento.data ?? ''
  const salvarNascimento = useMutation({
    mutationFn: () => definirNascimento(null, valorNascimento || null),
    onSuccess: async () => {
      setNascimentoEditado(null)
      await nascimento.refetch()
      notificar({ titulo: 'Data de nascimento salva', tom: 'perfeito' })
    },
    onError: (excecao) =>
      notificar({
        titulo: 'Não deu para salvar a data',
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      }),
  })

  const trocarTema = useMutation({
    mutationFn: (tema: Tema) => salvarTema(perfil!.id, tema),
    onSuccess: () => void recarregarPerfil(),
    onError: (e) => {
      // Não gravou: volta a tela para o tema que de fato está guardado.
      if (perfil && ehTema(perfil.tema)) aplicarTema(perfil.tema)
      // SESSAO-76: a recusa do modo espião aparece como o banco disse (salvarTema repassa)
      notificar({ titulo: e instanceof Error ? e.message : 'Não consegui guardar o tema. Tente de novo.', tom: 'danificado' })
    },
  })

  if (!perfil) return null // a guarda já cuidou

  const temaAtual: Tema = ehTema(perfil.tema) ? perfil.tema : 'claro'
  // não gravou: a marcação volta ao tema guardado (SESSAO-76)
  const temaEscolhido = trocarTema.isError ? temaAtual : (trocarTema.variables ?? temaAtual)
  const fotoUrl = urlDaFoto(perfil.foto_caminho)

  function aoSalvarDados(evento: FormEvent) {
    evento.preventDefault()
    setErroDados('')
    if (!nome.trim()) {
      setErroDados('Informe o nome.')
      return
    }
    salvarDados.mutate()
  }

  function aoTrocarSenha(evento: FormEvent) {
    evento.preventDefault()
    setErroSenha('')
    if (!senhaAtual || !senhaNova) {
      setErroSenha('Preencha a senha atual e a nova.')
      return
    }
    if (senhaNova.length < 8) {
      setErroSenha('A senha nova precisa de pelo menos 8 caracteres.')
      return
    }
    if (senhaNova !== senhaConfirma) {
      setErroSenha('A confirmação não bate com a senha nova.')
      return
    }
    trocarSenha.mutate()
  }

  function aoEscolherTema(tema: Tema) {
    aplicarTema(tema) // aplica NA HORA; o banco guarda em seguida
    trocarTema.mutate(tema)
  }

  return (
    <div className="flex w-full flex-col gap-4">
      {/* Ajuste de 06/11 (cabeçalhos compactos): papel e matrícula foram para o ?;
          a foto grande desceu para o bloco "Foto". */}
      <CabecalhoDaTela
        titulo="Meu perfil"
        rotuloAjuda="Seus dados"
        ajuda={
          <>
            {nivelDaTela(perfil)} · matrícula{' '}
            <span className="tabular-nums">{perfil.matricula}</span>
          </>
        }
      />

      {/* Foto */}
      <div className="[column-gap:1.5rem] xl:columns-2 2xl:columns-3 [&>section]:mb-6 [&>section]:break-inside-avoid">
      <section
        aria-label="Foto de perfil"
        className="flex flex-col gap-3 rounded-dm-lg border border-borda bg-superficie p-5"
      >
        <h2 className="text-base">Foto</h2>
        <div className="flex items-center gap-4">
          {fotoUrl ? (
            <img
              src={fotoUrl}
              alt={`Foto de ${perfil.nome}`}
              className="size-16 shrink-0 rounded-full border border-borda object-cover"
            />
          ) : (
            <span
              aria-hidden
              className="inline-flex size-16 shrink-0 items-center justify-center rounded-full bg-superficie-sutil text-xl font-semibold text-texto-suave"
            >
              {perfil.nome
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((parte) => parte[0]?.toUpperCase())
                .join('')}
            </span>
          )}
          <p className="text-sm text-texto-suave">
            A foto aparece no menu e nas telas da equipe. Só você (e o admin) pode trocá-la.
          </p>
        </div>
        <input
          ref={entradaFoto}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Escolher foto de perfil"
          onChange={(e) => {
            const arquivo = e.target.files?.[0]
            if (arquivo) enviarFoto.mutate(arquivo)
            e.target.value = ''
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Botao
            variante="secundaria"
            icone={<Camera />}
            carregando={enviarFoto.isPending}
            onClick={() => entradaFoto.current?.click()}
          >
            {perfil.foto_caminho ? 'Trocar a foto' : 'Enviar uma foto'}
          </Botao>
          {perfil.foto_caminho && (
            <Botao
              variante="fantasma"
              icone={<Trash2 />}
              carregando={removerFoto.isPending}
              onClick={() => removerFoto.mutate()}
            >
              Remover
            </Botao>
          )}
        </div>
      </section>

      {/* Dados cadastrais */}
      <section
        aria-label="Dados cadastrais"
        className="flex flex-col gap-4 rounded-dm-lg border border-borda bg-superficie p-5"
      >
        <div>
          <h2 className="text-base">Dados cadastrais</h2>
          <p className="mt-1 text-sm text-texto-suave">
            O nome de usuário é o seu login e também o nome que os outros veem. CPF e matrícula
            só mudam pela mão do admin.
          </p>
        </div>
        <form onSubmit={aoSalvarDados} className="flex flex-col gap-4" noValidate>
          <Campo
            rotulo="Nome completo"
            prefixo={<IdCard />}
            autoComplete="name"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
          <Campo
            rotulo="Nome de usuário (login)"
            prefixo={<UserRound />}
            autoComplete="username"
            autoCapitalize="none"
            ajuda="É com ele que você entra na plataforma, no lugar do e-mail. 3 a 32 caracteres: letras minúsculas, números, ponto, hífen ou underline."
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
          />
          <Campo
            rotulo="E-mail"
            type="email"
            prefixo={<AtSign />}
            autoComplete="email"
            ajuda="O e-mail também serve para entrar na plataforma."
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Campo
            rotulo="Telefone"
            type="tel"
            prefixo={<Phone />}
            autoComplete="tel"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
            erro={erroDados || undefined}
          />
          <div>
            <Botao type="submit" icone={<Check />} carregando={salvarDados.isPending}>
              Salvar dados
            </Botao>
          </div>
        </form>
      </section>

      {/* Aniversário (SESSAO-26) */}
      <section
        aria-label="Data de nascimento"
        className="flex flex-col gap-4 rounded-dm-lg border border-borda bg-superficie p-5"
      >
        <div>
          <h2 className="text-base">Aniversário</h2>
          <p className="mt-1 text-sm text-texto-suave">
            No dia do seu aniversário, a Domoby publica os parabéns nos Avisos gerais do chat. Só
            você e o admin veem esta data.
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            salvarNascimento.mutate()
          }}
          className="flex flex-col gap-4"
          noValidate
        >
          <Campo
            rotulo="Data de nascimento"
            type="date"
            prefixo={<Cake />}
            min="1900-01-01"
            max={new Date().toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' })}
            value={valorNascimento}
            disabled={nascimento.isPending}
            onChange={(e) => setNascimentoEditado(e.target.value)}
          />
          <div>
            <Botao
              type="submit"
              icone={<Check />}
              carregando={salvarNascimento.isPending}
              disabled={nascimentoEditado === null}
            >
              Salvar data
            </Botao>
          </div>
        </form>
      </section>

      {/* Senha */}
      <section
        aria-label="Alterar senha"
        className="flex flex-col gap-4 rounded-dm-lg border border-borda bg-superficie p-5"
      >
        <div>
          <h2 className="text-base">Senha</h2>
          <p className="mt-1 text-sm text-texto-suave">
            Para trocar, confirme primeiro a senha atual.
          </p>
        </div>
        <form onSubmit={aoTrocarSenha} className="flex flex-col gap-4" noValidate>
          <Campo
            rotulo="Senha atual"
            type="password"
            prefixo={<KeyRound />}
            autoComplete="current-password"
            value={senhaAtual}
            onChange={(e) => setSenhaAtual(e.target.value)}
          />
          <Campo
            rotulo="Senha nova"
            type="password"
            prefixo={<KeyRound />}
            autoComplete="new-password"
            ajuda="Pelo menos 8 caracteres."
            value={senhaNova}
            onChange={(e) => setSenhaNova(e.target.value)}
          />
          <Campo
            rotulo="Confirmar a senha nova"
            type="password"
            prefixo={<KeyRound />}
            autoComplete="new-password"
            value={senhaConfirma}
            onChange={(e) => setSenhaConfirma(e.target.value)}
            erro={erroSenha || undefined}
          />
          <div>
            <Botao type="submit" icone={<Check />} carregando={trocarSenha.isPending}>
              Alterar senha
            </Botao>
          </div>
        </form>
      </section>

      {/* SESSAO-66: os avisos do chat (som, sistema fechado, meus aparelhos) */}
      <SecaoAvisosDoChat />

      {/* Tema */}
      <section
        aria-label="Tema da plataforma"
        className="flex flex-col gap-4 rounded-dm-lg border border-borda bg-superficie p-5"
      >
        <div>
          <h2 className="text-base">Tema da plataforma</h2>
          <p className="mt-1 text-sm text-texto-suave">
            10 esquemas, do claro ao escuro — todos com a cara da Domoby. A escolha aplica na
            hora e fica guardada para você em qualquer dispositivo.
          </p>
        </div>
        {/* Colunas por auto-fill com mínimo calibrado pelo NOME mais largo
            ("Esmeralda escuro") — grade fixa quebrava o rótulo em zoom (E-30). */}
        <div
          role="radiogroup"
          aria-label="Escolher tema"
          className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(9.5rem,1fr))]"
        >
          {TEMAS.map((tema) => {
            const amostra = AMOSTRA_TEMA[tema]
            const escolhido = temaEscolhido === tema
            return (
              <button
                key={tema}
                type="button"
                role="radio"
                aria-checked={escolhido}
                onClick={() => aoEscolherTema(tema)}
                className={cn(
                  'flex min-h-toque-lg flex-col gap-2 rounded-dm border-2 p-3 text-left transition-colors',
                  escolhido ? 'border-acao-ativa' : 'border-borda hover:border-borda-forte',
                )}
              >
                <span
                  aria-hidden
                  className="flex h-10 w-full items-center gap-1 rounded-dm border border-borda px-2"
                  style={{ backgroundColor: amostra.fundo }}
                >
                  <span
                    className="inline-block h-6 w-6 rounded"
                    style={{ backgroundColor: amostra.superficie }}
                  />
                  <span
                    className="inline-block h-2 w-8 rounded-full"
                    style={{ backgroundColor: amostra.texto }}
                  />
                  <span
                    className="ml-auto inline-block h-4 w-4 rounded-full"
                    style={{ backgroundColor: amostra.acao }}
                  />
                </span>
                <span className="flex items-center gap-1.5 text-sm leading-tight font-medium text-texto">
                  {escolhido && <Check aria-hidden className="size-4 shrink-0 text-acao-ativa" />}
                  {ROTULO_TEMA[tema]}
                </span>
              </button>
            )
          })}
        </div>
      </section>
      </div>
    </div>
  )
}
