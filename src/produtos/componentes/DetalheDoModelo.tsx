import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Box, Check, Combine, Link2, Printer, Unlink, X } from 'lucide-react'
import { Botao, Modal, useNotificacao } from '@/componentes/ui'
import { Pode } from '@/permissoes/Pode'
import { compararResumos } from '../../../supabase/functions/_shared/pacote-do-movel.ts'
import {
  ROTULO_ORIGEM,
  aprovarVersao,
  enderecoDo3d,
  buscarDetalheModelo,
  desligarProduto,
  recusarVersao,
  type DetalheModelo,
  type Forma3dDoModelo,
  type ProdutoLigado,
  type Resumo,
} from '../api'
import { materialLegivel, quando } from '../formatar'
import type { EstadoDoEndereco3d } from '@/paginas/ProdutosModelo3D'
import { Miniatura, SituacaoDoModelo } from './comuns'
import { LigarProdutos } from './LigarProdutos'
import { ListaDePecas } from './ListaDePecas'
import { UnirModelo } from './UnirModelo'

// SESSAO-94: as etiquetas das peças do modelo (conferir o desenho, peça de reposição) — só no clique.
const ModalEtiquetas = lazy(() => import('@/produtos/etiquetas/ModalEtiquetas'))

const num = (n: number, casas = 1) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas })

