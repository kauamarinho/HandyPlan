/**
 * Ícones das plataformas dos plugins, desenhados em SVG (sem biblioteca): o avião de papel do Telegram
 * e o calendário "31" do Google Agenda. O e-mail usa o envelope genérico (não é de uma plataforma só).
 */

export function IconeTelegram({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <circle cx="12" cy="12" r="12" fill="#2AABEE" />
      <path
        fill="#fff"
        d="M5.43 11.87 16.9 7.45c.53-.2 1 .13.82.94l-1.95 9.2c-.14.66-.53.82-1.08.51l-2.98-2.2-1.44 1.39c-.16.16-.29.29-.6.29l.21-3.03 5.52-4.99c.24-.21-.05-.33-.37-.12l-6.83 4.3-2.94-.92c-.64-.2-.65-.64.14-.95Z"
      />
    </svg>
  )
}

export function IconeGoogleAgenda({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      {/* folha branca com as quatro cores do Google nas bordas e o canto dobrado */}
      <rect x="3" y="3" width="18" height="18" rx="2.5" fill="#fff" />
      <path d="M5.5 3h13A2.5 2.5 0 0 1 21 5.5V7H3V5.5A2.5 2.5 0 0 1 5.5 3Z" fill="#4285F4" />
      <path d="M3 7h2v11.5a.5.5 0 0 0 .5.5H7v2H5.5A2.5 2.5 0 0 1 3 18.5Z" fill="#34A853" />
      <path d="M7 19h10v2H7Z" fill="#FBBC04" />
      <path d="M17 21v-4h4Z" fill="#EA4335" />
      <path d="M19 7h2v10h-2Z" fill="#1967D2" />
      <text x="12" y="16.6" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight="700" fontSize="8" fill="#4285F4">
        31
      </text>
    </svg>
  )
}
