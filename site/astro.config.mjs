import { defineConfig } from 'astro/config'

// Site de apresentação do HandyPlan: separado do produto, só páginas estáticas.
// Roda em http://localhost:4321; o produto continua em http://localhost:8080.
export default defineConfig({
  server: { port: 4321 },
  devToolbar: { enabled: false },
})
