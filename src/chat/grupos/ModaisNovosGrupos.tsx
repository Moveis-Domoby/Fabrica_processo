import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Camera, Hash, Megaphone, X } from 'lucide-react'
import { Botao, Campo, Modal, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { SeletorPessoas } from '../componentes/SeletorPessoas'
import { chaveConversa } from '../consultas'
import type { ConversaResumo, Pessoa } from '../tipos'
import { criarCanalAvisos, criarGrupo, editarConversa, setoresAtivos } from './api'
import { conferirArquivoDeFoto, enviarFotoDoGrupo } from './fotoGrupo'
import type { Visibilidade } from './tipos'

/** O resumo local da conversa recém-criada (a lista chega pelo sinal "entrou"). */
function resumoNovo(parcial: Partial<ConversaResumo> & Pick<ConversaResumo, 'conversa_id' | 'tipo'>): ConversaResumo {
  return {
    titulo: null,
    foto_caminho: null,
    outro_id: null,
    outro_ativo: null,
    papel: 'administrador',
    pode_escrever: true,
    administra: true,
    membros: 1,
    atividade_em: new Date().toISOString(),
    ultima_id: null,
    ultima_previa: null,
    ultima_autor_id: null,
    ultima_autor_nome: null,
    ultima_lida_id: 0,
    nao_lidas: 0,
    total_nao_lidas: null,
    ...parcial,
  }
}

/**
 * A foto escolhida antes de criar (revisão r1: a mesma no novo grupo e no
 * novo canal de avisos): o círculo mostra a prévia; a URL local é revogada ao
 * trocar ou fechar (sem vazar memória).
 */
function EscolherFoto({
  rotulo,
  foto,
  aoEscolher,
  aoErro,
}: {
  rotulo: string
  foto: File | null
  aoEscolher: (f: File | null) => void
  aoErro: (msg: string) => void
}) {
  const previa = useMemo(() => (foto ? URL.createObjectURL(foto) : null), [foto])
  useEffect(
    () => () => {
      if (previa) URL.revokeObjectURL(previa)
    },
    [previa],
  )
  return (
    <div className="flex shrink-0 flex-col items-center gap-1">
      <label className="relative inline-flex size-16 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-borda bg-superficie-sutil text-texto-suave">
        {previa ? (
          <img src={previa} alt="" width={64} height={64} className="size-16 object-cover" />
        ) : (
          <Camera aria-hidden className="size-6" />
        )}
        <span className="sr-only">{rotulo}</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null
            e.target.value = ''
            if (!f) return
            const problema = conferirArquivoDeFoto(f)
            if (problema) return aoErro(problema)
            aoEscolher(f)
          }}
        />
      </label>
      {foto && (
        <button type="button" className="min-h-toque-md text-xs text-texto-suave underline" onClick={() => aoEscolher(null)}>
          Remover a foto
        </button>
      )}
    </div>
  )
}

/** Envia a foto da conversa recém-criada; se falhar, a conversa fica e o aviso diz onde tentar de novo. */
async function fotoDaNova(
  id: number,
  foto: File | null,
  notificar: ReturnType<typeof useNotificacao>,
  onde: string,
): Promise<string | null> {
  if (!foto) return null
  try {
    const caminho = await enviarFotoDoGrupo(id, foto)
    await editarConversa(id, { foto_caminho: caminho })
    return caminho
  } catch (e) {
    notificar({
      titulo: 'Foi criado, mas a foto não foi',
      descricao: `${e instanceof Error ? e.message : ''} Tente de novo em “${onde}”.`,
      tom: 'atencao',
    })
    return null
  }
}

function Chips({ pessoas, aoTirar }: { pessoas: Pessoa[]; aoTirar: (p: Pessoa) => void }) {
  if (pessoas.length === 0) return null
  return (
    <ul aria-label="Quem vai entrar" className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
      {pessoas.map((p) => (
        <li key={p.id}>
          <button
            type="button"
            onClick={() => aoTirar(p)}
            aria-label={`Tirar ${p.nome}`}
            className="inline-flex min-h-toque-md max-w-[14rem] items-center gap-1 rounded-full border border-borda-forte bg-superficie-sutil px-3 text-sm text-texto hover:bg-superficie"
          >
            <span className="truncate">{p.nome}</span>
            <X aria-hidden className="size-4 shrink-0" />
          </button>
        </li>
      ))}
    </ul>
  )
}

