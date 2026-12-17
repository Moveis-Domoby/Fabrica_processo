import type { ReactNode } from 'react'
import { nomeDoNavegador, nomeDoSistema } from './captura'
import type { Aparelho, Navegador, Sistema } from './captura'
import type { EstadoPermissao } from './sala'

/**
 * SESSAO-85 — o que a tela diz quando o microfone ou a câmera não ligam. Cada
 * motivo com o seu texto e o que fazer, no nome do navegador da pessoa. Nunca
 * "o navegador bloqueou" quando não bloqueou. Sem código interno na tela.
 */
const NOME: Record<Aparelho, { o: string; O: string }> = {
  microfone: { o: 'o microfone', O: 'O microfone' },
  camera: { o: 'a câmera', O: 'A câmera' },
}

function juntar(lista: Aparelho[]) {
  return lista.length === 2 ? 'o microfone e a câmera' : NOME[lista[0]].o
}

/** Onde a pessoa acha a permissão do site, no navegador dela. */
export function ondeLiberar(n: Navegador | null, lista: Aparelho[]): string {
  const quais = lista.length === 2 ? 'o Microfone e a Câmera' : lista[0] === 'microfone' ? 'o Microfone' : 'a Câmera'
  switch (n) {
    case 'Chrome':
      return `No Chrome: clique no ícone à esquerda do endereço do site (o desenho de dois controles deslizantes), ative ${quais} e volte para a chamada.`
    case 'Edge':
      return `No Edge: clique no cadeado à esquerda do endereço do site, em “Permissões para este site”, e marque “Permitir” para ${quais}.`
    case 'Opera':
      return `No Opera: clique no cadeado à esquerda do endereço do site, abra “Configurações do site” e permita ${quais}.`
    case 'Firefox':
      return `No Firefox: clique no ícone ${lista.includes('camera') ? 'da câmera' : 'do microfone'} riscado, à esquerda do endereço do site, e tire o bloqueio. Depois toque em “tentar de novo”.`
    case 'Safari':
      return `No Safari: no menu Safari, abra “Ajustes para este site” e permita ${quais}.`
    default:
      return `Clique no cadeado à esquerda do endereço do site e permita ${quais}.`
  }
}

/** Para quem não está vendo a pergunta (ela fica atrás de outra janela ou foi fechada). */
export function ondeAPergunta(n: Navegador | null, lista: Aparelho[]): string {
  switch (n) {
    case 'Firefox':
      return `Não está vendo a pergunta? Clique no ícone ${lista.includes('camera') ? 'da câmera' : 'do microfone'}, à esquerda do endereço do site, para ela aparecer de novo.`
    case 'Chrome':
      return 'Não está vendo a pergunta? Clique no ícone à esquerda do endereço do site (o desenho de dois controles deslizantes) e permita ali.'
    case 'Edge':
    case 'Opera':
      return `Não está vendo a pergunta? No ${n}, clique no cadeado à esquerda do endereço do site e permita ali.`
    case 'Safari':
      return 'Não está vendo a pergunta? No menu Safari, abra “Ajustes para este site” e permita ali.'
    default:
      return 'Não está vendo a pergunta? Clique no cadeado à esquerda do endereço do site e permita ali.'
  }
}

export interface EstadoAparelhos {
  microfone: EstadoPermissao
  camera: EstadoPermissao
  semResposta: boolean
}

/**
 * As linhas de aviso (a ordem: a pergunta aberta primeiro, bem visível; depois
 * um aviso por aparelho que falhou).
 */
