import { Moon, Sun } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { CARTAO, Pagina, Secao } from './Base'
import { Botoes, CoresWidgets, Destaque, Fundo } from '../layout/SeletorPaleta'
import { SecoesPlugins } from './PaginaPlugins'
import { Segmentado } from '../ui/Segmentado'
import { CONJUNTOS_CORES, PALETAS, SUPERFICIES, useAparenciaStore } from '../../lib/aparencia'
import { useGuiasStore } from '../../stores/guiasStore'

// ---------- Aparência ----------

function Painel({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  return (
    <div className={`grid gap-x-10 gap-y-4 p-6 md:grid-cols-[220px_minmax(0,1fr)] ${CARTAO}`}>
      <div>
        <h3 className="text-[0.9375rem] font-semibold text-slate-900">{titulo}</h3>
        <p className="mt-1 text-sm leading-[1.375rem] text-slate-600">{texto}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

export function PaginaAparencia({ secao }: { secao?: string }) {
  const tema = useGuiasStore((s) => s.tema)
  const { idioma, alertas } = useAparenciaStore()
  // #/aparencia/plugins abre a página já na seção dos plugins
  useEffect(() => {
    if (secao) document.getElementById(secao)?.scrollIntoView({ block: 'start' })
  }, [secao])
  return (
    <Pagina
      largura="larga"
      sobre="Fundamentos"
      titulo="Geral"
      resumo="O Handy do seu jeito: o tema, o idioma, a cor de destaque, o estilo dos botões, o fundo, as cores dentro dos componentes e os plugins. Cada escolha vale na hora e fica salva neste aparelho."
      numeros={[
        { valor: Object.keys(PALETAS).length, rotulo: 'paletas' },
        { valor: Object.keys(SUPERFICIES).length, rotulo: 'fundos' },
        { valor: Object.keys(CONJUNTOS_CORES).length, rotulo: 'conjuntos' },
      ]}
      secoes={[
        { id: 'geral', rotulo: 'Preferências' },
        { id: 'destaque', rotulo: 'Destaque' },
        { id: 'botoes', rotulo: 'Botões' },
        { id: 'fundo', rotulo: 'Fundo' },
        { id: 'componentes', rotulo: 'Componentes' },
        { id: 'plugins', rotulo: 'Plugins' },
      ]}
    >
      <Secao id="geral" titulo="Preferências">
        <div className="space-y-3">
          <Painel titulo="Tema" texto="Claro para o dia, escuro para a noite. Cada tema lembra o próprio fundo.">
            <Segmentado
              rotulo="Tema"
              tamanho="m"
              valor={tema}
              onChange={(v) => v !== tema && useGuiasStore.getState().alternarTema()}
              opcoes={[
                { valor: 'claro', rotulo: 'Claro' },
                { valor: 'escuro', rotulo: 'Escuro' },
              ]}
              className="w-fit"
            />
            <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
              {tema === 'escuro' ? <Moon aria-hidden className="size-3.5" /> : <Sun aria-hidden className="size-3.5" />}
              A escolha vale para o site inteiro e fica salva neste aparelho.
            </p>
          </Painel>
          <Painel titulo="Alertas do dia" texto="Avisos no topo do painel sobre as tarefas de hoje: azul para o que ainda vem, amarelo quando está chegando a hora, vermelho quando passou.">
            <Segmentado
              rotulo="Alertas do dia"
              tamanho="m"
              valor={alertas ? 'sim' : 'nao'}
              onChange={(v) => useAparenciaStore.getState().definirAlertas(v === 'sim')}
              opcoes={[
                { valor: 'sim', rotulo: 'Ligados' },
                { valor: 'nao', rotulo: 'Desligados' },
              ]}
              className="w-fit"
            />
          </Painel>
          <Painel titulo="Idioma" texto="O idioma da navegação e das páginas. O conteúdo dos componentes segue em português.">
            <Segmentado
              rotulo="Idioma"
              tamanho="m"
              valor={idioma}
              onChange={(v) => useAparenciaStore.getState().definirIdioma(v)}
              opcoes={[
                { valor: 'pt', rotulo: 'Português' },
                { valor: 'en', rotulo: 'English' },
              ]}
              className="w-fit"
            />
          </Painel>
        </div>
      </Secao>

      <Secao id="destaque" titulo="Destaque" resumo="A cor principal do Handy.">
        <div className={`p-6 ${CARTAO}`}>
          <Destaque />
        </div>
      </Secao>
      <Secao id="botoes" titulo="Botões" resumo="O estilo e a cor dos botões principais. A cor pode acompanhar o destaque ou ser outra.">
        <div className={`p-6 ${CARTAO}`}>
          <Botoes />
        </div>
      </Secao>
      <Secao id="fundo" titulo="Fundo" resumo="A cor da página e dos componentes. Escolher um fundo escuro liga o modo escuro, e vice-versa.">
        <div className={`p-6 ${CARTAO}`}>
          <Fundo />
        </div>
      </Secao>
      <Secao id="componentes" titulo="Componentes" resumo="As cores das tarefas, dos eventos e dos gráficos dentro dos componentes.">
        <div className={`p-6 ${CARTAO}`}>
          <CoresWidgets />
        </div>
      </Secao>

      <SecoesPlugins />
    </Pagina>
  )
}
