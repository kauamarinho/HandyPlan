import { describe, expect, it } from 'vitest'
import { comFuso, idsMarcados, lerLinha, paraLinha } from './linhas'

// 14/11/2026, 10:20 (hora local)
const agora = new Date(2026, 10, 14, 10, 20)

describe('lerLinha', () => {
  it('lê data, hora e duração', () => {
    const t = lerLinha('- [ ] Dentista @2026-11-20 15:30 45min', agora)!
    expect(t.titulo).toBe('Dentista')
    expect(t.inicio).toEqual(new Date(2026, 10, 20, 15, 30))
    expect(t.duracaoMin).toBe(45)
  })

  it('sem data nem hora: hoje, na próxima hora cheia, 60 minutos', () => {
    const t = lerLinha('- [ ] Estudar Java', agora)!
    expect(t.inicio).toEqual(new Date(2026, 10, 14, 11, 0))
    expect(t.duracaoMin).toBe(60)
  })

  it('às 23h30, sem data nem hora, vai para a 0h de amanhã (e não para a 0h de hoje, que já passou)', () => {
    const t = lerLinha('- [ ] Tomar remédio', new Date(2026, 10, 14, 23, 30))!
    expect(t.inicio).toEqual(new Date(2026, 10, 15, 0, 0))
  })

  it('só a hora: hoje naquela hora; só a data: às 9h', () => {
    expect(lerLinha('Treino 7:00', agora)!.inicio).toEqual(new Date(2026, 10, 14, 7, 0))
    expect(lerLinha('Mercado @2026-11-15', agora)!.inicio).toEqual(new Date(2026, 10, 15, 9, 0))
  })

  it('entende 1h e 1h30 como duração', () => {
    expect(lerLinha('Reunião 1h', agora)!.duracaoMin).toBe(60)
    expect(lerLinha('Aula 1h30', agora)!.duracaoMin).toBe(90)
  })

  it('ignora linha vazia e linha que já foi enviada', () => {
    expect(lerLinha('- [ ] ', agora)).toBeNull()
    expect(lerLinha('- [ ] Dentista <!-- handy:12 -->', agora)).toBeNull()
  })
})

describe('linhas do Handy', () => {
  it('escreve a tarefa como item com a marca e a lê de volta', () => {
    const linha = paraLinha({ id: 7, titulo: 'Dentista', inicio: '2026-11-14T15:00:00-03:00', duracaoMin: 45, status: 'PENDENTE' })
    expect(linha).toBe('- [ ] 15:00 Dentista (45 min) <!-- handy:7 -->')
    expect(idsMarcados(linha)).toEqual([])
    expect(idsMarcados(linha.replace('[ ]', '[x]'))).toEqual([7])
  })

  it('só conta caixas marcadas que têm a marca do Handy', () => {
    const nota = ['- [x] feito sem marca', '- [x] A <!-- handy:1 -->', '- [ ] B <!-- handy:2 -->', '- [X] C <!-- handy:3 -->'].join('\n')
    expect(idsMarcados(nota)).toEqual([1, 3])
  })

  it('a data local sai com o fuso do computador', () => {
    expect(comFuso(new Date(2026, 10, 14, 9, 5))).toMatch(/^2026-11-14T09:05:00[+-]\d{2}:\d{2}$/)
  })
})
