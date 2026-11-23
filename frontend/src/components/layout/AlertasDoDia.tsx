import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { IconeAviso, type Tom } from '../ui/Alerta'
import { useTarefasHoje } from '../../api/useTarefas'
import { useAparenciaStore } from '../../lib/aparencia'
import { fimDaTarefa, formatarHora } from '../../lib/datas'
import { useAgora } from '../../lib/useAgora'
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
 * Aparecem como avisos flutuantes (o mesmo toast do resto do app): por cima de tudo, sem ocupar espaço no painel.
 */
export function AlertasDoDia() {
  const ligado = useAparenciaStore((s) => s.alertas)
  const { data } = useTarefasHoje()
  const agora = useAgora(30000)
  const editar = useUiStore((s) => s.editarTarefa)
  const [fechados, setFechados] = useState<string[]>([])
  const mostrados = useRef<Set<string>>(new Set())
  const tarefas = (ligado && data ? data : []).filter((t) => t.status !== 'CANCELADA')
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

  // Sincroniza com o sistema de avisos: abre os que valem, tira os que deixaram de valer
  const chaves = visiveis.map((v) => v.chave).join('|')
  // biome-ignore lint/correctness/useExhaustiveDependencies: só refaz quando muda o conjunto de avisos (as chaves)
  useEffect(() => {
    const atuais = new Set<string>()
    for (const a of visiveis) {
      atuais.add(a.chave)
      toast(a.titulo, {
        id: a.chave,
        description: a.texto,
        icon: <IconeAviso tom={a.tom} />,
        duration: Infinity,
        closeButton: true,
        onDismiss: () => setFechados((f) => (f.includes(a.chave) ? f : [...f, a.chave])),
        action: a.tarefa ? { label: 'Abrir', onClick: () => a.tarefa && editar(a.tarefa) } : undefined,
        cancel: { label: 'Desativar alertas', onClick: () => useAparenciaStore.getState().definirAlertas(false) },
      })
    }
    for (const chave of mostrados.current) if (!atuais.has(chave)) toast.dismiss(chave)
    mostrados.current = atuais
  }, [chaves])
  useEffect(
    () => () => {
      for (const c of mostrados.current) toast.dismiss(c)
    },
    [],
  )

  return null
}
