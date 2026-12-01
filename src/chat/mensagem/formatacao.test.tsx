import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { TextoFormatado } from './formatacao'
import { blocosDoTexto, enderecoSeguro } from './formatacaoRegras'
import { duracaoCurta, previaDoTipo } from './previa'

function html(texto: string) {
  return render(<TextoFormatado texto={texto} />).container
}

describe('formatação estilo WhatsApp (SESSAO-60)', () => {
  it('negrito, itálico, tachado e monoespaçado', () => {
    const c = html('*forte* _leve_ ~riscado~ ```mono``` `cod`')
    expect(c.querySelector('strong')?.textContent).toBe('forte')
    expect(c.querySelector('em')?.textContent).toBe('leve')
    expect(c.querySelector('s')?.textContent).toBe('riscado')
    expect([...c.querySelectorAll('code')].map((e) => e.textContent)).toEqual(['mono', 'cod'])
  })

  it('marcador no meio da palavra ou com espaço não formata (2*3*4, * solto *)', () => {
    const c = html('2*3*4 e * solto * e nome_do_arquivo_x')
    expect(c.querySelector('strong')).toBeNull()
    expect(c.querySelector('em')).toBeNull()
    expect(c.textContent).toBe('2*3*4 e * solto * e nome_do_arquivo_x')
  })

  it('link vira <a> em nova aba, sem a pontuação do fim; www ganha https', () => {
    const c = html('veja https://domoby.com.br/x?a=1. e www.exemplo.com!')
    const links = [...c.querySelectorAll('a')]
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      'https://domoby.com.br/x?a=1',
      'https://www.exemplo.com/',
    ])
    expect(links.every((a) => a.target === '_blank' && a.rel === 'noopener noreferrer')).toBe(true)
    expect(c.textContent).toBe('veja https://domoby.com.br/x?a=1. e www.exemplo.com!')
  })

  it('HTML do usuário NÃO vira HTML (fica texto) e javascript: não vira link', () => {
    const c = html('<img src=x onerror=alert(1)> <b>oi</b> javascript:alert(1)')
    expect(c.querySelector('img')).toBeNull()
    expect(c.querySelector('b')).toBeNull()
    expect(c.querySelector('a')).toBeNull()
    expect(c.textContent).toContain('<img src=x onerror=alert(1)>')
    expect(enderecoSeguro('javascript:alert(1)')).toBeNull()
  })

  it('listas com "- " e "1. ", citação com "> " e bloco de código', () => {
    const blocos = blocosDoTexto('Itens:\n- parafuso\n- dobradiça\n1. cortar\n2. furar\n> citado\n```\nlinha *crua*\n```')
    expect(blocos.map((b) => b.tipo)).toEqual(['paragrafo', 'lista', 'lista', 'citacao', 'codigo'])
    const c = html('- a\n- b\n\n3. três\n4. quatro\n> nota')
    expect(c.querySelectorAll('ul li')).toHaveLength(2)
    expect(c.querySelector('ol')?.getAttribute('start')).toBe('3')
    expect(c.querySelector('blockquote')?.textContent).toBe('nota')
  })

  it('negrito de linha inteira (*Atenção*) não vira item de lista', () => {
    const c = html('*Atenção*')
    expect(c.querySelector('ul')).toBeNull()
    expect(c.querySelector('strong')?.textContent).toBe('Atenção')
  })
})

describe('a prévia por tipo (um lugar só)', () => {
  it('cada tipo com o seu texto', () => {
    expect(previaDoTipo({ tipo: 'audio', texto: '', previaDados: { duracao_s: 42 } })).toBe('🎤 Áudio 0:42')
    expect(previaDoTipo({ tipo: 'anexo', texto: '', previaDados: { imagem: true } })).toBe('📷 Foto')
    expect(previaDoTipo({ tipo: 'anexo', texto: 'olha', previaDados: { nome: 'relatorio.pdf' } })).toBe('📄 relatorio.pdf olha')
    expect(previaDoTipo({ tipo: 'figurinha', texto: '' })).toBe('Figurinha')
    expect(previaDoTipo({ tipo: 'enquete', texto: 'Almoço às 12h?' })).toBe('📊 Enquete: Almoço às 12h?')
    expect(previaDoTipo({ tipo: 'chamada', texto: '', previaDados: { situacao: 'perdida' } })).toBe('📞 Chamada perdida')
    // SESSAO-66: a prévia sem as marcas da formatação
    expect(previaDoTipo({ tipo: 'texto', texto: 'confere a *FURAÇÃO* e o _PCP_ ~hoje~' })).toBe('confere a FURAÇÃO e o PCP hoje')
    expect(previaDoTipo({ tipo: 'texto', texto: '```npm run``` ok' })).toBe('npm run ok')
    expect(previaDoTipo({ tipo: 'texto', texto: '2 * 3 = 6' })).toBe('2 * 3 = 6')
    expect(previaDoTipo({ tipo: 'chamada', texto: '', previaDados: { video: true, duracao_s: 190 } })).toBe('📹 Chamada de vídeo · 3 min')
    expect(previaDoTipo({ tipo: 'texto', texto: 'oi', apagada: true })).toBe('🚫 Mensagem apagada')
    expect(duracaoCurta(605)).toBe('10:05')
  })
})
