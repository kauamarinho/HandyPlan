// biome-ignore-all lint/suspicious/noArrayIndexKey: o resultado é recalculado por inteiro a cada texto; linhas e células não têm identidade própria
import type { ReactNode } from 'react'

/**
 * Markdown para elementos React. Não gera HTML em texto: tudo vira elemento, e o React escapa qualquer conteúdo.
 * É por isso que não há XSS (HTML escrito no texto aparece como texto) e não é preciso um sanitizador. As únicas
 * brechas possíveis são os endereços dos links, que só passam se forem http, https ou mailto (veja `enderecoSeguro`).
 *
 * Cobre: títulos, negrito, itálico, tachado, listas (com níveis), listas de tarefas, links, código inline e em bloco,
 * citações, tabelas e linha horizontal.
 */

const PROTOCOLOS_SEGUROS = ['http:', 'https:', 'mailto:']

/** Só endereços http(s) e mailto viram link; `javascript:`, `data:` e afins são descartados. */
export function enderecoSeguro(url: string): string | null {
  const limpo = url.trim()
  try {
    const u = new URL(limpo, 'https://exemplo.invalido')
    // Sem protocolo (ex.: "/rota" ou "#ancora") o URL resolve contra https e passa; com protocolo, tem de ser da lista
    return PROTOCOLOS_SEGUROS.includes(u.protocol) ? limpo : null
  } catch {
    return null
  }
}

