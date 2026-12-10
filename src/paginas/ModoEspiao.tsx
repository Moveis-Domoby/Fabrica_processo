import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { EyeOff, KeyRound, LogIn, LogOut, Plus, Trash2, UserPlus } from 'lucide-react'
import { Botao, Campo, Modal, Selecao, useNotificacao } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { ModalConfirmacao } from '@/comercial/components/ModalConfirmacao'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { supabase } from '@/lib/supabase'
import {
  abrirTeste,
  convidar,
  criarContaDeTeste,
  encerrarTeste,
  entrarNoTeste,
  listarTestes,
  totalOcupado,
  voltarAoReal,
} from '@/espiao/api'
import type { TesteAberto } from '@/espiao/api'

const CHAVE = ['espiao-testes']

/** O que cada tabela marcada é, em português (para a confirmação do "Encerrar e apagar"). */
const NOMES: Record<string, string> = {
  plt_cards: 'cards',
  plt_eventos: 'movimentos dos cards',
  plt_anexos: 'anexos',
  plt_card_mensagens: 'mensagens dos cards',
  plt_tarefas: 'afazeres',
  plt_metas: 'metas',
  plt_metas_eventos: 'histórico das metas',
  plt_chat_conversas: 'conversas do chat',
  plt_chat_mensagens: 'mensagens do chat',
  plt_chat_participantes: 'participantes do chat',
  plt_notificacoes: 'avisos do sino',
  plt_logs_atividade: 'registros de atividade',
  listas_disparo: 'listas de disparo',
  listas_disparo_membros: 'clientes nas listas',
  listas_disparo_eventos: 'histórico das listas',
  plt_sugestoes: 'sugestões',
  plt_usuarios: 'contas temporárias',
}
const nomeDe = (t: string) => NOMES[t] ?? 'outros registros'

