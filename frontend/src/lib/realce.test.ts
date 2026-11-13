import { describe, expect, it } from 'vitest'
import { detectarLinguagem, realcar } from './realce'

describe('detecção da linguagem', () => {
  it('reconhece cada linguagem pelo próprio código', () => {
    expect(detectarLinguagem('public class Main {\n  public static void main(String[] args) {}\n}')).toBe('java')
    expect(detectarLinguagem('def soma(a, b):\n    return a + b\nprint(soma(1, 2))')).toBe('python')
    expect(detectarLinguagem('SELECT nome FROM usuarios WHERE id = 1;')).toBe('sql')
    expect(detectarLinguagem("const total = itens.map((i) => i.valor)\nconsole.log(total)")).toBe('typescript')
    expect(detectarLinguagem('npm install\ngit commit -m "ok"')).toBe('shell')
    expect(detectarLinguagem('{"nome": "Handy", "versao": 1.9}')).toBe('json')
    expect(detectarLinguagem('Lembrar de estudar recursão amanhã')).toBe('texto')
    expect(detectarLinguagem('   ')).toBe('texto')
  })
})

const tipos = (codigo: string, ling: Parameters<typeof realcar>[1]) =>
  realcar(codigo, ling)
    .filter((t) => t.tipo !== 'texto')
    .map((t) => `${t.tipo}:${t.texto}`)

describe('realce de sintaxe', () => {
  it('reconhece palavras, tipos, strings, números, anotações, funções e comentários em Java', () => {
    const codigo = '@Override\npublic String nome(int n) { return "oi" + 42; } // fim'
    expect(tipos(codigo, 'java')).toEqual([
      'anotacao:@Override',
      'palavra:public',
      'tipo:String',
      'funcao:nome',
      'palavra:int',
      'palavra:return',
      'string:"oi"',
      'numero:42',
      'comentario:// fim',
    ])
  })

  it('não perde nem muda nenhum caractere, mesmo com string ou comentário sem fechar', () => {
    const codigo = 'SELECT * FROM t WHERE a = \'x -- y\n/* aberto\n<script>alert(1)</script>'
    for (const ling of ['java', 'typescript', 'python', 'sql', 'shell', 'json', 'texto'] as const) {
      expect(realcar(codigo, ling).map((t) => t.texto).join('')).toBe(codigo)
    }
  })

  it('SQL não diferencia maiúsculas e o # do Python é comentário', () => {
    expect(tipos('select id FROM t', 'sql')).toEqual(['palavra:select', 'palavra:FROM'])
    expect(tipos('x = 1  # nota', 'python')).toEqual(['numero:1', 'comentario:# nota'])
  })
})
