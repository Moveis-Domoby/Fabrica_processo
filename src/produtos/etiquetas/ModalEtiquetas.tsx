import { useState } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { Printer, TriangleAlert, CircleSlash } from 'lucide-react'
import { Botao, EscolhaUnica, Modal, useNotificacao } from '@/componentes/ui'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { pode } from '@/permissoes/motor'
import { registrarAtividade } from '@/logs/registro'
import { buscarEtiquetas, type AlvoDasEtiquetas } from './api'
import { montarEtiquetas, resumoDaImpressao, ROTULO_SEM_ETIQUETA, type SemEtiqueta } from './montar'
import { imprimirNaJanela, POR_FOLHA_A4, type Papel } from './imprimir'

/**
 * SESSAO-94 · "Etiquetas das peças": a janela que busca as peças (UMA leitura),
 * avisa o que precisa ser visto antes de imprimir — o modelo ainda não aprovado
 * e os cards que ficam sem etiqueta, com o motivo — e imprime no rolo de
 * 100 × 50 mm ou na folha A4. Pedaço próprio: só baixa no clique (com o QR).
 * Cada impressão deixa um registro na Auditoria (quem, quais cards ou modelo,
 * quantas etiquetas).
 */

const CHAVE_PAPEL = 'domoby.etiquetas.papel'

function papelGuardado(): Papel {
  try {
    return localStorage.getItem(CHAVE_PAPEL) === 'a4' ? 'a4' : 'rolo'
  } catch {
    return 'rolo'
  }
}

function LinhaSemEtiqueta({ item, veModelos }: { item: SemEtiqueta; veModelos: boolean }) {
  const quem = [item.pedido_numero != null ? `Pedido ${item.pedido_numero}` : null, item.movel ?? item.modelo?.nome ?? null]
    .filter(Boolean)
    .join(' · ')
  const atalho =
    veModelos && (item.motivo === 'sem_modelo' || item.motivo === 'sem_pecas')
      ? item.motivo === 'sem_modelo'
        ? '/fabrica/produtos/modelos?aba=tiny'
        : '/fabrica/produtos/modelos'
      : null
  return (
    <li className="flex flex-col gap-0.5 rounded-dm border border-borda bg-superficie px-3 py-2">
      <span className="text-sm font-medium text-texto">{quem || 'Card'}</span>
      <span className="text-sm text-texto-suave">{ROTULO_SEM_ETIQUETA[item.motivo]}</span>
      {atalho && (
        <Link to={atalho} className="text-sm font-medium text-texto underline">
          {item.motivo === 'sem_modelo' ? 'Ligar o produto a um modelo em Produtos › Modelos' : 'Abrir Produtos › Modelos'}
        </Link>
      )}
    </li>
  )
}

export interface ModalEtiquetasProps {
  alvo: AlvoDasEtiquetas
  /** O que a janela diz em cima ("o móvel deste card", "3 cards marcados", "o modelo X"). */
  descricao: string
  aoFechar: () => void
  /** Depois de mandar imprimir (ex.: o quadro sai do modo de marcar). */
  aoImprimir?: () => void
}

