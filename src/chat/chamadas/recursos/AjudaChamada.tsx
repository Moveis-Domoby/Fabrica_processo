import { Modal } from '@/componentes/ui'
import { atalhosDoComputador } from './atalhos'

/**
 * SESSAO-72 — a tela "?" da chamada: os atalhos de teclado e o que cada
 * recurso faz — com o LIMITE HONESTO dos rabiscos (o navegador não desenha na
 * área de trabalho de verdade de quem apresenta).
 */
export function AjudaChamada({ aoFechar }: { aoFechar: () => void }) {
  return (
    <Modal aberto aoFechar={(a) => !a && aoFechar()} titulo="Atalhos e recursos da chamada" camada="chamada">
      <div className="flex flex-col gap-4 text-sm text-texto">
        <section aria-label="Atalhos de teclado">
          <h3 className="mb-1 font-semibold">Atalhos de teclado</h3>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            {atalhosDoComputador().map((a) => (
              <div key={a.teclas} className="contents">
                <dt>
                  <kbd className="rounded border border-borda bg-superficie-sutil px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap">{a.teclas}</kbd>
                </dt>
                <dd className="text-texto-suave">{a.faz}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section aria-label="Rabiscos na tela">
          <h3 className="mb-1 font-semibold">Rabiscos na tela compartilhada</h3>
          <p className="text-texto-suave">
            Quem apresenta toca em <b>Permitir rabiscos</b>. Aí todos (e quem apresenta) podem desenhar por cima da tela
            compartilhada, com a caneta do alto da tela. O traço some sozinho em 6 segundos; quem apresenta pode apagar tudo
            e desligar quando quiser.
          </p>
          <p className="mt-1 text-texto-suave">
            <b>Limite:</b> os rabiscos aparecem só dentro da chamada. O navegador não consegue desenhar na área de trabalho
            de verdade de quem apresenta — quem apresenta vê os rabiscos no quadradinho “Você está apresentando” ou na visão
            grande da própria tela, aqui na chamada.
          </p>
        </section>
        <section aria-label="Outros recursos">
          <h3 className="mb-1 font-semibold">Outros recursos</h3>
          <ul className="list-disc pl-5 text-texto-suave">
            <li>O chat da chamada é a conversa de sempre: quem não está na chamada vê as mensagens normalmente.</li>
            <li>Fixar alguém em destaque vale só para você. Grade mostra todos do mesmo tamanho; Quem fala dá destaque a quem está falando.</li>
            <li>Quem administra o grupo pode silenciar alguém (a pessoa liga o microfone de novo quando quiser), silenciar todos, abaixar todas as mãos e tirar alguém da chamada — a pessoa continua no grupo.</li>
            <li>Falou com o microfone desligado? Aparece o aviso “Você está no mudo”.</li>
          </ul>
        </section>
      </div>
    </Modal>
  )
}
