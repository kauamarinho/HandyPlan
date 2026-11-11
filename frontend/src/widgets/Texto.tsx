import * as Popover from '@radix-ui/react-popover'
import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, Minus, Palette, Plus, Type } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { Widget } from '../components/Widget'
import { Selecao } from '../components/ui/Selecao'
import { carregarFontes, FONTES, TEXTO_PADRAO, useTextosStore, type Alinhamento, type FonteId } from '../stores/textosStore'

const CORES_TEXTO = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#64748b']
const ALINHAMENTOS: { valor: Alinhamento; rotulo: string; icone: ReactNode }[] = [
  { valor: 'left', rotulo: 'Alinhar à esquerda', icone: <AlignLeft /> },
  { valor: 'center', rotulo: 'Centralizar', icone: <AlignCenter /> },
  { valor: 'right', rotulo: 'Alinhar à direita', icone: <AlignRight /> },
]

/** Bloco de texto livre: escolha a fonte, o tamanho, a cor e o alinhamento, e escreva o que quiser. */
export function Texto({ className = '', widgetId = 'texto' }: { className?: string; widgetId?: string }) {
  const texto = useTextosStore((s) => s.porWidget[widgetId]) ?? TEXTO_PADRAO
  const atualizar = (m: Partial<typeof texto>) => useTextosStore.getState().atualizar(widgetId, m)

  useEffect(carregarFontes, [])

  const alinhamentoAtual = ALINHAMENTOS.find((a) => a.valor === texto.alinhamento) ?? ALINHAMENTOS[0]
  const proximoAlinhamento = ALINHAMENTOS[(ALINHAMENTOS.indexOf(alinhamentoAtual) + 1) % ALINHAMENTOS.length]

  return (
    <Widget
      icone={<Type />}
      titulo="Texto"
      className={className}
      preencher
      acao={
        <div className="flex flex-wrap items-center gap-0.5">
          <Selecao
            rotulo="Fonte"
            valor={texto.fonte}
            onChange={(f: FonteId) => atualizar({ fonte: f })}
            opcoes={(Object.keys(FONTES) as FonteId[]).map((id) => ({
              valor: id,
              rotulo: FONTES[id].nome,
              icone: <span style={{ fontFamily: FONTES[id].familia }} className="w-5 text-center text-sm not-italic text-slate-700">Aa</span>,
            }))}
            className="mr-1 max-w-36 [&>span:first-child]:truncate"
          />
          <Ferramenta rotulo="Diminuir o texto" onClick={() => atualizar({ tamanho: Math.max(10, texto.tamanho - 2) })}>
            <Minus />
          </Ferramenta>
          <span className="w-6 text-center text-[11px] tabular-nums text-slate-500" title="Tamanho do texto">
            {texto.tamanho}
          </span>
          <Ferramenta rotulo="Aumentar o texto" onClick={() => atualizar({ tamanho: Math.min(96, texto.tamanho + 2) })}>
            <Plus />
          </Ferramenta>
          <Ferramenta rotulo="Negrito" ativo={texto.negrito} onClick={() => atualizar({ negrito: !texto.negrito })}>
            <Bold />
          </Ferramenta>
          <Ferramenta rotulo="Itálico" ativo={texto.italico} onClick={() => atualizar({ italico: !texto.italico })}>
            <Italic />
          </Ferramenta>
          <Ferramenta rotulo={proximoAlinhamento.rotulo} onClick={() => atualizar({ alinhamento: proximoAlinhamento.valor })}>
            {alinhamentoAtual.icone}
          </Ferramenta>
          <Popover.Root>
            <Popover.Trigger
              type="button"
              aria-label="Cor do texto"
              title="Cor do texto"
              className="flex size-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              <Palette aria-hidden className="size-4" style={texto.cor ? { color: texto.cor } : undefined} />
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content align="end" sideOffset={6} className="surgir z-[60] rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                <div role="radiogroup" aria-label="Cor do texto" className="grid grid-cols-5 gap-1.5">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={texto.cor === null}
                    onClick={() => atualizar({ cor: null })}
                    title="Cor do tema"
                    className={`flex size-6 items-center justify-center rounded-full border border-slate-300 text-[9px] text-slate-500 ${texto.cor === null ? 'ring-2 ring-brand-500 ring-offset-1' : ''}`}
                  >
                    auto
                  </button>
                  {CORES_TEXTO.map((c) => (
                    <button
                      key={c}
                      type="button"
                      role="radio"
                      aria-checked={texto.cor === c}
                      aria-label={c}
                      onClick={() => atualizar({ cor: c })}
                      className={`size-6 rounded-full ${texto.cor === c ? 'ring-2 ring-brand-500 ring-offset-1' : ''}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        </div>
      }
    >
      <textarea
        aria-label="Texto livre"
        value={texto.conteudo}
        onChange={(e) => atualizar({ conteudo: e.target.value })}
        placeholder="Escreva aqui…"
        spellCheck
        className="min-h-0 w-full flex-1 resize-none bg-transparent leading-snug outline-none placeholder:text-slate-400"
        style={{
          fontFamily: FONTES[texto.fonte]?.familia,
          fontSize: texto.tamanho,
          color: texto.cor ?? undefined,
          fontWeight: texto.negrito ? 700 : 400,
          fontStyle: texto.italico ? 'italic' : 'normal',
          textAlign: texto.alinhamento,
        }}
      />
    </Widget>
  )
}

function Ferramenta({ rotulo, ativo, onClick, children }: { rotulo: string; ativo?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      title={rotulo}
      aria-pressed={ativo}
      onClick={onClick}
      className={`flex size-7 items-center justify-center rounded-lg transition [&>svg]:size-4 ${
        ativo ? 'bg-brand-50 text-brand-700' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
      }`}
    >
      {children}
    </button>
  )
}
