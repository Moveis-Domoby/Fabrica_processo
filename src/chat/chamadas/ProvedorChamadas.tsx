import { Suspense, lazy, useState } from 'react'
import type { ComponentType, ReactNode } from 'react'
import { useLocation } from 'react-router'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { useRecursosChat } from '../recursos'
import { ContextoChamadas } from './contexto'
import type { EstadoChamadas } from './contexto'
import type { ServicoChamadas } from './servico'

/**
 * As chamadas de voz e vídeo (SESSAO-63) — o provedor fica na RAIZ do app,
 * acima das rotas: a chamada continua enquanto a pessoa navega (janelinha
 * minimizada) e o telefone toca em qualquer tela autenticada, inclusive no
 * tablet do setor (provisória — o tablet participa do chat). Não toca no Modo
 * TV (é de olhar).
 *
 * ↩️ SESSAO-68 (o dono, 02/12): com a chave "Chamadas" de Configurações → Chat
 * desligada, nada disto monta (nenhum ouvinte, nenhum pedaço baixado). O
 * tablet do setor só toca nas chamadas do GRUPO dele (o banco não deixa ligar
 * para ele em particular; aqui a particular é ignorada por garantia) e vê os
 * botões grandes. Atender uma chamada nova durante outra põe a atual EM
 * ESPERA (no máximo uma); dá para alternar e encerrar qualquer uma.
 *
 * Peso: aqui só o estado e o ouvido no canal PESSOAL que já existe (zero
 * canal novo, zero leitura). A janela "recebendo" e a tela da chamada (com a
 * biblioteca do LiveKit) são pedaços próprios, baixados quando a chamada toca
 * ou começa — e o "tocando" já pré-carrega a tela da chamada.
 *
 * SESSAO-68 (portão de qualidade — o peso): aqui fica só a CASCA, no pacote
 * inicial; o motor (ProvedorLigado.tsx) é um pedaço próprio, baixado só com a
 * chave ligada, e roda AO LADO das telas do app (não por fora delas) — baixar
 * o motor não remonta a plataforma.
 */
const ProvedorLigado = lazy(() => import('./ProvedorLigado'))

export function ProvedorChamadas({
  children,
  servico,
  telaChamada,
}: {
  children: ReactNode
  servico?: ServicoChamadas
  /** Só nos testes de tela: troca a tela da chamada (a do LiveKit) por outra. */
  telaChamada?: ComponentType
}) {
  const { perfil } = useSessao()
  const { pathname } = useLocation()
  const recursos = useRecursosChat()
  const [valor, setValor] = useState<EstadoChamadas | null>(null)
  const eu = perfil?.id ?? ''
  const ligado = Boolean(eu) && recursos.chamadas && !pathname.startsWith('/dashboards/modo-tv')
  return (
    <ContextoChamadas.Provider value={ligado ? valor : null}>
      {children}
      {ligado && (
        <Suspense fallback={null}>
          <ProvedorLigado
            key={eu}
            eu={eu}
            souTablet={perfil?.conta_tablet === true}
            servico={servico}
            Tela={telaChamada}
            aoValor={setValor}
          />
        </Suspense>
      )}
    </ContextoChamadas.Provider>
  )
}
