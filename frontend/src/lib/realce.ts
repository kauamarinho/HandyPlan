/** Realce de sintaxe leve, sem biblioteca: separa o código em pedaços com um tipo cada. Não interpreta o código. */

export type Linguagem = 'java' | 'typescript' | 'python' | 'sql' | 'shell' | 'json' | 'texto'
export type TipoToken = 'texto' | 'palavra' | 'string' | 'numero' | 'comentario' | 'anotacao' | 'funcao' | 'tipo'
export interface Token {
  tipo: TipoToken
  texto: string
}

const palavras = (s: string) => new Set(s.split(' '))

const PALAVRAS: Record<Linguagem, Set<string>> = {
  java: palavras(
    'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try var void volatile while record yield sealed permits true false null',
  ),
  typescript: palavras(
    'abstract any as async await boolean break case catch class const continue debugger declare default delete do else enum export extends false finally for from function get if implements import in infer instanceof interface keyof let module namespace never new null number object of private protected public readonly return set static string super switch symbol this throw true try type typeof undefined unknown var void while yield',
  ),
  python: palavras(
    'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda match case nonlocal not or pass raise return try while with yield self print len range',
  ),
  // SQL não diferencia maiúsculas: a comparação é feita em minúsculas
  sql: palavras(
    'select from where and or not insert into values update set delete create table alter drop index view join inner left right full outer on as group by order having limit offset distinct union all null is in like between exists case when then else end primary key foreign references default unique check constraint returning with begin commit rollback count sum avg min max',
  ),
  shell: palavras('if then else elif fi for while do done case esac in function return export local echo cd ls cat grep sudo npm git mvn docker exit source set unset'),
  json: palavras('true false null'),
  texto: new Set(),
}

const COMENTARIOS: Record<Linguagem, string> = {
  java: String.raw`\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)`,
  typescript: String.raw`\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)`,
  python: String.raw`#[^\n]*`,
  sql: String.raw`--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)`,
  shell: String.raw`#[^\n]*`,
  json: String.raw`(?!)`,
  texto: String.raw`(?!)`,
}

const STRING = String.raw`"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|\x60(?:\\.|[^\x60\\])*\x60?`
const NUMERO = String.raw`\b\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?[lLfFdD]?\b`
const ANOTACAO = String.raw`@[A-Za-z_]\w*`
const PALAVRA = String.raw`[A-Za-z_$][\w$]*`

/** Extensão do arquivo de cada linguagem (o nome do arquivo no Code acompanha a detecção). */
export const EXTENSOES: Record<Linguagem, string> = { java: 'java', typescript: 'ts', python: 'py', sql: 'sql', shell: 'sh', json: 'json', texto: 'txt' }

/**
 * Adivinha a linguagem pelo próprio código, sem a pessoa escolher. Testa da mais específica para a mais geral;
 * sem sinal claro, é texto puro.
 */
export function detectarLinguagem(codigo: string): Linguagem {
  const c = codigo.trim()
  if (!c) return 'texto'
  if (/^[{[]/.test(c)) {
    try {
      JSON.parse(c)
      return 'json'
    } catch {
      // começa com chave mas não é JSON: segue tentando as outras
    }
  }
  if (/\b(public|private|protected)\s+(static\s+)?(final\s+)?(class|interface|enum|record|void|[A-Z]\w*)\b|System\.out\.|import\s+java\.|@Override|\bString\[\]/.test(c)) return 'java'
  if (/^\s*(def|class)\s+\w+.*:\s*$|^\s*(from\s+[\w.]+\s+import|import\s+[\w.]+\s*$)|\bprint\(|\belif\b|\bself\./m.test(c)) return 'python'
  if (/^\s*(select|insert\s+into|update\s+\w+\s+set|delete\s+from|create\s+(table|index|view)|alter\s+table|drop\s+table|with\s+\w+\s+as)\b/im.test(c)) return 'sql'
  if (/\b(const|let|var)\s+\w+\s*=|\bfunction\s+\w*\s*\(|=>|\binterface\s+\w+|\bimport\s+.+\s+from\s+['"]|\bexport\s+(default|const|function)|console\.log/.test(c)) return 'typescript'
  if (/^#!\/(usr\/)?bin\/|^\s*\$\s|^\s*(npm|npx|git|cd|sudo|echo|mkdir|ls|docker|mvn|curl|pip|chmod|export)\b/m.test(c)) return 'shell'
  return 'texto'
}

/** Separa o código em tokens. Juntando os textos de volta, sai exatamente o código original. */
export function realcar(codigo: string, linguagem: Linguagem): Token[] {
  if (linguagem === 'texto') return [{ tipo: 'texto', texto: codigo }]
  const re = new RegExp(`(${COMENTARIOS[linguagem]})|(${STRING})|(${ANOTACAO})|(${NUMERO})|(${PALAVRA})`, 'g')
  const chaves = PALAVRAS[linguagem]
  const tokens: Token[] = []
  let fim = 0
  for (const m of codigo.matchAll(re)) {
    const i = m.index ?? 0
    if (m[0] === '') continue
    if (i > fim) tokens.push({ tipo: 'texto', texto: codigo.slice(fim, i) })
    const [texto, comentario, string, anotacao, numero] = m
    let tipo: TipoToken = 'texto'
    if (comentario) tipo = 'comentario'
    else if (string) tipo = 'string'
    else if (anotacao) tipo = linguagem === 'shell' || linguagem === 'sql' ? 'texto' : 'anotacao'
    else if (numero) tipo = 'numero'
    else if (chaves.has(linguagem === 'sql' ? texto.toLowerCase() : texto)) tipo = 'palavra'
    else if (/^\s*\(/.test(codigo.slice(i + texto.length, i + texto.length + 3))) tipo = 'funcao'
    else if ((linguagem === 'java' || linguagem === 'typescript') && /^[A-Z]/.test(texto)) tipo = 'tipo'
    tokens.push({ tipo, texto })
    fim = i + texto.length
  }
  if (fim < codigo.length) tokens.push({ tipo: 'texto', texto: codigo.slice(fim) })
  return tokens
}