function Escolha<T extends string>({
  rotulo,
  valor,
  opcoes,
  aoMudar,
}: {
  rotulo: string
  valor: T
  opcoes: { valor: T; titulo: string; ajuda: string }[]
  aoMudar: (v: T) => void
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1 text-sm font-medium text-texto">{rotulo}</legend>
      {opcoes.map((o) => (
        <label
          key={o.valor}
          className={cn(
            'flex min-h-toque-md cursor-pointer items-start gap-3 rounded-dm border px-3 py-2',
            valor === o.valor ? 'border-acao-ativa bg-superficie-sutil' : 'border-borda',
          )}
        >
          <input
            type="radio"
            name={rotulo}
            checked={valor === o.valor}
            onChange={() => aoMudar(o.valor)}
            className="mt-0.5 size-5 shrink-0 accent-[var(--dm-acao)]"
          />
          <span className="flex flex-col">
            <span className="text-sm font-medium text-texto">{o.titulo}</span>
            <span className="text-xs text-texto-suave">{o.ajuda}</span>
          </span>
        </label>
      ))}
    </fieldset>
  )
}

/**
 * Novo grupo (SESSAO-65) em 2 passos, como no WhatsApp: 1) escolher as
 * pessoas (busca no servidor); 2) nome, foto, descrição, aberto/privado e "só
 * admins enviam". Quem cria administra. Quem pode criar sai da configuração
 * (P2) — o banco confere.
 */
