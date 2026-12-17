import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Search } from 'lucide-react';
import { Botao, Campo, EscolhaUnica, Modal, Selecao, useNotificacao } from '@/componentes/ui';
import { cn } from '@/lib/cn';
import {
  FONTES,
  ehDoPedido,
  lerAtendimento,
  usaNomeInterleads,
  lerModelo,
  semDia,
  textoFinal,
  valoresDasVariaveis,
} from '../../../../supabase/functions/_shared/interleads-puro.ts';
import { AJUDA_DATA_ENVIO, opcoesDeDia } from '../../../../supabase/functions/_shared/data-envio-puro.ts';
import type {
  FonteVariavel,
  ModeloDoCatalogo,
  QuemAtende,
  Variavel,
} from '../../../../supabase/functions/_shared/interleads-puro.ts';
import { buscarCatalogo, rotuloCategoria, salvarModeloEAtendimento, useNomeNaInterleads } from '../../lib/disparo/interleads';
import type { CatalogoInterleads } from '../../lib/disparo/interleads';
import { membroDaPrevia, usePedidosDaLista } from '../../lib/disparo/pedidosDaLista';
import type { MembroDoAviso } from '../../lib/disparo/pedidosDaLista';
import type { ListaDisparo } from '../../types';
import { Previa } from './CartaoMensagem';

interface Props {
  lista: ListaDisparo;
  /** SESSAO-78: os membros já carregados — a prévia é com o primeiro que tem todos os dados. */
  membros: MembroDoAviso[];
  aoFechar: () => void;
  aoSalvar: () => void;
}

const NINGUEM = 'ninguem';
const semAcento = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const chaveDoModelo = (m: { nome: string; idioma: string }) => `${m.nome}|${m.idioma}`;

/**
 * SESSAO-77: escolher o modelo aprovado, as variáveis, as etiquetas e quem
 * atende. UMA requisição ao abrir (o catálogo da Interleads), nada antes.
 */
