import { useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { Box, List } from 'lucide-react'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { buscarForma3dDoModelo, type Forma3dDoEndereco } from '@/produtos/api'
import { Miniatura, SituacaoDoModelo } from '@/produtos/componentes/comuns'
import { FormaQuebrada, lerForma3d } from '@/produtos/visualizador3d/arquivo'
import { Visualizador3D } from '@/produtos/visualizador3d/Visualizador3D'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { pode } from '@/permissoes/motor'

/**
 * SESSAO-89 · Fábrica › Produtos › Modelos › 3D — o endereço próprio do 3D de um
 * modelo, em tela cheia (`/fabrica/produtos/modelos/<código>/3d`; `?versao=<n>` abre
 * outra versão; `?peca=<n>` abre com a peça marcada — o caminho do QR da etiqueta).
 * Não aparece no menu; abre pelos botões "Ver em 3D".
 *
 * As leituras: o arquivo da forma (1) e, quando se chega pelo endereço direto, a
 * porta que diz qual versão vale (1). Vindo do detalhe do modelo, o caminho já vem
 * junto e a porta não é chamada. Nunca se baixa o pacote inteiro. Nada de relógio.
 */

/** O que o detalhe e as listas já sabem (para não ler de novo). */
export interface EstadoDoEndereco3d {
  conhecido?: Forma3dDoEndereco
}

const TEXTO_SEM_3D = 'Este modelo ainda não tem 3D. Ele chega quando o FACTORY mandar o modelo completo.'

function Aviso({ foto, nome, texto, filho }: { foto: string | null; nome: string; texto: string; filho?: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-dm-lg border border-borda bg-superficie p-6 text-center">
      <Miniatura caminho={foto} nome={nome} className="size-40 sm:size-56" />
      <p role="status" className="max-w-md text-base text-texto">
        {texto}
      </p>
      {filho}
    </div>
  )
}

export function ProdutosModelo3D() {
  const { codigo = '' } = useParams()
  // SESSAO-94: o 3D abre para qualquer pessoa logada (o QR da etiqueta); a lista de modelos, só com "ver modelos"
  const { perfil } = useSessao()
  const veModelos = pode(perfil, 'produtos.modelos.ver')
  const [parametros] = useSearchParams()
  const local = useLocation()
  const numero = (k: string) => {
    const v = parametros.get(k)
    return v !== null && /^\d{1,7}$/.test(v) ? Number(v) : null
  }
  const versaoPedida = numero('versao')
  const peca = numero('peca')
  const conhecido = (local.state as EstadoDoEndereco3d | null)?.conhecido
  const usaConhecido =
    conhecido && conhecido.modelo.codigo === codigo && (versaoPedida === null || conhecido.forma3d?.versao === versaoPedida)

  const info = useQuery({
    queryKey: ['modelos', 'forma3d', codigo, versaoPedida],
    queryFn: () => buscarForma3dDoModelo(codigo, versaoPedida),
    enabled: !usaConhecido,
    retry: false,
  })
  const dados = usaConhecido ? conhecido : info.data
  const caminho = dados?.forma3d?.caminho ?? null
  const arquivo = useQuery({
    queryKey: ['modelos', 'arquivo3d', caminho],
    queryFn: () => lerForma3d(caminho!),
    enabled: caminho !== null,
    staleTime: Infinity,
    // o móvel montado não fica na memória depois de fechar (o arquivo compactado fica guardado à parte)
    gcTime: 0,
    retry: false,
  })
  const [sem3d, setSem3d] = useState(false)

  const nome = dados?.modelo.nome ?? 'Modelo'
  const foto = dados?.modelo.foto ?? null

  let corpo: React.ReactNode
  if (!dados) {
    corpo = info.isError ? (
      <Aviso foto={null} nome={nome} texto={info.error instanceof Error ? info.error.message : 'Não deu para abrir o modelo.'} />
    ) : (
      <p className="p-4 text-sm text-texto-fraco">Abrindo o móvel…</p>
    )
  } else if (!dados.forma3d) {
    corpo = (
      <Aviso
        foto={foto}
        nome={nome}
        texto={
          versaoPedida !== null && dados.versao_existe
            ? `A versão ${versaoPedida} deste modelo não tem 3D.`
            : versaoPedida !== null
              ? `Este modelo não tem a versão ${versaoPedida}.`
              : TEXTO_SEM_3D
        }
        filho={
          versaoPedida !== null ? (
            <Link to={`/fabrica/produtos/modelos/${encodeURIComponent(codigo)}/3d`} className="text-sm font-medium text-texto underline">
              Abrir o 3D que vale
            </Link>
          ) : null
        }
      />
    )
  } else if (sem3d) {
    corpo = <Aviso foto={foto} nome={nome} texto="Este aparelho não mostra 3D. Veja a foto do móvel ou abra num computador ou tablet." />
  } else if (arquivo.isError) {
    corpo = (
      <Aviso
        foto={foto}
        nome={nome}
        texto={arquivo.error instanceof FormaQuebrada ? 'Não deu para abrir o 3D deste modelo.' : 'Não deu para baixar o 3D. Confira a internet e abra de novo.'}
      />
    )
  } else if (!arquivo.data) {
    corpo = <p className="p-4 text-sm text-texto-fraco">Abrindo o 3D…</p>
  } else {
    const f = dados.forma3d
    corpo = (
      <Visualizador3D
        key={f.caminho}
        forma={arquivo.data}
        pecaInicial={peca}
        nomeDoMovel={nome}
        aoFicarSem3d={() => setSem3d(true)}
        selo={
          f.situacao !== 'aprovada' || versaoPedida !== null ? (
            <span className="inline-flex flex-wrap items-center gap-2 rounded-dm bg-superficie/90 px-2 py-1 text-sm text-texto-suave">
              <SituacaoDoModelo situacao={f.situacao} />
              {f.versao === 0 ? 'retrato da carga inicial' : `versão ${f.versao}`}
            </span>
          ) : null
        }
      />
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <CabecalhoDaTela
        titulo={nome}
        icone={<Box />}
        selo={<span className="rounded-full border border-borda px-2 py-0.5 text-xs font-semibold text-texto-suave">3D</span>}
        rotuloAjuda="Como usar o 3D"
        ajuda={
          <>
            Um dedo (ou o mouse) gira o móvel; afaste ou junte dois dedos (ou use a rodinha) para aproximar; arraste
            com dois dedos (ou com o botão direito, ou Shift) para andar com ele. <strong>Um toque</strong> marca a peça
            e todas as iguais a ela; <strong>dois toques</strong> abrem e fecham a porta ou a gaveta. Explodir separa as
            peças; Raio-x mostra o que está dentro; Centralizar devolve a vista.
          </>
        }
      >
        {veModelos && (
          <Link
            to="/fabrica/produtos/modelos"
            className="inline-flex min-h-toque-md items-center gap-2 rounded-dm border border-borda-forte bg-superficie px-3 text-sm font-medium text-texto hover:bg-superficie-sutil"
          >
            <List aria-hidden className="size-4" />
            Lista de modelos
          </Link>
        )}
      </CabecalhoDaTela>
      {corpo}
    </div>
  )
}
