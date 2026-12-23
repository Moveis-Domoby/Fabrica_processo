import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, MinusCircle, Plus, Search, Trash2 } from 'lucide-react'
import { Botao, Campo, Modal } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import type { ContatoDeTeste, SituacaoAviso } from '../../../supabase/functions/_shared/aviso-entrega-puro.ts'
import { formasDoTelefone, telefoneValido } from '../../../supabase/functions/_shared/interleads-puro.ts'
import { buscarClientesDoTeste } from './api'
import { formatarTelefone } from './situacao'

/**
 * SESSAO-87: os pedaços da SITUAÇÃO da mensagem da véspera (SESSAO-80), mudados de
 * lugar sem reescrever a regra: a situação mora em Configurações › Integrações e a
 * configuração continua em Mensagens de entrega — as duas telas usam estes pedaços
 * (o texto da situação, a janela dos contatos de teste e o texto da produção).
 */
export function SituacaoAtual({ situacao }: { situacao: SituacaoAviso }) {
  const Icone = situacao === 'producao' ? CheckCircle2 : situacao === 'teste' ? AlertTriangle : MinusCircle
  const cor = situacao === 'producao' ? 'text-perfeito-texto' : situacao === 'teste' ? 'text-atencao-texto' : 'text-texto-suave'
  const texto =
    situacao === 'producao'
      ? 'Produção: todos os clientes da rota de amanhã recebem'
      : situacao === 'teste'
        ? 'Teste: só os contatos de teste recebem'
        : 'Desligada: nenhuma mensagem sai'
  return (
    <p className={cn('flex items-center gap-2 font-medium', cor)}>
      <Icone aria-hidden className="size-5 shrink-0" />
      {texto}
    </p>
  )
}

export function ModalTeste({
  contatos,
  ligando,
  salvando,
  aoFechar,
  aoConfirmar,
}: {
  contatos: ContatoDeTeste[]
  ligando: boolean
  salvando: boolean
  aoFechar: () => void
  aoConfirmar: (c: ContatoDeTeste[]) => void
}) {
  const [lista, setLista] = useState<ContatoDeTeste[]>(contatos)
  const [numero, setNumero] = useState('')
  const [busca, setBusca] = useState('')
  const [pagina, setPagina] = useState(0)
  const cheio = lista.length >= 3
  const buscaAtiva = busca.trim().length >= 2
  const clientes = useQuery({
    queryKey: ['aviso-entrega-clientes', busca.trim(), pagina],
    queryFn: () => buscarClientesDoTeste(busca.trim(), pagina * 10),
    enabled: buscaAtiva,
    staleTime: 60_000,
  })
  const jaTem = (t: string) => lista.some((x) => formasDoTelefone(x.telefone).includes(formasDoTelefone(t)[0] ?? ''))
  const adicionar = (c: ContatoDeTeste) => {
    if (cheio || jaTem(c.telefone)) return
    setLista([...lista, c])
  }
  const numeroValido = telefoneValido(numero) && /^[1-9]\d[6-9]/.test(formasDoTelefone(numero)[0] ?? '')
  return (
    <Modal
      aberto
      aoFechar={(a) => !a && !salvando && aoFechar()}
      titulo={ligando ? 'Ligar o teste' : 'Contatos de teste'}
      descricao="Até 3 contatos. Só eles recebem a mensagem enquanto a situação estiver em Teste."
      tamanho="galpao"
      rodape={
        <>
          <Botao variante="secundaria" tamanho="lg" disabled={salvando} onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="lg" carregando={salvando} disabled={!lista.length} onClick={() => aoConfirmar(lista)}>
            {ligando ? 'Ligar o teste' : 'Salvar contatos'}
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <ul aria-label="Contatos escolhidos" className="flex flex-col gap-2">
          {lista.map((x) => (
            <li key={x.telefone} className="flex items-center gap-2 rounded-dm border border-borda p-2 text-sm">
              <span className="min-w-0 flex-1 truncate text-texto">
                {x.nome ? `${x.nome} · ` : ''}
                {formatarTelefone(x.telefone)}
              </span>
              <button
                type="button"
                aria-label={`Tirar ${x.nome ?? x.telefone}`}
                className="toque-seguro rounded-dm p-2 text-texto-suave hover:bg-superficie-sutil"
                onClick={() => setLista(lista.filter((y) => y !== x))}
              >
                <Trash2 aria-hidden className="size-4" />
              </button>
            </li>
          ))}
          {!lista.length && <li className="text-sm text-texto-suave">Nenhum contato ainda.</li>}
        </ul>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Campo
              rotulo="Digitar um número"
              inputMode="tel"
              placeholder="(84) 99999-0000"
              value={numero}
              disabled={cheio}
              erro={numero && !numeroValido ? 'Digite um celular com DDD.' : undefined}
              onChange={(e) => setNumero(e.target.value)}
            />
          </div>
          <Botao
            variante="secundaria"
            disabled={cheio || !numeroValido}
            onClick={() => {
              adicionar({ telefone: formasDoTelefone(numero)[0] ?? numero })
              setNumero('')
            }}
          >
            <Plus aria-hidden className="size-4" /> Adicionar
          </Botao>
        </div>
        <div className="flex flex-col gap-2">
          <Campo
            rotulo="Ou buscar um cliente da base"
            type="search"
            placeholder="Nome ou telefone"
            prefixo={<Search />}
            value={busca}
            disabled={cheio}
            onChange={(e) => {
              setBusca(e.target.value)
              setPagina(0)
            }}
          />
          {buscaAtiva && clientes.isFetching && (
            <p role="status" className="text-sm text-texto-suave">
              Buscando…
            </p>
          )}
          {clientes.data && (
            <ul aria-label="Clientes achados" className="flex flex-col gap-1">
              {clientes.data.itens.map((cl) => (
                <li key={cl.id}>
                  <button
                    type="button"
                    disabled={cheio || jaTem(cl.telefone)}
                    onClick={() => adicionar({ telefone: cl.telefone, nome: cl.nome })}
                    className="flex min-h-toque-md w-full items-center gap-2 rounded-dm border border-borda px-3 text-left text-sm hover:bg-superficie-sutil disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="min-w-0 flex-1 truncate text-texto">{cl.nome}</span>
                    <span className="text-texto-suave">{formatarTelefone(cl.telefone)}</span>
                  </button>
                </li>
              ))}
              {!clientes.data.itens.length && <li className="text-sm text-texto-suave">Nenhum cliente com celular achado.</li>}
            </ul>
          )}
          {clientes.data && (pagina > 0 || clientes.data.mais) && (
            <div className="flex gap-2">
              <Botao variante="fantasma" tamanho="sm" disabled={pagina === 0} onClick={() => setPagina(pagina - 1)}>
                Anteriores
              </Botao>
              <Botao variante="fantasma" tamanho="sm" disabled={!clientes.data.mais} onClick={() => setPagina(pagina + 1)}>
                Próximos
              </Botao>
            </div>
          )}
        </div>
        {cheio && <p className="text-sm text-texto-suave">Já são 3 contatos. Tire um para pôr outro.</p>}
      </div>
    </Modal>
  )
}
