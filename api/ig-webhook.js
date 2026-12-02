// /api/ig-webhook — porteiro dos avisos da Meta (Instagram) para o Apps Script do vicChat.
// Vai na pasta api/ do repositório do site (Vercel). Sem dependências.
//
// Variáveis de ambiente na Vercel (Settings → Environment Variables):
//   META_APP_SECRET       chave secreta do app VicChat (Meta → Configurações do app → Básico)
//   IG_WEBHOOK_VERIFY     texto qualquer; o mesmo vai no campo "Verificar token" da Meta
//   APPS_SCRIPT_URL       URL /exec da implantação do Apps Script (a mesma do painel)
//   VICCHAT_WEBHOOK_KEY   a chave que criarChaveWebhook() mostra no Apps Script
//
// GET  → verificação da Meta (devolve hub.challenge se o token bater)
// POST → confere a assinatura X-Hub-Signature-256, repassa o corpo ao Apps Script e responde 200.

const crypto = require('crypto');

function lerCorpo(req) {
  return new Promise((ok, falha) => {
    const partes = [];
    req.on('data', (p) => partes.push(p));
    req.on('end', () => ok(Buffer.concat(partes)));
    req.on('error', falha);
  });
}

function assinaturaValida(cru, cabecalho, segredo) {
  if (!segredo || !cabecalho || !/^sha256=[0-9a-f]{64}$/i.test(cabecalho)) return false;
  const esperado = 'sha256=' + crypto.createHmac('sha256', segredo).update(cru).digest('hex');
  const a = Buffer.from(esperado), b = Buffer.from(cabecalho.toLowerCase());
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function handler(req, res) {
  // Valores colados no painel da Vercel às vezes vêm com espaço ou quebra de linha no fim
  const env = {};
  ['META_APP_SECRET', 'IG_WEBHOOK_VERIFY', 'APPS_SCRIPT_URL', 'VICCHAT_WEBHOOK_KEY'].forEach((k) => { env[k] = String(process.env[k] || '').trim(); });

  if (req.method === 'GET') {
    const q = new URL(req.url, 'http://x').searchParams;
    if (q.get('hub.mode') === 'subscribe' && env.IG_WEBHOOK_VERIFY && q.get('hub.verify_token') === env.IG_WEBHOOK_VERIFY) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/plain');
      return res.end(q.get('hub.challenge') || '');
    }
    res.statusCode = 403;
    return res.end('forbidden');
  }

  if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }

  const cru = await lerCorpo(req);
  if (!assinaturaValida(cru, req.headers['x-hub-signature-256'], env.META_APP_SECRET)) {
    // Diagnóstico sem expor o segredo: a chave secreta da Meta tem 32 caracteres hexadecimais
    const s = env.META_APP_SECRET;
    console.log('assinatura recusada: cabeçalho ' + (req.headers['x-hub-signature-256'] ? 'presente' : 'ausente') +
      ', META_APP_SECRET com ' + s.length + ' caracteres' + (/^[0-9a-f]{32}$/i.test(s) ? ' (formato ok)' : ' (formato estranho)'));
    res.statusCode = 401;
    return res.end('assinatura');
  }

  // Repassa ao Apps Script. Espera até 9 s: o Apps Script continua rodando mesmo se cortarmos antes,
  // e a Meta precisa do 200 rápido (senão reenvia e, insistindo, desliga o webhook).
  if (env.APPS_SCRIPT_URL && env.VICCHAT_WEBHOOK_KEY) {
    const form = new URLSearchParams({ action: 'igwebhook', chave: env.VICCHAT_WEBHOOK_KEY, corpo: cru.toString('utf8') });
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 9000);
    try {
      await fetch(env.APPS_SCRIPT_URL, { method: 'POST', body: form, signal: ctrl.signal, redirect: 'follow' });
    } catch (e) {
      console.log('repasse:', e.name === 'AbortError' ? 'seguiu em segundo plano' : e.message);
    } finally {
      clearTimeout(t);
    }
  }

  res.statusCode = 200;
  res.end('EVENT_RECEIVED');
}

module.exports = handler;
module.exports.assinaturaValida = assinaturaValida; // usado no teste local
