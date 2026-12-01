import { registrarBotaoGravar, registrarSeloGravacao } from '../encaixeGravacao'
import { BotaoGravar } from './BotaoGravar'
import { SeloGravacao } from './SeloGravacao'

/**
 * SESSAO-64: liga a gravação nos encaixes que a tela da chamada deixou (o
 * botão na barra e o selo no alto). Importado no topo de TelaChamada.tsx:
 * entra no pedaço da chamada — o gravador de verdade só baixa no toque.
 */
registrarBotaoGravar(BotaoGravar)
registrarSeloGravacao(SeloGravacao)