export function avisosDosAparelhos(
  s: EstadoAparelhos,
  tentar: (a: Aparelho) => void,
  opcoes: { navegador?: Navegador | null; sistema?: Sistema | null; computador?: boolean; link?: string } = {},
): { chave: string; forte?: boolean; conteudo: ReactNode }[] {
  const n = opcoes.navegador === undefined ? nomeDoNavegador() : opcoes.navegador
  const so = opcoes.sistema === undefined ? nomeDoSistema() : opcoes.sistema
  const onde = opcoes.computador === false ? 'neste aparelho' : 'neste computador'
  const link = opcoes.link ?? 'toque-seguro underline'
  const linhas: { chave: string; forte?: boolean; conteudo: ReactNode }[] = []
  const esperando = (['microfone', 'camera'] as const).filter((a) => s[a] === 'esperando')
  if (esperando.length && s.semResposta) {
    linhas.push({
      chave: 'pergunta',
      forte: true,
      conteudo: (
        <>
          O navegador está pedindo para usar {juntar(esperando)}. Toque em <b>Permitir</b>, no alto da janela.{' '}
          <span className="font-normal">{ondeAPergunta(n, esperando)}</span>
        </>
      ),
    })
  }
  const botao = (a: Aparelho) => (
    <button type="button" className={link} onClick={() => tentar(a)}>
      tentar de novo
    </button>
  )
  const bloqueados = (['microfone', 'camera'] as const).filter((a) => s[a] === 'negado')
  if (bloqueados.length) {
    const resto = bloqueados.includes('microfone') ? (
      <>
        você está <b>só ouvindo</b>
      </>
    ) : (
      <>
        você segue <b>só com áudio</b>
      </>
    )
    linhas.push({
      chave: 'negado',
      conteudo: (
        <>
          O navegador bloqueou {juntar(bloqueados)}: {resto}. {ondeLiberar(n, bloqueados)} Liga sozinho quando liberar
          — ou toque em {botao(bloqueados[0])}.
        </>
      ),
    })
  }
  // SESSAO-85 (adendo do Mac, 17/12): o bloqueio pelo SISTEMA segue o computador
  // da pessoa — quem está no Mac nunca lê "Windows", e o contrário
  const doSistema = (['microfone', 'camera'] as const).filter((a) => s[a] === 'sistema')
  if (doSistema.length) {
    const tela = doSistema.length === 2 ? 'Câmera e depois Microfone' : doSistema[0] === 'camera' ? 'Câmera' : 'Microfone'
    const nav = n ?? 'navegador'
    linhas.push({
      chave: 'sistema',
      conteudo:
        so === 'Mac' ? (
          <>
            O Mac está bloqueando {juntar(doSistema)}. Abra os <b>Ajustes do Sistema</b> → Privacidade e Segurança →{' '}
            {tela}, ligue o {nav} e <b>abra o {nav} de novo</b> (o Mac pede para fechar e abrir). Depois volte para a
            chamada.
          </>
        ) : so === 'Windows' ? (
          <>
            O Windows está bloqueando {juntar(doSistema)}. Abra as <b>Configurações do Windows</b> → Privacidade e
            segurança → {tela}, ative o acesso para os aplicativos e para o navegador, e volte para a chamada (ou toque
            em {botao(doSistema[0])}).
          </>
        ) : (
          <>
            O sistema do aparelho está bloqueando {juntar(doSistema)}. Abra os ajustes de privacidade do aparelho, libere{' '}
            {tela} para o {nav} e volte para a chamada (ou toque em {botao(doSistema[0])}).
          </>
        ),
    })
  }
  for (const a of ['microfone', 'camera'] as const) {
    const st = s[a]
    if (st === 'sem_aparelho') {
      linhas.push({
        chave: `${a}-sem`,
        conteudo:
          a === 'microfone' ? (
            <>Nenhum microfone encontrado {onde}: você está só ouvindo. Conecte um e ele liga sozinho.</>
          ) : (
            <>Nenhuma câmera encontrada {onde}: você segue só com áudio.</>
          ),
      })
    } else if (st === 'ocupado') {
      linhas.push({
        chave: `${a}-ocupado`,
        conteudo: (
          <>
            {NOME[a].O} está sendo usad{a === 'camera' ? 'a' : 'o'} por outro programa (como Teams, Zoom ou WhatsApp).
            Feche o outro programa e toque em {botao(a)}.
          </>
        ),
      })
    } else if (st === 'outro') {
      linhas.push({
        chave: `${a}-outro`,
        conteudo: (
          <>
            {NOME[a].O} não ligou.{' '}
            <button type="button" className={link} onClick={() => tentar(a)}>
              Tente de novo
            </button>
            .
          </>
        ),
      })
    }
  }
  return linhas
}
