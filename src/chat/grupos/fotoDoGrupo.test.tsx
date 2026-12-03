import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, configure, render, screen, waitFor } from '@testing-library/react'
import { QueryClient } from '@tanstack/react-query'
import type { ConversaResumo } from '../tipos'
import { chaveConversa, chaveConversas } from '../consultas'
import { espalharFotoDoGrupo, esquecerFotos, useFotoDoGrupo } from './fotoGrupo'

configure({ asyncUtilTimeout: 6000 })

/**
 * SESSAO-69 (o dono: "adicionei uma foto de perfil no grupo, porém ela não
 * apareceu nem recarregando a página"). A causa de produção era a permissão
 * do armário (o link voltava 400). Aqui, o caminho inteiro na tela:
 *  - trocar a foto põe o caminho NOVO na lista e no cabeçalho na hora; remover tira;
 *  - o link é guardado por caminho: a foto nova pede o link DELA (nada de foto velha presa);
 *  - o link que falha tenta de novo uma vez sozinho e aparece.
 */
const armario = vi.hoisted(() => ({ falhar: 0, pedidos: [] as string[][] }))
vi.mock('@/lib/supabase', () => ({
  supabase: {
    storage: {
      from: () => ({
        createSignedUrls: async (caminhos: string[]) => {
          armario.pedidos.push(caminhos)
          if (armario.falhar > 0) {
            armario.falhar -= 1
            return { data: null, error: { message: 'permission denied for function fn_chat_figurinha_pode_ler' } }
          }
          return { data: caminhos.map((c) => ({ path: c, signedUrl: `https://armario/${c}?t=1`, error: null })), error: null }
        },
      }),
    },
  },
}))

afterEach(() => {
  cleanup()
  esquecerFotos()
  armario.falhar = 0
  armario.pedidos = []
})

const resumo = (foto: string | null): ConversaResumo =>
  ({ conversa_id: 7, tipo: 'canal', titulo: 'Montagem', foto_caminho: foto, fixada_em: null, nao_lidas: 0 }) as unknown as ConversaResumo

function Foto({ caminho }: { caminho: string | null }) {
  const url = useFotoDoGrupo(caminho)
  return <span data-testid="foto">{url ?? 'sem foto'}</span>
}

describe('a foto do grupo (SESSAO-69)', () => {
  it('trocar põe o caminho novo na lista e no cabeçalho na hora; remover tira', () => {
    const cliente = new QueryClient()
    cliente.setQueryData(chaveConversas('eu'), { pages: [{ itens: [resumo('7/grupo/velha.webp')], totalNaoLidas: 0 }], pageParams: [null] })
    cliente.setQueryData(chaveConversa('eu', 7), resumo('7/grupo/velha.webp'))
    espalharFotoDoGrupo(cliente, 'eu', 7, '7/grupo/nova.webp')
    const lista = cliente.getQueryData<{ pages: { itens: ConversaResumo[] }[] }>(chaveConversas('eu'))
    expect(lista?.pages[0].itens[0].foto_caminho).toBe('7/grupo/nova.webp')
    expect(cliente.getQueryData<ConversaResumo>(chaveConversa('eu', 7))?.foto_caminho).toBe('7/grupo/nova.webp')
    espalharFotoDoGrupo(cliente, 'eu', 7, null)
    expect(cliente.getQueryData<ConversaResumo>(chaveConversa('eu', 7))?.foto_caminho).toBeNull()
  })

  it('a foto nova pede o link DELA — o link da velha não fica preso', async () => {
    const { rerender } = render(<Foto caminho="7/grupo/velha.webp" />)
    await waitFor(() => expect(screen.getByTestId('foto').textContent).toContain('velha.webp'))
    rerender(<Foto caminho="7/grupo/nova.webp" />)
    await waitFor(() => expect(screen.getByTestId('foto').textContent).toContain('nova.webp'))
    expect(armario.pedidos.flat()).toEqual(['7/grupo/velha.webp', '7/grupo/nova.webp'])
    rerender(<Foto caminho={null} />)
    expect(screen.getByTestId('foto').textContent).toBe('sem foto')
  })

  it('o link que falhou tenta de novo uma vez sozinho e a foto aparece', async () => {
    armario.falhar = 1
    render(<Foto caminho="7/grupo/nova.webp" />)
    await act(async () => {
      await new Promise((r) => setTimeout(r, 100))
    })
    expect(screen.getByTestId('foto').textContent).toBe('sem foto')
    await waitFor(() => expect(screen.getByTestId('foto').textContent).toContain('nova.webp'))
    expect(armario.pedidos.length).toBe(2)
  })
})
