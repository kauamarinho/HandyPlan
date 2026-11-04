import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Porta fixa: se estiver ocupada o Vite falha em vez de pular para outra
  // (o CORS do backend só libera a origem configurada em CORS_ORIGENS).
  const porta = Number(env.FRONT_PORTA ?? 5173)

  return {
    plugins: [react(), tailwindcss()],
    server: { port: porta, strictPort: true },
    preview: { port: porta, strictPort: true },
  }
})
