import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { iniciarLimpezaDeConteudo } from './lib/limpezaDeConteudo'

// O que um widget guarda (texto, tabela, código…) some quando ele é removido
iniciarLimpezaDeConteudo()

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
