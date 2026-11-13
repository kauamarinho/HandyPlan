// Evita o clarão branco antes da abertura (só na primeira carga da sessão).
// Fica num arquivo próprio (e não inline no index.html) para a política de segurança do servidor (CSP) não precisar de 'unsafe-inline' em scripts.
try {
  if (!sessionStorage.getItem('handyplan-abertura')) document.documentElement.classList.add('abrindo')
  // Já pinta a abertura com a cor de destaque salva, sem passar pelo azul padrão (mesmos tons 600 de lib/aparencia.ts)
  var tons = {
    azul: '#2563eb', indigo: '#4f46e5', violeta: '#7c3aed', rosa: '#db2777', coral: '#e11d48', laranja: '#ea580c', esmeralda: '#059669', oceano: '#0d9488', grafite: '#475569',
    ceu: '#0284c7', ciano: '#0891b2', lima: '#65a30d', ambar: '#d97706', vermelho: '#dc2626', fucsia: '#c026d3', roxo: '#9333ea', terra: '#57534e',
  }
  var salvo = JSON.parse(localStorage.getItem('handyplan-aparencia') || '{}').state || {}
  if (tons[salvo.paleta]) document.documentElement.style.setProperty('--paleta-600', tons[salvo.paleta])
} catch (e) {}
