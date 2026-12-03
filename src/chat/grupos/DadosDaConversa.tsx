import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  BellOff,
  Camera,
  Check,
  ChevronDown,
  Hash,
  LogOut,
  Megaphone,
  Pencil,
  Star,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react'
import { Botao, Campo, EscolhaUnica, Interruptor, Modal, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { SeletorPessoas } from '../componentes/SeletorPessoas'
import { previaDoTipo } from '../mensagem/previa'
import type { Pessoa } from '../tipos'
import {
  adicionarPessoas,
  dadosDaConversa,
  editarConversa,
  excluirGrupo,
  favoritasDaConversa,
  sairDaConversa,
} from './api'
import { aplicarExclusao } from './exclusao'
import { EncaixeMidiaDaConversa } from './EncaixeMidiaDaConversa'
import { enviarFotoDoGrupo, espalharFotoDoGrupo, useFotoDoGrupo } from './fotoGrupo'
import { ListaDeMembros } from './ListaDeMembros'
import type { CamposDaConversa, DadosConversa } from './tipos'
import type { ChamadasDoGrupo } from '../tipos'
import { textoCarregando } from './carregando'

/**
 * "Dados do grupo" / "Dados do canal" (SESSAO-65): painel lateral no
 * computador, a tela inteira no celular e no balão. Só no clique: os dados e a
 * 1ª página dos membros vêm numa leitura. Foto grande, nome e descrição
 * (editáveis por quem pode), as regras, as pessoas (busca, menu de cada um,
 * adicionar), mídia/links/documentos (o lugar da frente de arquivos), as
 * favoritas desta conversa, silenciar e sair.
 * ↩️ SESSAO-68 (o dono, 02/12): o "arquivar o grupo para todos" saiu
 * (arquivar é só pessoal, na lista); quem criou o grupo é marcado e nunca é
 * rebaixado nem tirado; quem administra escolhe quem inicia chamada.
 */
export function DadosDaConversa({
  conversaId,
  eu,
  aoFechar,
  aoIrPara,
  aoAbrirConversa,
  aoSilenciar,
  aoSair,
}: {
  conversaId: number
  eu: string
  aoFechar: () => void
  aoIrPara: (mensagemId: number) => void
  aoAbrirConversa?: (conversaId: number) => void
  aoSilenciar: () => void
  aoSair: () => void
}) {
  const clienteQuery = useQueryClient()
  const chave = ['chat-dados-conversa', conversaId]
  const dados = useQuery({
    queryKey: chave,
    queryFn: () => dadosDaConversa(conversaId),
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const d = dados.data
  // SESSAO-68 (portão, teclado): abrir o painel leva o foco para ele (o "Fechar")
  // e o Esc fecha só o painel — a conversa continua aberta
  const fechar = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    fechar.current?.focus({ preventScroll: true })
  }, [])

  return (
    <aside
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !e.defaultPrevented) {
          e.stopPropagation()
          aoFechar()
        }
      }}
      aria-label={d?.tipo === 'avisos' ? 'Dados do canal' : 'Dados do grupo'}
      className="absolute inset-0 z-20 flex flex-col bg-superficie sm:left-auto sm:w-[min(24rem,100%)] sm:border-l sm:border-borda sm:shadow-xl"
    >
      <header className="flex items-center gap-1.5 border-b border-borda px-2 py-1.5">
        <button
          ref={fechar}
          type="button"
          onClick={aoFechar}
          aria-label="Fechar os dados"
          className="toque-seguro inline-flex h-toque-md w-toque-md items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil"
        >
          <ArrowLeft aria-hidden className="size-5 sm:hidden" />
          <X aria-hidden className="hidden size-5 sm:block" />
        </button>
        <p className="text-sm font-semibold text-texto">{d?.tipo === 'avisos' ? 'Dados do canal' : 'Dados do grupo'}</p>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {dados.isPending && <p className="p-6 text-center text-sm text-texto-suave">{textoCarregando(dados)}</p>}
        {dados.isError && (
          <div className="flex flex-col items-center gap-2 p-6 text-center">
            <p className="text-sm text-danificado-texto">{dados.error.message}</p>
            <Botao variante="secundaria" onClick={() => void dados.refetch()}>
              Tentar de novo
            </Botao>
          </div>
        )}
        {d && (
          <Conteudo
            d={d}
            eu={eu}
            reler={() => void clienteQuery.invalidateQueries({ queryKey: chave })}
            atualizar={(novo) => clienteQuery.setQueryData(chave, novo)}
            aoIrPara={aoIrPara}
            aoAbrirConversa={aoAbrirConversa}
            aoSilenciar={aoSilenciar}
            aoSair={aoSair}
          />
        )}
      </div>
    </aside>
  )
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-t border-borda px-4 py-3">
      <h3 className="text-xs font-semibold tracking-wide text-texto-suave uppercase">{titulo}</h3>
      {children}
    </section>
  )
}