export function MensagemAtendimentoModal(props: Props) {
  const catalogo = useQuery({
    queryKey: ['interleads-catalogo'],
    queryFn: buscarCatalogo,
    // cada abertura pede uma vez; voltar à aba não pede de novo
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  if (catalogo.data) return <Formulario {...props} catalogo={catalogo.data} />;
  return (
    <Modal aberto aoFechar={(a) => !a && props.aoFechar()} titulo="Mensagem e atendimento" tamanho="galpao">
      {catalogo.isError ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-sm text-danificado-texto">{catalogo.error.message}</p>
          <Botao variante="secundaria" carregando={catalogo.isFetching} onClick={() => void catalogo.refetch()}>
            Tentar de novo
          </Botao>
        </div>
      ) : (
        <p role="status" className="text-sm text-texto-suave">
          Buscando os modelos na Interleads…
        </p>
      )}
    </Modal>
  );
}

function Formulario({ lista, membros, aoFechar, aoSalvar, catalogo }: Props & { catalogo: CatalogoInterleads }) {
  const notificar = useNotificacao();
  const modeloSalvo = lerModelo(lista.modelo);
  const salvo = lerAtendimento(lista.atendimento);
  // só volta marcado o que ainda existe (e ainda dá para usar)
  const inicial = catalogo.modelos.find((m) => m.suportado && modeloSalvo && chaveDoModelo(m) === chaveDoModelo(modeloSalvo));
  const timeExiste = (id?: number) => catalogo.times.some((t) => t.id === id);

  const [modelo, setModelo] = useState<ModeloDoCatalogo | null>(inicial ?? null);
  const [variaveis, setVariaveis] = useState<Record<string, Variavel>>(modeloSalvo?.variaveis ?? {});
  const [etiquetasEnvio, setEtiquetasEnvio] = useState(salvo.etiquetas_envio);
  const [quem, setQuem] = useState<QuemAtende>(salvo.resposta.quem);
  const [pessoaId, setPessoaId] = useState(
    catalogo.atendentes.some((a) => a.id === salvo.resposta.pessoa_id) ? salvo.resposta.pessoa_id : undefined,
  );
  const [timeId, setTimeId] = useState(timeExiste(salvo.resposta.time_id) ? salvo.resposta.time_id : undefined);
  const [reservaId, setReservaId] = useState(
    timeExiste(salvo.resposta.reserva_time_id) ? salvo.resposta.reserva_time_id : undefined,
  );
  const [etiquetasResposta, setEtiquetasResposta] = useState(salvo.resposta.etiquetas);
  const [tentou, setTentou] = useState(false);
  const [salvando, setSalvando] = useState(false);
  // SESSAO-84: a hora é lida UMA vez ao abrir (fora do desenho): os dias da lista e a prévia contam daqui
  const [agora] = useState(() => Date.now());
  const [opcoesDia] = useState(() => opcoesDeDia(agora));
  // sem ninguém aguardando envio, ainda não se sabe o dia: a prévia mostra "D+1 do dia do envio"
  const temQuemRecebe = lista.status !== 'encerrada' && membros.some((m) => m.status === 'aguardando_envio');

  // a variável de um modelo não vale para outro; a que falta começa sem escolha
  const escolhidas = Object.fromEntries((modelo?.variaveis ?? []).map((v) => [v, variaveis[v]]));
  const variavelVazia = (v?: Variavel) => !v || (v.fonte === 'texto' && !v.valor?.trim()) || semDia(v);
  const faltaVariavel = Object.values(escolhidas).some(variavelVazia);
  // SESSAO-78: os pedidos só são lidos quando uma variável usa o pedido (uma
  // requisição, dividida com o cartão da lista)
  const precisaPedido = Object.values(escolhidas).some((v) => ehDoPedido(v?.fonte));
  const pedidos = usePedidosDaLista(lista.id, precisaPedido, membros.length);
  const daPrevia = modelo
    ? membroDaPrevia(
        membros.filter((m) => m.status === 'aguardando_envio').length
          ? membros.filter((m) => m.status === 'aguardando_envio')
          : membros,
        { texto: modelo.texto, variaveis: escolhidas },
        precisaPedido ? pedidos.data : undefined,
      )
    : null;
  const nomeExemplo = daPrevia?.nome_cliente?.trim() || null;
  // SESSAO-80: o nome na Interleads só do cliente da prévia (uma chamada, só se uma variável usa)
  const nomeNaInterleads = useNomeNaInterleads(
    daPrevia?.telefone,
    nomeExemplo,
    !!modelo && usaNomeInterleads({ texto: modelo.texto, variaveis: escolhidas }),
  );
  const pedidoExemplo = daPrevia && pedidos.data ? (pedidos.data[daPrevia.id] ?? null) : null;
  const faltaQuem = (quem === 'pessoa' && !pessoaId) || (quem === 'time' && !timeId);
  const problema = !modelo
    ? 'Escolha um modelo.'
    : faltaVariavel
      ? 'Preencha todas as variáveis do modelo.'
      : faltaQuem
        ? 'Escolha quem atende quando o cliente responder.'
        : null;

  const escolherModelo = (m: ModeloDoCatalogo) => {
    setModelo(m);
    setVariaveis(modeloSalvo && chaveDoModelo(m) === chaveDoModelo(modeloSalvo) ? modeloSalvo.variaveis : {});
    setTentou(false);
  };

  const salvar = async () => {
    setTentou(true);
    if (problema || !modelo) return;
    setSalvando(true);
    const nomeDe = (opcoes: { id: number; nome: string }[], id?: number) => opcoes.find((o) => o.id === id)?.nome;
    try {
      await salvarModeloEAtendimento(
        lista.id,
        { nome: modelo.nome, idioma: modelo.idioma, categoria: modelo.categoria, texto: modelo.texto, variaveis: escolhidas },
        {
          etiquetas_envio: etiquetasEnvio,
          resposta: {
            quem,
            ...(quem === 'pessoa' && { pessoa_id: pessoaId, pessoa_nome: nomeDe(catalogo.atendentes, pessoaId) }),
            ...(quem === 'time' && { time_id: timeId, time_nome: nomeDe(catalogo.times, timeId) }),
            ...(quem === 'vendedor' &&
              reservaId && { reserva_time_id: reservaId, reserva_time_nome: nomeDe(catalogo.times, reservaId) }),
            etiquetas: etiquetasResposta,
          },
        },
      );
      notificar({ titulo: 'Mensagem e atendimento salvos', tom: 'perfeito' });
      aoSalvar();
    } catch (e: any) {
      notificar({ titulo: 'Não deu para salvar', descricao: e?.message, tom: 'danificado' });
      setSalvando(false);
    }
  };

  const opcoes = (itens: { id: number; nome: string }[]) => itens.map((i) => ({ valor: String(i.id), rotulo: i.nome }));

  return (
    <Modal
      aberto
      aoFechar={(a) => !a && !salvando && aoFechar()}
      titulo="Mensagem e atendimento"
      descricao="O que sai no disparo desta lista e quem atende quando o cliente responder."
      tamanho="galpao"
      rodape={
        <>
          {tentou && problema && (
            <p role="alert" className="text-sm text-danificado-texto sm:mr-auto sm:self-center">
              {problema}
            </p>
          )}
          <Botao variante="secundaria" tamanho="lg" disabled={salvando} onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="lg" carregando={salvando} onClick={() => void salvar()}>
            Salvar
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <Secao titulo="Modelo">
          {modeloSalvo && !inicial && (
            <p className="text-sm text-atencao-texto">
              O modelo que estava escolhido não está mais disponível. Escolha outro.
            </p>
          )}
          <ListaDeModelos modelos={catalogo.modelos} escolhido={modelo} aoEscolher={escolherModelo} />
        </Secao>

        {modelo && (
          <Secao titulo={modelo.variaveis.length ? 'Variáveis' : 'Prévia'}>
            {modelo.variaveis.map((v) => (
              <div key={v} className="grid gap-3 sm:grid-cols-2">
                <Selecao
                  rotulo={/^\d+$/.test(v) ? `Variável ${v}` : `Variável "${v.replace(/_/g, ' ')}"`}
                  opcoes={FONTES}
                  valor={escolhidas[v]?.fonte ?? ''}
                  placeholder="Escolha o que entra aqui"
                  erro={tentou && !escolhidas[v] ? 'Escolha o que entra aqui.' : undefined}
                  aoMudar={(fonte) =>
                    // SESSAO-84: a data nasce SEM dia escolhido
                    setVariaveis({ ...escolhidas, [v]: { fonte: fonte as FonteVariavel, ...(fonte === 'texto' && { valor: '' }) } })
                  }
                />
                {escolhidas[v]?.fonte === 'data_envio' && (
                  <Selecao
                    rotulo="Qual dia"
                    opcoes={opcoesDia}
                    valor={escolhidas[v].dias === undefined ? '' : String(escolhidas[v].dias)}
                    placeholder="Escolha o dia"
                    ajuda={AJUDA_DATA_ENVIO}
                    erro={tentou && semDia(escolhidas[v]) ? 'Escolha o dia.' : undefined}
                    aoMudar={(d) => setVariaveis({ ...escolhidas, [v]: { fonte: 'data_envio', dias: Number(d) } })}
                  />
                )}
                {escolhidas[v]?.fonte === 'texto' && (
                  <Campo
                    rotulo="Texto"
                    value={escolhidas[v].valor ?? ''}
                    maxLength={300}
                    erro={tentou && variavelVazia(escolhidas[v]) ? 'Escreva o texto.' : undefined}
                    onChange={(e) => setVariaveis({ ...escolhidas, [v]: { fonte: 'texto', valor: e.target.value } })}
                  />
                )}
              </div>
            ))}
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-texto-suave">
                {nomeExemplo ? `Como chega para ${nomeExemplo}` : 'Como chega para o cliente'}
              </span>
              <Previa
                texto={textoFinal(
                  modelo.texto,
                  valoresDasVariaveis(
                    { texto: modelo.texto, variaveis: escolhidas },
                    nomeExemplo,
                    pedidoExemplo,
                    nomeNaInterleads.nome,
                    temQuemRecebe ? agora : null,
                  ),
                )}
              />
              {nomeNaInterleads.buscando && (
                <span role="status" className="text-xs text-texto-suave">
                  Buscando o nome do cliente na Interleads…
                </span>
              )}
              {precisaPedido && pedidos.isFetching && (
                <span role="status" className="text-xs text-texto-suave">
                  Buscando os pedidos dos clientes…
                </span>
              )}
              {precisaPedido && pedidos.isError && (
                <span role="alert" className="text-xs text-danificado-texto">
                  {pedidos.error.message}
                </span>
              )}
              {precisaPedido && pedidos.data && (
                <span className="text-xs text-texto-suave">
                  Os dados do pedido saem do último pedido de cada cliente, lidos na hora do envio. Quem não tiver o dado
                  não recebe.
                </span>
              )}
            </div>
          </Secao>
        )}

        <Secao titulo="Etiquetas no envio">
          <EscolhaDeEtiquetas
            rotulo="Etiquetas no envio"
            etiquetas={catalogo.etiquetas}
            marcadas={etiquetasEnvio}
            aoMudar={setEtiquetasEnvio}
          />
        </Secao>

        <Secao titulo="Quando o cliente responder">
          <EscolhaUnica<QuemAtende>
            rotulo="Quem atende"
            valor={quem}
            aoMudar={setQuem}
            opcoes={[
              {
                valor: 'vendedor',
                titulo: 'Vendedor dono do cliente',
                ajuda: catalogo.vendedores.length
                  ? catalogo.vendedores
                      .map((v) => `${v.valor} → ${catalogo.atendentes.find((a) => a.id === v.atendente_id)?.nome ?? 'sem atendente com esse nome'}`)
                      .join(' · ')
                  : 'A Interleads não tem vendedores cadastrados nos contatos.',
              },
              { valor: 'pessoa', titulo: 'Uma pessoa' },
              { valor: 'time', titulo: 'Um time' },
              { valor: 'ninguem', titulo: 'Ninguém, fica na caixa da Interleads' },
            ]}
          />
          {quem === 'vendedor' && (
            <Selecao
              rotulo="Se o cliente não tiver vendedor"
              opcoes={[
                { valor: NINGUEM, rotulo: 'Ninguém, fica na caixa' },
                ...opcoes(catalogo.times).map((t) => ({ ...t, rotulo: `Time ${t.rotulo}` })),
              ]}
              valor={reservaId ? String(reservaId) : NINGUEM}
              aoMudar={(v) => setReservaId(v === NINGUEM ? undefined : Number(v))}
            />
          )}
          {quem === 'pessoa' && (
            <Selecao
              rotulo="Pessoa"
              opcoes={opcoes(catalogo.atendentes)}
              valor={pessoaId ? String(pessoaId) : ''}
              erro={tentou && !pessoaId ? 'Escolha a pessoa.' : undefined}
              aoMudar={(v) => setPessoaId(Number(v))}
            />
          )}
          {quem === 'time' && (
            <Selecao
              rotulo="Time"
              opcoes={opcoes(catalogo.times)}
              valor={timeId ? String(timeId) : ''}
              erro={tentou && !timeId ? 'Escolha o time.' : undefined}
              aoMudar={(v) => setTimeId(Number(v))}
            />
          )}
          <EscolhaDeEtiquetas
            rotulo="Etiquetas na resposta"
            rotuloVisivel
            etiquetas={catalogo.etiquetas}
            marcadas={etiquetasResposta}
            aoMudar={setEtiquetasResposta}
          />
        </Secao>
      </div>
    </Modal>
  );
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-semibold text-texto">{titulo}</h3>
      {children}
    </section>
  );
}

/** SESSAO-80: também a lista de modelos da mensagem da véspera. */
export function ListaDeModelos({
  modelos,
  escolhido,
  aoEscolher,
}: {
  modelos: ModeloDoCatalogo[];
  escolhido: ModeloDoCatalogo | null;
  aoEscolher: (m: ModeloDoCatalogo) => void;
}) {
  const [busca, setBusca] = useState('');
  const alvo = semAcento(busca.trim());
  const achados = modelos.filter((m) => semAcento(`${m.nome_legivel} ${m.texto}`).includes(alvo));
  if (!modelos.length) {
    return <p className="text-sm text-texto-suave">A Interleads não tem nenhum modelo aprovado pela Meta.</p>;
  }
  return (
    <>
      <Campo
        rotulo="Buscar modelo"
        rotuloOculto
        type="search"
        placeholder="Buscar pelo nome ou pelo texto"
        prefixo={<Search />}
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />
      <ul aria-label="Modelos aprovados" className="flex max-h-80 flex-col gap-2 overflow-y-auto p-0.5">
        {achados.map((m) => {
          const marcado = escolhido !== null && chaveDoModelo(m) === chaveDoModelo(escolhido);
          return (
            <li key={chaveDoModelo(m)}>
              <button
                type="button"
                aria-pressed={marcado}
                disabled={!m.suportado}
                onClick={() => aoEscolher(m)}
                className={cn(
                  'flex min-h-toque-md w-full flex-col gap-1 rounded-dm border px-3 py-2 text-left transition-colors',
                  marcado ? 'border-acao-ativa bg-superficie-sutil' : 'border-borda',
                  m.suportado ? 'hover:bg-superficie-sutil/60' : 'cursor-not-allowed border-dashed',
                )}
              >
                <span className="flex w-full items-center gap-2">
                  <span className={cn('text-sm font-medium', m.suportado ? 'text-texto' : 'text-texto-suave')}>
                    {m.nome_legivel}
                  </span>
                  <span className="rounded-full border border-borda px-2 text-xs text-texto-suave">
                    {rotuloCategoria(m.categoria)}
                  </span>
                  {marcado && <Check aria-hidden className="ml-auto size-5 shrink-0 text-texto" />}
                </span>
                {m.motivo && <span className="text-xs text-texto-suave">{m.motivo}</span>}
                {m.suportado && <span className="line-clamp-2 text-xs text-texto-suave">{m.texto}</span>}
              </button>
            </li>
          );
        })}
        {!achados.length && <li className="text-sm text-texto-suave">Nenhum modelo com essa busca.</li>}
      </ul>
    </>
  );
}

/** SESSAO-80: também as etiquetas da mensagem da véspera. */
export function EscolhaDeEtiquetas({
  rotulo,
  rotuloVisivel = false,
  etiquetas,
  marcadas,
  aoMudar,
}: {
  rotulo: string;
  rotuloVisivel?: boolean;
  etiquetas: { titulo: string; cor: string }[];
  marcadas: string[];
  aoMudar: (novas: string[]) => void;
}) {
  const id = useId();
  // a etiqueta gravada que sumiu da Interleads continua à vista, para poder tirar
  const todas = [...etiquetas, ...marcadas.filter((m) => !etiquetas.some((e) => e.titulo === m)).map((titulo) => ({ titulo, cor: '' }))];
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-2">
      <span id={id} className={cn('text-sm font-medium text-texto', !rotuloVisivel && 'sr-only')}>
        {rotulo}
      </span>
      {!todas.length && <p className="text-sm text-texto-suave">A Interleads não tem etiquetas cadastradas.</p>}
      <div className="flex flex-wrap gap-2">
        {todas.map((e) => {
          const marcada = marcadas.includes(e.titulo);
          return (
            <button
              key={e.titulo}
              type="button"
              aria-pressed={marcada}
              onClick={() => aoMudar(marcada ? marcadas.filter((m) => m !== e.titulo) : [...marcadas, e.titulo])}
              className={cn(
                'inline-flex min-h-toque-md items-center gap-2 rounded-full border px-3 text-sm text-texto transition-colors',
                marcada ? 'border-acao-ativa bg-superficie-sutil font-medium' : 'border-borda hover:bg-superficie-sutil/60',
              )}
            >
              {marcada ? (
                <Check aria-hidden className="size-4" />
              ) : (
                // a cor é dado da Interleads (a da etiqueta de lá), não da nossa paleta
                <span aria-hidden className="size-3 rounded-full border border-borda" style={{ backgroundColor: e.cor || undefined }} />
              )}
              {e.titulo}
            </button>
          );
        })}
      </div>
    </div>
  );
}
