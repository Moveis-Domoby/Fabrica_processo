import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import type { ListaDisparo, ListaDisparoMembro, ListaDisparoEvento, ScorecardsLista } from '../../types';
import { differenceInSeconds } from 'date-fns';
import { Send, Download, Clock, CheckCircle2, XCircle, Trash2, History, Check, Loader2, StopCircle, Flag, Pencil, X, TriangleAlert, Filter } from 'lucide-react';
import { removerMembrosDaListaBulk, iniciarFila, finalizarDisparo, encerrarLista } from '../../lib/disparo/api';
import Papa from 'papaparse';
import { AuditoriaModal } from './AuditoriaModal';
import { DispararModal } from './DispararModal';
import { MembroAuditoriaModal } from './MembroAuditoriaModal';
import { CartaoMensagem } from './CartaoMensagem';
import { MensagemAtendimentoModal } from './MensagemAtendimentoModal';
import { mensagemDaFuncao, useNomeNaInterleads } from '../../lib/disparo/interleads';
import { lerModelo, usaNomeInterleads, usaPedido } from '../../../../supabase/functions/_shared/interleads-puro.ts';
import {
  corrigirNomeDoMembro,
  linhasDoAviso,
  membroDaPrevia,
  problemasDaLista,
  usePedidosDaLista,
} from '../../lib/disparo/pedidosDaLista';
import { DISPARO_LIBERADO, MOTIVO_DISPARO_TRAVADO } from '../../travas';
import { ouvirCanal } from '@/chat/canais';
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela';
import { useNotificacao } from '@/componentes/ui';
import { ModalConfirmacao } from '../ModalConfirmacao';
import { usePermissao } from '@/permissoes/usePermissao';
import { FRASE_NAO_SAI, useNoTeste } from '@/espiao/useNoTeste';

// SESSAO-54 (DT-D24): as quatro confirmações desta tela — antes eram
// a pergunta nativa do navegador; agora a janela da casa, com o mesmo texto
// e o mesmo efeito em cada escolha.
type Confirmacao = 'parar_disparo' | 'encerrar_lista' | 'excluir_lista' | 'remover_membros';

interface ListasDisparoDetalheProps {
  listaId: string;
  onBack: () => void;
}

