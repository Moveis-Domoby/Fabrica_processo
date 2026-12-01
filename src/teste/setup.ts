import '@testing-library/jest-dom/vitest'
import { configure } from '@testing-library/react'

// SESSAO-65 (revisão r1): com a suíte inteira em paralelo numa máquina
// carregada, a espera padrão de 1 s do findBy/waitFor estourava em telas que,
// sozinhas, passam em ~0,3 s (cada rodada num arquivo diferente). 4 s de folga
// só pesam quando algo não aparece — o teste certo continua rápido.
configure({ asyncUtilTimeout: 4000 })
