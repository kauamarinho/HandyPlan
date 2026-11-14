import { Editor, MarkdownView, Notice, Plugin, PluginSettingTab, Setting, type App } from 'obsidian'
import { HandyApi, type Configuracao } from './api'
import { idsMarcados, lerLinha, paraLinha } from './linhas'

const PADRAO: Configuracao = { url: 'http://localhost:8080', token: '' }

export default class HandyPlugin extends Plugin {
  cfg: Configuracao = { ...PADRAO }
  private api = new HandyApi(() => this.cfg)

  async onload() {
    this.cfg = { ...PADRAO, ...(await this.loadData()) }

    this.addCommand({
      id: 'inserir-tarefas-de-hoje',
      name: 'Inserir as tarefas de hoje',
      editorCallback: (editor: Editor) =>
        this.comAviso(async () => {
          const tarefas = await this.api.hoje()
          if (tarefas.length === 0) return new Notice('Nenhuma tarefa para hoje no Handy.')
          editor.replaceSelection(tarefas.map(paraLinha).join('\n') + '\n')
        }),
    })

    this.addCommand({
      id: 'enviar-linha-como-tarefa',
      name: 'Enviar a linha atual como tarefa',
      editorCallback: (editor: Editor) =>
        this.comAviso(async () => {
          const n = editor.getCursor().line
          const nova = lerLinha(editor.getLine(n), new Date())
          if (!nova) return new Notice('Escreva a tarefa na linha (ex.: - [ ] Dentista @2026-11-20 15:30 45min). Linhas já enviadas são ignoradas.')
          const criada = await this.api.criar(nova)
          editor.setLine(n, paraLinha(criada))
          new Notice(`Tarefa criada no Handy: ${criada.titulo}`)
        }),
    })

    this.addCommand({
      id: 'concluir-tarefas-marcadas',
      name: 'Concluir no Handy as tarefas marcadas nesta nota',
      callback: () =>
        this.comAviso(async () => {
          const editor = this.app.workspace.getActiveViewOfType(MarkdownView)?.editor
          if (!editor) return new Notice('Abra uma nota para usar este comando.')
          const ids = [...new Set(idsMarcados(editor.getValue()))]
          if (ids.length === 0) return new Notice('Nenhuma tarefa do Handy marcada nesta nota.')
          for (const id of ids) await this.api.concluir(id)
          new Notice(`${ids.length} tarefa(s) concluída(s) no Handy.`)
        }),
    })

    this.addSettingTab(new HandyConfiguracoes(this.app, this))
  }

  async salvar() {
    await this.saveData(this.cfg)
  }

  /** Roda a ação e mostra o erro como aviso, sem travar o Obsidian. */
  private async comAviso(acao: () => Promise<unknown>) {
    try {
      await acao()
    } catch (e) {
      new Notice(e instanceof Error ? e.message : 'Não foi possível falar com o Handy.', 8000)
    }
  }
}

class HandyConfiguracoes extends PluginSettingTab {
  constructor(app: App, private readonly plugin: HandyPlugin) {
    super(app, plugin)
  }

  display() {
    const { containerEl } = this
    containerEl.empty()

    new Setting(containerEl)
      .setName('Endereço do Handy')
      .setDesc('Onde o Handy está rodando. Use https quando o servidor estiver na internet.')
      .addText((t) =>
        t.setPlaceholder(PADRAO.url).setValue(this.plugin.cfg.url).onChange(async (v) => {
          this.plugin.cfg.url = v.trim()
          await this.plugin.salvar()
        }),
      )

    new Setting(containerEl)
      .setName('Token de acesso')
      .setDesc('Gere em Handy > Plugins > Obsidian. Vale só para as tarefas e pode ser revogado lá. Fica guardado nos dados deste plugin, dentro do seu cofre.')
      .addText((t) => {
        t.inputEl.type = 'password'
        t.setPlaceholder('hp_…').setValue(this.plugin.cfg.token).onChange(async (v) => {
          this.plugin.cfg.token = v.trim()
          await this.plugin.salvar()
        })
      })
  }
}
