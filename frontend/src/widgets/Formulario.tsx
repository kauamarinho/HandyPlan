import { ClipboardList, FileDown, Mail, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { BotaoIcone, Widget } from '../components/Widget'
import { FORMULARIO_PADRAO, TIPOS_CAMPO, useBlocosStore, type Campo, type Formulario as Dados, type TipoCampo } from '../stores/blocosStore'
import { novoId } from '../stores/guiasStore'

const escapar = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c)

/** Resposta como texto para o PDF e o e-mail (datas no formato do país; vazio vira um traço). */
function resposta(c: Campo, valor: string | undefined): string {
  if (!valor) return '—'
  if (c.tipo === 'data') return new Date(`${valor}T12:00:00`).toLocaleDateString('pt-BR')
  return valor
}

/**
 * Abre a janela de impressão do navegador com o formulário preenchido numa folha limpa.
 * Em "Destino", a pessoa escolhe "Salvar como PDF". Não usa biblioteca nem servidor.
 */
function gerarPDF(f: Dados) {
  const linhas = f.campos.map((c) => `<tr><th>${escapar(c.rotulo)}</th><td>${escapar(resposta(c, f.respostas[c.id])).replace(/\n/g, '<br>')}</td></tr>`).join('')
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${escapar(f.titulo)}</title><style>
    @page { margin: 22mm 20mm; }
    body { font: 12pt/1.5 Georgia, 'Times New Roman', serif; color: #1e2530; }
    h1 { font-size: 22pt; font-weight: 400; margin: 0 0 4pt; }
    p { margin: 0 0 18pt; color: #5c6c7f; font: 10pt Arial, sans-serif; }
    table { width: 100%; border-collapse: collapse; font: 11pt/1.5 Arial, sans-serif; }
    th, td { text-align: left; vertical-align: top; padding: 9pt 0; border-top: 1px solid #dae0e8; }
    th { width: 32%; padding-right: 14pt; color: #5c6c7f; font-weight: 400; }
    tr:last-child th, tr:last-child td { border-bottom: 1px solid #dae0e8; }
  </style></head><body><h1>${escapar(f.titulo)}</h1><p>Preenchido em ${new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })} · Handy</p><table>${linhas}</table></body></html>`
  const quadro = document.createElement('iframe')
  quadro.setAttribute('aria-hidden', 'true')
  quadro.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  document.body.appendChild(quadro)
  const doc = quadro.contentDocument
  if (!doc || !quadro.contentWindow) {
    quadro.remove()
    toast.error('Não consegui abrir a impressão neste navegador.')
    return
  }
  doc.open()
  doc.write(html)
  doc.close()
  const janela = quadro.contentWindow
  janela.onafterprint = () => quadro.remove()
  setTimeout(() => {
    janela.focus()
    janela.print()
  }, 150)
}

/** Abre o programa de e-mail com o formulário preenchido no corpo da mensagem. */
function enviarPorEmail(f: Dados) {
  const corpo = f.campos.map((c) => `${c.rotulo}: ${resposta(c, f.respostas[c.id])}`).join('\n')
  location.href = `mailto:${encodeURIComponent(f.email.trim())}?subject=${encodeURIComponent(f.titulo)}&body=${encodeURIComponent(corpo)}`
}

/**
 * Formulário que a pessoa monta: escolhe os campos, preenche e depois salva em PDF ou manda por e-mail.
 * Tem dois modos: preencher (padrão) e editar os campos.
 */
export function Formulario({ className = '', widgetId = 'formulario' }: { className?: string; widgetId?: string }) {
  const f = useBlocosStore((s) => s.formularios[widgetId]) ?? FORMULARIO_PADRAO
  const [editando, setEditando] = useState(false)
  const gravar = (mudanca: Partial<Dados>) => useBlocosStore.getState().definir('formularios', widgetId, { ...f, ...mudanca })
  const responder = (id: string, valor: string) => gravar({ respostas: { ...f.respostas, [id]: valor } })
  const mudarCampo = (id: string, mudanca: Partial<Campo>) => gravar({ campos: f.campos.map((c) => (c.id === id ? { ...c, ...mudanca } : c)) })
  const preenchidos = f.campos.filter((c) => f.respostas[c.id]?.trim()).length

  return (
    <Widget
      icone={<ClipboardList />}
      titulo={f.titulo || 'Formulário'}
      subtitulo={editando ? 'Editando os campos' : `${preenchidos} de ${f.campos.length} preenchidos`}
      className={className}
      acao={
        <BotaoIcone rotulo={editando ? 'Voltar a preencher' : 'Editar os campos'} onClick={() => setEditando((e) => !e)}>
          <Pencil aria-hidden className={`size-4 ${editando ? 'text-brand-600' : ''}`} />
        </BotaoIcone>
      }
      rodape={
        editando ? (
          <div className="flex justify-end px-2 py-1">
            <button type="button" className="btn-primary h-9 py-0" onClick={() => setEditando(false)}>
              Concluir
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 px-2 py-1">
            <button type="button" className="btn-primary h-9 py-0" onClick={() => gerarPDF(f)}>
              <FileDown aria-hidden className="size-4" /> Gerar PDF
            </button>
            <button
              type="button"
              className="btn-secondary h-9 bg-transparent py-0"
              onClick={() => {
                if (f.email.trim()) return enviarPorEmail(f)
                setEditando(true)
                toast.message('Informe o e-mail de destino', { description: 'Fica no fim da edição dos campos.' })
              }}
            >
              <Mail aria-hidden className="size-4" /> Enviar por e-mail
            </button>
            {preenchidos > 0 && (
              <button type="button" className="ml-auto rounded-lg px-2 py-1 text-xs text-slate-500 transition hover:bg-slate-900/5 hover:text-slate-900" onClick={() => gravar({ respostas: {} })}>
                Limpar respostas
              </button>
            )}
          </div>
        )
      }
    >
      {editando ? (
        <div className="space-y-4 pb-1">
          <label className="block">
            <span className="label">Título do formulário</span>
            <input className="input" value={f.titulo} maxLength={60} onChange={(e) => gravar({ titulo: e.target.value })} />
          </label>
          <fieldset>
            <legend className="label">Campos</legend>
            <ul className="space-y-2">
              {f.campos.map((c) => (
                <li key={c.id} className="flex gap-2">
                  <input aria-label="Nome do campo" className="input min-w-0 flex-1" value={c.rotulo} maxLength={60} placeholder="Nome do campo" onChange={(e) => mudarCampo(c.id, { rotulo: e.target.value })} />
                  <select aria-label="Tipo do campo" className="input w-36 shrink-0" value={c.tipo} onChange={(e) => mudarCampo(c.id, { tipo: e.target.value as TipoCampo })}>
                    {(Object.keys(TIPOS_CAMPO) as TipoCampo[]).map((t) => (
                      <option key={t} value={t}>
                        {TIPOS_CAMPO[t]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    aria-label={`Remover o campo ${c.rotulo}`}
                    title="Remover campo"
                    onClick={() => gravar({ campos: f.campos.filter((x) => x.id !== c.id) })}
                    className="flex size-[42px] shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-red-500/10 hover:text-red-600"
                  >
                    <Trash2 aria-hidden className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className="btn-secondary mt-2 h-9 bg-transparent py-0" onClick={() => gravar({ campos: [...f.campos, { id: novoId(), rotulo: 'Novo campo', tipo: 'texto' }] })}>
              <Plus aria-hidden className="size-4" /> Adicionar campo
            </button>
          </fieldset>
          <label className="block">
            <span className="label">Enviar por e-mail para</span>
            <input className="input" type="email" value={f.email} placeholder="nome@exemplo.com" onChange={(e) => gravar({ email: e.target.value })} />
            <span className="mt-1.5 block text-xs text-slate-500">O botão “Enviar por e-mail” abre o seu programa de e-mail com as respostas já escritas.</span>
          </label>
        </div>
      ) : f.campos.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">Este formulário ainda não tem campos. Use o lápis para criar.</p>
      ) : (
        <div className="space-y-4 pb-1">
          {f.campos.map((c) => (
            <label key={c.id} className="block">
              <span className="label">{c.rotulo}</span>
              {c.tipo === 'longo' ? (
                <textarea className="input min-h-24 resize-y" value={f.respostas[c.id] ?? ''} onChange={(e) => responder(c.id, e.target.value)} />
              ) : c.tipo === 'simNao' ? (
                <select className="input" value={f.respostas[c.id] ?? ''} onChange={(e) => responder(c.id, e.target.value)}>
                  <option value="">Escolha</option>
                  <option>Sim</option>
                  <option>Não</option>
                </select>
              ) : (
                <input
                  className="input"
                  type={c.tipo === 'numero' ? 'number' : c.tipo === 'data' ? 'date' : c.tipo === 'email' ? 'email' : 'text'}
                  value={f.respostas[c.id] ?? ''}
                  onChange={(e) => responder(c.id, e.target.value)}
                />
              )}
            </label>
          ))}
        </div>
      )}
    </Widget>
  )
}
