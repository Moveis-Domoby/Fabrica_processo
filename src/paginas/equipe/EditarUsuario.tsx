import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, Cake, Check, Eye, IdCard, ImageUp, KeyRound, ListChecks, RotateCcw, Trash2 } from 'lucide-react'
import { Abas, AvatarPessoa, Botao, Campo, Modal, Selecao, useNotificacao } from '@/componentes/ui'
import { ligarVendedorTiny, listarVendedoresTiny } from '@/admin/vendedorTiny'
import { editarUsuario, pinDefinir } from '@/autenticacao/api'
import { definirNascimento, enviarFotoPerfil, lerNascimento } from '@/perfil/api'
import { reduzirImagem } from '@/lib/imagem'
import type { Setor } from '@/kanban/tipos'
import type { PessoaDaEquipe, TelaEquipe } from '@/permissoes/api'
import { usePermissao } from '@/permissoes/usePermissao'
import { CamposDeAcesso } from './CamposDeAcesso'
import { PermissoesDaPessoa } from './PermissoesDaPessoa'
import { SetoresDoTime } from './SetoresDoTime'

type Aba = 'cadastro' | 'permissoes' | 'como-ve'

/**
 * A CANETA da Equipe (pedido do dono, 19/10): tudo de uma pessoa num lugar só.
 * ↩️ SESSAO-74: o cargo no lugar do papel, as permissões dela (com os ajustes) e o
 * "ver como esta pessoa vê". Cada bloco aparece pela permissão de quem abre; quem
 * está no mesmo nível ou acima não se edita (o servidor confere de novo).
 */