export function ListasDisparoDetalhe({ listaId, onBack }: ListasDisparoDetalheProps) {
  const [lista, setLista] = useState<ListaDisparo | null>(null);
  const [membros, setMembros] = useState<ListaDisparoMembro[]>([]);
  const [eventos, setEventos] = useState<ListaDisparoEvento[]>([]);
  const [scorecards, setScorecards] = useState<ScorecardsLista | null>(null);
  const [loading, setLoading] = useState(true);
  // SESSAO-77: a janela "Mensagem e atendimento" e o "Escolha o modelo antes de disparar"
  const [isMensagemOpen, setIsMensagemOpen] = useState(false);
  const [faltaModelo, setFaltaModelo] = useState(false);
  const [enviandoId, setEnviandoId] = useState<string | null>(null);
  const [isAuditoriaOpen, setIsAuditoriaOpen] = useState(false);
  const [isDispararOpen, setIsDispararOpen] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isEditingNome, setIsEditingNome] = useState(false);
  const [nomeEditado, setNomeEditado] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [membroAuditoria, setMembroAuditoria] = useState<ListaDisparoMembro | null>(null);
  const [confirmacao, setConfirmacao] = useState<Confirmacao | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  // SESSAO-78: o aviso dos clientes sem nome ou sem os dados do pedido
  const [soProblemas, setSoProblemas] = useState(false);
  const [editandoMembroId, setEditandoMembroId] = useState<string | null>(null);
  const [nomeMembro, setNomeMembro] = useState('');
  const [salvandoNomeMembro, setSalvandoNomeMembro] = useState(false);
  const notificar = useNotificacao();
  // SESSAO-75: cada botão das listas pergunta ao motor (o banco confere de novo)
  const { pode } = usePermissao();
  // SESSAO-75: dentro de um teste do modo espião, nada sai do sistema
  const noTeste = useNoTeste();
  // o aviso de erro da casa (antes: o alerta nativo com "Erro…: mensagem")
  const avisarErro = (titulo: string, e: any) =>
    notificar({ titulo, descricao: e?.message ?? String(e), tom: 'danificado' });

  // Fetch silencioso — sem spinner, usado pelo aviso ao vivo para evitar piscar a
  // tela. SESSAO-77: as quatro leituras juntas (eram em fila) e os eventos também:
  // o motivo da falha e a resposta que chegam ao vivo aparecem no Histórico.
  const fetchDataSilent = useCallback(async () => {
    const [{ data: listaData }, { data: scoreData }, { data: membrosData }, { data: eventosData }] = await Promise.all([
      supabase.from('listas_disparo').select('*').eq('id', listaId).single(),
      supabase.from('vw_scorecards_lista').select('*').eq('lista_id', listaId).single(),
      supabase.from('listas_disparo_membros').select('*').eq('lista_id', listaId).order('nome_cliente'),
      supabase.from('listas_disparo_eventos').select('*').eq('lista_id', listaId).order('criado_em', { ascending: false }),
    ]);
    if (listaData) setLista(listaData as ListaDisparo);
    if (scoreData) setScorecards(scoreData as ScorecardsLista);
    if (membrosData) setMembros(membrosData as ListaDisparoMembro[]);
    if (eventosData) setEventos(eventosData as ListaDisparoEvento[]);
  }, [listaId]);

  // Fetch completo com loading spinner — a carga inicial e depois de um gesto
  const fetchData = useCallback(async () => {
    setLoading(true);
    await fetchDataSilent();
    setLoading(false);
  }, [fetchDataSilent]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // SESSAO-32 (Lei §4): enquanto a lista dispara, o andamento chega pelo aviso
  // DELA (o banco avisa quando o disparo atualiza um membro) — o relógio de 8 s
  // saiu. Rajadas viram uma releitura só.
  // SESSAO-77: em rascunho também — o "Enviar" de um membro não muda a lista de
  // situação, e a resposta dele tem de aparecer sozinha.
  const ouvirAoVivo = !!lista && lista.status !== 'encerrada';
  useEffect(() => {
    if (!ouvirAoVivo) return;
    let espera: ReturnType<typeof setTimeout> | null = null;
    const parar = ouvirCanal(`plt-aviso:lista_${listaId.replace(/-/g, '')}`, (evento) => {
      if (evento !== 'mudou') return;
      if (espera) clearTimeout(espera);
      espera = setTimeout(() => {
        espera = null;
        void fetchDataSilent();
      }, 1000);
    });
    return () => {
      if (espera) clearTimeout(espera);
      parar();
    };
  }, [ouvirAoVivo, listaId, fetchDataSilent]);

  const handleIniciarEdicaoNome = () => {
    setNomeEditado(lista?.nome ?? '');
    setIsEditingNome(true);
  };

  const handleCancelarEdicaoNome = () => {
    setIsEditingNome(false);
    setNomeEditado('');
  };

  const handleSalvarNome = async () => {
    const nomeTrimmed = nomeEditado.trim();
    if (!nomeTrimmed || nomeTrimmed === lista?.nome) {
      handleCancelarEdicaoNome();
      return;
    }
    try {
      setIsRenaming(true);
      const nomeAnterior = lista?.nome ?? '';
      const { error } = await supabase
        .from('listas_disparo')
        .update({ nome: nomeTrimmed })
        .eq('id', listaId);
      if (error) throw error;
      await supabase.from('listas_disparo_eventos').insert({
        lista_id: listaId,
        tipo_evento: 'lista_renomeada',
        descricao: `Lista renomeada de "${nomeAnterior}" para "${nomeTrimmed}".`,
      });
      setLista(prev => prev ? { ...prev, nome: nomeTrimmed } : prev);
      setIsEditingNome(false);
    } catch (e: any) {
      avisarErro('Erro ao renomear', e);
    } finally {
      setIsRenaming(false);
    }
  };

  // Os quatro gestos que pedem confirmação: o botão só ABRE a janela; o gesto
  // roda quando a pessoa confirma nela (o mesmo efeito de antes em cada um).
  const handleFinalizarDisparo = async () => {
    try {
      await finalizarDisparo(listaId);
      await fetchDataSilent();
    } catch (e: any) {
      avisarErro('Erro ao parar o disparo', e);
    }
  };

  const handleEncerrarLista = async () => {
    try {
      await encerrarLista(listaId);
      await fetchData();
    } catch (e: any) {
      avisarErro('Erro ao encerrar a lista', e);
    }
  };

  const handleExcluirLista = async () => {
    try {
      const { error } = await supabase.from('listas_disparo').delete().eq('id', listaId);
      if (error) throw error;
      onBack();
    } catch (e: any) {
      avisarErro('Erro ao excluir lista', e);
    }
  };

  const modeloSalvo = lerModelo(lista?.modelo);
  const temModelo = modeloSalvo !== null;
  const listaAberta = !!lista && lista.status !== 'encerrada';
  const listaEditavel = listaAberta && lista?.status !== 'disparando';

  // SESSAO-78: o último pedido de cada membro — uma requisição, só se o modelo
  // salvo usa o pedido (a prévia do cartão e a linha do aviso dependem dela)
  const precisaPedido = !!modeloSalvo && usaPedido(modeloSalvo) && listaAberta;
  const pedidos = usePedidosDaLista(listaId, precisaPedido, membros.length);
  const pedidosLidos = precisaPedido ? pedidos.data : undefined;
  const problemas = useMemo(
    () => problemasDaLista(listaAberta ? membros : [], lista?.modelo, pedidosLidos),
    [listaAberta, membros, lista?.modelo, pedidosLidos],
  );
  const aguardando = membros.filter((m) => m.status === 'aguardando_envio');
  const daPrevia = membroDaPrevia(aguardando.length ? aguardando : membros, modeloSalvo, pedidosLidos);
  const nomeExemplo = daPrevia?.nome_cliente ?? null;
  const pedidoExemplo = daPrevia && pedidosLidos ? (pedidosLidos[daPrevia.id] ?? null) : null;
  // SESSAO-80: o nome na Interleads do cliente da prévia (uma chamada, só se o modelo usa)
  const nomeInterleadsExemplo = useNomeNaInterleads(
    daPrevia?.telefone,
    nomeExemplo,
    !!modeloSalvo && usaNomeInterleads(modeloSalvo) && listaAberta,
  ).nome;
  const avisos = linhasDoAviso(problemas);
  const membrosVisiveis = soProblemas ? membros.filter((m) => problemas.motivos[m.id]) : membros;

  const iniciarEdicaoMembro = (m: ListaDisparoMembro) => {
    setEditandoMembroId(m.id);
    setNomeMembro(m.nome_cliente ?? '');
  };
  const salvarNomeMembro = async (m: ListaDisparoMembro) => {
    const novo = nomeMembro.trim();
    if (!novo) {
      notificar({ titulo: 'Escreva o nome do cliente', tom: 'atencao' });
      return;
    }
    setSalvandoNomeMembro(true);
    try {
      const gravado = await corrigirNomeDoMembro(m.id, novo);
      // o aviso e a prévia se refazem na hora; o aviso ao vivo traz o histórico
      setMembros((atuais) => atuais.map((x) => (x.id === m.id ? { ...x, nome_cliente: gravado } : x)));
      setEditandoMembroId(null);
      notificar({ titulo: 'Nome corrigido', descricao: `Agora: ${gravado}`, tom: 'perfeito' });
      void fetchDataSilent();
    } catch (e: any) {
      avisarErro('Não deu para corrigir o nome', e);
    } finally {
      setSalvandoNomeMembro(false);
    }
  };
  const removerUm = (m: ListaDisparoMembro) => {
    setSelectedIds(new Set([m.id]));
    setConfirmacao('remover_membros');
  };

  const handleRegistrarEnvio = async (membro: ListaDisparoMembro) => {
    if (!lista) return;
    // Trava da união (D-46): além do botão desabilitado, a chamada em si não
    // sai — nenhum caminho dispara WhatsApp por aqui até o cutover.
    if (!DISPARO_LIBERADO) {
      notificar({ titulo: MOTIVO_DISPARO_TRAVADO, tom: 'atencao' });
      return;
    }
    if (!temModelo) {
      setFaltaModelo(true);
      return;
    }
    setEnviandoId(membro.id);
    try {
      const { data, error } = await supabase.functions.invoke('disparar-membro-individual', {
        body: { membro_id: membro.id },
      });
      if (error) {
        notificar({ titulo: 'A mensagem não saiu', descricao: await mensagemDaFuncao(error), tom: 'danificado' });
      } else {
        notificar({
          titulo: `Mensagem enviada para ${membro.nome_cliente || membro.telefone}`,
          descricao: data?.aviso,
          tom: data?.aviso ? 'atencao' : 'perfeito',
        });
      }
      // na recusa também: o membro pode ter sido encerrado com o motivo
      await fetchDataSilent();
    } finally {
      setEnviandoId(null);
    }
  };

  const handleRemoverMembroBulk = async () => {
    if (selectedIds.size === 0) return;
    try {
      await removerMembrosDaListaBulk(Array.from(selectedIds), listaId);
      setIsSelectionMode(false);
      setSelectedIds(new Set());
      fetchData();
    } catch (e: any) {
      avisarErro('Erro ao remover membros', e);
    }
  };

  const CONFIRMACOES: Record<Confirmacao, { titulo: string; descricao: string; rotulo: string; perigo: boolean; gesto: () => Promise<void> }> = {
    parar_disparo: {
      titulo: 'Parar o disparo agora?',
      descricao: 'Os contatos já enviados continuam com seus timers de resposta/resultado ativos.',
      rotulo: 'Parar o disparo',
      perigo: false,
      gesto: handleFinalizarDisparo,
    },
    encerrar_lista: {
      titulo: 'Encerrar a lista completamente?',
      descricao: 'Os dados serão consolidados e nenhum envio ou contagem adicional será realizado. Esta ação não pode ser desfeita.',
      rotulo: 'Encerrar a lista',
      perigo: true,
      gesto: handleEncerrarLista,
    },
    excluir_lista: {
      titulo: 'Excluir esta lista?',
      descricao: 'Todos os membros e histórico vinculados a ela serão perdidos. Esta ação não pode ser desfeita.',
      rotulo: 'Excluir a lista',
      perigo: true,
      gesto: handleExcluirLista,
    },
    remover_membros: {
      titulo: selectedIds.size === 1 ? 'Remover 1 membro da lista?' : `Remover ${selectedIds.size} membros da lista?`,
      descricao: 'Quem for removido sai desta lista e não recebe o disparo dela.',
      rotulo: 'Remover da lista',
      perigo: true,
      gesto: handleRemoverMembroBulk,
    },
  };

  const handleConfirmar = async () => {
    if (!confirmacao || confirmando) return;
    setConfirmando(true);
    try {
      await CONFIRMACOES[confirmacao].gesto();
    } finally {
      setConfirmando(false);
      setConfirmacao(null);
    }
  };

  const handleToggleSelectAll = () => {
    if (selectedIds.size === membros.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(membros.map(m => m.id)));
    }
  };

  const handleToggleCustomer = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const handleExportarCSV = () => {
    if (membros.length === 0) return;
    const csvData = membros.map(m => ({
      Nome: m.nome_cliente,
      Telefone: m.telefone,
      Status: m.status,
      Motivo_Perda: m.motivo_perda || '',
      Valor_Gasto: m.snapshot_total_gasto
    }));
    const csv = Papa.unparse(csvData, { delimiter: ';' });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Lista_${lista?.nome}_export.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!lista) return <CabecalhoDaTela titulo="Lista não encontrada" />;

  const totalAguardandoEnvio = membros.filter(m => m.status === 'aguardando_envio').length;
  const totalEnviados = membros.filter(m => m.status !== 'aguardando_envio').length;
  const totalMembros = membros.length;
  const progressoPct = totalMembros > 0 ? Math.round((totalEnviados / totalMembros) * 100) : 0;

  return (
    <div className="w-full space-y-4">
      {/* Ajuste de 06/11 (cabeçalhos compactos): o topo é o de todas as telas —
          a setinha de voltar do cabeçalho substituiu a própria; o nome da lista
          é o título (renomear no lápis) e o status fica ao lado dele. */}
      <CabecalhoDaTela
        titulo={
          isEditingNome ? (
            <span className="flex items-center gap-2">
              <input
                autoFocus
                type="text"
                aria-label="Nome da lista"
                value={nomeEditado}
                onChange={e => setNomeEditado(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleSalvarNome(); if (e.key === 'Escape') handleCancelarEdicaoNome(); }}
                className="text-lg font-bold bg-muted border border-primary/40 rounded-md px-2 py-0.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary w-full max-w-sm"
              />
              <button
                onClick={handleSalvarNome}
                disabled={isRenaming}
                className="p-1.5 rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                title="Salvar nome"
              >
                {isRenaming ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
              </button>
              <button
                onClick={handleCancelarEdicaoNome}
                className="p-1.5 rounded-md bg-muted text-muted-foreground hover:bg-muted/80 transition-colors"
                title="Cancelar"
              >
                <X size={16} />
              </button>
            </span>
          ) : (
            lista.nome
          )
        }
        selo={
          <>
            {!isEditingNome && pode('comercial.listas.renomear') && (
              <button
                onClick={handleIniciarEdicaoNome}
                className="p-1 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
                title="Renomear lista"
                aria-label="Renomear lista"
              >
                <Pencil size={15} />
              </button>
            )}
            <span className="whitespace-nowrap rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              Status: <span className="font-medium capitalize">{lista.status.replace('_', ' ')}</span>
            </span>
          </>
        }
      >
        <button onClick={() => setIsAuditoriaOpen(true)} className="flex items-center gap-2 text-sm bg-primary/10 text-primary px-3 py-1.5 rounded-lg hover:bg-primary/20 transition-colors shadow-sm font-medium">
          <History size={16} /> <span className="hidden sm:inline">Auditoria</span>
        </button>
        {pode('comercial.listas.apagar') && (
        <button onClick={() => setConfirmacao('excluir_lista')} className="flex items-center gap-2 text-sm bg-destructive/10 text-destructive px-3 py-1.5 rounded-lg hover:bg-destructive/20 transition-colors shadow-sm font-medium">
          <Trash2 size={16} /> <span className="hidden sm:inline">Excluir</span>
        </button>
        )}
      </CabecalhoDaTela>

      {/* Scorecards */}
      {scorecards && (
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-4">
          <ScoreCard title="Membros" value={scorecards.total_membros} />
          <ScoreCard title="Enviados" value={scorecards.total_enviados} />
          <ScoreCard title="Erros Envio" value={scorecards.total_erros_envio ?? 0} />
          <ScoreCard title="Resposta %" value={`${Number(scorecards.taxa_resposta_pct ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`} />
          <ScoreCard title="Conversão %" value={`${Number(scorecards.taxa_conversao_pct ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`} />
          <ScoreCard title="Custo Disparo" value={new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(scorecards.custo_total_real ?? 0)} />
          <ScoreCard title="Receita" value={new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(scorecards.receita_gerada ?? 0)} />
          <ScoreCard title="Ticket Médio" value={new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(scorecards.ticket_medio ?? 0)} />
          <ScoreCard title="ROI %" value={scorecards.roi_pct != null ? `${scorecards.roi_pct}%` : '—'} />
        </div>
      )}

      {noTeste && (
        <p role="status" className="rounded-xl border border-espiao-borda bg-card p-3 text-sm text-texto">
          {FRASE_NAO_SAI}: dentro do modo espião, “Enviar” e “Disparar” ficam desligados.
        </p>
      )}

      {/* SESSAO-78: o aviso dos clientes sem nome de pessoa ou sem os dados do pedido */}
      {avisos.length > 0 && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl border border-atencao-borda bg-atencao-fundo p-4 text-atencao-texto sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <TriangleAlert aria-hidden size={18} className="mt-0.5 shrink-0" />
            <div className="flex flex-col gap-1 text-sm">
              {avisos.map((linha, i) => (
                <p key={linha} className={i === 0 ? 'font-semibold' : undefined}>
                  {linha}
                </p>
              ))}
              <p className="text-xs">
                {listaEditavel
                  ? 'Corrija o nome ou remova o cliente na tabela. Quem continuar assim não recebe a mensagem.'
                  : 'Quem continuar assim não recebe a mensagem.'}
              </p>
            </div>
          </div>
          {!soProblemas && (
            <button
              type="button"
              onClick={() => setSoProblemas(true)}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-atencao-borda bg-card px-4 text-sm font-semibold text-texto hover:bg-muted"
            >
              <Filter aria-hidden size={16} /> Ver clientes
            </button>
          )}
        </div>
      )}
      {precisaPedido && pedidos.isError && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-danificado-borda bg-danificado-fundo p-3 text-sm text-danificado-texto">
          <span>{pedidos.error.message}</span>
          <button type="button" onClick={() => void pedidos.refetch()} className="min-h-9 font-semibold underline underline-offset-2">
            Tentar de novo
          </button>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Main Content */}
        <div className="flex-1 space-y-6">
          <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
            {/* SESSAO-54: no celular (375) os botões passavam da borda do cartão e o
                "Disparar" ficava cortado — a linha agora quebra. */}
            <div className="p-4 border-b border-border flex flex-wrap gap-2 justify-between items-center bg-muted/20">
              <h3 className="font-semibold">Membros da Lista</h3>
              <div className="flex flex-wrap gap-2 justify-end">
                {isSelectionMode ? (
                  <>
                    <button onClick={() => { setIsSelectionMode(false); setSelectedIds(new Set()); }} className="flex items-center gap-2 text-sm bg-muted text-muted-foreground px-3 py-1.5 rounded-lg hover:bg-muted/80">
                      Cancelar
                    </button>
                    <button onClick={() => setConfirmacao('remover_membros')} disabled={selectedIds.size === 0} className="flex items-center gap-2 text-sm bg-destructive/10 text-destructive px-3 py-1.5 rounded-lg hover:bg-destructive/20 disabled:opacity-50">
                      <Trash2 size={16} /> Remover da lista ({selectedIds.size})
                    </button>
                  </>
                ) : (
                  <>
                    {lista && lista.status !== 'encerrada' && lista.status !== 'disparando' && pode('comercial.listas.membros') && (
                      <button onClick={() => setIsSelectionMode(true)} className="flex items-center gap-2 text-sm bg-destructive/10 text-destructive px-3 py-1.5 rounded-lg hover:bg-destructive/20">
                        <Trash2 size={16} /> Remover
                      </button>
                    )}
                    {pode('comercial.listas.exportar') && (
                    <button onClick={handleExportarCSV} className="flex items-center gap-2 text-sm bg-primary/10 text-primary px-3 py-1.5 rounded-lg hover:bg-primary/20">
                      <Download size={16} /> Exportar CSV
                    </button>
                    )}
                    {!pode('comercial.listas.disparar') ? null : lista.status === 'disparando' ? (
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <div className="flex items-center gap-2 text-sm bg-orange-500/10 text-orange-500 px-3 py-1.5 rounded-lg font-medium">
                          <Loader2 size={16} className="animate-spin" />
                          Disparando... ({totalEnviados}/{totalMembros})
                        </div>
                        <button
                          id="btn-finalizar-disparo"
                          onClick={() => setConfirmacao('parar_disparo')}
                          className="flex items-center gap-2 text-sm bg-yellow-500/10 text-yellow-500 px-3 py-1.5 rounded-lg hover:bg-yellow-500/20 font-medium"
                        >
                          <StopCircle size={16} /> Finalizar disparo
                        </button>
                      </div>
                    ) : lista.status !== 'encerrada' && (
                      <button
                        id="btn-disparar-lista"
                        onClick={() => (temModelo ? setIsDispararOpen(true) : setFaltaModelo(true))}
                        disabled={!DISPARO_LIBERADO || noTeste}
                        title={noTeste ? FRASE_NAO_SAI : DISPARO_LIBERADO ? undefined : MOTIVO_DISPARO_TRAVADO}
                        className="flex items-center gap-2 text-sm bg-primary text-primary-foreground px-3 py-1.5 rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-primary"
                      >
                        <Send size={16} /> Disparar
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
            {soProblemas && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-atencao-fundo px-4 py-2 text-sm text-atencao-texto">
                <span className="flex items-center gap-2 font-medium">
                  <Filter aria-hidden size={14} /> Mostrando só os clientes com problema ({membrosVisiveis.length})
                </span>
                <button
                  type="button"
                  onClick={() => setSoProblemas(false)}
                  className="min-h-9 rounded-md px-2 font-semibold underline underline-offset-2 hover:no-underline"
                >
                  Mostrar todos
                </button>
              </div>
            )}
            <div className="overflow-x-auto max-h-[clamp(24rem,70vh,62rem)]">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50 text-muted-foreground sticky top-0">
                  <tr>
                    {isSelectionMode && (
                      <th className="px-4 py-3 w-12 text-center">
                        <button
                          type="button"
                          onClick={handleToggleSelectAll}
                          className={`w-5 h-5 flex items-center justify-center rounded border transition-colors mx-auto ${
                            membros.length > 0 && selectedIds.size === membros.length
                              ? 'bg-primary border-primary text-primary-foreground'
                              : 'border-border bg-background hover:border-primary/50'
                          }`}
                        >
                          {membros.length > 0 && selectedIds.size === membros.length && <Check size={14} strokeWidth={3} />}
                        </button>
                      </th>
                    )}
                    <th className="px-4 py-3 font-medium">Nome</th>
                    <th className="px-4 py-3 font-medium">Telefone</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Prazo</th>
                    <th className="px-4 py-3 font-medium text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {soProblemas && membrosVisiveis.length === 0 && (
                    <tr>
                      <td colSpan={isSelectionMode ? 6 : 5} className="px-4 py-6 text-center text-sm text-muted-foreground">
                        Nenhum cliente com problema nesta lista.
                      </td>
                    </tr>
                  )}
                  {membrosVisiveis.map(m => (
                    <tr key={m.id} className={`hover:bg-muted/30 ${selectedIds.has(m.id) ? 'bg-primary/5' : ''}`}>
                      {isSelectionMode && (
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleCustomer(m.id)}
                            className={`w-5 h-5 flex items-center justify-center rounded border transition-colors mx-auto ${
                              selectedIds.has(m.id)
                                ? 'bg-primary border-primary text-primary-foreground'
                                : 'border-border bg-background hover:border-primary/50'
                            }`}
                          >
                            {selectedIds.has(m.id) && <Check size={14} strokeWidth={3} />}
                          </button>
                        </td>
                      )}
                      <td className="px-4 py-3">
                        {editandoMembroId === m.id ? (
                          <span className="flex items-center gap-2">
                            <input
                              autoFocus
                              type="text"
                              aria-label={`Nome do cliente ${m.telefone}`}
                              value={nomeMembro}
                              maxLength={120}
                              disabled={salvandoNomeMembro}
                              onChange={(e) => setNomeMembro(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') void salvarNomeMembro(m);
                                if (e.key === 'Escape') setEditandoMembroId(null);
                              }}
                              className="min-h-10 w-full min-w-40 rounded-md border border-primary/40 bg-background px-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                            <button
                              type="button"
                              onClick={() => void salvarNomeMembro(m)}
                              disabled={salvandoNomeMembro}
                              className="inline-flex min-h-10 items-center gap-1 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50"
                            >
                              {salvandoNomeMembro ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Salvar
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditandoMembroId(null)}
                              disabled={salvandoNomeMembro}
                              className="inline-flex min-h-10 items-center rounded-md bg-muted px-3 text-xs text-muted-foreground hover:bg-muted/80"
                            >
                              Cancelar
                            </button>
                          </span>
                        ) : (
                          <span className="flex flex-col gap-1">
                            <span className="flex items-center gap-1">
                              <span className={m.nome_cliente?.trim() ? undefined : 'italic text-muted-foreground'}>
                                {m.nome_cliente?.trim() || 'sem nome'}
                              </span>
                              {/* o lápis só onde o problema é o nome; o resto se resolve removendo */}
                              {problemas.semNome.includes(m.id) && listaEditavel && m.status === 'aguardando_envio' && pode('comercial.listas.corrigir_nome') && (
                                <button
                                  type="button"
                                  onClick={() => iniciarEdicaoMembro(m)}
                                  aria-label={`Corrigir o nome de ${m.nome_cliente?.trim() || m.telefone}`}
                                  title="Corrigir o nome"
                                  className="toque-seguro rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                                >
                                  <Pencil size={14} />
                                </button>
                              )}
                            </span>
                            {problemas.motivos[m.id] && (
                              <span className="flex items-start gap-1 text-xs text-atencao-texto">
                                <TriangleAlert aria-hidden size={12} className="mt-0.5 shrink-0" />
                                {problemas.motivos[m.id].join(' · ')}
                              </span>
                            )}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">{m.telefone}</td>
                      <td className="px-4 py-3">
                        <MembroStatusBadge status={m.status} />
                      </td>
                      <td className="px-4 py-3">
                        <CountdownTimer membro={m} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {m.status === 'aguardando_envio' && pode('comercial.listas.enviar_membro') && (
                          <button
                            onClick={() => handleRegistrarEnvio(m)}
                            disabled={!DISPARO_LIBERADO || enviandoId !== null || noTeste}
                            title={noTeste ? FRASE_NAO_SAI : DISPARO_LIBERADO ? 'Enviar agora' : MOTIVO_DISPARO_TRAVADO}
                            className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded inline-flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {enviandoId === m.id ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}{' '}
                            {enviandoId === m.id ? 'Enviando...' : 'Enviar'}
                          </button>
                        )}
                        {m.status === 'aguardando_resposta' && (
                          <span className="text-xs bg-yellow-500/15 text-yellow-500 border border-yellow-500/25 px-2.5 py-1 rounded-md inline-flex items-center gap-1.5 font-medium select-none">
                            <Clock size={11} /> Aguardando resposta
                          </span>
                        )}
                        {problemas.motivos[m.id] && listaEditavel && !isSelectionMode && pode('comercial.listas.membros') && (
                          <button
                            type="button"
                            onClick={() => removerUm(m)}
                            title="Remover da lista"
                            aria-label={`Remover ${m.nome_cliente?.trim() || m.telefone} da lista`}
                            className="mr-1 text-xs bg-destructive/10 text-destructive hover:bg-destructive/20 px-2 py-1 rounded inline-flex items-center gap-1"
                          >
                            <Trash2 size={12} /> Remover
                          </button>
                        )}
                        <button
                          onClick={() => setMembroAuditoria(m)}
                          title="Ver histórico do cliente"
                          className="text-xs bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground px-2 py-1 rounded inline-flex items-center gap-1 transition-colors"
                        >
                          <History size={12} /> Histórico
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Barra de progresso — visível durante o disparo */}
          {lista.status === 'disparando' && (
            <div className="bg-card border border-border rounded-xl shadow-sm p-4 space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span className="font-medium text-foreground flex items-center gap-2">
                  <Loader2 size={14} className="animate-spin text-orange-500" />
                  Progresso do disparo
                </span>
                <span className="text-muted-foreground">{totalEnviados} de {totalMembros} enviados ({progressoPct}%)</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-primary h-2.5 rounded-full transition-all duration-500"
                  style={{ width: `${progressoPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Banner de lista encerrada */}
          {lista.status === 'encerrada' && (
            <div className="bg-green-500/5 border border-green-500/20 rounded-xl p-4 flex items-center gap-3">
              <Flag size={18} className="text-green-500 shrink-0" />
              <div>
                <p className="font-semibold text-green-500 text-sm">Lista encerrada</p>
                <p className="text-xs text-muted-foreground">Dados consolidados — nenhuma ação adicional será realizada nesta lista.</p>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Direita */}
        <div className="w-full lg:w-80 space-y-4">
          <CartaoMensagem
            lista={lista}
            nomeExemplo={nomeExemplo}
            pedidoExemplo={pedidoExemplo}
            nomeInterleadsExemplo={nomeInterleadsExemplo}
            aguardandoEnvio={totalAguardandoEnvio}
            aoEditar={pode('comercial.listas.mensagem') ? () => setIsMensagemOpen(true) : undefined}
          />

          {/* Botão "Parar contagem" — visível em qualquer status ativo (não encerrado) */}
          {lista.status !== 'encerrada' && lista.status !== 'rascunho' && pode('comercial.listas.disparar') && (
            <button
              id="btn-parar-contagem"
              onClick={() => setConfirmacao('encerrar_lista')}
              className="w-full flex items-center justify-center gap-2 bg-destructive/10 hover:bg-destructive/20 text-destructive py-2.5 rounded-xl text-sm font-medium transition-colors border border-destructive/20"
            >
              <Flag size={16} /> Parar contagem e encerrar lista
            </button>
          )}
        </div>
      </div>

      <AuditoriaModal 
        isOpen={isAuditoriaOpen} 
        onClose={() => setIsAuditoriaOpen(false)} 
        eventos={eventos} 
      />

      <DispararModal
        isOpen={isDispararOpen}
        podeMudarCusto={pode('comercial.listas.custo')}
        onClose={() => setIsDispararOpen(false)}
        totalAguardandoEnvio={totalAguardandoEnvio}
        lista={lista}
        nomeExemplo={nomeExemplo}
        pedidoExemplo={pedidoExemplo}
        nomeInterleadsExemplo={nomeInterleadsExemplo}
        naoRecebem={problemas.naoRecebem.length}
        aoVerClientes={() => {
          setIsDispararOpen(false);
          setSoProblemas(true);
        }}
        onConfirm={async (intervaloSegundos, tarifaAplicada) => {
          await iniciarFila(listaId, intervaloSegundos, pode('comercial.listas.custo') ? tarifaAplicada : undefined);
          await fetchData();
        }}
      />

      {membroAuditoria && (
        <MembroAuditoriaModal
          isOpen={true}
          onClose={() => setMembroAuditoria(null)}
          membro={membroAuditoria}
          eventos={eventos}
        />
      )}

      {isMensagemOpen && (
        <MensagemAtendimentoModal
          lista={lista}
          membros={membros}
          aoFechar={() => setIsMensagemOpen(false)}
          aoSalvar={() => {
            setIsMensagemOpen(false);
            void fetchDataSilent();
          }}
        />
      )}

      <ModalConfirmacao
        aberto={faltaModelo}
        titulo="Escolha o modelo antes de disparar"
        descricao={
          lista.status === 'disparando'
            ? 'Esta lista está disparando sem um modelo escolhido. Pare o disparo e escolha o modelo.'
            : 'O disparo sai pelo WhatsApp oficial com um modelo aprovado pela Meta, e esta lista ainda não tem um.'
        }
        rotuloConfirmar={lista.status === 'disparando' ? 'Entendi' : 'Escolher modelo'}
        aoConfirmar={() => {
          setFaltaModelo(false);
          if (lista.status !== 'disparando') setIsMensagemOpen(true);
        }}
        aoCancelar={() => setFaltaModelo(false)}
      />

      <ModalConfirmacao
        aberto={confirmacao !== null}
        titulo={confirmacao ? CONFIRMACOES[confirmacao].titulo : ''}
        descricao={confirmacao ? CONFIRMACOES[confirmacao].descricao : undefined}
        rotuloConfirmar={confirmacao ? CONFIRMACOES[confirmacao].rotulo : 'Confirmar'}
        perigo={confirmacao ? CONFIRMACOES[confirmacao].perigo : false}
        carregando={confirmando}
        aoConfirmar={handleConfirmar}
        aoCancelar={() => {
          setConfirmacao(null);
          // o "Remover" da linha (SESSAO-78) marca um só sem o modo de seleção
          if (!isSelectionMode) setSelectedIds(new Set());
        }}
      />
    </div>
  );
}

function ScoreCard({ title, value }: { title: string, value: string | number }) {
  return (
    <div className="bg-card border border-border p-3 rounded-xl shadow-sm">
      <p className="text-xs text-muted-foreground font-medium mb-1">{title}</p>
      <p className="text-lg font-bold text-foreground">{value}</p>
    </div>
  );
}

function MembroStatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string, color: string }> = {
    'aguardando_envio': { label: 'Aguardando', color: 'bg-gray-500/10 text-gray-500' },
    'aguardando_resposta': { label: 'Resposta', color: 'bg-yellow-500/10 text-yellow-500' },
    'respondido_aguardando_resultado': { label: 'Em Negociação', color: 'bg-blue-500/10 text-blue-500' },
    'ganho': { label: 'Ganho', color: 'bg-green-500/10 text-green-500' },
    'perdido': { label: 'Perdido', color: 'bg-red-500/10 text-red-500' }
  };
  const cfg = map[status] || { label: status, color: 'bg-gray-500/10 text-gray-500' };
  return <span className={`px-2 py-0.5 rounded text-xs font-medium whitespace-nowrap ${cfg.color}`}>{cfg.label}</span>;
}

function CountdownTimer({ membro }: { membro: ListaDisparoMembro }) {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    let targetDateStr: string | null = null;
    if (membro.status === 'aguardando_resposta') targetDateStr = membro.prazo_resposta_limite;
    if (membro.status === 'respondido_aguardando_resultado') targetDateStr = membro.prazo_resultado_limite;

    if (!targetDateStr) return;

    const targetDate = new Date(targetDateStr);
    
    const update = () => {
      const diff = differenceInSeconds(targetDate, new Date());
      if (diff <= 0) {
        setTimeLeft('Expirado');
      } else {
        const d = Math.floor(diff / (3600 * 24));
        const h = Math.floor((diff % (3600 * 24)) / 3600);
        const m = Math.floor((diff % 3600) / 60);
        setTimeLeft(`${d}d ${h}h ${m}m`);
      }
    };

    update();
    const interval = setInterval(update, 60000); // update every minute
    return () => clearInterval(interval);
  }, [membro]);

  if (membro.status === 'ganho') return <span className="text-green-500 flex items-center gap-1"><CheckCircle2 size={14}/> Finalizado</span>;
  if (membro.status === 'perdido') {
    const motivoLabel: Record<string, string> = {
      'sem_resposta_no_prazo': 'Sem resposta',
      'prazo_resultado_expirado': 'Prazo expirado',
      'negocio_perdido_crm': 'Negócio perdido',
      'erro_envio_mensagem': 'Erro no envio',
      'lista_encerrada_manualmente': 'Lista encerrada',
    };
    const label = membro.motivo_perda ? (motivoLabel[membro.motivo_perda] ?? membro.motivo_perda.replace(/_/g, ' ')) : 'Perdido';
    return <span className="text-red-500 flex items-center gap-1"><XCircle size={14}/> {label}</span>;
  }
  if (!timeLeft) return <span className="text-muted-foreground">-</span>;

  return (
    <span className={`flex items-center gap-1 text-xs font-medium ${timeLeft === 'Expirado' ? 'text-red-500' : 'text-orange-500'}`}>
      <Clock size={12} /> {timeLeft}
    </span>
  );
}
