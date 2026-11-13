import type { TipoWidget } from '../stores/guiasStore'

/** Explicação de um componente, mostrada na página dele (#/componentes/<tipo>). */
export interface GuiaComponente {
  /** Uma frase: para que serve */
  resumo: string
  /** Passo a passo de uso, na ordem */
  comoFunciona: { titulo: string; texto: string }[]
  /** Quando usar, quando evitar e um truque */
  faca: string
  evite: string
  dica: string
  /** Frases prontas para pedir ao Handy (ficam num bloco que dá para copiar) */
  pedidos: string[]
  /** Com quais componentes combina bem */
  combina: TipoWidget[]
}

export const GUIA_COMPONENTES: Partial<Record<TipoWidget, GuiaComponente>> = {
  timer: {
    resumo: 'Uma contagem regressiva da sua agenda: quanto falta para a próxima tarefa começar ou, com uma em andamento, para ela acabar.',
    comoFunciona: [
      { titulo: 'Segue a agenda sozinho', texto: 'Não precisa ligar nem configurar: ele pega a próxima tarefa de hoje e começa a contar.' },
      { titulo: 'Em andamento, conta até o fim', texto: 'Quando uma tarefa começa, o timer passa a mostrar quanto falta para ela terminar.' },
      { titulo: 'A barra enche', texto: 'A barra embaixo do número vai enchendo conforme o tempo passa, para ver de relance quanto já foi.' },
    ],
    faca: 'Deixe pequeno e no alto da guia: é para bater o olho, não para ler.',
    evite: 'Ele não serve de cronômetro livre: só conta o tempo das tarefas da agenda.',
    dica: 'Combinado com as Tarefas no Dia, mostra o que vem e quanto tempo você tem até lá.',
    pedidos: ['Qual é a minha próxima tarefa?', 'Passa a próxima tarefa para daqui a uma hora'],
    combina: ['tarefasDiarias', 'programacao', 'calendario'],
  },
  contato: {
    resumo: 'As pessoas que você mais procura, à mão: um cartão de uma pessoa ou uma lista, com foto, nome, apelido e telefone.',
    comoFunciona: [
      { titulo: 'Uma pessoa ou uma lista', texto: 'O ícone no topo troca entre o cartão de uma pessoa e a lista de contatos. Cada forma guarda as próprias pessoas.' },
      { titulo: 'Recolha para economizar espaço', texto: 'A seta esconde o apelido e o telefone e deixa só a foto e o nome; na lista, a seta de cada linha abre os detalhes.' },
      { titulo: 'Ligue com um toque', texto: 'O telefone é um botão: no celular, toca para ligar.' },
    ],
    faca: 'Use o cartão para uma pessoa importante e a lista para a família ou a equipe.',
    evite: 'Ele não sincroniza com a agenda do celular: os contatos ficam só no Handy.',
    dica: 'Clique na foto para trocar a imagem; ela é reduzida antes de ser guardada.',
    pedidos: [],
    combina: ['eventos', 'texto', 'lista'],
  },
  despesasFixas: {
    resumo: 'As contas que se repetem todo mês, como aluguel, internet e assinaturas: o total fixo e quanto falta para cada vencimento.',
    comoFunciona: [
      { titulo: 'Cadastre uma vez', texto: 'Em “Adicionar”, informe o nome, o valor e o dia do vencimento. Ela vale para todos os meses.' },
      { titulo: 'Veja o que vence', texto: 'Cada conta mostra quantos dias faltam para o próximo vencimento.' },
      { titulo: 'O total do mês', texto: 'No alto, a soma de tudo o que é fixo: o mínimo que sai todo mês.' },
    ],
    faca: 'Deixe ao lado do Resumo financeiro para ver o fixo e o que sobra.',
    evite: 'Gastos que variam (mercado, lazer) vão em Lançamentos, não aqui.',
    dica: 'Uma assinatura esquecida aparece fácil quando todas estão listadas juntas.',
    pedidos: [],
    combina: ['finResumo', 'finLancamentos', 'finDia'],
  },
  codigo: {
    resumo: 'Um espaço para código no estilo de uma IDE (IntelliJ ou VS Code): para colar um trecho que você está estudando, escrever e deixar guardado.',
    comoFunciona: [
      { titulo: 'Escolha a linguagem', texto: 'Java, TypeScript/JavaScript, Python, SQL, terminal (Shell), JSON ou texto puro. As cores seguem a linguagem.' },
      { titulo: 'Escreva como numa IDE', texto: 'Números de linha, Tab que indenta, Enter que mantém a indentação e a posição do cursor na barra de baixo.' },
      { titulo: 'Fica salvo', texto: 'Tudo é guardado sozinho, um arquivo por widget. O nome do arquivo se edita na aba do topo.' },
    ],
    faca: 'Use um widget por assunto: um para o exercício de Java, outro para as consultas SQL que você está aprendendo.',
    evite: 'Ele não executa o código; para rodar, copie para a sua IDE ou terminal.',
    dica: 'Para sair do editor pelo teclado, aperte Esc e depois Tab (o Tab sozinho indenta).',
    pedidos: [],
    combina: ['texto', 'topicos', 'timer'],
  },
  calendario: {
    resumo: 'O seu tempo em seis visões: o mês com as tarefas escritas em cada dia, a semana, um dia só, o trimestre, o ano inteiro em miniaturas ou uma lista dos próximos dias.',
    comoFunciona: [
      { titulo: 'Leia o mês', texto: 'Cada dia traz os compromissos escritos: as tarefas com um ponto na cor delas, a hora e o título; os eventos numa faixa colorida. O que não couber vira “+N outros”.' },
      { titulo: 'Escolha a visão', texto: 'O botão com o ícone, no canto, abre as seis visões: Dia, Semana, Mês, Trimestre, Ano e Lista. Cada calendário da guia lembra a sua, então dá para ter um de cada.' },
      { titulo: 'Abra um dia ou uma tarefa', texto: 'Clicar no número do dia (ou num dia do ano e do trimestre) mostra tudo o que está marcado nele. Clicar numa tarefa abre a edição.' },
      { titulo: 'Use a lista para ver o que vem', texto: 'A visão Lista mostra uma faixa com os dias que têm compromisso e, abaixo, cada dia com o nome e as tarefas dele, rolando de dia em dia.' },
    ],
    faca: 'Use como visão geral, no canto de uma guia de planejamento.',
    evite: 'Em tamanho pequeno os títulos ficam cortados e a hora some: dê espaço a ele.',
    dica: 'Dar uma cor por assunto (estudo, treino, trabalho) deixa o mês legível só pelos pontos.',
    pedidos: ['O que eu tenho marcado para sexta?', 'Em quais dias desta semana eu estou livre?', 'Marca dentista dia 20 às 15h'],
    combina: ['tarefasDiarias', 'programacao', 'eventos'],
  },
  programacao: {
    resumo: 'A semana em sete colunas, com as tarefas em blocos de horário. É onde você enxerga a rotina e encontra os buracos da agenda.',
    comoFunciona: [
      { titulo: 'Uma coluna por dia', texto: 'De segunda a domingo, com o dia de hoje destacado. Cada bloco é uma tarefa com hora marcada.' },
      { titulo: 'Adicione direto no dia', texto: 'O “Adicionar” de cada coluna abre o formulário já com aquele dia preenchido.' },
      { titulo: 'Navegue pelas semanas', texto: 'As setas trocam de semana e “Esta semana” volta para hoje.' },
    ],
    faca: 'Dê espaço a ele: funciona melhor largo, ocupando a parte de cima da guia.',
    evite: 'Em espaços estreitos os blocos ficam apertados; prefira as Tarefas na visão Semana.',
    dica: 'Tarefas que se repetem aparecem sozinhas em todas as semanas: cadastre uma vez só.',
    pedidos: ['Organize a minha semana', 'Onde tenho tempo livre esta semana?', 'Marca academia segunda, quarta e sexta às 7h'],
    combina: ['calendario', 'tarefasDiarias'],
  },
  eventos: {
    resumo: 'Os compromissos com hora marcada: reuniões, provas, consultas. Mostra o que é hoje e o que vem a seguir.',
    comoFunciona: [
      { titulo: 'Crie o evento', texto: '“Adicionar evento” pede o nome, o dia e a hora. Diferente da tarefa, o evento não tem “feito”: ele acontece.' },
      { titulo: 'Acompanhe os próximos', texto: 'A lista vem em ordem: primeiro os de hoje, depois os seguintes.' },
      { titulo: 'O que passou fica apagado', texto: 'Os eventos de hoje que já aconteceram continuam na lista, mais claros, para você não perder a conta do dia.' },
    ],
    faca: 'Use para o que tem hora e não depende de você marcar como concluído.',
    evite: 'Não use para afazeres do dia a dia: esses são tarefas.',
    dica: 'Deixe ao lado do Calendário para ter o mês e os compromissos na mesma olhada.',
    pedidos: [],
    combina: ['calendario', 'tarefasDiarias'],
  },
  tarefasDiarias: {
    resumo: 'As tarefas do dia, da semana ou do mês, para marcar como feitas. O ícone no topo troca o período.',
    comoFunciona: [
      { titulo: 'Escolha o período', texto: 'Dia é o checklist de hoje; Semana separa a semana em sete colunas; Mês lista o mês inteiro, dia a dia.' },
      { titulo: 'Marque como feito', texto: 'Um clique na caixa conclui a tarefa. O contador no canto mostra feitas e total.' },
      { titulo: 'Some uma tarefa rápida', texto: '“Adicionar tarefa”, no rodapé, cria uma tarefa nova.' },
    ],
    faca: 'Deixe um no Dia sempre à vista e outro na Semana para planejar.',
    evite: 'No Mês a lista fica longa: use para revisar, não para o dia a dia.',
    dica: 'Poucas tarefas por dia funcionam melhor do que uma lista que nunca fecha.',
    pedidos: ['O que eu tenho hoje?', 'Como está a minha semana?', 'Adiciona “revisar o relatório” para hoje'],
    combina: ['calendario', 'programacao'],
  },
  tarefas: {
    resumo: 'Todas as tarefas num lugar só, com filtro por situação. É o inventário: nada fica escondido em outro dia.',
    comoFunciona: [
      { titulo: 'Filtre', texto: 'O seletor no canto mostra todas as tarefas ou só as de uma situação, como as pendentes.' },
      { titulo: 'Edite ou remova', texto: 'Clique numa tarefa para abrir o formulário. A remoção pede confirmação.' },
      { titulo: 'Adicione', texto: '“Adicionar tarefa”, no rodapé, abre o formulário completo.' },
    ],
    faca: 'Use para revisar e limpar a lista de tempos em tempos.',
    evite: 'Não é a melhor tela para o dia a dia: ela mostra tudo, não o que importa agora.',
    dica: 'Uma passada semanal nos pendentes evita tarefas esquecidas.',
    pedidos: ['Quais tarefas estão pendentes nesta semana?', 'Marca “enviar o relatório” como concluída'],
    combina: ['tarefasDiarias', 'atividades'],
  },
  atividades: {
    resumo: 'Um ranking do que mais aparece na sua agenda. Mostra para onde o seu tempo está indo de verdade.',
    comoFunciona: [
      { titulo: 'Escolha o período', texto: '7, 30 ou 90 dias. O período vale para os dois gráficos de atividades ao mesmo tempo.' },
      { titulo: 'Escolha o gráfico', texto: 'Colunas, barras, rosca, linha ou radar: o seletor ao lado troca a forma sem mudar os dados.' },
      { titulo: 'Leia o ranking', texto: 'Cada item é uma atividade e o número é quantas vezes ela esteve na agenda.' },
    ],
    faca: 'Olhe uma vez por semana para conferir se a rotina bate com as prioridades.',
    evite: 'Com poucos dias de uso o gráfico ainda diz pouco; dê tempo a ele.',
    dica: 'Barras são melhores para comparar; rosca, para ver a fatia de cada atividade.',
    pedidos: ['O que eu mais fiz neste mês?', 'Quantas vezes eu treinei neste mês?'],
    combina: ['diasAtivos', 'tarefas'],
  },
  diasAtivos: {
    resumo: 'Quantas atividades caem em cada dia da semana. Revela os dias sobrecarregados e os que estão sobrando.',
    comoFunciona: [
      { titulo: 'Dia, semana ou mês', texto: 'No Dia, uma barra por dia da semana; na Semana, as últimas 8 semanas; no Mês, os últimos 12 meses.' },
      { titulo: 'Mesmo filtro do ranking', texto: 'No Dia, o filtro de 7, 30 ou 90 dias é compartilhado com as Atividades mais feitas.' },
      { titulo: 'Use para redistribuir', texto: 'Um dia muito acima dos outros é um convite para mover algo.' },
    ],
    faca: 'Deixe ao lado das Atividades mais feitas: juntos contam a história completa.',
    evite: 'Não compare semanas diferentes por aqui; ele soma o período todo.',
    dica: 'A forma de radar deixa o desenho da sua semana fácil de reconhecer.',
    pedidos: ['Qual é o meu dia mais cheio?', 'Equilibra melhor as minhas tarefas entre os dias'],
    combina: ['atividades', 'programacao'],
  },
  tarefasSituacao: {
    resumo: 'Quanto do dia, da semana ou do mês já foi feito: as tarefas concluídas, as pendentes e as canceladas, em um só gráfico.',
    comoFunciona: [
      { titulo: 'Escolha o período', texto: 'O ícone no topo troca entre hoje, esta semana e este mês.' },
      { titulo: 'Leia as fatias', texto: 'Cada fatia é uma situação. O título mostra quantas já foram feitas, como “3 de 8”.' },
      { titulo: 'Troque o gráfico', texto: 'O seletor no canto muda a forma: rosca, barras, colunas, linha ou radar.' },
    ],
    faca: 'Olhe no meio da semana para saber se dá tempo de fechar o que falta.',
    evite: 'Com poucas tarefas a rosca fica pouco informativa: nesse caso use barras.',
    dica: 'Junto das Atividades mais feitas, mostra o que você faz e quanto termina.',
    pedidos: ['O que ainda falta fazer esta semana?', 'Marca como feita a tarefa de estudar de hoje', 'Quantas tarefas eu concluí hoje?'],
    combina: ['atividades', 'diasAtivos', 'tarefasDiarias'],
  },
  handy: {
    resumo: 'O agente de planejamento. Você conversa por texto ou voz, e ele consulta a sua agenda, cria tarefas e sugere como organizar a semana.',
    comoFunciona: [
      { titulo: 'Peça em linguagem comum', texto: 'Escreva como falaria com alguém: “marca academia amanhã às 7h”. Ele entende e cria a tarefa.' },
      { titulo: 'Fale, se preferir', texto: 'O microfone ouve o seu pedido e o escreve para você. O Handy responde sempre por escrito, sem voz.' },
      { titulo: 'Personalize', texto: 'O botão da camiseta troca o fundo, a cor, o humor, os acessórios e os calçados do Handy.' },
    ],
    faca: 'Use para criar várias tarefas de uma vez ou para pedir uma visão da semana.',
    evite: 'Confira o que ele criou: o Handy acerta quase sempre, mas a agenda é sua.',
    dica: 'A aba Handy, na barra lateral, abre a conversa em tela cheia.',
    pedidos: ['Organize a minha semana', 'O que eu tenho hoje?', 'Onde tenho tempo livre esta semana?', 'Marca academia amanhã às 7h'],
    combina: ['programacao', 'tarefasDiarias'],
  },
  texto: {
    resumo: 'Um espaço para escrever livremente: um lembrete, uma frase, o título de uma guia. Você escolhe a fonte, o tamanho, a cor e o alinhamento.',
    comoFunciona: [
      { titulo: 'Escreva', texto: 'Clique no componente e digite. O texto fica salvo sozinho.' },
      { titulo: 'Dê estilo', texto: 'A barra do componente troca a fonte, o tamanho, a cor, o negrito, o itálico e o alinhamento.' },
      { titulo: 'Use quantos quiser', texto: 'Cada componente de texto guarda o próprio conteúdo: dá para ter vários na mesma guia.' },
    ],
    faca: 'Use para títulos, recados e metas que você quer ver sempre.',
    evite: 'Para textos longos, com listas e títulos, as Anotações servem melhor.',
    dica: 'Um texto grande no topo funciona como cabeçalho da guia.',
    pedidos: [],
    combina: ['imagem', 'lista', 'topicos'],
  },
  imagem: {
    resumo: 'Uma imagem sua dentro da guia: uma foto, um quadro de metas, o mapa da faculdade, um cronograma.',
    comoFunciona: [
      { titulo: 'Envie', texto: 'Arraste o arquivo para o componente, cole com Ctrl V ou escolha no computador.' },
      { titulo: 'Ajuste', texto: 'Os botões alternam entre preencher o espaço todo (cortando as sobras) e mostrar a imagem inteira.' },
      { titulo: 'Fica no navegador', texto: 'A imagem é reduzida e guardada neste navegador; não vai para a internet.' },
    ],
    faca: 'Use imagens que ajudam a decidir ou a lembrar: um horário, um mapa, uma meta.',
    evite: 'Não guarde aqui a única cópia de uma foto: limpar os dados do navegador apaga.',
    dica: 'Redimensione o componente em “Editar guia” até a imagem ficar no tamanho certo.',
    pedidos: [],
    combina: ['texto', 'arquivos'],
  },
  arquivos: {
    resumo: 'Uma área para enviar arquivos e deixá-los à mão na guia: um PDF da matéria, uma planilha, um comprovante.',
    comoFunciona: [
      { titulo: 'Envie', texto: 'Arraste os arquivos para a área pontilhada ou clique nela para escolher. Vários de uma vez também vale.' },
      { titulo: 'Baixe quando precisar', texto: 'Cada arquivo aparece na lista com o tamanho. A seta baixa; a lixeira remove.' },
      { titulo: 'Respeite o limite', texto: 'Cabem 1,5 MB por arquivo e 3 MB no total, porque tudo fica guardado no navegador.' },
    ],
    faca: 'Use para documentos pequenos que você consulta sempre.',
    evite: 'Não use como backup: os arquivos ficam só neste navegador.',
    dica: 'Para imagens, o componente Imagem mostra a figura em vez de só o nome.',
    pedidos: [],
    combina: ['imagem', 'texto', 'formulario'],
  },
  topicos: {
    resumo: 'Um assunto organizado em níveis: tópicos, subtópicos e sub-subtópicos que abrem e fecham. Bom para matérias, projetos e roteiros.',
    comoFunciona: [
      { titulo: 'Crie os tópicos', texto: '“Adicionar tópico” cria um item no primeiro nível. Enter, dentro de um tópico, cria o próximo.' },
      { titulo: 'Abra subtópicos', texto: 'Passe o mouse numa linha e use o + para criar um item dentro dela. Dá para descer quantos níveis quiser.' },
      { titulo: 'Recolha o que não precisa ver', texto: 'A seta ao lado do tópico esconde e mostra o que está dentro dele.' },
    ],
    faca: 'Use para quebrar um assunto grande em partes menores.',
    evite: 'Se os itens são para marcar como feitos, a Lista é mais direta.',
    dica: 'Remover um tópico remove também tudo o que está dentro dele.',
    pedidos: [],
    combina: ['texto', 'lista'],
  },
  lista: {
    resumo: 'Uma lista livre de itens para marcar: compras, leituras, ideias. Cresce o quanto precisar e rola dentro do próprio componente.',
    comoFunciona: [
      { titulo: 'Adicione', texto: 'Escreva no campo do topo e aperte Enter.' },
      { titulo: 'Marque', texto: 'A caixa risca o item. O subtítulo conta quantos já foram.' },
      { titulo: 'Limpe', texto: '“Limpar marcados” tira de uma vez tudo o que já foi feito.' },
    ],
    faca: 'Use para o que não tem dia nem hora.',
    evite: 'Coisas com data são tarefas: elas aparecem no calendário e nos alertas.',
    dica: 'A lista rola por dentro, então pode ficar num componente pequeno.',
    pedidos: [],
    combina: ['topicos', 'tarefasDiarias', 'texto'],
  },
  formulario: {
    resumo: 'Um formulário que você mesmo monta. Escolha os campos, preencha e depois salve em PDF ou mande por e-mail.',
    comoFunciona: [
      { titulo: 'Monte', texto: 'O lápis abre a edição: dê um título, crie os campos e escolha o tipo de cada um (texto, número, data, e-mail, sim ou não).' },
      { titulo: 'Preencha', texto: 'De volta ao formulário, é só responder. As respostas ficam salvas enquanto você não limpar.' },
      { titulo: 'Gere o PDF', texto: '“Gerar PDF” abre a impressão do navegador com o formulário numa folha limpa. Em “Destino”, escolha “Salvar como PDF”.' },
      { titulo: 'Ou envie por e-mail', texto: 'Informe o e-mail de destino na edição. O botão abre o seu programa de e-mail com as respostas já escritas.' },
    ],
    faca: 'Use para registros que se repetem: uma ficha, um pedido, um relatório do dia.',
    evite: 'O envio depende de um programa de e-mail configurado no aparelho.',
    dica: 'Depois de gerar o PDF, “Limpar respostas” deixa o formulário pronto para o próximo.',
    pedidos: [],
    combina: ['arquivos', 'texto'],
  },
  finResumo: {
    resumo: 'Os três números do mês: saldo, receitas e despesas, cada um comparado com o mês anterior.',
    comoFunciona: [
      { titulo: 'Lance os valores', texto: 'Os números vêm do componente Lançamentos. Sem lançamentos, tudo fica em zero.' },
      { titulo: 'Leia o saldo', texto: 'É o que entrou menos o que saiu no mês.' },
      { titulo: 'Compare', texto: 'A seta mostra a diferença para o mês anterior: verde quando melhorou, vermelho quando piorou. Em despesas, gastar menos é o lado bom.' },
    ],
    faca: 'Deixe no topo da guia de finanças, em largura total.',
    evite: 'Ele mostra só o mês atual; para o histórico, use o Fluxo de caixa.',
    dica: 'O modelo “Finanças”, em Nova guia, já traz os quatro componentes arrumados.',
    pedidos: [],
    combina: ['finLancamentos', 'finCategorias', 'finFluxo'],
  },
  finLancamentos: {
    resumo: 'Onde você registra o que entrou e o que saiu. Todos os outros componentes de finanças leem daqui.',
    comoFunciona: [
      { titulo: 'Lance', texto: '“Lançar” abre o formulário: despesa ou receita, descrição, valor, data e categoria.' },
      { titulo: 'Confira a lista', texto: 'Os lançamentos vêm do mais recente para o mais antigo. Receitas em verde, com +; despesas com −.' },
      { titulo: 'Corrija', texto: 'Passe o mouse num lançamento e use o X para remover.' },
    ],
    faca: 'Lance na hora, ou reserve um momento fixo da semana para isso.',
    evite: 'Não deixe acumular: lançar de memória costuma esquecer os gastos pequenos.',
    dica: 'A categoria certa é o que faz o gráfico de despesas ter sentido.',
    pedidos: [],
    combina: ['finResumo', 'finCategorias'],
  },
  finCategorias: {
    resumo: 'Para onde o dinheiro do mês foi. Cada fatia da rosca é uma categoria de despesa.',
    comoFunciona: [
      { titulo: 'O total no centro', texto: 'É a soma das despesas do mês.' },
      { titulo: 'As fatias', texto: 'Quanto maior a fatia, mais aquela categoria pesou. A legenda traz o valor e a porcentagem.' },
      { titulo: 'Até cinco categorias', texto: 'As cinco maiores aparecem separadas; o resto se junta em “Outras”.' },
    ],
    faca: 'Olhe no fim do mês para decidir onde dá para cortar.',
    evite: 'Com muita coisa em “Outras despesas” o gráfico diz pouco: use as categorias.',
    dica: 'A página Gráficos explica como ler uma rosca.',
    pedidos: [],
    combina: ['finLancamentos', 'finResumo', 'finFluxo'],
  },
  finDia: {
    resumo: 'Quanto foi gasto no dia, na semana ou no mês, comparado com o período anterior. O ícone no topo troca o período.',
    comoFunciona: [
      { titulo: 'Dia', texto: 'O total de hoje, a diferença para ontem e cada despesa do dia com a categoria e o valor.' },
      { titulo: 'Semana', texto: 'O gasto de cada dia da semana, o total e a diferença para a semana passada, com o dia mais caro.' },
      { titulo: 'Mês', texto: 'O gasto do mês até hoje, os últimos quatro meses e a projeção até o fim do mês.' },
    ],
    faca: 'Deixe um no Dia ao lado do Resumo financeiro e outro na Semana para achar o padrão.',
    evite: 'Uma semana só diz pouco; olhe junto com o Fluxo de caixa, que mostra os meses.',
    dica: 'Na Semana e no Mês, o ícone de gráfico troca o estilo: colunas, barras, rosca, linha ou radar.',
    pedidos: [],
    combina: ['finLancamentos', 'finResumo', 'finFluxo'],
  },
  finFluxo: {
    resumo: 'Receitas e despesas dos últimos seis meses, lado a lado. Mostra se você está gastando mais ou menos do que ganha ao longo do tempo.',
    comoFunciona: [
      { titulo: 'Duas linhas', texto: 'A colorida são as receitas; a cinza, as despesas.' },
      { titulo: 'Leia a distância', texto: 'Quando a colorida está acima da cinza, sobrou dinheiro naquele mês. Quando se cruzam, você gastou mais do que ganhou.' },
      { titulo: 'O ponto', texto: 'Marca as receitas do mês atual.' },
    ],
    faca: 'Use para enxergar a tendência, não um mês isolado.',
    evite: 'Com um ou dois meses de lançamentos ainda não há tendência para ler.',
    dica: 'Lançamentos com data em meses passados entram no gráfico: dá para registrar o histórico.',
    pedidos: [],
    combina: ['finResumo', 'finCategorias'],
  },
}
