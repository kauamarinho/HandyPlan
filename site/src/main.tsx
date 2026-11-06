import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App, APP } from './App'
import './styles/global.css'
import './styles/site.css'

// /app leva direto ao produto (o sistema de planejamento), que roda separado do site.
if (location.pathname.replace(/\/$/, '') === '/app') {
  location.replace(APP)
} else {
  createRoot(document.getElementById('raiz')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