function quando(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Menu do dono › Modo espião (SESSAO-75, só o super admin). Abrir um teste, ver
 * os abertos (quem está dentro, desde quando, quanto ocupa), entrar, voltar ao
 * real, convidar uma pessoa da equipe, criar uma conta temporária e "Encerrar e
 * apagar tudo". Uma leitura ao abrir; o resto é clique. Os testes esquecidos
 * (24 h sem gravação) são encerrados sozinhos aqui.
 */
export function ModoEspiao() {
  const { perfil, recarregarPerfil } = useSessao()
  const notificar = useNotificacao()
  const cliente = useQueryClient()
  const { data: testes, isPending, isError, error } = useQuery({ queryKey: CHAVE, queryFn: listarTestes })
  const [encerrar, setEncerrar] = useState<TesteAberto | null>(null)
  const [convidarEm, setConvidarEm] = useState<string | null>(null)
  const [contaEm, setContaEm] = useState<string | null>(null)
  const [loginGerado, setLoginGerado] = useState<{ usuario: string; senha: string } | null>(null)

  const aoFim = async (titulo: string, recarregar = false) => {
    notificar({ titulo, tom: 'perfeito' })
    await cliente.invalidateQueries({ queryKey: CHAVE })
    if (recarregar) {
      await recarregarPerfil()
      window.location.reload()
    }
  }
  const aoErro = (e: unknown) => notificar({ titulo: 'Não deu certo', descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' })

  const abrir = useMutation({ mutationFn: abrirTeste, onSuccess: () => aoFim('Teste aberto: você já está dentro', true), onError: aoErro })
  const entrar = useMutation({ mutationFn: entrarNoTeste, onSuccess: () => aoFim('Você entrou no teste', true), onError: aoErro })
  const voltar = useMutation({ mutationFn: voltarAoReal, onSuccess: () => aoFim('Você voltou ao real', true), onError: aoErro })
  const apagar = useMutation({
    mutationFn: (t: TesteAberto) => encerrarTeste(t.id),
    onSuccess: (_r, t) => {
      setEncerrar(null)
      void aoFim('Teste encerrado e apagado', t.id === perfil?.espiao)
    },
    onError: aoErro,
  })

  // o teste esquecido (24 h sem nenhuma gravação) se apaga sozinho quando o dono abre esta tela
  const jaLimpou = useRef(false)
  useEffect(() => {
    if (!testes || jaLimpou.current) return
    const esquecidos = testes.filter((t) => t.esquecido)
    if (!esquecidos.length) return
    jaLimpou.current = true
    void Promise.all(esquecidos.map((t) => encerrarTeste(t.id).catch(() => null))).then(() =>
      cliente.invalidateQueries({ queryKey: CHAVE }),
    )
  }, [testes, cliente])

  return (
    <div className="flex flex-col gap-4">
      <CabecalhoDaTela
        titulo="Modo espião"
        icone={<EyeOff aria-hidden />}
        ajuda="Um mundo à parte dentro da produção: o que você e os convidados fazem num teste só vocês veem, não conta tempo nem número, nada sai do sistema, e some de verdade ao encerrar."
      >
        <Botao carregando={abrir.isPending} disabled={Boolean(perfil?.espiao)} onClick={() => abrir.mutate()}>
          <Plus aria-hidden className="size-4" /> Abrir um teste
        </Botao>
      </CabecalhoDaTela>

      {perfil?.espiao && (
        <p className="rounded-lg border border-espiao-borda bg-card p-3 text-sm text-texto">
          Você está dentro de um teste. Para abrir outro, volte ao real antes.
        </p>
      )}
      {isPending && <p className="text-sm text-texto-suave">Carregando os testes…</p>}
      {isError && <p className="text-sm text-danificado-texto">{error instanceof Error ? error.message : 'Não deu para carregar.'}</p>}
      {testes && testes.length === 0 && (
        <p className="rounded-lg border border-borda bg-card p-4 text-sm text-texto-suave">Nenhum teste aberto.</p>
      )}

      <ul className="grid gap-3 md:grid-cols-2">
        {testes?.map((t) => {
          const aqui = t.id === perfil?.espiao
          return (
            <li key={t.id} className={`flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm ${aqui ? 'border-espiao-fundo border-2' : 'border-borda'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">Teste aberto em {quando(t.desde)}</span>
                {aqui && (
                  <span className="rounded-full bg-espiao-fundo px-2 py-0.5 text-xs font-semibold text-espiao-texto">você está aqui</span>
                )}
              </div>
              <p className="text-sm text-texto-suave">
                Dentro agora: {t.dentro.length ? t.dentro.map((p) => (p.temporaria ? `${p.nome} (conta de teste)` : p.nome)).join(', ') : 'ninguém'}
                {' · '}ocupa {totalOcupado(t.ocupa)} registro{totalOcupado(t.ocupa) === 1 ? '' : 's'}
              </p>
              <div className="flex flex-wrap gap-2">
                {aqui ? (
                  <Botao variante="secundaria" carregando={voltar.isPending} onClick={() => voltar.mutate()}>
                    <LogOut aria-hidden className="size-4" /> Voltar ao real
                  </Botao>
                ) : (
                  <Botao variante="secundaria" carregando={entrar.isPending} disabled={Boolean(perfil?.espiao)} onClick={() => entrar.mutate(t.id)}>
                    <LogIn aria-hidden className="size-4" /> Entrar
                  </Botao>
                )}
                <Botao variante="secundaria" onClick={() => setConvidarEm(t.id)}>
                  <UserPlus aria-hidden className="size-4" /> Convidar pessoa
                </Botao>
                <Botao variante="secundaria" onClick={() => setContaEm(t.id)}>
                  <KeyRound aria-hidden className="size-4" /> Conta temporária
                </Botao>
                <Botao variante="perigo" onClick={() => setEncerrar(t)}>
                  <Trash2 aria-hidden className="size-4" /> Encerrar e apagar tudo
                </Botao>
              </div>
            </li>
          )
        })}
      </ul>

      <ModalConfirmacao
        aberto={encerrar !== null}
        titulo="Encerrar e apagar tudo deste teste?"
        descricao={
          encerrar
            ? `Some de verdade: ${
                Object.entries(encerrar.ocupa)
                  .map(([k, n]) => `${n} ${nomeDe(k)}`)
                  .join(', ') || 'nada gravado ainda'
              }, os arquivos do teste e os logins das contas temporárias. Quem está dentro volta ao real. O que é real não muda.`
            : undefined
        }
        rotuloConfirmar="Encerrar e apagar"
        perigo
        carregando={apagar.isPending}
        aoConfirmar={() => encerrar && apagar.mutate(encerrar)}
        aoCancelar={() => setEncerrar(null)}
      />
      {convidarEm && <ConvidarPessoa teste={convidarEm} aoFechar={() => setConvidarEm(null)} aoConvidar={() => aoFim('Convite enviado para o sino da pessoa')} />}
      {contaEm && (
        <ContaTemporaria
          teste={contaEm}
          aoFechar={() => setContaEm(null)}
          aoCriar={(l) => {
            setContaEm(null)
            setLoginGerado(l)
            void cliente.invalidateQueries({ queryKey: CHAVE })
          }}
        />
      )}
      <Modal aberto={loginGerado !== null} aoFechar={() => setLoginGerado(null)} titulo="O login da conta de teste" rodape={<Botao onClick={() => setLoginGerado(null)}>Já anotei</Botao>}>
        <p className="text-sm text-texto">Anote agora: ele aparece só esta vez. Passe para quem vai testar.</p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-base">
          <dt className="text-texto-suave">Usuário</dt>
          <dd className="font-mono font-semibold">{loginGerado?.usuario}</dd>
          <dt className="text-texto-suave">Senha</dt>
          <dd className="font-mono font-semibold">{loginGerado?.senha}</dd>
        </dl>
      </Modal>
    </div>
  )
}

interface Pessoa { id: string; nome: string; usuario: string; ativo: boolean }
interface Cargo { id: number; nome: string; nivel: string }

/** A equipe e os cargos, só quando a janela abre (uma leitura). */
function useEquipe() {
  return useQuery({
    queryKey: ['espiao-equipe'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('plt_fn_equipe_abertura')
      if (error) throw new Error(error.message)
      return data as { pessoas: Pessoa[]; cargos: Cargo[] }
    },
  })
}

function ConvidarPessoa({ teste, aoFechar, aoConvidar }: { teste: string; aoFechar: () => void; aoConvidar: () => void }) {
  const equipe = useEquipe()
  const [pessoa, setPessoa] = useState('')
  const envio = useMutation({ mutationFn: () => convidar(teste, pessoa), onSuccess: () => { aoConvidar(); aoFechar() } })
  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo="Convidar uma pessoa da equipe"
      rodape={
        <>
          <Botao variante="secundaria" onClick={aoFechar}>Voltar</Botao>
          <Botao disabled={!pessoa} carregando={envio.isPending} onClick={() => envio.mutate()}>Convidar</Botao>
        </>
      }
    >
      <p className="mb-3 text-sm text-texto-suave">O convite chega só pelo sino dela. Lá ela tem "Entrar no teste" e, dentro, "Voltar ao real".</p>
      <Selecao
        rotulo="Pessoa"
        valor={pessoa}
        aoMudar={setPessoa}
        opcoes={(equipe.data?.pessoas ?? []).filter((p) => p.ativo).map((p) => ({ valor: p.id, rotulo: p.nome }))}
        placeholder={equipe.isPending ? 'Carregando…' : 'Escolha a pessoa'}
      />
      {envio.isError && <p className="mt-2 text-sm text-danificado-texto">{envio.error instanceof Error ? envio.error.message : ''}</p>}
    </Modal>
  )
}

function ContaTemporaria({ teste, aoFechar, aoCriar }: { teste: string; aoFechar: () => void; aoCriar: (l: { usuario: string; senha: string }) => void }) {
  const equipe = useEquipe()
  const setores = useQuery({
    queryKey: ['espiao-setores'],
    queryFn: async () => {
      const { data, error } = await supabase.from('plt_setores').select('id, nome').eq('papel_no_fluxo', 'producao').order('ordem')
      if (error) throw new Error(error.message)
      return data as { id: number; nome: string }[]
    },
  })
  const [nome, setNome] = useState('')
  const [cargo, setCargo] = useState('')
  const [setor, setSetor] = useState('')
  const criar = useMutation({
    mutationFn: () => criarContaDeTeste({ teste, nome: nome.trim(), cargo_id: Number(cargo), setores: setor ? [Number(setor)] : [] }),
    onSuccess: aoCriar,
  })
  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo="Conta temporária de teste"
      rodape={
        <>
          <Botao variante="secundaria" onClick={aoFechar}>Voltar</Botao>
          <Botao disabled={!nome.trim() || !cargo} carregando={criar.isPending} onClick={() => criar.mutate()}>Criar a conta</Botao>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="text-sm text-texto-suave">Ela já nasce dentro deste teste e some, com o login, quando o teste for encerrado. Quem está fora não a vê.</p>
        <Campo rotulo="Nome" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} />
        <Selecao
          rotulo="Cargo (o nível vem dele)"
          valor={cargo}
          aoMudar={setCargo}
          opcoes={(equipe.data?.cargos ?? []).map((c) => ({ valor: String(c.id), rotulo: c.nome }))}
          placeholder={equipe.isPending ? 'Carregando…' : 'Escolha o cargo'}
        />
        <Selecao
          rotulo="Setor (opcional)"
          valor={setor}
          aoMudar={setSetor}
          opcoes={(setores.data ?? []).map((s) => ({ valor: String(s.id), rotulo: s.nome }))}
          placeholder="Nenhum"
        />
        {criar.isError && <p className="text-sm text-danificado-texto">{criar.error instanceof Error ? criar.error.message : ''}</p>}
      </div>
    </Modal>
  )
}
