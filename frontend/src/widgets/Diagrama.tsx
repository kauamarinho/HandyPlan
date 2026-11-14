import { Workflow } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Segmentado } from '../components/ui/Segmentado'
import { Widget } from '../components/Widget'
import { CODIGO_PADRAO, codigoValido, LIMITE_CODIGO, MODELOS_DIAGRAMA } from '../lib/diagrama'
import { useDiagramasStore } from '../stores/diagramasStore'
import { useGuiasStore } from '../stores/guiasStore'

interface Props {
  className?: string
  widgetId?: string
}

type Aba = 'diagrama' | 'codigo'

let contador = 0

/** Os desenhos esperam a vez: o Mermaid tem uma configuração global (o tema), e dois desenhos ao mesmo tempo a atropelariam. */
let fila: Promise<unknown> = Promise.resolve()

/**
 * Desenha o código num diagrama. O Mermaid é pesado: só carrega quando o primeiro diagrama aparece, e no modo
 * "strict" (sem HTML nem scripts dentro do diagrama). Devolve o SVG ou lança o erro de sintaxe do código.
 */
function desenhar(codigo: string, escuro: boolean): Promise<string> {
  const tarefa = async () => {
    const { default: mermaid } = await import('mermaid')
    // O tema vai junto de cada desenho, dentro da vez dele na fila
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: escuro ? 'dark' : 'default', fontFamily: 'inherit' })
    // parse antes: com erro de sintaxe, o render deixaria um desenho de erro solto na página
    await mermaid.parse(codigo)
    const id = `diagrama-${contador++}`
    try {
      return (await mermaid.render(id, codigo)).svg
    } finally {
      // O Mermaid cria um elemento temporário no body e nem sempre o tira quando o desenho falha
      document.getElementById(id)?.remove()
      document.getElementById(`d${id}`)?.remove()
    }
  }
  const resultado = fila.then(tarefa)
  fila = resultado.catch(() => undefined)
  return resultado
}

/**
 * Diagrama: a pessoa escreve o código (fluxograma, sequência, classes, linha do tempo…) e o widget desenha.
 * Dois modos: Diagrama (o desenho) e Código (o texto, com modelos para começar).
 */
export function Diagrama({ className = '', widgetId = 'diagrama' }: Props) {
  const salvo = useDiagramasStore((s) => s.codigos[widgetId])
  const codigo = salvo ?? CODIGO_PADRAO
  const escuro = useGuiasStore((s) => s.tema === 'escuro')
  const [aba, setAba] = useState<Aba>('diagrama')
  const [erro, setErro] = useState<string | null>(null)
  const area = useRef<HTMLDivElement>(null)
  const gravar = (novo: string) => useDiagramasStore.getState().definir(widgetId, novo)

  // Redesenha ao mudar o código ou o tema, com uma pausa para não desenhar a cada tecla
  useEffect(() => {
    if (aba !== 'diagrama') return
    const alvo = area.current
    const situacao = codigoValido(codigo)
    if (!alvo) return
    if (situacao !== 'ok') {
      alvo.replaceChildren()
      setErro(situacao === 'vazio' ? null : `O código passa de ${LIMITE_CODIGO} caracteres.`)
      return
    }
    let vivo = true
    const t = setTimeout(() => {
      desenhar(codigo, escuro).then(
        (svg) => {
          if (!vivo) return
          // O SVG vem do Mermaid em modo strict, que já sanitiza o conteúdo
          alvo.innerHTML = svg
          setErro(null)
        },
        (e: unknown) => {
          if (!vivo) return
          alvo.replaceChildren()
          setErro(e instanceof Error ? e.message : 'O código tem um erro.')
        },
      )
    }, 300)
    return () => {
      vivo = false
      clearTimeout(t)
    }
  }, [codigo, escuro, aba])

  return (
    <Widget
      icone={<Workflow />}
      titulo="Diagrama"
      subtitulo="Escreva o código e veja o desenho"
      className={className}
      preencher
      acao={
        <Segmentado<Aba>
          rotulo="Modo do diagrama"
          valor={aba}
          onChange={setAba}
          opcoes={[
            { valor: 'diagrama', rotulo: 'Diagrama' },
            { valor: 'codigo', rotulo: 'Código' },
          ]}
        />
      }
    >
      {aba === 'codigo' ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-500">Modelos:</span>
            {MODELOS_DIAGRAMA.map((m) => (
              <button key={m.id} type="button" onClick={() => gravar(m.codigo)} className="rounded-lg border border-slate-200 px-2 py-0.5 text-xs text-slate-700 transition hover:bg-slate-900/5">
                {m.nome}
              </button>
            ))}
          </div>
          <textarea
            aria-label="Código do diagrama"
            value={codigo}
            maxLength={LIMITE_CODIGO}
            spellCheck={false}
            onChange={(e) => gravar(e.target.value)}
            className="input min-h-0 flex-1 resize-none font-mono text-xs leading-5"
          />
          <p className="shrink-0 text-[11px] text-slate-500">
            Sintaxe do Mermaid (fluxograma, sequência, classes, linha do tempo e outros). {codigo.length}/{LIMITE_CODIGO}
          </p>
        </div>
      ) : (
        <div className="relative min-h-0 flex-1 overflow-auto">
          {erro && (
            <div role="alert" className="rounded-xl bg-red-500/10 p-3 text-xs leading-5 text-red-700">
              <p className="font-semibold">Não consegui desenhar</p>
              <p className="mt-1 whitespace-pre-wrap break-words font-mono">{erro}</p>
              <button type="button" onClick={() => setAba('codigo')} className="mt-2 font-medium underline underline-offset-2">
                Ver o código
              </button>
            </div>
          )}
          {!erro && !codigo.trim() && <p className="py-8 text-center text-sm text-slate-500">Escreva o código na aba Código.</p>}
          <div ref={area} className="flex min-h-full items-center justify-center [&>svg]:h-auto [&>svg]:max-w-full" />
        </div>
      )}
    </Widget>
  )
}
