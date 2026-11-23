/**
 * Os ícones que o usuário pode escolher para um agente. Os arquivos ficam em frontend/public/agentes/ e o caminho
 * é a partir de public (ex.: '/agentes/azul.webp'). Para acrescentar um ícone: coloque o arquivo na pasta e uma linha aqui.
 * Imagem quadrada, WebP ou PNG, 512 × 512 px; aparece recortada em círculo. Se o arquivo não existir, a grade mostra o
 * avatar padrão de perfil no lugar.
 *
 * O nome e a descrição dos agentes não ficam aqui: o usuário escreve os dele no próprio widget.
 */
export interface IconeDeAgente {
  /** Identificador estável do ícone */
  id: string
  /** Nome do ícone, para leitores de tela e dica */
  rotulo: string
  caminho: string
}

export const ICONES_DE_AGENTE: IconeDeAgente[] = [
  { id: 'azul', rotulo: 'Azul', caminho: '/agentes/azul.webp' },
  { id: 'verde', rotulo: 'Verde', caminho: '/agentes/verde.webp' },
  { id: 'laranja', rotulo: 'Laranja', caminho: '/agentes/laranja.webp' },
  { id: 'vermelho', rotulo: 'Vermelho', caminho: '/agentes/vermelho.webp' },
  { id: 'amarelo', rotulo: 'Amarelo', caminho: '/agentes/amarelo.webp' },
  { id: 'roxo', rotulo: 'Roxo', caminho: '/agentes/roxo.webp' },
  { id: 'rosa-claro', rotulo: 'Rosa', caminho: '/agentes/rosa-claro.webp' },
  { id: 'verde-quadrado', rotulo: 'Esmeralda', caminho: '/agentes/verde-quadrado.webp' },
  { id: 'transparente', rotulo: 'Cristal', caminho: '/agentes/transparente.webp' },
]
