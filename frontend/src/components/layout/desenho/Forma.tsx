import { aceitaTextoDentro, areaDoTexto, caminhoDoLapis, type Elemento, FONTES, pontasDaSeta, quebrarTexto } from '../../../lib/desenho'

/** A cor 'auto' segue o tema: escura no claro e clara no escuro (o token já se inverte no tema escuro). */
export const COR_AUTO = 'var(--color-slate-900)'
export const resolverCorPadrao = (c: string) => (c === 'auto' ? COR_AUTO : c)

const pontilhado = (largura: number) => `0.1 ${largura * 2.4}`
const tracejado = (largura: number) => `${largura * 4} ${largura * 3}`

/**
 * Um elemento do desenho, em SVG. `resolver` troca as cores (a exportação usa cores já resolvidas, sem variáveis CSS).
 * Em tela, `ativo` deixa o elemento pegar o mouse; a faixa invisível mais larga facilita acertar um traço fino.
 */
export function Forma({ el, resolver = resolverCorPadrao, ativo = false, apagando = false, zoom = 1 }: { el: Elemento; resolver?: (c: string) => string; ativo?: boolean; apagando?: boolean; zoom?: number }) {
  // A cor do traço é sempre automática: segue o tema (preta no claro, branca no escuro), inclusive nos desenhos já feitos
  const traco = resolver('auto')
  const preench = el.preenchimento === 'transparent' ? 'none' : resolver(el.preenchimento)
  const dash = el.estiloTraco === 'tracejado' ? tracejado(el.largura) : el.estiloTraco === 'pontilhado' ? pontilhado(el.largura) : undefined
  const comum = { stroke: traco, strokeWidth: el.largura, strokeDasharray: dash, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const raio = el.bordas === 'arredondadas' ? Math.min(24, Math.min(el.w, el.h) * 0.14) : 0
  const cx = el.x + el.w / 2
  const cy = el.y + el.h / 2
  const hit = Math.max(14 / zoom, el.largura + 6)

  let miolo: React.ReactNode = null
  let faixa: React.ReactNode = null
  switch (el.tipo) {
    case 'retangulo':
      miolo = <rect x={el.x} y={el.y} width={el.w} height={el.h} rx={raio} fill={preench} {...comum} />
      faixa = <rect x={el.x} y={el.y} width={el.w} height={el.h} rx={raio} fill="none" stroke="transparent" strokeWidth={hit} pointerEvents="stroke" />
      break
    case 'losango': {
      const d = `${cx},${el.y} ${el.x + el.w},${cy} ${cx},${el.y + el.h} ${el.x},${cy}`
      miolo = <polygon points={d} fill={preench} {...comum} />
      faixa = <polygon points={d} fill="none" stroke="transparent" strokeWidth={hit} pointerEvents="stroke" />
      break
    }
    case 'elipse':
      miolo = <ellipse cx={cx} cy={cy} rx={el.w / 2} ry={el.h / 2} fill={preench} {...comum} />
      faixa = <ellipse cx={cx} cy={cy} rx={el.w / 2} ry={el.h / 2} fill="none" stroke="transparent" strokeWidth={hit} pointerEvents="stroke" />
      break
    case 'linha':
    case 'seta': {
      const pts = el.pontos ?? []
      const d = pts.map((p, i) => `${i ? 'L' : 'M'} ${p[0]} ${p[1]}`).join(' ')
      miolo = (
        <>
          <path d={d} fill="none" {...comum} />
          {el.tipo === 'seta' && pontasDaSeta(pts, el.largura).map((p) => <path key={`${p[1][0]}-${p[1][1]}`} d={`M ${p[0][0]} ${p[0][1]} L ${p[1][0]} ${p[1][1]}`} fill="none" {...comum} strokeDasharray={undefined} />)}
        </>
      )
      faixa = <path d={d} fill="none" stroke="transparent" strokeWidth={hit} pointerEvents="stroke" />
      break
    }
    case 'lapis': {
      const d = caminhoDoLapis(el.pontos ?? [])
      miolo = <path d={d} fill="none" {...comum} />
      faixa = <path d={d} fill="none" stroke="transparent" strokeWidth={hit} pointerEvents="stroke" />
      break
    }
    case 'texto': {
      const linhas = (el.texto ?? '').split('\n')
      const x = el.alinhamento === 'left' ? el.x : el.alinhamento === 'center' ? cx : el.x + el.w
      miolo = (
        <text x={x} y={el.y} fill={traco} fontFamily={FONTS(el)} fontSize={el.tamanhoFonte} textAnchor={el.alinhamento === 'left' ? 'start' : el.alinhamento === 'center' ? 'middle' : 'end'} dominantBaseline="hanging" style={{ whiteSpace: 'pre' }}>
          {linhas.map((l, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: as linhas são refeitas a cada edição, a posição é a identidade
            <tspan key={i} x={x} dy={i === 0 ? 0 : el.tamanhoFonte * 1.3}>
              {l || ' '}
            </tspan>
          ))}
        </text>
      )
      faixa = <rect x={el.x} y={el.y} width={el.w} height={el.h} fill="transparent" pointerEvents="all" />
      break
    }
    case 'imagem':
      miolo = <image href={el.src} x={el.x} y={el.y} width={el.w} height={el.h} preserveAspectRatio="none" />
      faixa = <rect x={el.x} y={el.y} width={el.w} height={el.h} fill="transparent" pointerEvents="all" />
      break
  }

  return (
    <g
      data-el={ativo ? el.id : undefined}
      transform={el.angulo ? `rotate(${(el.angulo * 180) / Math.PI} ${cx} ${cy})` : undefined}
      opacity={(apagando ? 0.25 : 1) * (el.opacidade / 100)}
      style={{ pointerEvents: ativo ? 'auto' : 'none' }}
    >
      {ativo && faixa}
      {/* Forma preenchida: o miolo também pega o mouse; vazia, só o traço (assim dá para clicar nos widgets por baixo) */}
      <g style={{ pointerEvents: ativo && preench !== 'none' ? 'auto' : 'none' }}>{miolo}</g>
      {aceitaTextoDentro(el) && el.texto?.trim() && <TextoDaForma el={el} cor={traco} />}
    </g>
  )
}

const FONTS = (el: Elemento) => FONTES[el.fonte]

/** Texto dentro da forma: centralizado, com quebra de linha dentro da área útil. Não pega o mouse (o clique vai para a forma). */
function TextoDaForma({ el, cor }: { el: Elemento; cor: string }) {
  const linhas = quebrarTexto(el.texto ?? '', areaDoTexto(el).w, el.tamanhoFonte)
  const passo = el.tamanhoFonte * 1.3
  const cx = el.x + el.w / 2
  const topo = el.y + el.h / 2 - (linhas.length * passo) / 2
  return (
    <text x={cx} y={topo} fill={cor} fontFamily={FONTS(el)} fontSize={el.tamanhoFonte} textAnchor="middle" dominantBaseline="hanging" pointerEvents="none" style={{ whiteSpace: 'pre', userSelect: 'none' }}>
      {linhas.map((l, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: as linhas são refeitas a cada edição, a posição é a identidade
        <tspan key={i} x={cx} dy={i === 0 ? 0 : passo}>
          {l || ' '}
        </tspan>
      ))}
    </text>
  )
}
