import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { iniciarLimpezaDeConteudo } from './lib/limpezaDeConteudo'

// O que um widget guarda (texto, tabela, código…) some quando ele é removido
iniciarLimpezaDeConteudo()

// Dados de exemplo (handySeed.aplicar() / handySeed.limpar() no console): só em desenvolvimento, em localhost.
// Em produção o import.meta.env.DEV é falso e o bloco, com o arquivo do seed, sai do pacote.
if (import.meta.env.DEV && ['localhost', '127.0.0.1'].includes(location.hostname)) {
  import('./dev/seed').then((m) => {
    ;(window as unknown as { handySeed: unknown }).handySeed = { aplicar: m.aplicarSeed, limpar: m.limparSeed }
  })
}

// Depois de um deploy, uma aba antiga pede pedaços (chunks) que não existem mais: recarrega uma vez
// para pegar a versão nova. A marca na sessão evita recarregar em loop se o erro for outro.
window.addEventListener('vite:preloadError', (e) => {
  try {
    if (sessionStorage.getItem('handyplan-recarregou')) return
    sessionStorage.setItem('handyplan-recarregou', '1')
  } catch {
    return
  }
  e.preventDefault()
  location.reload()
})
window.addEventListener('load', () => {
  setTimeout(() => {
    try {
      sessionStorage.removeItem('handyplan-recarregou')
    } catch {
      // sem sessionStorage
    }
  }, 10000)
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
