import { useState } from 'react';
import type { ReactNode } from 'react';
import { Lock, MessageSquareText, Pencil } from 'lucide-react';
import { Botao } from '@/componentes/ui';
import {
  lerAtendimento,
  lerModelo,
  nomeLegivel,
  textoFinal,
  valoresDasVariaveis,
} from '../../../../supabase/functions/_shared/interleads-puro.ts';
import type { PedidoDoMembro } from '../../../../supabase/functions/_shared/interleads-puro.ts';
import { resumoDeQuemAtende, rotuloCategoria } from '../../lib/disparo/interleads';
import type { ListaDisparo } from '../../types';

/** O texto como o cliente vai ver (as quebras de linha valem). */
export function Previa({ texto }: { texto: string }) {
  return (
    <p className="rounded-dm border border-borda bg-superficie-sutil p-3 text-sm break-words whitespace-pre-wrap text-texto">
      {texto}
    </p>
  );
}

export function Etiquetas({ lista }: { lista: string[] }) {
  if (!lista.length) return <>nenhuma</>;
  return (
    <span className="flex flex-wrap gap-1">
      {lista.map((e) => (
        <span key={e} className="rounded-full border border-borda bg-superficie-sutil px-2 py-0.5 text-xs text-texto">
          {e}
        </span>
      ))}
    </span>
  );
}

function Linha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs font-medium text-texto-suave">{rotulo}</dt>
      <dd className="text-sm text-texto">{children}</dd>
    </div>
  );
}

/**
 * SESSAO-77: o cartão "Mensagem e atendimento" — no lugar da anotação para colar
 * no CRM antigo (`mensagem_utilizada` continua guardada, só não aparece mais).
 * Mostra o que está gravado na lista: nada é pedido à Interleads aqui.
 */
export function CartaoMensagem({
  lista,
  nomeExemplo,
  pedidoExemplo = null,
  nomeInterleadsExemplo = null,
  aguardandoEnvio,
  aoEditar,
}: {
  lista: ListaDisparo;
  /** SESSAO-78: o primeiro membro que tem todos os dados do modelo. */
  nomeExemplo: string | null;
  pedidoExemplo?: PedidoDoMembro | null;
  /** SESSAO-80: o nome na Interleads do mesmo cliente (já com a reserva do sistema). */
  nomeInterleadsExemplo?: string | null;
  /** SESSAO-84: quantos aguardam envio — sem ninguém (ou encerrada), a data mostra "D+1 do dia do envio". */
  aguardandoEnvio?: number;
  /** SESSAO-75: sem a permissão de escolher a mensagem, o botão não aparece. */
  aoEditar?: () => void;
}) {
  const modelo = lerModelo(lista.modelo);
  const atendimento = lerAtendimento(lista.atendimento);
  const travado = lista.status === 'disparando' || lista.status === 'encerrada';
  // SESSAO-84: a hora é lida uma vez ao abrir a lista (fora do desenho)
  const [agora] = useState(() => Date.now());
  const semEnvio = lista.status === 'encerrada' || aguardandoEnvio === 0;

  return (
    <section aria-label="Mensagem e atendimento" className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-sm">
      <h3 className="flex items-center gap-2 font-semibold">
        <MessageSquareText aria-hidden className="size-4" /> Mensagem e atendimento
      </h3>
      {modelo ? (
        <dl className="flex flex-col gap-3">
          <Linha rotulo="Modelo">
            <span className="font-medium">{nomeLegivel(modelo.nome)}</span> · {rotuloCategoria(modelo.categoria)}
          </Linha>
          <Linha rotulo={nomeExemplo ? `Prévia para ${nomeExemplo}` : 'Prévia'}>
            <Previa
              texto={textoFinal(
                modelo.texto,
                valoresDasVariaveis(modelo, nomeExemplo, pedidoExemplo, nomeInterleadsExemplo, semEnvio ? null : agora),
              )}
            />
          </Linha>
          <Linha rotulo="Etiquetas no envio">
            <Etiquetas lista={atendimento.etiquetas_envio} />
          </Linha>
          <Linha rotulo="Quando o cliente responder, quem atende">
            <span className="first-letter:uppercase inline-block">{resumoDeQuemAtende(lista.atendimento)}</span>
          </Linha>
          {atendimento.resposta.etiquetas.length > 0 && (
            <Linha rotulo="Etiquetas na resposta">
              <Etiquetas lista={atendimento.resposta.etiquetas} />
            </Linha>
          )}
        </dl>
      ) : (
        <p className="text-sm text-texto-suave">
          {lista.status === 'encerrada'
            ? 'Esta lista foi encerrada sem um modelo escolhido.'
            : 'Nenhum modelo escolhido: esta lista ainda não pode disparar.'}
        </p>
      )}
      {!travado && aoEditar && (
        <Botao variante={modelo ? 'secundaria' : 'primaria'} onClick={aoEditar}>
          {modelo && <Pencil aria-hidden className="size-4" />}
          {modelo ? 'Alterar' : 'Escolher modelo'}
        </Botao>
      )}
      {lista.status === 'disparando' && (
        <p className="flex items-center gap-1.5 text-xs text-texto-suave">
          <Lock aria-hidden className="size-3.5 shrink-0" /> Para mudar, pare o disparo antes.
        </p>
      )}
    </section>
  );
}
