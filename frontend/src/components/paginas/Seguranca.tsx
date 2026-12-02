import { Pagina, Secao, CARTAO } from './Base'

/*
 * Página Segurança. Cada frase foi conferida no código antes de entrar aqui (a tabela com arquivo e linha fica no
 * registro do card). Ao mudar o comportamento de armazenamento, sessão ou cifra, revise este texto junto.
 */

interface Item {
  titulo: string
  texto: string
}

const SECOES: { id: string; rotulo: string; titulo: string; resumo: string; itens: Item[] }[] = [
  {
    id: 'extrato',
    rotulo: 'Extrato',
    titulo: 'O extrato não sai do aparelho',
    resumo: 'A importação acontece inteira no seu navegador.',
    itens: [
      { titulo: 'Lido no navegador', texto: 'O arquivo CSV ou OFX que você escolhe é lido pelo próprio navegador. O conteúdo não é enviado ao servidor nem a outro serviço.' },
      { titulo: 'Só entra quando você confirma', texto: 'Antes de gravar, a prévia mostra quantos lançamentos são novos, quantos já existiam e quantos não deu para ler. Fechar a janela descarta tudo.' },
      { titulo: 'O arquivo não é guardado', texto: 'Ficam só os lançamentos (data, descrição, valor e tipo). O arquivo original não é copiado para o app.' },
    ],
  },
  {
    id: 'financas',
    rotulo: 'Finanças',
    titulo: 'Finanças ficam só neste aparelho',
    resumo: 'Lançamentos e despesas fixas são guardados no navegador, separados por conta.',
    itens: [
      { titulo: 'Guardadas no navegador', texto: 'Lançamentos e despesas fixas ficam no armazenamento local do navegador, numa área separada para cada conta que entra neste aparelho.' },
      { titulo: 'Não sobem para o servidor', texto: 'O app não envia as finanças para a sua conta. E o servidor recusa gravá-las, mesmo que alguém tente mandar.' },
      { titulo: 'Cópias antigas voltam para o aparelho', texto: 'Se a sua conta tinha uma cópia das finanças de uma versão anterior, o app a traz para o aparelho e depois a apaga do servidor.' },
    ],
  },
  {
    id: 'backup',
    rotulo: 'Backup',
    titulo: 'Backup e como apagar',
    resumo: 'Como as finanças não estão na conta, o backup é seu.',
    itens: [
      { titulo: 'Baixar backup', texto: 'No componente Lançamentos, o botão de backup gera um arquivo no próprio navegador e o salva no seu aparelho. Use para trocar de aparelho.' },
      { titulo: 'Restaurar soma, não apaga', texto: 'Restaurar um backup acrescenta o que falta, sem apagar nem sobrescrever o que já existe.' },
      { titulo: 'Apagar um lançamento', texto: 'Cada lançamento tem o botão de remover, na lista do componente Lançamentos.' },
      { titulo: 'Apagar tudo deste aparelho', texto: 'No menu da conta, “Sair e apagar os dados deste aparelho” encerra a sessão e remove do navegador os dados da sua conta guardados neste aparelho, inclusive as finanças. Elas não têm outra cópia: baixe o backup antes.' },
    ],
  },
  {
    id: 'sessao',
    rotulo: 'Sessão',
    titulo: 'Login, cookies e sessão',
    resumo: 'O que protege a sua conta no servidor.',
    itens: [
      { titulo: 'Cookie de sessão protegido', texto: 'A sessão usa um cookie HttpOnly (o JavaScript da página não consegue lê-lo) e SameSite=Lax. Ela vale por até 7 dias.' },
      { titulo: 'Proteção contra CSRF', texto: 'Na sessão do navegador, pedidos que mudam dados precisam de um token anti-CSRF, que o app manda num cabeçalho próprio.' },
      { titulo: 'Senha só como hash', texto: 'A senha é guardada como hash (BCrypt), nunca como texto.' },
      { titulo: 'Dados da conta exigem login', texto: 'Os endereços da API, fora os de autenticação, só respondem a quem está logado.' },
      {
        titulo: 'Envio de dados só ao próprio app',
        texto: 'Quando o app é servido pelo servidor do HandyPlan, a política de segurança de conteúdo só deixa o código da página enviar dados (fetch, XHR) ao próprio endereço. As fontes do widget Texto vêm do Google Fonts, que recebe o pedido dessas fontes.',
      },
    ],
  },
  {
    id: 'limites',
    rotulo: 'Limites',
    titulo: 'O que não é garantido',
    resumo: 'Para você decidir com informação completa.',
    itens: [
      { titulo: 'Sem cifra no aparelho', texto: 'As finanças ficam no navegador sem cifra. Quem usar este aparelho com acesso ao navegador consegue lê-las.' },
      { titulo: 'O backup não é cifrado', texto: 'O arquivo de backup é um JSON legível. Guarde em lugar seguro.' },
      { titulo: 'Limpar o navegador apaga as finanças', texto: 'Limpar os dados do site, usar janela anônima ou trocar de aparelho deixa as finanças para trás. Só o backup as recupera.' },
      { titulo: 'O resto fica na conta', texto: 'Tarefas, guias e anotações vão para a sua conta, no servidor, sem cifra de ponta a ponta. Uma guia ou anotação grande demais, ou que o servidor recuse, fica só neste aparelho.' },
      { titulo: 'Extensões do navegador', texto: 'Extensões instaladas no seu navegador podem ler as páginas que você abre. O app não controla isso.' },
    ],
  },
]

export function Seguranca() {
  return (
    <Pagina
      titulo="Segurança"
      resumo="Como os seus dados são guardados, o que sai ou não do aparelho e o que não é garantido."
      secoes={SECOES.map((s) => ({ id: s.id, rotulo: s.rotulo }))}
    >
      {SECOES.map((s) => (
        <Secao key={s.id} id={s.id} titulo={s.titulo} resumo={s.resumo}>
          <dl className={`divide-y divide-slate-200 ${CARTAO}`}>
            {s.itens.map((it) => (
              <div key={it.titulo} className="grid gap-x-6 gap-y-1 px-5 py-3.5 sm:grid-cols-[200px_minmax(0,1fr)]">
                <dt className="text-sm font-semibold text-slate-900">{it.titulo}</dt>
                <dd className="text-sm leading-relaxed text-slate-700">{it.texto}</dd>
              </div>
            ))}
          </dl>
        </Secao>
      ))}
    </Pagina>
  )
}
