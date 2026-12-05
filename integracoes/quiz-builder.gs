/**
 * Construtor de quiz (/painel-quiz). Fica no MESMO projeto do google-apps-script.gs.
 *
 * Instalação (uma vez):
 *  1. No Apps Script, crie um arquivo "quiz-builder" e cole este conteúdo.
 *  2. No arquivo principal, dentro de doPost, logo depois de "const p = ...", acrescente:
 *       if (/^qb_/.test(p.action || '')) return quizBuilder_(p);
 *  3. Implantar → Gerenciar implantações → editar → Nova versão (a URL continua a mesma).
 *
 * Os quizzes ficam na aba "QuizBuilder". Salvar e listar pedem a senha PAINEL_SENHA;
 * só a versão publicada (qb_public) é aberta ao público.
 */

const QB_SHEET = 'QuizBuilder';
const QB_PARTES = 10;
const QB_TAM = 45000; // uma célula aceita até 50 mil caracteres
const QB_COLS = ['id', 'tipo', 'nome', 'atualizado'];

function quizBuilder_(p) {
  if (p.action === 'qb_public') {
    const pub = qbLer_(p.id, 'publicado');
    return pub ? qbJson_({ ok: true, quiz: pub }) : qbJson_({ ok: false, error: 'nao_encontrado' });
  }

  const negado = checkSenha_(p);
  if (negado) return negado;

  if (p.action === 'qb_list') {
    const quizzes = qbLinhas_().filter(function (r) { return r[1] === 'rascunho'; })
      .map(function (r) { return { id: r[0], nome: r[2] }; });
    return qbJson_({ ok: true, quizzes: quizzes });
  }

  if (p.action === 'qb_get') {
    const quiz = qbLer_(p.id, 'rascunho');
    return quiz ? qbJson_({ ok: true, quiz: quiz }) : qbJson_({ ok: false, error: 'nao_encontrado' });
  }

  if (p.action === 'qb_save') {
    if (!/^[a-z0-9-]{1,40}$/.test(p.id || '')) return qbJson_({ ok: false, error: 'endereco_invalido' });
    const quiz = String(p.quiz || '');
    if (quiz.length > QB_PARTES * QB_TAM) return qbJson_({ ok: false, error: 'quiz_grande_demais' });
    JSON.parse(quiz); // recusa conteúdo quebrado

    // trava própria: a do script fica presa enquanto a rodada do Instagram responde comentários
    const lock = LockService.getDocumentLock();
    lock.waitLock(10000);
    try {
      qbGravar_(p.id, 'rascunho', p.nome, quiz);
      if (p.publicar === 'sim') qbGravar_(p.id, 'publicado', p.nome, quiz);
    } finally {
      lock.releaseLock();
    }
    return qbJson_({ ok: true });
  }

  return qbJson_({ ok: false, error: 'acao_desconhecida' });
}

// "qb: true" avisa ao editor que o construtor está instalado
function qbJson_(o) {
  o.qb = true;
  return json_(o);
}

function qbAba_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(QB_SHEET);
  if (!sh) {
    sh = ss.insertSheet(QB_SHEET);
    sh.appendRow(QB_COLS);
  }
  return sh;
}

function qbLinhas_() {
  const sh = qbAba_();
  const n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, QB_COLS.length + QB_PARTES).getValues() : [];
}

function qbLer_(id, tipo) {
  const r = qbLinhas_().filter(function (l) { return l[0] === id && l[1] === tipo; })[0];
  if (!r) return '';
  // cada parte começa com "~" para a planilha nunca interpretar como fórmula
  return r.slice(QB_COLS.length).map(function (c) { return String(c).slice(1); }).join('');
}

function qbGravar_(id, tipo, nome, quiz) {
  const sh = qbAba_();
  const linhas = qbLinhas_();
  let i = 0;
  while (i < linhas.length && !(linhas[i][0] === id && linhas[i][1] === tipo)) i++;
  const nomeSeguro = String(nome || id).replace(/^[=+\-@]+/, '').slice(0, 120);
  const linha = [id, tipo, nomeSeguro, new Date()];
  for (let k = 0; k < QB_PARTES; k++) {
    const parte = quiz.slice(k * QB_TAM, (k + 1) * QB_TAM);
    linha.push(parte ? '~' + parte : '');
  }
  sh.getRange(i + 2, 1, 1, linha.length).setValues([linha]);
}
