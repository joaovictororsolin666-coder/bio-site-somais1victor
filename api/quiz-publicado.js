// /api/quiz-publicado — entrega ao /quiz a versão publicada pelo /painel-quiz.
// O Apps Script demora 1 a 3 s para responder; aqui a resposta fica guardada na borda da Vercel,
// então o visitante recebe na hora e a atualização acontece por trás (cerca de 30 s depois de publicar).

const APPS_SCRIPT = 'https://script.google.com/macros/s/AKfycbxHUSv0yxrKLLKxdQDUslAVdOzAlKkOKllPaICQuDnnhipj7cX9W2g8qKzBNhkMjOEJAA/exec';

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const r = await fetch(APPS_SCRIPT, { method: 'POST', body: new URLSearchParams({ action: 'qb_public', id: 'quiz-no-ar' }) });
    const d = await r.json();
    if (!d.qb || (!d.ok && d.error !== 'nao_encontrado')) throw new Error('resposta inesperada');
    const quiz = d.ok ? JSON.parse(d.quiz) : null;
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=15, stale-while-revalidate=604800');
    res.statusCode = 200;
    res.end(JSON.stringify({ quiz: quiz && quiz.motor === 'original' && quiz.dados ? quiz : null }));
  } catch (e) {
    // falha não é guardada: o /quiz usa a última versão que o aparelho viu, ou a original
    res.setHeader('Cache-Control', 'no-store');
    res.statusCode = 502;
    res.end(JSON.stringify({ erro: true }));
  }
};
