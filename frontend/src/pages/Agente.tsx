import { CabecalhoPagina } from '../components/ui/Estados'

export default function Agente() {
  return (
    <>
      <CabecalhoPagina titulo="Agente" subtitulo="Converse com a IA sobre a sua rotina" />

      <div className="mb-4 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-700 dark:border-brand-600/40 dark:bg-brand-600/10 dark:text-brand-200">
        ✨ <strong>Em breve:</strong> o agente do HandyPlan vai responder perguntas sobre os seus
        compromissos e ajudar a reorganizar o dia.
      </div>

      <div className="card flex h-[60dvh] flex-col opacity-70" aria-disabled="true">
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          <div className="max-w-[80%] rounded-2xl rounded-tl-sm bg-slate-100 px-4 py-2.5 text-sm dark:bg-slate-800">
            Olá! Em breve vou poder te ajudar a planejar a sua rotina. 👋
          </div>
        </div>
        <form
          className="flex gap-2 border-t border-slate-200 p-3 dark:border-slate-800"
          onSubmit={(e) => e.preventDefault()}
        >
          <input
            className="input"
            disabled
            placeholder="O chat estará disponível em breve…"
            aria-label="Mensagem para o agente"
          />
          <button className="btn-primary" disabled type="submit">
            Enviar
          </button>
        </form>
      </div>
    </>
  )
}
