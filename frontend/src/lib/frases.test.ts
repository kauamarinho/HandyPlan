import { describe, expect, it } from 'vitest'
import { dividirFrases } from './frases'

describe('dividirFrases', () => {
  it('uma frase por vez', () => {
    expect(dividirFrases('Oi! Eu sou o Handy. Posso marcar tarefas e achar horários livres.')).toEqual([
      'Oi!',
      'Eu sou o Handy.',
      'Posso marcar tarefas e achar horários livres.',
    ])
  })

  it('não quebra no meio de horários, exemplos entre aspas nem perguntas citadas', () => {
    expect(dividirFrases('Experimente: "marca academia amanhã às 7h". Ou pergunte "o que eu tenho hoje?".')).toEqual([
      'Experimente: "marca academia amanhã às 7h".',
      'Ou pergunte "o que eu tenho hoje?".',
    ])
    expect(dividirFrases('Pronto! Marquei "Academia" de segunda a sexta, às 18h, a partir de hoje.')).toEqual([
      'Pronto!',
      'Marquei "Academia" de segunda a sexta, às 18h, a partir de hoje.',
    ])
  })

  it('cada linha vira uma frase (listas de dias)', () => {
    expect(dividirFrases('Nos próximos dias você tem 3 tarefas.\nSegunda: Academia às 17h.\nTerça: Inglês às 19h.')).toEqual([
      'Nos próximos dias você tem 3 tarefas.',
      'Segunda: Academia às 17h.',
      'Terça: Inglês às 19h.',
    ])
  })

  it('texto vazio não gera frases', () => {
    expect(dividirFrases('  \n ')).toEqual([])
  })
})