export function EditarUsuario({
  pessoa,
  tela,
  setores,
  meuId,
  aoFechar,
  aoArquivar,
  aoExcluir,
  aoReativar,
}: {
  pessoa: PessoaDaEquipe
  tela: TelaEquipe
  setores: Setor[]
  meuId: string | undefined
  aoFechar: () => void
  aoArquivar: (p: PessoaDaEquipe) => void
  aoExcluir: (p: PessoaDaEquipe) => void
  aoReativar: (p: PessoaDaEquipe) => void
}) {
  const notificar = useNotificacao()
  const cliente = useQueryClient()
  const { pode } = usePermissao()
  const arquivado = pessoa.arquivado_em !== null
  const ehEu = pessoa.id === meuId
  const mexe = pessoa.pode_mexer && !arquivado
  const podeEditar = mexe && pode('configuracoes.equipe.editar')
  const podeAjustar = mexe && pode('configuracoes.permissoes.ajustar')
  const podeNascimento = mexe && pode('configuracoes.equipe.nascimento')

  const [aba, setAba] = useState<Aba>('cadastro')
  const [nome, setNome] = useState(pessoa.nome)
  const [usuario, setUsuario] = useState(pessoa.usuario)
  const [email, setEmail] = useState(pessoa.email)
  const [telefone, setTelefone] = useState(pessoa.telefone ?? '')
  const [cargoId, setCargoId] = useState(pessoa.cargo_id)
  const [areas, setAreas] = useState<string[]>(pessoa.areas)
  const [vinculos, setVinculos] = useState<Map<number, boolean>>(
    () => new Map(pessoa.setores.map((v) => [v.setor_id, v.gestor])),
  )
  const [pin, setPin] = useState('')
  const [nascimentoEditado, setNascimentoEditado] = useState<string | null>(null)
  // SESSAO-82: o vendedor do Tiny desta pessoa (o Painel do vendedor)
  const [vendedorEditado, setVendedorEditado] = useState<string | null>(null)
  const [erro, setErro] = useState('')
  const entradaFoto = useRef<HTMLInputElement>(null)

  const nascimento = useQuery({
    queryKey: ['equipe', 'nascimento', pessoa.id],
    queryFn: () => lerNascimento(pessoa.id),
    enabled: podeNascimento,
    gcTime: 0,
  })

  // SESSAO-82: uma leitura traz a lista e quem está ligado a cada código
  const vendedores = useQuery({
    queryKey: ['equipe', 'vendedores-tiny'],
    queryFn: listarVendedoresTiny,
    enabled: podeEditar,
    gcTime: 0,
  })
  const vendedorAtual = vendedores.data?.find((v) => v.pessoa_id === pessoa.id)?.codigo ?? ''

  const reler = () => cliente.invalidateQueries({ queryKey: ['equipe'] })
  const falhou = (titulo: string) => (e: unknown) =>
    notificar({ titulo, descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' })

  const salvar = useMutation({
    mutationFn: async () => {
      await editarUsuario({
        usuario_id: pessoa.id,
        nome: nome.trim(),
        usuario: usuario.trim().toLowerCase(),
        email: email.trim().toLowerCase(),
        telefone: telefone.trim() || undefined,
        cargo_id: cargoId,
        areas: areas.join() === pessoa.areas.join() ? undefined : areas,
        setores: [...vinculos.entries()].map(([setor_id, gestor]) => ({ setor_id, gestor })),
      })
      if (nascimentoEditado !== null) await definirNascimento(pessoa.id, nascimentoEditado || null)
      if (vendedorEditado !== null && vendedorEditado !== vendedorAtual) await ligarVendedorTiny(pessoa.id, vendedorEditado || null)
    },
    onSuccess: async () => {
      notificar({ titulo: `Cadastro de ${nome.trim()} salvo`, tom: 'perfeito' })
      await reler()
      aoFechar()
    },
    onError: (e) => setErro(e instanceof Error ? e.message : 'Não deu certo. Tente de novo.'),
  })

  function aoSalvar() {
    setErro('')
    if (!nome.trim()) return setErro('Informe o nome.')
    if (!/^[a-z0-9._-]{3,32}$/.test(usuario.trim().toLowerCase()))
      return setErro('Nome de usuário: 3 a 32 caracteres, só letras, números, ponto, hífen ou underline.')
    if (!email.includes('@')) return setErro('Informe um e-mail válido.')
    salvar.mutate()
  }

  const gravarPin = useMutation({
    mutationFn: () => pinDefinir(pessoa.id, pin),
    onSuccess: () => {
      notificar({ titulo: `PIN de ${pessoa.nome} definido`, tom: 'perfeito' })
      setPin('')
    },
    onError: falhou('Não deu para gravar o PIN'),
  })

  const gravarFoto = useMutation({
    mutationFn: async (arquivo: File) => {
      const reduzida = await reduzirImagem(arquivo, 512)
      const final = new File([reduzida.dados], `foto.${reduzida.extensao}`, {
        type: reduzida.dados.type || arquivo.type,
      })
      await enviarFotoPerfil(pessoa.id, final, pessoa.foto_caminho)
    },
    onSuccess: async () => {
      notificar({ titulo: `Foto de ${pessoa.nome} gravada`, tom: 'perfeito' })
      await reler()
    },
    onError: falhou('Não deu para gravar a foto'),
  })

  const abas = [
    { valor: 'cadastro' as const, rotulo: 'Cadastro', icone: <IdCard aria-hidden /> },
    ...(podeAjustar
      ? [
          { valor: 'permissoes' as const, rotulo: 'Permissões', icone: <ListChecks aria-hidden /> },
          { valor: 'como-ve' as const, rotulo: 'Ver como esta pessoa vê', icone: <Eye aria-hidden /> },
        ]
      : []),
  ]

  return (
    <Modal
      aberto
      aoFechar={(v) => !v && aoFechar()}
      titulo={pessoa.nome}
      descricao={`${pessoa.cargo ?? 'Sem cargo'} · matrícula ${pessoa.matricula}${arquivado ? ' · arquivado(a)' : ''}`}
      tamanho="galpao"
      rodape={
        podeEditar && aba === 'cadastro' ? (
          <>
            <Botao variante="secundaria" onClick={aoFechar}>
              Cancelar
            </Botao>
            <Botao icone={<Check />} carregando={salvar.isPending} onClick={aoSalvar}>
              Salvar cadastro
            </Botao>
          </>
        ) : (
          <Botao variante="secundaria" onClick={aoFechar}>
            Fechar
          </Botao>
        )
      }
    >
      <div className="flex flex-col gap-5">
        {abas.length > 1 && <Abas idBase={`pessoa-${pessoa.id}`} rotulo="O que ver desta pessoa" abas={abas} valor={aba} aoMudar={(v) => setAba(v as Aba)} />}

        {aba !== 'cadastro' && <PermissoesDaPessoa pessoa={pessoa} cargos={tela.cargos} soVer={aba === 'como-ve'} />}

        {aba === 'cadastro' && (
          <>
            <div className="flex items-center gap-3">
              <AvatarPessoa nome={pessoa.nome} foto={pessoa.foto_caminho} tamanho="lg" />
              {podeEditar && (
                <>
                  <input
                    ref={entradaFoto}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const arquivo = e.target.files?.[0]
                      e.target.value = ''
                      if (arquivo) gravarFoto.mutate(arquivo)
                    }}
                  />
                  <Botao variante="secundaria" tamanho="sm" icone={<ImageUp />} carregando={gravarFoto.isPending} onClick={() => entradaFoto.current?.click()}>
                    Trocar foto
                  </Botao>
                </>
              )}
            </div>

            {!pessoa.pode_mexer && (
              <p className="rounded-dm border border-borda p-3 text-sm text-texto-suave">
                {ehEu
                  ? 'Este é o seu cadastro. Nome, login, e-mail e foto você muda em Meu perfil; o cargo, quem está acima de você.'
                  : 'Esta pessoa está no seu nível ou acima, então o cadastro dela não se edita por aqui.'}
              </p>
            )}

            {podeEditar && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Campo rotulo="Nome completo" value={nome} onChange={(e) => setNome(e.target.value)} />
                  <Campo rotulo="Nome de usuário" autoCapitalize="none" ajuda="É com ele que a pessoa entra (ou com o e-mail)." value={usuario} onChange={(e) => setUsuario(e.target.value)} />
                  <Campo rotulo="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                  <Campo rotulo="Telefone (opcional)" inputMode="tel" value={telefone} onChange={(e) => setTelefone(e.target.value)} />
                  {podeNascimento && (
                    <Campo
                      rotulo="Aniversário"
                      type="date"
                      prefixo={<Cake />}
                      min="1900-01-01"
                      max={new Date().toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' })}
                      value={nascimentoEditado ?? nascimento.data ?? ''}
                      disabled={nascimento.isPending}
                      ajuda="O chat publica os parabéns no dia. Em branco = sem data."
                      onChange={(e) => setNascimentoEditado(e.target.value)}
                    />
                  )}
                  <Selecao
                    rotulo="Vendedor no Tiny"
                    placeholder={vendedores.isPending ? 'Carregando…' : 'Nenhum'}
                    desabilitado={vendedores.isPending || vendedores.isError}
                    ajuda="No Painel do vendedor, os clientes dos pedidos deste vendedor aparecem inteiros para esta pessoa."
                    opcoes={[
                      { valor: 'nenhum', rotulo: 'Nenhum' },
                      ...(vendedores.data ?? []).map((v) => ({
                        valor: v.codigo,
                        rotulo: v.pessoa && v.pessoa_id !== pessoa.id ? `${v.nome} (ligado a ${v.pessoa})` : v.nome,
                        desabilitada: v.pessoa_id !== null && v.pessoa_id !== pessoa.id,
                      })),
                    ]}
                    valor={(vendedorEditado ?? vendedorAtual) || 'nenhum'}
                    aoMudar={(v) => setVendedorEditado(v === 'nenhum' ? '' : v)}
                  />
                </div>
                <CamposDeAcesso
                  tela={tela}
                  setores={setores}
                  cargoAtual={pessoa.cargo_id !== null ? { id: pessoa.cargo_id, nome: pessoa.cargo ?? '' } : null}
                  cargoId={cargoId}
                  aoMudarCargo={(id) => {
                    setCargoId(id)
                    const area = tela.cargos.find((c) => c.id === id)?.area
                    if (id !== pessoa.cargo_id && area) setAreas([area])
                    else setAreas(pessoa.areas)
                  }}
                  areas={areas}
                  aoMudarAreas={setAreas}
                  vinculos={vinculos}
                  aoMudarVinculos={setVinculos}
                />
                {erro && (
                  <p className="text-sm text-danificado-forte" role="alert">
                    {erro}
                  </p>
                )}
              </>
            )}

            {/* SESSAO-76c (B-047): quem só põe e tira gente dos setores (o Gestor) vê os setores que gere */}
            {mexe && !podeEditar && <SetoresDoTime pessoa={pessoa} setores={setores} />}

            {(mexe || (ehEu && pode('configuracoes.equipe.editar'))) && pode('configuracoes.equipe.pin') && (
              <form
                className="flex flex-wrap items-end gap-2 rounded-dm border border-borda p-3"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (/^[0-9]{2,4}$/.test(pin)) gravarPin.mutate()
                }}
              >
                <div className="w-40">
                  <Campo
                    rotulo="PIN novo"
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="2 a 4 dígitos"
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  />
                </div>
                <Botao type="submit" variante="secundaria" icone={<KeyRound />} carregando={gravarPin.isPending} disabled={!/^[0-9]{2,4}$/.test(pin)}>
                  Gravar PIN
                </Botao>
                <p className="w-full text-xs text-texto-fraco">
                  Identifica a pessoa no tablet do setor. Ninguém consegue ler o PIN depois — para trocar, grave um
                  novo. Não pode repetir o PIN de outra pessoa nem de um setor.
                </p>
              </form>
            )}

            {pessoa.pode_mexer && (pode('configuracoes.equipe.arquivar') || pode('configuracoes.equipe.excluir')) && (
              <div className="flex flex-wrap items-center gap-2 border-t border-borda pt-4">
                {arquivado
                  ? pode('configuracoes.equipe.arquivar') && (
                      <Botao variante="secundaria" icone={<RotateCcw />} onClick={() => aoReativar(pessoa)}>
                        Reativar
                      </Botao>
                    )
                  : pode('configuracoes.equipe.arquivar') && (
                      <Botao variante="secundaria" icone={<Archive />} onClick={() => aoArquivar(pessoa)}>
                        Arquivar
                      </Botao>
                    )}
                {!arquivado && pode('configuracoes.equipe.excluir') && (
                  <Botao variante="perigo" icone={<Trash2 />} onClick={() => aoExcluir(pessoa)}>
                    Excluir
                  </Botao>
                )}
                <span className="text-xs text-texto-fraco">
                  Arquivar tira o acesso e guarda tudo no nome dela; excluir só vale para quem ainda não tem nada registrado.
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
