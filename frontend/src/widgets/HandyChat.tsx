import { Check, CheckCheck, Eraser, Hand, Headphones, Mic, Square, Volume2, VolumeX } from 'lucide-react'
import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react'
import { Widget, BotaoIcone } from '../components/Widget'
import { Handy3D, type EstadoHandy } from '../components/Handy3D'
import { PersonalizarHandy } from '../components/PersonalizarHandy'
import { useEnviarAoAgente, useLimparAgente, useMensagensAgente } from '../api/useAgente'
import { formatarHora, mesmoDia, somarDias } from '../lib/datas'
import { mensagemDeErro } from '../lib/erros'
import { falar, pararDeFalar, suportaFalar, suportaOuvir, useOuvir, useVozStore } from '../lib/voz'

const SUGESTOES = ['Organize a minha semana', 'O que eu tenho hoje?', 'Onde tenho tempo livre esta semana?', 'Marca academia amanhã às 7h']

/** Chat com o Handy, o agente de planejamento semanal, com o personagem 3D reagindo à conversa. */
export function HandyChat({ className = '' }: { className?: string }) {
  const { data: mensagens = [] } = useMensagensAgente()
  const enviar = useEnviarAoAgente()
  const limpar = useLimparAgente()
  const [texto, setTexto] = useState('')
  const [pendente, setPendente] = useState<{ texto: string; hora: string } | null>(null)
  const [abertoEm] = useState(() => new Date().toISOString())
  const [erro, setErro] = useState<string | null>(null)
  const [reacao, setReacao] = useState<EstadoHandy | null>(null)
  const fim = useRef<HTMLDivElement>(null)
  const tempo = useRef<ReturnType<typeof setTimeout>>(undefined)
  const { falarRespostas, maosLivres, alternar } = useVozStore()
  const [falando, setFalando] = useState(false)
  const voz = useOuvir((t) => mandar(t, true))

  const estado: EstadoHandy = enviar.isPending ? 'pensando' : (reacao ?? 'parado')

  // Para de falar ao sair da tela
  useEffect(() => () => pararDeFalar(), [])

  function reagir(r: EstadoHandy, ms: number) {
    clearTimeout(tempo.current)
    setReacao(r)
    tempo.current = setTimeout(() => setReacao(null), ms)
  }
  useEffect(() => () => clearTimeout(tempo.current), [])

  useEffect(() => {
    fim.current?.scrollIntoView({ block: 'end' })
  }, [mensagens.length, pendente, erro])

  function mandar(conteudo: string, porVoz = false) {
    const c = conteudo.trim()
    if (!c || enviar.isPending) return
    pararDeFalar()
    setFalando(false)
    setTexto('')
    setErro(null)
    setPendente({ texto: c, hora: new Date().toISOString() })
    enviar.mutate(c, {
      onSuccess: (r) => {
        setPendente(null)
        if (r.agendaAlterada) reagir('agendou', 4500)
        else reagir('feliz', 1400)
        // Lê a resposta; na conversa sem as mãos, volta a ouvir quando termina
        if (falarRespostas && suportaFalar) {
          setFalando(true)
          falar(r.mensagem.conteudo, () => {
            setFalando(false)
            if (porVoz && useVozStore.getState().maosLivres) voz.ouvir()
          })
        } else if (porVoz && maosLivres) {
          voz.ouvir()
        }
      },
      onError: (e) => {
        setPendente(null)
        setTexto(c) // devolve o texto para reenviar
        setErro(mensagemDeErro(e, 'Não consegui responder agora. Tente de novo.'))
      },
    })
  }

  function aoEnviar(e: FormEvent) {
    e.preventDefault()
    mandar(texto)
  }

  const vazio = mensagens.length === 0 && !pendente && !erro

  return (
    <Widget
      icone={<Hand />}
      titulo="Handy"
      subtitulo="Seu agente de planejamento semanal"
      className={className}
      preencher
      acao={
        <>
          {suportaFalar && (
            <BotaoIcone
              rotulo={falarRespostas ? 'Não ler as respostas em voz alta' : 'Ler as respostas em voz alta'}
              onClick={() => {
                if (falarRespostas) {
                  pararDeFalar()
                  setFalando(false)
                }
                alternar('falarRespostas')
              }}
            >
              {falarRespostas ? <Volume2 aria-hidden className="size-4" /> : <VolumeX aria-hidden className="size-4" />}
            </BotaoIcone>
          )}
          {suportaOuvir && (
            <button
              type="button"
              aria-pressed={maosLivres}
              title={maosLivres ? 'Conversa sem as mãos: ligada' : 'Conversa sem as mãos: depois de responder, o Handy volta a ouvir'}
              aria-label="Conversa sem as mãos"
              onClick={() => alternar('maosLivres')}
              className={`flex size-7 items-center justify-center rounded-lg text-sm transition ${
                maosLivres ? 'bg-brand-50 text-brand-700' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
              }`}
            >
              <Headphones aria-hidden className="size-4" />
            </button>
          )}
          {mensagens.length > 0 && (
            <BotaoIcone
              rotulo="Limpar conversa"
              onClick={() => {
                limpar.mutate()
                setErro(null)
              }}
            >
              <Eraser aria-hidden className="size-4" />
            </BotaoIcone>
          )}
        </>
      }
    >
      <div className="relative mb-2 min-h-32 shrink-0 basis-[42%] overflow-hidden rounded-xl">
        <Handy3D estado={estado} onClick={() => !enviar.isPending && reagir('feliz', 1400)} className="absolute inset-0 size-full" />
        <PersonalizarHandy />
        {(voz.ouvindo || falando) && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
            <div className="pointer-events-auto flex max-w-full items-center gap-2.5 rounded-full bg-black/45 py-1.5 pl-3 pr-1.5 text-xs text-[#ffffff] shadow-lg backdrop-blur-md">
              <span aria-hidden className={`ondas-voz ${voz.ouvindo ? 'ouvindo' : ''}`}>
                <span />
                <span />
                <span />
                <span />
              </span>
              <span className="min-w-0 truncate" aria-live="polite">
                {voz.ouvindo ? voz.parcial || 'Ouvindo… pode falar' : 'Handy falando'}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (voz.ouvindo) voz.parar()
                  pararDeFalar()
                  setFalando(false)
                }}
                aria-label={voz.ouvindo ? 'Parar de ouvir' : 'Parar a fala'}
                className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white/20 transition hover:bg-white/35"
              >
                <Square aria-hidden className="size-3 fill-current" />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2" aria-live="polite">
        {vazio && (
          <>
            <Balao deUsuario={false} comCauda texto="Oi! Eu sou o Handy." hora={abertoEm} />
            <Balao deUsuario={false} comCauda={false} texto="Posso ver a sua agenda e planejar a semana com você. Por onde começamos?" hora={abertoEm} />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SUGESTOES.map((s) => (
                <button type="button"
                  key={s}
                  onClick={() => mandar(s)}
                  className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-700 transition hover:border-blue-500 hover:bg-blue-50"
                >
                  {s}
                </button>
              ))}
            </div>
          </>
        )}
        {mensagens.map((m, i) => {
          const anterior = mensagens[i - 1]
          const novoDia = !anterior || !mesmoDia(new Date(anterior.criadoEm), new Date(m.criadoEm))
          return (
            <Fragment key={m.id}>
              {novoDia && <SeparadorDia data={new Date(m.criadoEm)} />}
              <Balao
                deUsuario={m.papel === 'USUARIO'}
                comCauda={novoDia || anterior.papel !== m.papel}
                texto={m.conteudo}
                hora={m.criadoEm}
                entregue
              />
            </Fragment>
          )
        })}
        {pendente && (
          <Balao deUsuario comCauda={mensagens[mensagens.length - 1]?.papel !== 'USUARIO'} texto={pendente.texto} hora={pendente.hora} />
        )}
        {enviar.isPending && <Digitando />}
        {voz.erro && (
          <p role="alert" className="mx-auto mt-2 w-fit max-w-[90%] rounded-lg bg-slate-100 px-3 py-1.5 text-center text-xs text-red-600">
            {voz.erro}
          </p>
        )}
        {erro && (
          <p role="alert" className="mx-auto mt-2 w-fit max-w-[90%] rounded-lg bg-slate-100 px-3 py-1.5 text-center text-xs text-red-600">
            {erro}
          </p>
        )}
        {!vazio && <div ref={fim} />}
      </div>

      <form onSubmit={aoEnviar} className="mt-2 flex items-end gap-2">
        {suportaOuvir && (
          <button
            type="button"
            onClick={() => (voz.ouvindo ? voz.parar() : voz.ouvir())}
            disabled={enviar.isPending}
            aria-pressed={voz.ouvindo}
            aria-label={voz.ouvindo ? 'Parar de ouvir' : 'Falar com o Handy'}
            title={voz.ouvindo ? 'Parar de ouvir' : 'Falar com o Handy'}
            className={`relative flex size-10 shrink-0 items-center justify-center rounded-full transition disabled:opacity-50 ${
              voz.ouvindo ? 'bg-red-500 text-[#ffffff] shadow-lg shadow-red-500/40' : 'bg-slate-100 text-slate-600 hover:bg-brand-50 hover:text-brand-700'
            }`}
          >
            {voz.ouvindo && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-red-500/40" />}
            <Mic aria-hidden className="relative size-5" />
          </button>
        )}
        <textarea
          aria-label="Mensagem para o Handy"
          rows={1}
          maxLength={4000}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              mandar(texto)
            }
          }}
          placeholder={voz.ouvindo ? voz.parcial || 'Ouvindo…' : suportaOuvir ? 'Escreva ou toque no microfone…' : 'Fale com o Handy…'}
          className="input max-h-24 min-h-10 flex-1 resize-none py-2"
        />
        <button type="submit" className="btn-primary h-10 px-4 py-0" disabled={enviar.isPending || !texto.trim()}>
          Enviar
        </button>
      </form>
    </Widget>
  )
}

