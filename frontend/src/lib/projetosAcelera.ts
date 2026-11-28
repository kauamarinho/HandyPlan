/** Projetos da comunidade Acelera Dev, como aparecem no Acelera Hub (https://hub.aceleradev.com.br/). */
export const HUB_ACELERADEV = 'https://hub.aceleradev.com.br/'

export interface Projeto {
  nome: string
  autor: string
  descricao: string
  stack: string[]
  url: string
}

export const projetosAcelera: Projeto[] = [
  { nome: 'Money Flow', autor: 'Guilherme Pessoa', descricao: 'Mande um áudio no Telegram e o gasto aparece no seu painel em 5 segundos.', stack: ['Java', 'Spring Boot', 'React', 'PostgreSQL', 'Telegram'], url: 'https://landing-page-money-flow.vercel.app/' },
  { nome: 'Octo', autor: 'Lucas Marujo', descricao: 'Um ambiente para rodar e orquestrar vários agentes de código numa janela só.', stack: ['Rust', 'TypeScript', 'JavaScript'], url: 'https://octo.marujo.dev/' },
  { nome: 'XanaScript', autor: 'Flavio Luiz', descricao: 'Uma linguagem de programação com sintaxe em português, que compila para JavaScript e WebAssembly.', stack: ['JavaScript', 'Node.js', 'WebAssembly'], url: 'https://xanascript.xyz/' },
  { nome: 'Acelera Globe', autor: 'Guilherme Pessoa', descricao: 'Um globo interativo com os devs da Acelera Dev espalhados pelo mundo.', stack: ['TypeScript', 'React', 'Mapbox GL', 'Java', 'Quarkus'], url: 'https://resultados.aceleradev.com.br' },
  { nome: 'StudyRats', autor: 'Elson Reis', descricao: 'Check-in de estudo com foto: o calendário registra a constância e o ranking mostra quem mantém o ritmo.', stack: ['React', 'Vite', 'Supabase', 'Tailwind CSS'], url: 'https://studyrats-vert.vercel.app' },
  { nome: 'Acelera Commits', autor: 'Luanderson', descricao: 'Um jogo para aprender git de verdade, direto no navegador.', stack: ['Next.js'], url: 'https://acelera-commits.luanderson.dev.br' },
  { nome: 'Instablock', autor: 'Lucas Marujo', descricao: 'Bloqueador de apps que faz o impulso esperar 30 minutos.', stack: ['Android', 'iOS'], url: 'https://acelera.marujo.dev' },
  { nome: 'Screen', autor: 'Willian Figueiredo', descricao: 'Transforma a call do Discord numa sala com tela, câmera e palco, direto no navegador.', stack: ['TypeScript', 'React', 'Node.js', 'LiveKit', 'MongoDB'], url: 'http://screen.willradoux.com/sobre' },
  { nome: 'Acelera Lê!', autor: 'Pablo Soares e Lucas Bizoni', descricao: 'A estante de leitura da Acelera Dev: roadmaps de livros, do iniciante ao avançado.', stack: ['JavaScript', 'HTML', 'CSS'], url: 'https://acelera-le.vercel.app/' },
  { nome: 'Plano de Carreira 3.0', autor: 'Guilherme Pessoa', descricao: 'Seus próximos 12 meses em tech, planejados numa conversa de 10 minutos.', stack: ['React', 'Vite', 'Fastify', 'PostgreSQL', 'IA'], url: 'https://plano.aceleradev.com.br/' },
]