export function ModalNovoGrupo({
  eu,
  aberto,
  aoFechar,
  aoCriar,
}: {
  eu: string
  aberto: boolean
  aoFechar: () => void
  aoCriar: (conversaId: number) => void
}) {
  const clienteQuery = useQueryClient()
  const notificar = useNotificacao()
  const [passo, setPasso] = useState<1 | 2>(1)
  const [escolhidos, setEscolhidos] = useState<Pessoa[]>([])
  const [nome, setNome] = useState('')
  const [descricao, setDescricao] = useState('')
  const [visibilidade, setVisibilidade] = useState<Visibilidade>('privado')
  const [soAdmins, setSoAdmins] = useState(false)
  const [foto, setFoto] = useState<File | null>(null)
  const [erro, setErro] = useState('')

  function fechar() {
    setPasso(1)
    setEscolhidos([])
    setNome('')
    setDescricao('')
    setVisibilidade('privado')
    setSoAdmins(false)
    setFoto(null)
    setErro('')
    aoFechar()
  }

  const criar = useMutation({
    mutationFn: async () => {
      const id = await criarGrupo({
        nome: nome.trim(),
        membros: escolhidos.map((p) => p.id),
        descricao,
        visibilidade,
        soAdminsEnviam: soAdmins,
        soAdminsEditam: true,
      })
      const fotoCaminho = await fotoDaNova(id, foto, notificar, 'Dados do grupo')
      return { id, fotoCaminho }
    },
    onSuccess: ({ id, fotoCaminho }) => {
      clienteQuery.setQueryData(
        chaveConversa(eu, id),
        resumoNovo({
          conversa_id: id,
          tipo: 'canal',
          titulo: nome.trim(),
          foto_caminho: fotoCaminho,
          membros: escolhidos.length + 1,
          so_admins_enviam: soAdmins,
        }),
      )
      fechar()
      aoCriar(id)
    },
    onError: (e: Error) => setErro(e.message),
  })

  function alternar(p: Pessoa) {
    setEscolhidos((atual) => (atual.some((x) => x.id === p.id) ? atual.filter((x) => x.id !== p.id) : [...atual, p]))
  }

  return (
    <Modal
      aberto={aberto}
      aoFechar={(v) => !v && fechar()}
      titulo={passo === 1 ? 'Novo grupo · quem entra' : 'Novo grupo · os dados'}
      descricao={
        passo === 1
          ? 'Escolha as pessoas (dá para adicionar mais depois).'
          : 'Você administra: muda os dados, põe e tira pessoas.'
      }
      rodape={
        passo === 1 ? (
          <>
            <Botao variante="secundaria" onClick={fechar}>
              Cancelar
            </Botao>
            <Botao icone={<ArrowRight />} onClick={() => setPasso(2)}>
              {escolhidos.length === 0 ? 'Seguir sem ninguém' : `Seguir (${escolhidos.length})`}
            </Botao>
          </>
        ) : (
          <>
            <Botao variante="secundaria" icone={<ArrowLeft />} onClick={() => setPasso(1)}>
              Voltar
            </Botao>
            <Botao
              icone={<Hash />}
              carregando={criar.isPending}
              onClick={() => {
                setErro('')
                if (!nome.trim()) return setErro('Dê um nome ao grupo.')
                criar.mutate()
              }}
            >
              Criar grupo
            </Botao>
          </>
        )
      }
    >
      {passo === 1 ? (
        <div className="flex flex-col gap-3">
          <Chips pessoas={escolhidos} aoTirar={alternar} />
          <SeletorPessoas eu={eu} multiplo selecionados={escolhidos.map((p) => p.id)} aoAlternar={alternar} />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <EscolherFoto rotulo="Escolher a foto do grupo" foto={foto} aoEscolher={setFoto} aoErro={setErro} />
            <div className="min-w-0 flex-1">
              <Campo
                rotulo="Nome do grupo"
                maxLength={60}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                erro={erro || undefined}
                autoFocus
              />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="novo-grupo-descricao" className="text-sm font-medium text-texto">
              Descrição (opcional)
            </label>
            <textarea
              id="novo-grupo-descricao"
              rows={3}
              maxLength={500}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              className="rounded-dm border border-borda-forte bg-superficie px-3 py-2 text-base text-texto"
            />
          </div>
          <Escolha
            rotulo="Quem vê o grupo"
            valor={visibilidade}
            aoMudar={setVisibilidade}
            opcoes={[
              { valor: 'privado', titulo: 'Privado', ajuda: 'Só quem administra adiciona pessoas.' },
              { valor: 'aberto', titulo: 'Aberto', ajuda: 'Aparece em “Explorar grupos” e qualquer pessoa entra sozinha.' },
            ]}
          />
          <label className="flex min-h-toque-md items-start gap-3">
            <input
              type="checkbox"
              checked={soAdmins}
              onChange={(e) => setSoAdmins(e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-[var(--dm-acao)]"
            />
            <span className="flex flex-col">
              <span className="text-sm font-medium text-texto">Só administradores enviam mensagens</span>
              <span className="text-xs text-texto-suave">Os outros leem e reagem.</span>
            </span>
          </label>
        </div>
      )}
    </Modal>
  )
}

/**
 * Novo canal de avisos (SESSAO-65 · P11 — só o administrador): nome,
 * descrição, quem recebe (a empresa toda ou setores escolhidos), obrigatório
 * ou opcional, e quem mais publica.
 */
export function ModalNovoCanalAvisos({
  eu,
  aberto,
  aoFechar,
  aoCriar,
}: {
  eu: string
  aberto: boolean
  aoFechar: () => void
  aoCriar: (conversaId: number) => void
}) {
  const clienteQuery = useQueryClient()
  const [nome, setNome] = useState('')
  const [descricao, setDescricao] = useState('')
  const [publico, setPublico] = useState<'empresa' | 'setores'>('empresa')
  const [setores, setSetores] = useState<number[]>([])
  const [obrigatorio, setObrigatorio] = useState(true)
  const [escritores, setEscritores] = useState<Pessoa[]>([])
  const [foto, setFoto] = useState<File | null>(null)
  const [erro, setErro] = useState('')
  const notificar = useNotificacao()

  const listaSetores = useQuery({
    queryKey: ['chat-setores'],
    queryFn: setoresAtivos,
    enabled: aberto && publico === 'setores',
    staleTime: 5 * 60_000,
  })

  function fechar() {
    setNome('')
    setDescricao('')
    setPublico('empresa')
    setSetores([])
    setObrigatorio(true)
    setEscritores([])
    setFoto(null)
    setErro('')
    aoFechar()
  }

  const criar = useMutation({
    mutationFn: async () => {
      const id = await criarCanalAvisos({
        nome: nome.trim(),
        descricao,
        setores: publico === 'empresa' ? null : setores,
        obrigatorio,
        escritores: escritores.map((p) => p.id),
      })
      const fotoCaminho = await fotoDaNova(id, foto, notificar, 'Dados do canal')
      return { id, fotoCaminho }
    },
    onSuccess: ({ id, fotoCaminho }) => {
      clienteQuery.setQueryData(
        chaveConversa(eu, id),
        resumoNovo({ conversa_id: id, tipo: 'avisos', titulo: nome.trim(), foto_caminho: fotoCaminho, obrigatorio }),
      )
      fechar()
      aoCriar(id)
    },
    onError: (e: Error) => setErro(e.message),
  })

  return (
    <Modal
      aberto={aberto}
      aoFechar={(v) => !v && fechar()}
      titulo="Novo canal de avisos"
      descricao="Para comunicar: quem publica escreve; os outros leem e reagem."
      rodape={
        <>
          <Botao variante="secundaria" onClick={fechar}>
            Cancelar
          </Botao>
          <Botao
            icone={<Megaphone />}
            carregando={criar.isPending}
            onClick={() => {
              setErro('')
              if (!nome.trim()) return setErro('Dê um nome ao canal.')
              if (publico === 'setores' && setores.length === 0) return setErro('Escolha pelo menos um setor.')
              criar.mutate()
            }}
          >
            Criar canal
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <EscolherFoto rotulo="Escolher a foto do canal" foto={foto} aoEscolher={setFoto} aoErro={setErro} />
          <div className="min-w-0 flex-1">
            <Campo rotulo="Nome do canal" maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} erro={erro || undefined} autoFocus />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="novo-canal-descricao" className="text-sm font-medium text-texto">
            Descrição (opcional)
          </label>
          <textarea
            id="novo-canal-descricao"
            rows={2}
            maxLength={500}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            className="rounded-dm border border-borda-forte bg-superficie px-3 py-2 text-base text-texto"
          />
        </div>
        <Escolha
          rotulo="Quem recebe"
          valor={publico}
          aoMudar={setPublico}
          opcoes={[
            { valor: 'empresa', titulo: 'A empresa toda', ajuda: 'Toda pessoa ativa — quem chegar depois entra sozinha.' },
            { valor: 'setores', titulo: 'Setores escolhidos', ajuda: 'Quem é do setor entra; quem muda de setor entra ou sai sozinho.' },
          ]}
        />
        {publico === 'setores' && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Setores">
            {listaSetores.isPending && <p className="text-sm text-texto-suave">Carregando os setores…</p>}
            {listaSetores.isError && <p className="text-sm text-danificado-texto">{listaSetores.error.message}</p>}
            {listaSetores.data?.map((s) => {
              const marcado = setores.includes(s.id)
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={marcado}
                  onClick={() => setSetores((l) => (marcado ? l.filter((x) => x !== s.id) : [...l, s.id]))}
                  className={cn(
                    'inline-flex min-h-toque-md items-center rounded-full border px-3 text-sm',
                    marcado ? 'border-acao-ativa bg-acao text-acao-texto' : 'border-borda-forte text-texto',
                  )}
                >
                  {s.nome}
                </button>
              )
            })}
          </div>
        )}
        <Escolha
          rotulo="Pode sair do canal?"
          valor={obrigatorio ? 'sim' : 'nao'}
          aoMudar={(v) => setObrigatorio(v === 'sim')}
          opcoes={[
            { valor: 'sim', titulo: 'Obrigatório', ajuda: 'Ninguém sai; silenciar vale por no máximo 8 horas.' },
            { valor: 'nao', titulo: 'Opcional', ajuda: 'Dá para sair; o canal aparece em “Explorar canais”.' },
          ]}
        />
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-texto">Quem mais publica (além de você)</p>
          <Chips pessoas={escritores} aoTirar={(p) => setEscritores((l) => l.filter((x) => x.id !== p.id))} />
          <SeletorPessoas
            eu={eu}
            multiplo
            selecionados={escritores.map((p) => p.id)}
            aoAlternar={(p) =>
              setEscritores((l) => (l.some((x) => x.id === p.id) ? l.filter((x) => x.id !== p.id) : [...l, p]))
            }
          />
        </div>
      </div>
    </Modal>
  )
}