function Conteudo({
  d,
  eu,
  reler,
  atualizar,
  aoIrPara,
  aoAbrirConversa,
  aoSilenciar,
  aoSair,
}: {
  d: DadosConversa
  eu: string
  reler: () => void
  atualizar: (d: DadosConversa) => void
  aoIrPara: (mensagemId: number) => void
  aoAbrirConversa?: (conversaId: number) => void
  aoSilenciar: () => void
  aoSair: () => void
}) {
  const notificar = useNotificacao()
  const ehAvisos = d.tipo === 'avisos'
  const coisa = ehAvisos ? 'canal' : 'grupo'
  const foto = useFotoDoGrupo(d.foto_caminho)
  const arquivoFoto = useRef<HTMLInputElement>(null)
  const [nome, setNome] = useState<string | null>(null)
  const [descricao, setDescricao] = useState<string | null>(null)
  const [adicionando, setAdicionando] = useState(false)
  const [escolhidos, setEscolhidos] = useState<Pessoa[]>([])
  const [confirmar, setConfirmar] = useState<'sair' | 'excluir' | null>(null)
  const [verFavoritas, setVerFavoritas] = useState(false)

  const clienteFoto = useQueryClient()
  const editar = useMutation({
    mutationFn: (campos: CamposDaConversa) => editarConversa(d.conversa_id, campos),
    onSuccess: (novo, campos) => {
      atualizar(novo)
      // SESSAO-69: "Remover a foto" some na hora da lista e do cabeçalho também
      if ('foto_caminho' in campos) espalharFotoDoGrupo(clienteFoto, eu, d.conversa_id, novo.foto_caminho ?? null)
      setNome(null)
      setDescricao(null)
    },
    onError: (e: Error) => notificar({ titulo: 'Não deu para salvar', descricao: e.message, tom: 'danificado' }),
  })
  const trocarFoto = useMutation({
    mutationFn: async (arquivo: File) => {
      const caminho = await enviarFotoDoGrupo(d.conversa_id, arquivo)
      return editarConversa(d.conversa_id, { foto_caminho: caminho })
    },
    onSuccess: (novo) => {
      atualizar(novo)
      // SESSAO-69: a foto nova aparece na hora na lista e no cabeçalho
      espalharFotoDoGrupo(clienteFoto, eu, d.conversa_id, novo.foto_caminho ?? null)
      notificar({ titulo: 'Foto trocada', tom: 'perfeito' })
    },
    onError: (e: Error) => notificar({ titulo: 'Não deu para trocar a foto', descricao: e.message, tom: 'danificado' }),
  })
  const adicionar = useMutation({
    mutationFn: () => adicionarPessoas(d.conversa_id, escolhidos.map((p) => p.id)),
    onSuccess: (n) => {
      setEscolhidos([])
      setAdicionando(false)
      notificar({ titulo: n === 1 ? '1 pessoa adicionada' : `${n} pessoas adicionadas`, tom: 'perfeito' })
      reler()
    },
    onError: (e: Error) => notificar({ titulo: 'Não deu para adicionar', descricao: e.message, tom: 'danificado' }),
  })
  const sair = useMutation({
    mutationFn: () => sairDaConversa(d.conversa_id),
    onSuccess: () => {
      setConfirmar(null)
      notificar({ titulo: `Você saiu do ${coisa}`, tom: 'perfeito' })
      aoSair()
    },
    onError: (e: Error) => notificar({ titulo: 'Não deu para sair', descricao: e.message, tom: 'atencao' }),
  })
  // SESSAO-71 (o dono, 03/12): excluir o grupo — só quem criou (o banco confere)
  const excluir = useMutation({
    mutationFn: () => excluirGrupo(d.conversa_id),
    onSuccess: (r) => {
      setConfirmar(null)
      notificar({ titulo: ehAvisos ? 'Canal excluído' : 'Grupo excluído', tom: 'perfeito' })
      // a lista e a conversa aberta trocam na hora (o aviso ao vivo chega igual)
      aplicarExclusao(clienteFoto, eu, d.conversa_id, r.excluida_em, r.excluida_por_nome)
    },
    onError: (e: Error) => notificar({ titulo: 'Não deu para excluir', descricao: e.message, tom: 'danificado' }),
  })
  const favoritas = useQuery({
    queryKey: ['chat-favoritas-conversa', d.conversa_id],
    queryFn: () => favoritasDaConversa(d.conversa_id, null),
    enabled: verFavoritas,
    gcTime: 0,
    refetchOnWindowFocus: false,
  })

  const podeEditar = d.eu.pode_editar
  const regras = d.eu.administra

  return (
    <div className="flex flex-col">
      {/* foto, nome e descrição */}
      <div className="flex flex-col items-center gap-2 px-4 pt-5 pb-4 text-center">
        <div className="relative">
          {foto ? (
            <img src={foto} alt={`Foto do ${coisa}`} width={112} height={112} className="size-28 rounded-full border border-borda object-cover" />
          ) : (
            <span aria-hidden className="inline-flex size-28 items-center justify-center rounded-full border border-borda bg-superficie-sutil text-texto-suave">
              {ehAvisos ? <Megaphone className="size-12" /> : <Hash className="size-12" />}
            </span>
          )}
          {podeEditar && (
            <>
              <button
                type="button"
                onClick={() => arquivoFoto.current?.click()}
                aria-label={d.foto_caminho ? 'Trocar a foto' : 'Pôr uma foto'}
                className="absolute right-0 bottom-0 inline-flex size-11 items-center justify-center rounded-full border border-borda bg-superficie text-texto shadow"
              >
                <Camera aria-hidden className="size-5" />
              </button>
              <input
                ref={arquivoFoto}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  if (f) trocarFoto.mutate(f)
                }}
              />
            </>
          )}
        </div>
        {trocarFoto.isPending && <p className="text-xs text-texto-suave">Enviando a foto…</p>}
        {podeEditar && d.foto_caminho && !trocarFoto.isPending && (
          <Botao variante="fantasma" tamanho="sm" icone={<Trash2 />} onClick={() => editar.mutate({ foto_caminho: null })}>
            Remover a foto
          </Botao>
        )}

        {nome === null ? (
          <p className="flex max-w-full items-center gap-1 text-lg font-semibold break-words text-texto">
            <span className="min-w-0">{d.nome}</span>
            {podeEditar && (
              <button
                type="button"
                onClick={() => setNome(d.nome ?? '')}
                aria-label="Mudar o nome"
                className="toque-seguro inline-flex size-9 shrink-0 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil"
              >
                <Pencil aria-hidden className="size-4" />
              </button>
            )}
          </p>
        ) : (
          <div className="flex w-full items-end gap-2 text-left">
            <div className="min-w-0 flex-1">
              <Campo rotulo="Nome" maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} autoFocus />
            </div>
            <Botao icone={<Check />} aria-label="Salvar o nome" className="w-toque-md px-0" carregando={editar.isPending} disabled={!nome.trim()} onClick={() => editar.mutate({ nome: nome.trim() })} />
            <Botao variante="fantasma" icone={<X />} aria-label="Cancelar" className="w-toque-md px-0" onClick={() => setNome(null)} />
          </div>
        )}
        <p className="text-xs text-texto-suave">
          {ehAvisos ? 'Canal de avisos' : d.visibilidade === 'aberto' ? 'Grupo aberto' : 'Grupo privado'} ·{' '}
          {d.membros === 1 ? '1 pessoa' : `${d.membros} pessoas`}
          {d.eu.criador && ' · você criou'}
        </p>

        {descricao === null ? (
          <div className="flex w-full flex-col items-center gap-1">
            {d.descricao ? (
              <p className="w-full text-left text-sm whitespace-pre-wrap break-words text-texto">{d.descricao}</p>
            ) : (
              podeEditar && <p className="text-sm text-texto-suave">Sem descrição.</p>
            )}
            {podeEditar && (
              <Botao variante="fantasma" tamanho="sm" icone={<Pencil />} onClick={() => setDescricao(d.descricao ?? '')}>
                {d.descricao ? 'Mudar a descrição' : 'Escrever uma descrição'}
              </Botao>
            )}
          </div>
        ) : (
          <div className="flex w-full flex-col gap-2 text-left">
            <label htmlFor="chat-descricao" className="text-sm font-medium text-texto">
              Descrição
            </label>
            <textarea
              id="chat-descricao"
              rows={4}
              maxLength={500}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              className="rounded-dm border border-borda-forte bg-superficie px-3 py-2 text-base text-texto"
            />
            <p className="text-right text-xs text-texto-suave tabular-nums">{descricao.length}/500</p>
            <div className="flex justify-end gap-2">
              <Botao variante="secundaria" onClick={() => setDescricao(null)}>
                Cancelar
              </Botao>
              <Botao carregando={editar.isPending} onClick={() => editar.mutate({ descricao: descricao.trim() || null })}>
                Salvar
              </Botao>
            </div>
          </div>
        )}
      </div>

      {/* as regras */}
      {d.tipo === 'canal' && (
        <Secao titulo="Configurações do grupo">
          <Interruptor
            rotulo="Só administradores enviam mensagens"
            ajuda="Os outros leem e reagem."
            ligado={d.so_admins_enviam}
            desabilitado={!regras}
            ocupado={editar.isPending}
            aoMudar={(v) => editar.mutate({ so_admins_enviam: v })}
          />
          <Interruptor
            rotulo="Só administradores mudam os dados"
            ajuda="Nome, descrição e foto."
            ligado={d.so_admins_editam}
            desabilitado={!regras}
            ocupado={editar.isPending}
            aoMudar={(v) => editar.mutate({ so_admins_editam: v })}
          />
          <Interruptor
            rotulo="Grupo aberto"
            ajuda="Aparece em “Explorar grupos” e qualquer pessoa entra sozinha. Privado: só quem administra adiciona."
            ligado={d.visibilidade === 'aberto'}
            desabilitado={!regras}
            ocupado={editar.isPending}
            aoMudar={(v) => editar.mutate({ visibilidade: v ? 'aberto' : 'privado' })}
          />
          <EscolhaChamadas
            valor={d.chamadas ?? 'todos'}
            desabilitado={!regras}
            salvando={editar.isPending}
            aoMudar={(v) => editar.mutate({ chamadas: v })}
          />
          {!regras && <p className="text-xs text-texto-suave">Só quem administra o grupo muda as regras.</p>}
        </Secao>
      )}
      {ehAvisos && (
        <Secao titulo="Configurações do canal">
          <p className="text-sm text-texto">
            <span className="font-medium">Quem recebe: </span>
            {d.publico_setores && d.publico_setores.length > 0 ? d.publico_setores.map((s) => s.nome).join(', ') : 'a empresa toda'}
          </p>
          <Interruptor
            rotulo="Canal obrigatório"
            ajuda="Ninguém sai, e silenciar vale por no máximo 8 horas."
            ligado={d.obrigatorio}
            desabilitado={!d.eu.admin_plataforma || d.padrao}
            ocupado={editar.isPending}
            aoMudar={(v) => editar.mutate({ obrigatorio: v })}
          />
          {d.padrao && <p className="text-xs text-texto-suave">Os Avisos gerais são sempre da empresa toda e obrigatórios.</p>}
          <p className="text-xs text-texto-suave">Publicam aqui: quem administra e quem foi liberado (no menu de cada pessoa). Os outros leem e reagem.</p>
        </Secao>
      )}

      {/* as pessoas */}
      <Secao titulo={ehAvisos ? 'Quem recebe' : 'Pessoas'}>
        {d.eu.administra && (
          adicionando ? (
            <div className="flex flex-col gap-3 rounded-dm-lg border border-borda p-3">
              <SeletorPessoas
                eu={eu}
                multiplo
                selecionados={escolhidos.map((p) => p.id)}
                aoAlternar={(p) =>
                  setEscolhidos((atual) => (atual.some((x) => x.id === p.id) ? atual.filter((x) => x.id !== p.id) : [...atual, p]))
                }
              />
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Botao variante="secundaria" onClick={() => setAdicionando(false)}>
                  Cancelar
                </Botao>
                <Botao icone={<UserPlus />} carregando={adicionar.isPending} disabled={escolhidos.length === 0} onClick={() => adicionar.mutate()}>
                  Adicionar{escolhidos.length > 0 ? ` (${escolhidos.length})` : ''}
                </Botao>
              </div>
            </div>
          ) : (
            <Botao variante="secundaria" icone={<UserPlus />} className="self-start" onClick={() => setAdicionando(true)}>
              Adicionar pessoas
            </Botao>
          )
        )}
        <ListaDeMembros eu={eu} dados={d} aoAbrirConversa={aoAbrirConversa} aoMudar={reler} />
      </Secao>

      {/* mídia, links e documentos — a tela da frente de arquivos, ligada na junção */}
      <Secao titulo="Mídia da conversa">
        <EncaixeMidiaDaConversa conversaId={d.conversa_id} titulo={d.nome ?? ''} aoIrPara={aoIrPara} />
      </Secao>

      <Secao titulo="Mensagens favoritas desta conversa">
        <button
          type="button"
          aria-expanded={verFavoritas}
          onClick={() => setVerFavoritas((v) => !v)}
          className="flex min-h-toque-md items-center gap-2 text-left text-sm font-medium text-texto"
        >
          <Star aria-hidden className="size-4" />
          <span className="flex-1">{verFavoritas ? 'Esconder' : 'Ver as favoritas'}</span>
          <ChevronDown aria-hidden className={cn('size-4 transition-transform', verFavoritas && 'rotate-180')} />
        </button>
        {verFavoritas && (
          <ul className="flex flex-col gap-1">
            {favoritas.isPending && <li className="text-sm text-texto-suave">{textoCarregando(favoritas)}</li>}
            {favoritas.isError && <li className="text-sm text-danificado-texto">{favoritas.error.message}</li>}
            {favoritas.data?.length === 0 && <li className="text-sm text-texto-suave">Nenhuma favorita nesta conversa.</li>}
            {favoritas.data?.map((f) => (
              <li key={f.mensagem_id}>
                <button
                  type="button"
                  onClick={() => aoIrPara(f.mensagem_id)}
                  className="flex min-h-toque-md w-full flex-col items-start rounded-dm border border-borda px-3 py-2 text-left hover:bg-superficie-sutil"
                >
                  <span className="text-xs font-semibold text-texto-suave">{f.autor_nome}</span>
                  <span className="line-clamp-2 text-sm break-words text-texto">
                    {previaDoTipo({ tipo: f.tipo, texto: f.texto, previaDados: f.previa_dados, apagada: f.apagada })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Secao>

      <Secao titulo="Esta conversa">
        <Botao variante="secundaria" icone={<BellOff />} className="self-start" onClick={aoSilenciar}>
          Silenciar
        </Botao>
        {d.eu.pode_sair ? (
          <Botao variante="secundaria" icone={<LogOut />} className="self-start text-danificado-texto" onClick={() => setConfirmar('sair')}>
            Sair do {coisa}
          </Botao>
        ) : (
          ehAvisos && <p className="text-xs text-texto-suave">Este canal é obrigatório: não dá para sair (silenciar vale por até 8 horas).</p>
        )}
      </Secao>

      {/* SESSAO-71 (o dono, 03/12): a área de perigo — só quem criou; nunca o canal obrigatório */}
      {d.eu.pode_excluir && (
        <section aria-labelledby="chat-zona-perigo" className="flex flex-col gap-2 border-t-4 border-t-danificado-borda px-4 py-3">
          <h3 id="chat-zona-perigo" className="text-xs font-semibold tracking-wide text-danificado-texto uppercase">
            Área de perigo
          </h3>
          <p className="text-xs text-texto-suave">
            Só quem criou vê esta opção. Excluir tira todo mundo e ninguém mais vê o que foi conversado.
          </p>
          <Botao variante="perigo" icone={<Trash2 />} className="self-start" onClick={() => setConfirmar('excluir')}>
            Excluir {coisa}
          </Botao>
        </section>
      )}

      <Modal
        aberto={confirmar === 'excluir'}
        aoFechar={(v) => !v && setConfirmar(null)}
        titulo={`Excluir o ${coisa} “${d.nome ?? ''}”?`}
        rodape={
          <>
            <Botao variante="secundaria" onClick={() => setConfirmar(null)}>
              Cancelar
            </Botao>
            <Botao variante="perigo" icone={<Trash2 />} carregando={excluir.isPending} onClick={() => excluir.mutate()}>
              Excluir {coisa}
            </Botao>
          </>
        }
      >
        {/* revisão r1: o texto no corpo (sem a faixa vazia) */}
        <p className="text-sm text-texto">
          Todos saem do {coisa}, ninguém mais poderá mandar mensagens nem ver o que foi conversado. Cada pessoa vê o{' '}
          {coisa} como excluído até apagá-lo da própria lista.
        </p>
      </Modal>
      <Modal
        aberto={confirmar === 'sair'}
        aoFechar={(v) => !v && setConfirmar(null)}
        titulo={`Sair do ${coisa}?`}
        descricao={
          d.visibilidade === 'aberto' || ehAvisos
            ? `Você deixa de receber as mensagens. Dá para voltar pelo “Explorar”.`
            : d.eu.criador
              ? 'Você deixa de receber as mensagens. Você continua sendo quem criou: se alguém que administra adicionar você de novo, volta como administrador.'
              : 'Você deixa de receber as mensagens. Para voltar, alguém que administra precisa adicionar você.'
        }
        rodape={
          <>
            <Botao variante="secundaria" onClick={() => setConfirmar(null)}>
              Cancelar
            </Botao>
            <Botao
              variante="perigo"
              carregando={sair.isPending}
              onClick={() => sair.mutate()}
            >
              Sair
            </Botao>
          </>
        }
      />
    </div>
  )
}

const OPCOES_CHAMADAS: { valor: ChamadasDoGrupo; titulo: string; ajuda: string }[] = [
  { valor: 'todos', titulo: 'Todos podem iniciar', ajuda: 'Qualquer pessoa do grupo liga.' },
  { valor: 'admins', titulo: 'Só administradores iniciam', ajuda: 'Os outros entram na chamada que já começou.' },
  { valor: 'desligadas', titulo: 'Desligadas', ajuda: 'Ninguém liga neste grupo; os botões somem.' },
]

/** SESSAO-68 (o dono, 02/12): quem inicia chamada neste grupo. SESSAO-69: cartões da casa, sem a bolinha nativa. */
function EscolhaChamadas({
  valor,
  desabilitado,
  salvando,
  aoMudar,
}: {
  valor: ChamadasDoGrupo
  desabilitado: boolean
  salvando?: boolean
  aoMudar: (v: ChamadasDoGrupo) => void
}) {
  // SESSAO-68 (portão, teclado): enquanto salva, a escolha fica ocupada mas NÃO
  // desabilitada — desabilitar tirava o foco do teclado (e o Esc deixava de fechar o painel)
  return (
    <EscolhaUnica
      rotulo="Chamadas"
      valor={valor}
      opcoes={OPCOES_CHAMADAS}
      desabilitado={desabilitado}
      ocupado={salvando}
      aoMudar={aoMudar}
    />
  )
}
