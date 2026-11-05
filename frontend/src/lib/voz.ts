import { useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/*
 * Voz do Handy, só com APIs do navegador (sem chave e sem custo):
 * - ouvir: Web Speech API (SpeechRecognition). No Chrome e no Edge o áudio é transcrito pelo serviço do navegador;
 *   o Firefox ainda não tem essa API, e aí o microfone some da tela.
 * - falar: speechSynthesis, com as vozes em português instaladas no aparelho.
 */

// ---- tipos mínimos (a API ainda não está no lib.dom do TypeScript) ----
interface AlternativaFala {
  transcript: string
}
interface ResultadoFala {
  readonly isFinal: boolean
  readonly 0: AlternativaFala
}
interface EventoResultado extends Event {
  readonly resultIndex: number
  readonly results: ArrayLike<ResultadoFala>
}
interface EventoErro extends Event {
  readonly error: string
}
interface Reconhecedor {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  onresult: ((e: EventoResultado) => void) | null
  onerror: ((e: EventoErro) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}
type ConstrutorReconhecedor = new () => Reconhecedor

const Construtor: ConstrutorReconhecedor | undefined =
  typeof window === 'undefined'
    ? undefined
    : ((window as unknown as Record<string, ConstrutorReconhecedor | undefined>).SpeechRecognition ??
      (window as unknown as Record<string, ConstrutorReconhecedor | undefined>).webkitSpeechRecognition)

export const suportaOuvir = Construtor !== undefined
export const suportaFalar = typeof window !== 'undefined' && 'speechSynthesis' in window

// ---- preferências ----
interface PreferenciasVoz {
  /** O Handy lê as respostas em voz alta */
  falarRespostas: boolean
  /** Depois de responder por voz, o microfone volta a ouvir sozinho (conversa sem usar as mãos) */
  maosLivres: boolean
  alternar: (campo: 'falarRespostas' | 'maosLivres') => void
}

export const useVozStore = create<PreferenciasVoz>()(
  persist(
    (set) => ({
      falarRespostas: true,
      maosLivres: false,
      alternar: (campo) => set((s) => ({ [campo]: !s[campo] })),
    }),
    { name: 'handyplan-voz', version: 1 },
  ),
)

// ---- ouvir ----
const ERROS: Record<string, string> = {
  'not-allowed': 'Permita o uso do microfone no navegador para falar com o Handy.',
  'service-not-allowed': 'Permita o uso do microfone no navegador para falar com o Handy.',
  'audio-capture': 'Nenhum microfone encontrado.',
  network: 'O reconhecimento de voz precisa de internet. Confira a conexão.',
}

/** Ouve uma frase e entrega o texto final em {@code aoOuvir}. {@code parcial} mostra o que está sendo reconhecido. */
export function useOuvir(aoOuvir: (texto: string) => void) {
  const [ouvindo, setOuvindo] = useState(false)
  const [parcial, setParcial] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const atual = useRef<Reconhecedor | null>(null)
  const callback = useRef(aoOuvir)
  callback.current = aoOuvir

  useEffect(() => () => atual.current?.abort(), [])

  function ouvir() {
    if (!Construtor || atual.current) return
    pararDeFalar()
    const r = new Construtor()
    r.lang = 'pt-BR'
    r.interimResults = true
    r.continuous = false
    r.maxAlternatives = 1
    let final = ''
    r.onresult = (e) => {
      let interino = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript
        if (e.results[i].isFinal) final += t
        else interino += t
      }
      setParcial(`${final}${interino}`.trim())
    }
    r.onerror = (e) => {
      if (e.error !== 'no-speech' && e.error !== 'aborted') setErro(ERROS[e.error] ?? 'Não consegui ouvir. Tente de novo.')
    }
    r.onend = () => {
      atual.current = null
      setOuvindo(false)
      setParcial('')
      if (final.trim()) callback.current(final.trim())
    }
    atual.current = r
    setErro(null)
    setOuvindo(true)
    try {
      r.start()
    } catch {
      atual.current = null
      setOuvindo(false)
    }
  }

  return { ouvindo, parcial, erro, ouvir, parar: () => atual.current?.stop() }
}

// ---- falar ----
let vozes: SpeechSynthesisVoice[] = []
if (suportaFalar) {
  const carregar = () => {
    vozes = speechSynthesis.getVoices()
  }
  carregar()
  speechSynthesis.addEventListener?.('voiceschanged', carregar)
}

/** A voz em português do Brasil mais natural disponível (as "Google" e "Natural" costumam soar melhor). */
function melhorVoz(): SpeechSynthesisVoice | undefined {
  const pt = vozes.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('pt-br'))
  const lista = pt.length ? pt : vozes.filter((v) => v.lang.toLowerCase().startsWith('pt'))
  return lista.find((v) => /natural|online/i.test(v.name)) ?? lista.find((v) => /google/i.test(v.name)) ?? lista[0]
}

/** Texto próprio para a fala: sem emojis, aspas e quebras; "7h30" vira "7 e 30". */
function paraFala(texto: string) {
  return texto
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/["“”]/g, '')
    .replace(/\b(\d{1,2})h(\d{2})\b/g, '$1 e $2')
    .replace(/\b(\d{1,2})h\b/g, '$1 horas')
    .replace(/\s*\n+\s*/g, '. ')
    .trim()
}

export function pararDeFalar() {
  if (suportaFalar) speechSynthesis.cancel()
}

/**
 * Lê o texto em voz alta, frase por frase (o Chrome corta falas longas), e chama {@code aoTerminar} no fim
 * — também se a fala for interrompida.
 */
export function falar(texto: string, aoTerminar?: () => void) {
  if (!suportaFalar) {
    aoTerminar?.()
    return
  }
  pararDeFalar()
  const frases = paraFala(texto)
    .split(/(?<=[.!?;:])\s+/)
    .filter((f) => f.trim())
  if (frases.length === 0) {
    aoTerminar?.()
    return
  }
  const voz = melhorVoz()
  frases.forEach((f, i) => {
    const u = new SpeechSynthesisUtterance(f)
    u.lang = 'pt-BR'
    if (voz) u.voice = voz
    u.rate = 1.05
    u.pitch = 1.15 // um pouco mais agudo: combina com o mascote
    if (i === frases.length - 1) {
      u.onend = () => aoTerminar?.()
      u.onerror = () => aoTerminar?.()
    }
    speechSynthesis.speak(u)
  })
}
