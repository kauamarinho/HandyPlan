/// <reference lib="webworker" />
/**
 * Service worker do HandyPlan (ainda não registrado).
 *
 * TODO (PWA):
 *  - Instalar `vite-plugin-pwa` e configurar em vite.config.ts com strategies: 'injectManifest',
 *    srcDir: 'src', filename: 'sw.ts'.
 *  - Manifest previsto:
 *      name: 'HandyPlan'
 *      short_name: 'HandyPlan'
 *      theme_color: '#4f46e5'
 *      display: 'standalone'
 *      ícones 192/512 em /public
 *  - Precache dos assets (workbox-precaching) e fallback offline.
 *
 * TODO (Web Push):
 *  - Registrar o SW e pedir permissão de notificação ao abrir o app.
 *  - Assinar com PushManager.subscribe (chave VAPID do backend) e enviar a subscription à API.
 *  - Tratar o evento 'push' para exibir "Saia às HH:MM para chegar a tempo em <tarefa>"
 *    e o evento 'notificationclick' para abrir /inicio.
 */
declare const self: ServiceWorkerGlobalScope

self.addEventListener('install', () => {
  void self.skipWaiting()
})

export {}
