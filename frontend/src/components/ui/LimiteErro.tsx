import { Component, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'

/** Impede que o erro de um widget derrube o app inteiro. */
export class LimiteErro extends Component<{ titulo: string; children: ReactNode }, { erro: boolean }> {
  state = { erro: false }

  static getDerivedStateFromError() {
    return { erro: true }
  }

  componentDidCatch(erro: unknown) {
    console.error(`Erro no widget ${this.props.titulo}:`, erro)
  }

  render() {
    if (!this.state.erro) return this.props.children
    return (
      <div role="alert" className="card flex h-full flex-col items-center justify-center gap-2 p-4 text-center">
        <AlertTriangle aria-hidden className="size-6 text-red-600" />
        <p className="text-sm">{this.props.titulo} teve um problema.</p>
        <button type="button" className="btn-secondary px-3 py-1.5" onClick={() => this.setState({ erro: false })}>
          Tentar novamente
        </button>
      </div>
    )
  }
}
