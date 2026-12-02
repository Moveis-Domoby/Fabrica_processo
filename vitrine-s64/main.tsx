/* eslint-disable react-refresh/only-export-components -- vitrine de desenvolvimento: um arquivo de entrada só */
/**
 * VITRINE DA SESSAO-64 — a GRAVAÇÃO das chamadas (só no servidor de
 * desenvolvimento). É a vitrine das chamadas (SESSAO-63) com a gravação
 * ligada: o botão "Gravar", a janela, o selo, o gravador e o envio em partes
 * SÃO OS DE VERDADE; o banco e a função são falsos (entre abas) e o "Google
 * Drive + n8n" é o servidor falso local que grava o arquivo no disco
 * (vitrine-s64/servidorGoogleFalso.ts). ?plano=b manda as partes pelo plano B;
 * ?formato=webm obriga o caminho do WebM.
 *
 * Da SESSAO-63:
 * Abra /vitrine-s64/index.html?quem=ana numa aba e ?quem=bia noutra (e
 * ?quem=caio para o grupo). Os botões de chamada, a janela "recebendo", a tela
 * da chamada e a janelinha minimizada são OS DE VERDADE; só o banco e a função
 * são falsos (entre abas), e a mídia vai pelo servidor LiveKit local.
 */
import '../vitrine-s63/midiaFalsa'
import { StrictMode, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Link, Route, Routes } from 'react-router'
import '@fontsource-variable/inter/wght.css'
import '@fontsource/poppins/latin-600.css'
import '../src/estilos/global.css'
import { forcarWebm } from '../src/chat/chamadas/gravacao/regras'
import { trocarServicoGravacao } from '../src/chat/chamadas/gravacao/servico'
import { criarServicoGravacaoFalso } from './servicoGravacaoFalso'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ConfigChamadas } from '../src/paginas/ConfigChamadas'

const consultas = new QueryClient()
// SESSAO-68: as chamadas e a gravação só montam com as chaves ligadas (o app recebe na abertura)
definirRecursos(consultas, { chamadas: true, gravacao: true, avisos: true })
import { ProvedorNotificacao } from '../src/componentes/ui'
import { ContextoSessao } from '../src/autenticacao/sessao-contexto'
import type { EstadoSessao } from '../src/autenticacao/sessao-contexto'
import { ProvedorChamadas } from '../src/chat/chamadas/ProvedorChamadas'
import { definirRecursos } from '../src/chat/recursos'
import { BotoesChamada } from '../src/chat/chamadas/BotoesChamada'
import { AvatarChat } from '../src/chat/componentes/AvatarChat'
import { CONVERSAS, PESSOAS, criarServicoFalso } from '../vitrine-s63/servicoFalso'

const quem = new URLSearchParams(location.search).get('quem') ?? 'ana'
const eu = PESSOAS[quem] ?? PESSOAS.ana
const params = new URLSearchParams(location.search)
forcarWebm(params.get('formato') === 'webm')
// ?semgravador=1: um navegador que não grava (o botão aparece desabilitado com a explicação)
if (params.get('semgravador') === '1') (window as unknown as { MediaRecorder?: unknown }).MediaRecorder = undefined
trocarServicoGravacao(criarServicoGravacaoFalso(quem, { planoB: params.get('plano') === 'b' }))

function tituloDe(c: (typeof CONVERSAS)[number]) {
  if (c.tipo !== 'particular') return c.nome ?? ''
  const outro = c.membros.find((m) => m !== quem) ?? ''
  return PESSOAS[outro]?.nome ?? ''
}

function Conversas() {
  const minhas = CONVERSAS.filter((c) => c.membros.includes(quem))
  return (
    <ul className="flex flex-col gap-2">
      {minhas.map((c) => (
        <li
          key={c.conversa_id}
          className="flex items-center gap-2 rounded-dm border border-borda bg-superficie px-3 py-2"
        >
          <AvatarChat tipo={c.tipo as 'canal' | 'particular' | 'avisos'} nome={tituloDe(c)} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-texto">{tituloDe(c)}</p>
            <p className="truncate text-xs text-texto-suave">
              {c.tipo === 'particular'
                ? 'Conversa particular'
                : c.tipo === 'avisos'
                  ? 'Avisos (sem chamada)'
                  : `${c.membros.length} pessoas`}
            </p>
          </div>
          <BotoesChamada
            conversa={{
              conversa_id: c.conversa_id,
              tipo: c.tipo,
              titulo: tituloDe(c),
              foto_caminho: null,
              pode_ligar: c.tipo !== 'avisos',
              chamadas: 'todos',
            }}
          />
        </li>
      ))}
    </ul>
  )
}

function OutraTela() {
  return (
    <div className="rounded-dm border border-borda bg-superficie p-4 text-sm text-texto">
      <p className="font-semibold">Outra tela da plataforma</p>
      <p className="mt-1 text-texto-suave">
        A chamada continua na janelinha: dá para arrastar, voltar à tela cheia ou sair.
      </p>
      <p className="mt-3 h-[60vh] rounded-dm bg-superficie-sutil p-3">Conteúdo da tela…</p>
    </div>
  )
}

function Vitrine() {
  const servico = useMemo(() => criarServicoFalso(quem), [])
  const sessao = useMemo(
    () =>
      ({
        carregando: false,
        sessao: null,
        perfil: { id: eu.id, nome: eu.nome, papel: 'operador' },
        vinculos: [],
        ehLider: false,
        recarregarPerfil: async () => undefined,
        sair: async () => undefined,
      }) as unknown as EstadoSessao,
    [],
  )
  return (
    <ContextoSessao.Provider value={sessao}>
      <ProvedorNotificacao>
        <HashRouter>
          <ProvedorChamadas servico={servico}>
            <div className="min-h-dvh bg-fundo">
              <header className="flex flex-wrap items-center gap-3 bg-grafite-700 px-4 py-2 text-white">
                <span className="font-semibold">Vitrine da gravação · você é {eu.nome}</span>
                <nav className="flex gap-2 text-sm">
                  <Link className="rounded bg-grafite-800 px-2 py-1" to="/">
                    Conversas
                  </Link>
                  <Link className="rounded bg-grafite-800 px-2 py-1" to="/outra-tela">
                    Outra tela
                  </Link>
                  <Link className="rounded bg-grafite-800 px-2 py-1" to="/config">
                    Configurações (só ver)
                  </Link>
                </nav>
              </header>
              <main className="mx-auto max-w-xl p-4">
                <Routes>
                  <Route path="/" element={<Conversas />} />
                  <Route path="/outra-tela" element={<OutraTela />} />
                  <Route
                    path="/config"
                    element={
                      <QueryClientProvider client={consultas}>
                        <ConfigChamadas />
                      </QueryClientProvider>
                    }
                  />
                </Routes>
              </main>
            </div>
          </ProvedorChamadas>
        </HashRouter>
      </ProvedorNotificacao>
    </ContextoSessao.Provider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={consultas}>
      <Vitrine />
    </QueryClientProvider>
  </StrictMode>,
)
