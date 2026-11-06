import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Site de apresentação do HandyPlan: separado do produto, em React + TypeScript + CSS.
// Roda em http://localhost:4321; o produto continua em http://localhost:8080.
export default defineConfig({
  plugins: [react()],
  server: { port: 4321, strictPort: true },
  preview: { port: 4321, strictPort: true },
})
