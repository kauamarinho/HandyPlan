import { Download, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { criarCopia, lerCopia, restaurarCopia, type Copia } from '../../lib/backup'
import { mensagemDeErro } from '../../lib/erros'
import { Botao } from '../ui/Botao'

/**
 * Cópia de segurança: os dados ficam só neste navegador, então a pessoa pode baixar um arquivo e restaurá-lo
 * (no mesmo aparelho depois de limpar o navegador, ou em outro).
 */
export function SeusDados({ usuarioId }: { usuarioId: number }) {
  const entrada = useRef<HTMLInputElement>(null)
  const [pendente, setPendente] = useState<Copia | null>(null)

  function baixar() {
    const arquivo = new Blob([JSON.stringify(criarCopia(usuarioId))], { type: 'application/json' })
    const url = URL.createObjectURL(arquivo)
    const a = document.createElement('a')
    a.href = url
    a.download = `handy-copia-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function escolher(arquivo: File | undefined) {
    if (!arquivo) return
    try {
      setPendente(lerCopia(await arquivo.text()))
    } catch (e) {
      toast.error(mensagemDeErro(e))
    }
    if (entrada.current) entrada.current.value = ''
  }

  if (pendente) {
    return (
      <div className="mt-4 space-y-2 rounded-xl bg-amber-500/10 p-3">
        <p className="text-xs leading-relaxed text-slate-700">Substituir os dados deste aparelho pelos da cópia ({Object.keys(pendente.dados).length} itens)? O que está aqui será perdido.</p>
        <div className="flex gap-2">
          <Botao
            className="flex-1"
            onClick={() => {
              try {
                restaurarCopia(usuarioId, pendente)
                location.reload()
              } catch (e) {
                toast.error(mensagemDeErro(e))
                setPendente(null)
              }
            }}
          >
            Substituir
          </Botao>
          <Botao variante="secundario" className="flex-1" onClick={() => setPendente(null)}>
            Cancelar
          </Botao>
        </div>
      </div>
    )
  }

  return (
    <div className="mt-4 border-t border-slate-200 pt-3">
      <p className="text-xs font-medium text-slate-500">Seus dados (ficam neste navegador)</p>
      <div className="mt-2 flex gap-2">
        <Botao variante="secundario" className="flex-1" icone={<Download />} onClick={baixar}>
          Baixar cópia
        </Botao>
        <Botao variante="secundario" className="flex-1" icone={<Upload />} onClick={() => entrada.current?.click()}>
          Restaurar
        </Botao>
      </div>
      <input ref={entrada} type="file" accept="application/json,.json" hidden aria-label="Escolher cópia dos dados" onChange={(e) => escolher(e.target.files?.[0])} />
    </div>
  )
}
