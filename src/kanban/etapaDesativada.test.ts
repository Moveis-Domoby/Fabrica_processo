import { describe, expect, it } from 'vitest'
import { avisarFimDeLinha, nomeDeFimDeLinha } from './etapaDesativada'

describe('o nome de fim de linha da etapa (SESSAO-79)', () => {
  it('reconhece entregue, retirado, expedido, finalizado e parecidos, com acento e maiúscula', () => {
    for (const nome of ['ENTREGUE', 'Retirado pelo cliente', 'Expedida', 'Finalizado', 'Concluída', 'Encerrado', 'Despachado']) {
      expect(nomeDeFimDeLinha(nome), nome).toBe(true)
    }
  })
  it('não confunde com as etapas comuns', () => {
    for (const nome of ['A LIMPAR', 'EMBALANDO', 'EXPEDIÇÃO', 'PARADO', 'Em entrega de material', 'Entrega']) {
      expect(nomeDeFimDeLinha(nome), nome).toBe(false)
    }
  })
  it('só avisa no setor de produção e quando a etapa não conclui a produção', () => {
    expect(avisarFimDeLinha({ nome: 'ENTREGUE', papelDoSetor: 'producao', concluiProducao: false })).toBe(true)
    expect(avisarFimDeLinha({ nome: 'ENTREGUE', papelDoSetor: 'producao', concluiProducao: true })).toBe(false)
    expect(avisarFimDeLinha({ nome: 'ENTREGUE', papelDoSetor: 'terminal', concluiProducao: false })).toBe(false)
    expect(avisarFimDeLinha({ nome: 'A LIMPAR', papelDoSetor: 'producao', concluiProducao: false })).toBe(false)
  })
})
