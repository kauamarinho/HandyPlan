import * as Popover from '@radix-ui/react-popover'
import { Check, Crown, Glasses, Ribbon, RotateCcw, Shirt, Sparkles, Wind } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import {
  ACESSORIOS,
  CORES_ACESSORIO,
  cssDoFundo,
  EXPRESSOES,
  SAPATOS,
  FUNDOS,
  PELES,
  useAparenciaStore,
  type AcessorioId,
  type FundoId,
  type PeleId,
  type ExpressaoId,
  type SapatoId,
} from '../lib/aparencia'
import { Segmentado } from './ui/Segmentado'
import { RostoHumor } from './RostoHumor'

const ICONES: Record<AcessorioId, ReactNode> = {
  gravata: <Ribbon />,
  oculos: <Glasses />,
  cachecol: <Wind />,
  cartola: <Crown />,
}

type Aba = 'humor' | 'fundo' | 'visual'

/**
 * Botão de design sobre o render do Handy: abre o "provador" com fundo, cor da luva e acessórios.
 * O Handy muda ao vivo, atrás do painel, enquanto as opções são escolhidas.
 */
export function PersonalizarHandy() {
  const [aba, setAba] = useState<Aba>('humor')
  return (
    <Popover.Root>
      <Popover.Trigger
        type="button"
        aria-label="Personalizar o Handy"
        title="Personalizar o Handy"
        className="absolute right-2 top-2 z-10 flex size-9 items-center justify-center rounded-full bg-white/20 text-[#ffffff] shadow-lg ring-1 ring-white/30 backdrop-blur-md transition hover:scale-105 hover:bg-white/30 data-[state=open]:bg-white/35"
      >
        <Shirt aria-hidden className="size-4" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          side="bottom"
          sideOffset={8}
          collisionPadding={12}
          className="surgir z-[60] w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl shadow-slate-900/10"
        >
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Personalizar o Handy</p>
              <p className="text-xs text-slate-500">Mude o cenário e o visual dele.</p>
            </div>
            <button
              type="button"
              onClick={() => useAparenciaStore.getState().restaurarHandy()}
              title="Voltar ao visual original"
              aria-label="Voltar ao visual original"
              className="flex size-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <RotateCcw aria-hidden className="size-4" />
            </button>
          </div>
          <Segmentado
            rotulo="Seção"
            tamanho="m"
            valor={aba}
            onChange={setAba}
            opcoes={[
              { valor: 'humor', rotulo: 'Humor' },
              { valor: 'fundo', rotulo: 'Cenário' },
              { valor: 'visual', rotulo: 'Visual' },
            ]}
            className="mb-4 [&>div]:grid [&>div]:grid-cols-3"
          />
          {aba === 'humor' && <Humor />}
          {aba === 'fundo' && <Cenarios />}
          {aba === 'visual' && <Visual />}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

function Humor() {
  const atual = useAparenciaStore((s) => s.handy.expressao)
  return (
    <div role="radiogroup" aria-label="Humor do Handy" className="grid grid-cols-4 gap-2">
      {(Object.keys(EXPRESSOES) as ExpressaoId[]).map((id) => {
        const ativo = atual === id
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={ativo}
            onClick={() => useAparenciaStore.getState().definirHandy({ expressao: id })}
            className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-2 transition hover:-translate-y-0.5 hover:shadow-md ${
              ativo ? 'border-brand-500 bg-brand-50' : 'border-slate-200'
            }`}
          >
            <RostoHumor humor={id} className={`size-7 ${ativo ? 'text-brand-600' : 'text-slate-600'}`} />
            <span className="text-center text-[10px] leading-tight text-slate-600">{EXPRESSOES[id].nome}</span>
          </button>
        )
      })}
    </div>
  )
}

function Cenarios() {
  const visual = useAparenciaStore((s) => s.handy)
  const paleta = useAparenciaStore((s) => s.paleta)
  return (
    <div role="radiogroup" aria-label="Cenário" className="grid grid-cols-4 gap-2">
      {(Object.keys(FUNDOS) as FundoId[]).map((id) => {
        const ativo = visual.fundo === id
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={ativo}
            onClick={() => useAparenciaStore.getState().definirHandy({ fundo: id })}
            className="group flex flex-col items-center gap-1"
          >
            <span
              aria-hidden
              className={`relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl transition group-hover:-translate-y-0.5 group-hover:shadow-md ${
                ativo ? 'ring-2 ring-brand-500 ring-offset-2 ring-offset-white' : ''
              }`}
              style={{ background: cssDoFundo({ ...visual, fundo: id }, paleta) }}
            >
              {FUNDOS[id].tipo === 2 && <Sparkles className="size-4 text-[#ffffff]/80" />}
              {FUNDOS[id].tipo === 3 && (
                <span className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.35)_18%,transparent_20%)] bg-[length:10px_10px]" />
              )}
              {ativo && <Check className="relative size-4 text-[#ffffff] drop-shadow" />}
            </span>
            <span className="text-center text-[10px] leading-tight text-slate-600">{FUNDOS[id].nome}</span>
          </button>
        )
      })}
    </div>
  )
}

function Visual() {
  const visual = useAparenciaStore((s) => s.handy)
  const { definirHandy, alternarAcessorio } = useAparenciaStore.getState()
  const algumAcessorio = Object.values(visual.acessorios).some(Boolean)
  return (
    <div className="space-y-4">
      <section>
        <p className="label text-xs">Cor da luva</p>
        <div role="radiogroup" aria-label="Cor da luva" className="flex flex-wrap gap-2">
          {(Object.keys(PELES) as PeleId[]).map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={visual.pele === id}
              aria-label={PELES[id].nome}
              title={PELES[id].nome}
              onClick={() => definirHandy({ pele: id })}
              className={`size-8 rounded-full border border-slate-300 transition hover:scale-110 ${
                visual.pele === id ? 'ring-2 ring-brand-500 ring-offset-2 ring-offset-white' : ''
              }`}
              style={{ backgroundColor: PELES[id].hex }}
            />
          ))}
        </div>
      </section>

      <section>
        <p className="label text-xs">Calçados</p>
        <div role="radiogroup" aria-label="Calçados" className="flex flex-wrap gap-1.5">
          {(Object.keys(SAPATOS) as SapatoId[]).map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={visual.sapato === id}
              onClick={() => definirHandy({ sapato: id })}
              className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                visual.sapato === id ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {SAPATOS[id].nome}
            </button>
          ))}
        </div>
        {SAPATOS[visual.sapato].temCor && (
          <div role="radiogroup" aria-label="Cor do calçado" className="mt-2 flex flex-wrap gap-2">
            {CORES_ACESSORIO.map((hex) => (
              <button
                key={hex}
                type="button"
                role="radio"
                aria-checked={visual.corSapato === hex}
                aria-label={`Calçado ${hex}`}
                onClick={() => definirHandy({ corSapato: hex })}
                className={`size-6 rounded-full transition hover:scale-110 ${
                  visual.corSapato === hex ? 'ring-2 ring-brand-500 ring-offset-2 ring-offset-white' : ''
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <p className="label text-xs">Acessórios</p>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(ACESSORIOS) as AcessorioId[]).map((id) => {
            const ligado = visual.acessorios[id]
            return (
              <button
                key={id}
                type="button"
                aria-pressed={ligado}
                onClick={() => alternarAcessorio(id)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                  ligado ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span aria-hidden className="flex [&>svg]:size-4">{ICONES[id]}</span>
                {ACESSORIOS[id]}
              </button>
            )
          })}
        </div>
      </section>

      <section className={algumAcessorio ? '' : 'pointer-events-none opacity-40'}>
        <p className="label text-xs">Cor dos acessórios</p>
        <div role="radiogroup" aria-label="Cor dos acessórios" className="flex flex-wrap gap-2">
          {CORES_ACESSORIO.map((hex) => (
            <button
              key={hex}
              type="button"
              role="radio"
              aria-checked={visual.corAcessorio === hex}
              aria-label={hex}
              onClick={() => definirHandy({ corAcessorio: hex })}
              className={`size-7 rounded-full transition hover:scale-110 ${
                visual.corAcessorio === hex ? 'ring-2 ring-brand-500 ring-offset-2 ring-offset-white' : ''
              }`}
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </section>
    </div>
  )
}
