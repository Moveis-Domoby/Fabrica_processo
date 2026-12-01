import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/supabase', () => ({ supabase: { storage: { from: () => ({}) }, auth: {} } }))
import { jaExiste } from './armario'

/** Revisão r1: o "já existe" que o armário manda como 400 é reconhecido pelo corpo. */
describe('o reenvio de um arquivo que já subiu', () => {
  it('reconhece o "já existe" no corpo (409 dentro de um 400) e não confunde com recusa', () => {
    expect(jaExiste('{"statusCode":"409","error":"Duplicate","message":"The resource already exists"}')).toBe(true)
    expect(jaExiste('{"statusCode":409,"error":"Duplicate"}')).toBe(true)
    expect(jaExiste('{"statusCode":"403","error":"Unauthorized","message":"new row violates row-level security policy"}')).toBe(false)
    expect(jaExiste('')).toBe(false)
  })
})