function QuadroDoResumo({ resumo }: { resumo: Resumo }) {
  const linhas: [string, string][] = [
    ['Medidas (L × A × P)', `${num(resumo.medidas_mm.largura, 0)} × ${num(resumo.medidas_mm.altura, 0)} × ${num(resumo.medidas_mm.profundidade, 0)} mm`],
    ['Peso', `${num(resumo.peso_kg)} kg`],
    ['Peças', resumo.pecas.linhas ? `${resumo.pecas.total} (${resumo.pecas.chapas} de chapa, ${resumo.pecas.tubos} de tubo)` : 'ainda sem peças'],
    ...resumo.chapas_m2.map((g): [string, string] => [`Chapa ${materialLegivel(g.material)} ${num(g.espessura_mm)} mm`, `${num(g.m2, 3)} m²`]),
    ...resumo.tubos_m.map((g): [string, string] => [`Tubo ${g.perfil} ${materialLegivel(g.material)}`, `${num(g.m, 3)} m`]),
    ['Ferragens', `${num(resumo.ferragens.total)} (${resumo.ferragens.linhas} tipos)`],
    ['Forma 3D', resumo.tem_forma3d ? 'tem' : 'não tem'],
    ['Ficha de transporte', resumo.tem_ficha_transporte ? 'tem' : 'não tem'],
  ]
  return (
    <dl className="grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
      {linhas.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-3 border-b border-borda py-1">
          <dt className="text-texto-suave">{k}</dt>
          <dd className="text-right font-medium text-texto tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

/** O detalhe do modelo — UMA leitura no clique (Lei §3). */
export function DetalheDoModelo({ modeloId, aoFechar }: { modeloId: number; aoFechar: () => void }) {
  const notificar = useNotificacao()
  const cliente = useQueryClient()
  const consulta = useQuery({ queryKey: ['modelos', 'detalhe', modeloId], queryFn: () => buscarDetalheModelo(modeloId) })
  const [confirmarAprovar, setConfirmarAprovar] = useState(false)
  const [recusando, setRecusando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [desligando, setDesligando] = useState<ProdutoLigado | null>(null)
  const [ligando, setLigando] = useState(false)
  const [unindo, setUnindo] = useState(false)
  const [etiquetando, setEtiquetando] = useState(false)

  const atualizar = () =>
    Promise.all([
      cliente.invalidateQueries({ queryKey: ['modelos', 'detalhe', modeloId] }),
      cliente.invalidateQueries({ queryKey: ['modelos', 'lista'] }),
      cliente.invalidateQueries({ queryKey: ['modelos', 'produtos'] }),
    ])
  const falhou = (titulo: string) => (e: unknown) =>
    notificar({ titulo, descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' })

  const aprovar = useMutation({
    mutationFn: (id: number) => aprovarVersao(id),
    onSuccess: async () => {
      setConfirmarAprovar(false)
      notificar({ titulo: 'Versão aprovada', descricao: 'Ela passa a valer para corte, custo e carga.', tom: 'perfeito' })
      await atualizar()
    },
    onError: falhou('Não deu para aprovar'),
  })
  const recusar = useMutation({
    mutationFn: ({ id, texto }: { id: number; texto: string }) => recusarVersao(id, texto),
    onSuccess: async () => {
      setRecusando(false)
      setMotivo('')
      notificar({ titulo: 'Versão recusada', descricao: 'O FACTORY vê o motivo na consulta da situação.', tom: 'perfeito' })
      await atualizar()
    },
    onError: falhou('Não deu para recusar'),
  })
  const desligar = useMutation({
    mutationFn: (p: ProdutoLigado) => desligarProduto(modeloId, p.tiny_id),
    onSuccess: async () => {
      setDesligando(null)
      notificar({ titulo: 'Produto desligado', tom: 'perfeito' })
      await atualizar()
    },
    onError: falhou('Não deu para desligar'),
  })

  const d: DetalheModelo | undefined = consulta.data
  // SESSAO-89: o 3D já vem no detalhe — o botão aparece sem leitura a mais, e o
  // endereço do 3D recebe o caminho junto (abrir custa só a leitura do arquivo)
  const estadoDo3d = (f: Forma3dDoModelo): EstadoDoEndereco3d | undefined =>
    d ? { conhecido: { modelo: { id: d.modelo.id, codigo: d.modelo.codigo, nome: d.modelo.nome, foto: d.modelo.foto }, versao_existe: true, forma3d: f } } : undefined
  const titulo = d ? d.modelo.nome : 'Modelo'
  const diferencas = d?.pendente ? compararResumos(d.aprovada?.resumo ?? null, d.pendente.resumo) : []
  // SESSAO-93: as peças da versão que está em jogo (a que espera; senão a que vale; senão a última)
  const daLista = d ? [d.pendente, d.aprovada, d.ultima].find((v) => v && v.resumo.pecas.linhas > 0) ?? null : null

  return (
    <Modal aberto aoFechar={(aberto) => !aberto && aoFechar()} titulo={titulo} tamanho="tela">
      {consulta.isPending ? (
        <p className="p-4 text-sm text-texto-fraco">Carregando…</p>
      ) : consulta.isError || !d ? (
        <p className="p-4 text-sm text-danificado-forte">
          {consulta.error instanceof Error ? consulta.error.message : 'Não deu para abrir o modelo.'}
        </p>
      ) : (
        <div className="flex flex-col gap-5 overflow-y-auto p-4 sm:p-5">
          <div className="flex flex-wrap items-start gap-3">
            <Miniatura caminho={d.modelo.foto} nome={d.modelo.nome} className="size-24" />
            <div className="min-w-0 flex-1">
              <p className="text-sm text-texto-suave">{d.modelo.linha ?? 'sem linha'}</p>
              <p className="text-xs text-texto-fraco">
                Código no FACTORY: <span className="font-mono">{d.modelo.codigo}</span>
                {d.unidos.length > 0 && <> · também recebe: {d.unidos.join(', ')}</>}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <SituacaoDoModelo situacao={d.modelo.situacao} tamanho="md" />
                {d.aprovada && (
                  <span className="text-sm text-texto-suave">vale a versão {d.aprovada.versao}</span>
                )}
              </div>
              {d.forma3d && (
                <Link
                  to={enderecoDo3d(d.modelo.codigo)}
                  state={estadoDo3d(d.forma3d)}
                  className="mt-3 inline-flex min-h-toque-md items-center gap-2 rounded-dm bg-acao px-4 text-sm font-semibold text-acao-texto hover:bg-acao-hover"
                >
                  <Box aria-hidden className="size-4" />
                  Ver em 3D
                </Link>
              )}
              {/* SESSAO-94: as etiquetas das peças, quando alguma versão tem a lista de peças */}
              {[d.aprovada, d.pendente, d.ultima].some((v) => (v?.resumo.pecas.linhas ?? 0) > 0) && (
                <Botao
                  variante="secundaria"
                  icone={<Printer aria-hidden />}
                  className="mt-3 ml-2"
                  onClick={() => setEtiquetando(true)}
                >
                  Etiquetas das peças
                </Botao>
              )}
            </div>
          </div>

          {d.pendente && (
            <section aria-label="Versão esperando aprovação" className="flex flex-col gap-3 rounded-dm-lg border border-atencao-borda bg-atencao-fundo/40 p-3">
              <h3 className="font-semibold text-texto">
                Versão {d.pendente.versao} esperando aprovação
                {d.aprovada ? ` — o que muda em relação à versão ${d.aprovada.versao}` : ' — a primeira deste modelo'}
              </h3>
              {d.aprovada ? (
                diferencas.length === 0 ? (
                  <p className="text-sm text-texto-suave">Nas medidas, no peso, nas peças, nas chapas, nos tubos e nas ferragens, nada muda.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <caption className="sr-only">O que muda da versão aprovada para a que espera</caption>
                      <thead>
                        <tr className="text-left text-texto-suave">
                          <th className="py-1 pr-3 font-medium">O quê</th>
                          <th className="py-1 pr-3 font-medium">Aprovada (v{d.aprovada.versao})</th>
                          <th className="py-1 font-medium">Esperando (v{d.pendente.versao})</th>
                        </tr>
                      </thead>
                      <tbody>
                        {diferencas.map((x) => (
                          <tr key={x.campo} className="border-t border-borda">
                            <td className="py-1 pr-3">{materialLegivel(x.campo)}</td>
                            <td className="py-1 pr-3 tabular-nums">{x.antes}</td>
                            <td className="py-1 font-semibold tabular-nums">{x.depois}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              ) : (
                <QuadroDoResumo resumo={d.pendente.resumo} />
              )}
              <Pode permissao="produtos.modelos.aprovar">
                <div className="flex flex-wrap gap-2">
                  <Botao icone={<Check aria-hidden />} onClick={() => setConfirmarAprovar(true)}>
                    Aprovar a versão {d.pendente.versao}
                  </Botao>
                  <Botao variante="secundaria" icone={<X aria-hidden />} onClick={() => setRecusando(true)}>
                    Recusar
                  </Botao>
                  {d.pode_unir && (
                    <Botao variante="fantasma" icone={<Combine aria-hidden />} onClick={() => setUnindo(true)}>
                      Unir com um modelo que já existe
                    </Botao>
                  )}
                </div>
              </Pode>
            </section>
          )}
          {!d.pendente && d.pode_unir && (
            <Pode permissao="produtos.modelos.aprovar">
              <div>
                <Botao variante="secundaria" icone={<Combine aria-hidden />} onClick={() => setUnindo(true)}>
                  Unir com um modelo que já existe
                </Botao>
              </div>
            </Pode>
          )}

          {(d.aprovada ?? (d.pendente ? null : d.ultima)) && (
            <section aria-label="Resumo" className="flex flex-col gap-2">
              <h3 className="font-semibold text-texto">
                {d.aprovada ? `Resumo da versão que vale (${d.aprovada.versao})` : `Resumo da última versão recebida (${d.ultima!.versao})`}
              </h3>
              <QuadroDoResumo resumo={(d.aprovada ?? d.ultima)!.resumo} />
              {d.modelo.situacao === 'rascunho' && (
                <p className="text-sm text-texto-suave">
                  Rascunho: veio da carga inicial, sem as peças. Não pode ser aprovado — espere o FACTORY mandar o modelo
                  completo. Já pode ser ligado aos produtos do Tiny.
                </p>
              )}
            </section>
          )}

          {daLista && (
            <ListaDePecas
              key={daLista.id}
              versaoId={daLista.id}
              versao={daLista.versao}
              codigo={d.modelo.codigo}
              total={daLista.resumo.pecas.total}
              com3d={Boolean(daLista.forma3d)}
            />
          )}

          <section aria-label="Produtos do Tiny ligados" className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-texto">Produtos do Tiny ligados ({d.produtos.length})</h3>
              <Pode permissao="produtos.modelos.ligar">
                <Botao variante="secundaria" icone={<Link2 aria-hidden />} onClick={() => setLigando(true)}>
                  Ligar produtos
                </Botao>
              </Pode>
            </div>
            {d.produtos.length === 0 ? (
              <p className="text-sm text-texto-suave">Nenhum produto ligado. Ligue as cores deste móvel.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-borda rounded-dm border border-borda">
                {d.produtos.map((p) => (
                  <li key={p.tiny_id} className="flex flex-wrap items-center gap-3 px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium break-words text-texto">{p.descricao ?? `Produto ${p.tiny_id}`}</p>
                      <p className="text-xs text-texto-suave">
                        {p.codigo ? `SKU ${p.codigo} · ` : ''}ligado {quando(p.ligado_em)}
                        {p.ligado_por ? ` por ${p.ligado_por}` : ''}
                        {p.pela_sugestao ? ' (pela sugestão)' : ''}
                      </p>
                    </div>
                    <Pode permissao="produtos.modelos.ligar">
                      <Botao variante="fantasma" icone={<Unlink aria-hidden />} onClick={() => setDesligando(p)}>
                        Desligar
                      </Botao>
                    </Pode>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-label="Versões" className="flex flex-col gap-2">
            <h3 className="font-semibold text-texto">Versões ({d.versoes.length})</h3>
            <ul className="flex flex-col divide-y divide-borda rounded-dm border border-borda">
              {d.versoes.map((v) => (
                <li key={v.id} className="flex flex-col gap-1 px-3 py-2 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold tabular-nums">Versão {v.versao}</span>
                    <SituacaoDoModelo situacao={v.situacao} />
                    <span className="text-texto-suave">{ROTULO_ORIGEM[v.origem] ?? v.origem}</span>
                    {v.codigo !== d.modelo.codigo && <span className="text-texto-fraco">(chegou como {v.codigo})</span>}
                    {v.forma3d && (
                      <Link
                        to={enderecoDo3d(d.modelo.codigo, { versao: v.versao })}
                        state={estadoDo3d({ versao_id: v.id, versao: v.versao, situacao: v.situacao, caminho: v.forma3d })}
                        aria-label={`Ver a versão ${v.versao} em 3D`}
                        className="ml-auto inline-flex min-h-toque-md items-center gap-1.5 rounded-dm border border-borda-forte px-3 text-xs font-medium text-texto hover:bg-superficie-sutil"
                      >
                        <Box aria-hidden className="size-3.5" />
                        ver 3D
                      </Link>
                    )}
                  </div>
                  <p className="text-xs text-texto-suave">
                    Chegou {quando(v.recebida_em)}
                    {v.chave ? ` pela chave "${v.chave}"` : ''} · {num(v.tamanho_bytes / 1024, 0)} KB
                    {v.decidida_em ? ` · decidida ${quando(v.decidida_em)}${v.decidida_por ? ` por ${v.decidida_por}` : ''}` : ''}
                  </p>
                  {v.motivo && <p className="text-xs text-danificado-texto">Motivo: {v.motivo}</p>}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {d?.pendente && (
        <Modal
          aberto={confirmarAprovar}
          aoFechar={setConfirmarAprovar}
          titulo={`Aprovar a versão ${d.pendente.versao}?`}
          rodape={
            <>
              <Botao variante="secundaria" onClick={() => setConfirmarAprovar(false)}>
                Voltar
              </Botao>
              <Botao carregando={aprovar.isPending} onClick={() => aprovar.mutate(d.pendente!.id)}>
                Aprovar
              </Botao>
            </>
          }
        >
          <p className="text-sm text-texto">
            {d.aprovada
              ? `Ela substitui a versão ${d.aprovada.versao} e passa a valer para corte, custo e carga.`
              : 'Ela passa a valer para corte, custo e carga.'}
          </p>
        </Modal>
      )}
      {d?.pendente && (
        <Modal
          aberto={recusando}
          aoFechar={setRecusando}
          titulo={`Recusar a versão ${d.pendente.versao}`}
          descricao="Escreva o que está errado: é o que o FACTORY vai ler para corrigir e mandar de novo."
          rodape={
            <>
              <Botao variante="secundaria" onClick={() => setRecusando(false)}>
                Voltar
              </Botao>
              <Botao
                variante="perigo"
                disabled={motivo.trim().length < 3}
                carregando={recusar.isPending}
                onClick={() => recusar.mutate({ id: d.pendente!.id, texto: motivo })}
              >
                Recusar
              </Botao>
            </>
          }
        >
          <label className="flex flex-col gap-1 text-sm font-medium text-texto">
            Motivo (obrigatório)
            <textarea
              value={motivo}
              maxLength={500}
              rows={4}
              onChange={(e) => setMotivo(e.target.value)}
              className="rounded-dm border border-borda-forte bg-superficie p-2 text-base font-normal"
            />
          </label>
        </Modal>
      )}
      {desligando && (
        <Modal
          aberto
          aoFechar={(aberto) => !aberto && setDesligando(null)}
          titulo="Desligar este produto do modelo?"
          rodape={
            <>
              <Botao variante="secundaria" onClick={() => setDesligando(null)}>
                Voltar
              </Botao>
              <Botao variante="perigo" carregando={desligar.isPending} onClick={() => desligar.mutate(desligando)}>
                Desligar
              </Botao>
            </>
          }
        >
          <p className="text-sm text-texto">
            “{desligando.descricao ?? desligando.tiny_id}” fica sem modelo. A ligação desfeita fica no histórico.
          </p>
        </Modal>
      )}
      {etiquetando && d && (
        <Suspense fallback={null}>
          <ModalEtiquetas
            alvo={{ modelo: d.modelo.id }}
            descricao={`As etiquetas de todas as peças de “${d.modelo.nome}”, sem pedido no topo (para conferir o desenho ou para peça de reposição).`}
            aoFechar={() => setEtiquetando(false)}
          />
        </Suspense>
      )}
      {ligando && d && (
        <LigarProdutos modeloId={d.modelo.id} nomeModelo={d.modelo.nome} aoFechar={() => setLigando(false)} aoLigar={atualizar} />
      )}
      {unindo && d && (
        <UnirModelo
          modelo={d.modelo}
          aoFechar={() => setUnindo(false)}
          aoUnir={async () => {
            setUnindo(false)
            await atualizar()
            aoFechar()
          }}
        />
      )}
    </Modal>
  )
}
