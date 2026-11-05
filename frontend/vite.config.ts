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
    build: {
      // O único pedaço acima de 500 kB é o editor de anotações (Tiptap), que já carrega sob demanda.
      chunkSizeWarningLimit: 700,
      rolldownOptions: {
        output: {
          // Bibliotecas em pedaços próprios: mudam pouco, então ficam em cache entre um deploy e outro.
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\/](react|react-dom|scheduler)[\/]/ },
              { name: 'motion', test: /node_modules[\/](motion|motion-dom|motion-utils|framer-motion)[\/]/ },
              { name: 'formularios', test: /node_modules[\/](zod|react-hook-form|@hookform)[\/]/ },
              { name: 'datas', test: /node_modules[\/](react-day-picker|date-fns|@date-fns)[\/]/ },
              { name: 'radix', test: /node_modules[\/](@radix-ui|@floating-ui)[\/]/ },
              { name: 'dados', test: /node_modules[\/](@tanstack|axios|zustand)[\/]/ },
            ],
          },
        },
      },
    },
  }
})