const INLINE = /(`+)([\s\S]+?)\1|\*\*([\s\S]+?)\*\*|__([\s\S]+?)__|~~([\s\S]+?)~~|\*([^*\s][^*]*?)\*|(?<![\w])_([^_\s][^_]*?)_(?![\w])|\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g

/** Texto com marcas na mesma linha: código, negrito, itálico, tachado e links. */
export function renderizarInline(texto: string, chave = 'i'): ReactNode[] {
  const saida: ReactNode[] = []
  let ultimo = 0
  let n = 0
  for (const m of texto.matchAll(INLINE)) {
    const k = `${chave}-${n++}`
    if (m.index > ultimo) saida.push(texto.slice(ultimo, m.index))
    if (m[2] !== undefined) saida.push(<code key={k} className="md-codigo">{m[2]}</code>)
    else if (m[3] !== undefined || m[4] !== undefined) saida.push(<strong key={k}>{renderizarInline(m[3] ?? m[4], k)}</strong>)
    else if (m[5] !== undefined) saida.push(<del key={k}>{renderizarInline(m[5], k)}</del>)
    else if (m[6] !== undefined || m[7] !== undefined) saida.push(<em key={k}>{renderizarInline(m[6] ?? m[7], k)}</em>)
    else {
      const href = enderecoSeguro(m[9])
      saida.push(
        href ? (
          <a key={k} href={href} target="_blank" rel="noopener noreferrer nofollow">
            {renderizarInline(m[8], k)}
          </a>
        ) : (
          m[0]
        ),
      )
    }
    ultimo = (m.index ?? 0) + m[0].length
  }
  if (ultimo < texto.length) saida.push(texto.slice(ultimo))
  return saida
}

const ITEM = /^(\s*)([-*+]|\d+[.)])\s+(?:\[([ xX])\]\s+)?(.*)$/
const TABELA_SEPARADOR = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/

const celulas = (linha: string) =>
  linha
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim())

interface Opcoes {
  /** Marcar ou desmarcar uma tarefa da lista: recebe o número da linha do texto */
  aoAlternarTarefa?: (linha: number) => void
}

/** Texto em Markdown → elementos. */
export function renderizarMarkdown(fonte: string, { aoAlternarTarefa }: Opcoes = {}): ReactNode[] {
  const linhas = fonte.replace(/\r\n?/g, '\n').split('\n')
  const saida: ReactNode[] = []
  let i = 0

  while (i < linhas.length) {
    const linha = linhas[i]
    const k = `b${i}`

    if (linha.trim() === '') {
      i++
      continue
    }

    // Bloco de código
    const cerca = linha.match(/^\s*(`{3,}|~{3,})\s*([\w+-]*)/)
    if (cerca) {
      const corpo: string[] = []
      i++
      while (i < linhas.length && !linhas[i].trim().startsWith(cerca[1])) corpo.push(linhas[i++])
      i++
      saida.push(
        <pre key={k} className="md-bloco" data-linguagem={cerca[2] || undefined}>
          <code>{corpo.join('\n')}</code>
        </pre>,
      )
      continue
    }

    // Título
    const titulo = linha.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/)
    if (titulo) {
      const Tag = `h${titulo[1].length}` as 'h1'
      saida.push(<Tag key={k}>{renderizarInline(titulo[2], k)}</Tag>)
      i++
      continue
    }

    // Linha horizontal
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(linha)) {
      saida.push(<hr key={k} />)
      i++
      continue
    }

    // Citação
    if (/^\s*>/.test(linha)) {
      const corpo: string[] = []
      while (i < linhas.length && /^\s*>/.test(linhas[i])) corpo.push(linhas[i++].replace(/^\s*>\s?/, ''))
      saida.push(<blockquote key={k}>{renderizarMarkdown(corpo.join('\n'))}</blockquote>)
      continue
    }

    // Tabela
    if (linha.includes('|') && i + 1 < linhas.length && TABELA_SEPARADOR.test(linhas[i + 1]) && linhas[i + 1].includes('-')) {
      const cabecalho = celulas(linha)
      const alinhamentos = celulas(linhas[i + 1]).map((c) => (c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : undefined))
      i += 2
      const corpo: string[][] = []
      while (i < linhas.length && linhas[i].trim() !== '' && linhas[i].includes('|')) corpo.push(celulas(linhas[i++]))
      saida.push(
        <div key={k} className="md-tabela">
          <table>
            <thead>
              <tr>
                {cabecalho.map((c, j) => (
                  <th key={`${k}-h${j}`} style={{ textAlign: alinhamentos[j] }}>
                    {renderizarInline(c, `${k}-h${j}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {corpo.map((l, r) => (
                <tr key={`${k}-r${r}`}>
                  {cabecalho.map((_, j) => (
                    <td key={`${k}-r${r}c${j}`} style={{ textAlign: alinhamentos[j] }}>
                      {renderizarInline(l[j] ?? '', `${k}-r${r}c${j}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
      continue
    }

    // Lista (com níveis pela indentação) e lista de tarefas
    if (ITEM.test(linha)) {
      const inicio = i
      const itens: { nivel: number; ordenada: boolean; tarefa: boolean | null; texto: string; linha: number }[] = []
      while (i < linhas.length) {
        const m = linhas[i].match(ITEM)
        if (!m) break
        itens.push({ nivel: Math.floor(m[1].replace(/\t/g, '    ').length / 2), ordenada: /\d/.test(m[2]), tarefa: m[3] === undefined ? null : m[3] !== ' ', texto: m[4], linha: i })
        i++
      }
      saida.push(<div key={`l${inicio}`}>{listaAninhada(itens, 0, itens[0].nivel, `l${inicio}`, aoAlternarTarefa).no}</div>)
      continue
    }

    // Parágrafo: junta as linhas seguidas
    const corpo: string[] = [linha]
    i++
    while (i < linhas.length && linhas[i].trim() !== '' && !/^\s*(#{1,6}\s|>|`{3,}|~{3,}|([-*_])(\s*\2){2,}\s*$)/.test(linhas[i]) && !ITEM.test(linhas[i])) corpo.push(linhas[i++])
    saida.push(
      <p key={k}>
        {corpo.flatMap((l, j) => (j === 0 ? renderizarInline(l, `${k}-${j}`) : [<br key={`${k}-br${j}`} />, ...renderizarInline(l, `${k}-${j}`)]))}
      </p>,
    )
  }
  return saida
}

type Item = { nivel: number; ordenada: boolean; tarefa: boolean | null; texto: string; linha: number }

/** Monta `<ul>`/`<ol>` aninhados a partir dos itens planos. Devolve o nó e quantos itens consumiu. */
function listaAninhada(itens: Item[], de: number, nivel: number, chave: string, alternar?: (linha: number) => void): { no: ReactNode; usados: number } {
  const ordenada = itens[de].ordenada
  const filhos: ReactNode[] = []
  let j = de
  while (j < itens.length && itens[j].nivel >= nivel) {
    if (itens[j].nivel > nivel) {
      const r = listaAninhada(itens, j, itens[j].nivel, `${chave}-${j}`, alternar)
      filhos.push(<li key={`${chave}-s${j}`} className="md-sublista">{r.no}</li>)
      j += r.usados
      continue
    }
    const it = itens[j]
    filhos.push(
      <li key={`${chave}-${j}`} className={it.tarefa !== null ? 'md-tarefa' : undefined}>
        {it.tarefa !== null && (
          <input type="checkbox" checked={it.tarefa} disabled={!alternar} onChange={() => alternar?.(it.linha)} aria-label={it.texto} />
        )}
        <span className={it.tarefa ? 'md-feita' : undefined}>{renderizarInline(it.texto, `${chave}-${j}`)}</span>
      </li>,
    )
    j++
  }
  const Tag = ordenada ? 'ol' : 'ul'
  return { no: <Tag key={chave} className={filhos.some((f) => (f as { props?: { className?: string } }).props?.className === 'md-tarefa') ? 'md-tarefas' : undefined}>{filhos}</Tag>, usados: j - de }
}

/** Marca ou desmarca a tarefa da linha indicada no texto-fonte. */
export function alternarTarefa(fonte: string, linha: number): string {
  const linhas = fonte.split('\n')
  linhas[linha] = linhas[linha]?.replace(/\[([ xX])\]/, (_, c: string) => (c === ' ' ? '[x]' : '[ ]'))
  return linhas.join('\n')
}