export function ModalEtiquetas({ alvo, descricao, aoFechar, aoImprimir }: ModalEtiquetasProps) {
  const { perfil } = useSessao()
  const notificar = useNotificacao()
  const veModelos = pode(perfil, 'produtos.modelos.ver')
  const [papel, setPapel] = useState<Papel>(papelGuardado)
  const consulta = useQuery({
    queryKey: ['etiquetas', alvo],
    queryFn: () => buscarEtiquetas(alvo),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  })
  const resposta = consulta.data
  const resumo = resposta ? resumoDaImpressao(resposta) : null

  function imprimir() {
    if (!resposta || !resumo || resumo.etiquetas === 0) return
    // a janela abre AQUI, no toque — aberta depois de esperar, o navegador bloqueia
    const janela = window.open('', '_blank')
    if (!janela) {
      notificar({
        tom: 'danificado',
        titulo: 'O navegador bloqueou a janela de impressão',
        descricao: 'Libere as janelas deste site (o aviso aparece na barra de endereço) e toque em Imprimir de novo.',
      })
      return
    }
    try {
      localStorage.setItem(CHAVE_PAPEL, papel)
    } catch {
      // sem armazenamento: só não lembra a escolha
    }
    const etiquetas = montarEtiquetas(resposta, window.location.origin)
    void imprimirNaJanela(janela, etiquetas, papel)
    registrarAtividade('pecas_etiquetas_impressas', window.location.pathname, {
      ...('cards' in alvo
        ? { cards: resposta.moveis.map((m) => m.card_id), pedidos: [...new Set(resposta.moveis.map((m) => m.pedido_numero).filter((n) => n != null))] }
        : { modelo_id: alvo.modelo }),
      modelos: [...new Set(resposta.versoes.map((v) => v.modelo.codigo))],
      etiquetas: etiquetas.length,
      sem_etiqueta: resposta.sem_etiqueta.map((s) => s.card_id),
      nao_aprovados: resumo.naoAprovados.map((n) => n.codigo),
      papel,
    })
    aoImprimir?.()
    aoFechar()
  }

  let corpo: React.ReactNode
  if (consulta.isPending) corpo = <p className="text-sm text-texto-fraco">Buscando as peças…</p>
  else if (consulta.isError)
    corpo = (
      <p role="alert" className="rounded-dm border border-danificado-borda bg-danificado-fundo p-3 text-sm text-danificado-texto">
        {consulta.error instanceof Error ? consulta.error.message : 'Não deu para buscar as etiquetas.'}
      </p>
    )
  else if (resposta && resumo)
    corpo = (
      <div className="flex flex-col gap-4">
        <p className="text-base text-texto">
          {resumo.etiquetas === 0 ? (
            'Nenhuma etiqueta para imprimir.'
          ) : (
            <>
              <strong>
                {resumo.etiquetas === 1 ? '1 etiqueta' : `${resumo.etiquetas} etiquetas`}
              </strong>{' '}
              de 100 × 50 mm, {resumo.moveis === 1 ? 'de 1 móvel' : `de ${resumo.moveis} móveis`} — uma por peça.
            </>
          )}
        </p>

        {resumo.naoAprovados.length > 0 && (
          <div role="alert" className="flex gap-2 rounded-dm border border-atencao-borda bg-atencao-fundo p-3 text-sm text-atencao-texto">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            <div className="flex flex-col gap-1">
              <strong>
                {resumo.naoAprovados.length === 1
                  ? 'Este modelo ainda não foi aprovado'
                  : 'Estes modelos ainda não foram aprovados'}
              </strong>
              <ul className="list-disc pl-5">
                {resumo.naoAprovados.map((n) => (
                  <li key={n.codigo}>
                    {n.nome} (versão {n.versao})
                  </li>
                ))}
              </ul>
              <span>As etiquetas saem das peças da versão mais nova. Confira antes de cortar.</span>
            </div>
          </div>
        )}

        {resposta.sem_etiqueta.length > 0 && (
          <section className="flex flex-col gap-2" aria-label="Sem etiqueta">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-texto">
              <CircleSlash aria-hidden className="size-4" />
              Sem etiqueta ({resposta.sem_etiqueta.length})
            </h3>
            <ul className="flex max-h-56 flex-col gap-2 overflow-y-auto">
              {resposta.sem_etiqueta.map((s, i) => (
                <LinhaSemEtiqueta key={`${s.card_id ?? 'm'}-${i}`} item={s} veModelos={veModelos} />
              ))}
            </ul>
          </section>
        )}

        {resumo.etiquetas > 0 && (
          <EscolhaUnica<Papel>
            rotulo="Papel"
            valor={papel}
            aoMudar={setPapel}
            opcoes={[
              { valor: 'rolo', titulo: 'Rolo de etiquetas', ajuda: '100 × 50 mm, uma etiqueta por vez (a impressora de etiquetas).' },
              { valor: 'a4', titulo: 'Folha A4', ajuda: `Até ${POR_FOLHA_A4} etiquetas por folha, para recortar (qualquer impressora).` },
            ]}
          />
        )}
      </div>
    )

  return (
    <Modal
      aberto
      aoFechar={(aberto) => !aberto && aoFechar()}
      titulo="Etiquetas das peças"
      descricao={descricao}
      rodape={
        <>
          <Botao variante="secundaria" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao icone={<Printer />} disabled={!resumo || resumo.etiquetas === 0} onClick={imprimir}>
            {resumo && resumo.etiquetas > 0
              ? `Imprimir ${resumo.etiquetas === 1 ? '1 etiqueta' : `${resumo.etiquetas} etiquetas`}`
              : 'Imprimir'}
          </Botao>
        </>
      }
    >
      {corpo}
    </Modal>
  )
}

export default ModalEtiquetas