function SeparadorDia({ data }: { data: Date }) {
  const hoje = new Date()
  const rotulo = mesmoDia(data, hoje)
    ? 'Hoje'
    : mesmoDia(data, somarDias(hoje, -1))
      ? 'Ontem'
      : data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
  return (
    <p className="my-2 text-center">
      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">{rotulo}</span>
    </p>
  )
}

function Balao(props: { deUsuario: boolean; comCauda: boolean; texto: string; hora: string; entregue?: boolean }) {
  const { deUsuario, comCauda, texto, hora, entregue } = props
  const cauda = !comCauda ? '' : deUsuario ? 'balao-cauda-enviada rounded-tr-none' : 'balao-cauda-recebida rounded-tl-none'
  return (
    <div className={`flex ${deUsuario ? 'justify-end' : 'justify-start'} ${comCauda ? 'mt-2' : 'mt-0.5'}`}>
      <div
        className={`relative max-w-[85%] rounded-lg px-2.5 py-1.5 text-sm shadow-sm ${cauda} ${
          deUsuario ? 'bg-blue-600 text-[#ffffff]' : 'bg-slate-100'
        }`}
      >
        <span className="whitespace-pre-wrap break-words">{texto}</span>
        {/* Como no WhatsApp: a hora "flutua" no canto e o texto contorna, sem ganhar uma linha própria à toa */}
        <span className={`float-right ml-2 mt-1.5 flex translate-y-0.5 items-center gap-0.5 text-[10px] tabular-nums ${deUsuario ? 'text-[#dbeafe]' : 'text-slate-500'}`}>
          {formatarHora(hora)}
          {deUsuario &&
            (entregue ? (
              <CheckCheck aria-label="Entregue" className="size-3.5" />
            ) : (
              <Check aria-label="Enviada" className="size-3.5" />
            ))}
        </span>
      </div>
    </div>
  )
}

function Digitando() {
  return (
    <div className="mt-2 flex justify-start">
      <div role="status" aria-label="O Handy está digitando" className="balao-cauda-recebida relative rounded-lg rounded-tl-none bg-slate-100 px-3 py-2.5 shadow-sm">
        <div aria-hidden className="digitando flex gap-1">
          <span className="size-1.5 rounded-full bg-slate-500" />
          <span className="size-1.5 rounded-full bg-slate-500" />
          <span className="size-1.5 rounded-full bg-slate-500" />
        </div>
      </div>
    </div>
  )
}
