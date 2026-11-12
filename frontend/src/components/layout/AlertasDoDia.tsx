import { useState } from 'react'
import { Alerta, type Tom } from '../ui/Alerta'
import { useTarefasHoje } from '../../api/useTarefas'
import { useAparenciaStore } from '../../lib/aparencia'
import { fimDaTarefa, formatarHora } from '../../lib/datas'
import { useAgora } from '../../lib/useAgora'
import { useRota } from '../../lib/rota'
import { useUiStore } from '../../stores/uiStore'
import type { Tarefa } from '../../types'

interface Aviso {
  chave: string
  tom: Tom
  titulo: string
  texto: string
  tarefa?: Tarefa
}

/** Quanto antes do horário a tarefa passa de "hoje" (azul) para "está chegando" (amarelo). */
const PERTO_MIN = 60

function emMinutos(min: number): string {
  if (min < 1) return 'agora'
  if (min < 60) return `em ${min} min`
  const h = Math.floor(min / 60)
  return `em ${h} h${min % 60 ? ` ${min % 60} min` : ''}`
}

/**
 * Alertas das tarefas de hoje, no topo do painel. O tom acompanha a urgência:
 * azul para o que ainda está longe, amarelo para o que começa em até uma hora (ou já começou),
 * vermelho para o que passou do horário sem ser concluído e verde quando o dia está fechado.
 * Mostra no máximo dois, os mais urgentes; dá para fechar um a um ou desligar tudo.
 */
export function AlertasDoDia() {
  const ligado = useAparenciaStore((s) => s.alertas)
  const { data } = useTarefasHoje()
  const agora = useAgora(30000)
  const editar = useUiStore((s) => s.editarTarefa)
  const [fechados, setFechados] = useState<string[]>([])
  const naConversa = useRota().nome === 'handy' // lá o campo de mensagem fica embaixo: o alerta sobe para não cobri-lo
  if (!ligado || !data) return null

  const tarefas = data.filter((t) => t.status !== 'CANCELADA')
  const pendentes = tarefas.filter((t) => t.status === 'PENDENTE').sort((a, b) => a.inicio.localeCompare(b.inicio))
  const avisos: Aviso[] = []

  for (const t of pendentes) {
    const inicio = new Date(t.inicio)
    const faltam = Math.round((inicio.getTime() - agora.getTime()) / 60000)
    if (fimDaTarefa(t) < agora) {
      avisos.push({ chave: `atrasada-${t.id}`, tom: 'perigo', titulo: `“${t.titulo}” passou do horário`, texto: `Estava marcada para ${formatarHora(inicio)} e ainda não foi concluída.`, tarefa: t })
    } else if (faltam <= 0) {
      avisos.push({ chave: `agora-${t.id}`, tom: 'aviso', titulo: `“${t.titulo}” está acontecendo`, texto: `Começou às ${formatarHora(inicio)} e vai até ${formatarHora(fimDaTarefa(t))}.`, tarefa: t })
    } else if (faltam <= PERTO_MIN) {
      avisos.push({ chave: `perto-${t.id}`, tom: 'aviso', titulo: `“${t.titulo}” começa ${emMinutos(faltam)}`, texto: `Marcada para ${formatarHora(inicio)}.`, tarefa: t })
    }
  }

  // Nada urgente: um resumo calmo do que ainda vem hoje, ou a confirmação de que o dia fechou
  if (avisos.length === 0) {
    const proxima = pendentes[0]
    if (proxima) {
      avisos.push({
        chave: `hoje-${pendentes.length}-${proxima.id}`,
        tom: 'info',
        titulo: pendentes.length === 1 ? 'Você tem 1 tarefa hoje' : `Você tem ${pendentes.length} tarefas hoje`,
        texto: `A próxima é “${proxima.titulo}”, às ${formatarHora(proxima.inicio)}.`,
        tarefa: proxima,
      })
    } else if (tarefas.length > 0) {
      avisos.push({ chave: `feito-${tarefas.length}`, tom: 'sucesso', titulo: 'Tudo feito por hoje', texto: `${tarefas.length === 1 ? 'A tarefa do dia foi concluída' : `As ${tarefas.length} tarefas do dia foram concluídas`}.` })
    }
  }

  const ordem: Tom[] = ['perigo', 'aviso', 'info', 'sucesso', 'neutro']
  const visiveis = avisos
    .filter((a) => !fechados.includes(a.chave))
    .sort((a, b) => ordem.indexOf(a.tom) - ordem.indexOf(b.tom))
    .slice(0, 2)
  if (visiveis.length === 0) return null

  const link = 'rounded-lg px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-900/[0.07] hover:text-slate-900'
  return (
    // Sobreposição: flutua no canto de baixo, por cima de qualquer página, sem tirar espaço do painel
    <div className={`pointer-events-none fixed right-4 z-40 flex w-[min(400px,calc(100vw-2rem))] flex-col gap-2.5 max-sm:right-3 ${naConversa ? 'bottom-24' : 'bottom-4 max-sm:bottom-3'}`}>
      {visiveis.map((a, i) => (
        // O invólucro é opaco: o tom do alerta é translúcido e deixaria o conteúdo da página aparecer por baixo
        <div key={a.chave} className="alerta-flutuante pointer-events-auto rounded-2xl bg-[var(--color-white)]">
        <Alerta
          tom={a.tom}
          titulo={a.titulo}
          onFechar={() => setFechados((f) => [...f, a.chave])}
          acao={
            <>
              {a.tarefa && (
                <button type="button" className={link} onClick={() => a.tarefa && editar(a.tarefa)}>
                  Abrir
                </button>
              )}
              {i === 0 && (
                <button type="button" className={`${link} max-sm:hidden`} title="Dá para religar na página Aparência" onClick={() => useAparenciaStore.getState().definirAlertas(false)}>
                  Desativar alertas
                </button>
              )}
            </>
          }
        >
          {a.texto}
        </Alerta>
        </div>
      ))}
    </div>
  )
}
