import { Widget } from '../components/Widget'

export function AgenteWidget() {
  return (
    <Widget icone="✨" titulo="Agente" subtitulo="Converse com a IA sobre a sua rotina" className="min-h-[28rem] flex-1">
      <div className="mb-3 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs text-brand-700 dark:border-brand-600/40 dark:bg-brand-600/10 dark:text-brand-200">
        ✨ <strong>Em breve:</strong> o agente vai responder perguntas sobre os seus compromissos e ajudar a
        reorganizar o dia.
      </div>
      <div className="max-w-[80%] rounded-2xl rounded-tl-sm bg-slate-100 px-3 py-2 text-sm opacity-70 dark:bg-slate-800">
        Olá! Em breve vou poder te ajudar a planejar a sua rotina. 👋
      </div>
      <form
        className="sticky bottom-0 mt-4 flex gap-2 bg-white pt-2 opacity-70 dark:bg-slate-900"
        onSubmit={(e) => e.preventDefault()}
        aria-disabled="true"
      >
        <input className="input" disabled placeholder="O chat estará disponível em breve…" aria-label="Mensagem para o agente" />
        <button className="btn-primary" disabled type="submit">
          Enviar
        </button>
      </form>
    </Widget>
  )
}
