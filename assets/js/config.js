/* ==========================================================================
   CONFIGURAÇÃO DO SITE — edite apenas este arquivo para trocar links e IDs.
   ========================================================================== */
window.SITE_CONFIG = {

  /* ── Links dos botões ── */
  links: {
    // Botão do Clube Dark Viral → página do grupo VIP até a abertura. Para abrir as vendas pelo quiz, troque por "clube".
    clubeDarkViral: "clube-vip",
    // Quiz do Clube (/clube), usado no rascunho da bio (bio-v2.html)
    clubeQuiz: "clube",

    // Checkout do Clube Dark Viral. Enquanto estiver vazio, o botão de compra avisa que ainda não está configurado.
    checkoutClube: "https://checkout.neonpay.com.br/checkout/cmwnbs44i059g01q11e6klnhn?offer=41EWR8C", // NeonPay · Oferta de Lançamento R$ 97
    checkoutUtmsClube: { utm_campaign: "cdv", utm_content: "funil_quiz_clube", src: "quiz_cdv" },

    // Checkout do Plugin Play (página /plugin-play). Vazio = o botão avisa "Link disponível em breve".
    // Cole aqui o link do checkout da Cakto quando o produto estiver criado.
    checkoutPluginPlay: "https://pay.cakto.com.br/m4egs9m_1361064", // Cakto · Plugin Play R$ 47 (criado em 23/11)

    // Botão do Método Primeira Venda → quiz (funil). Para pular o quiz, coloque aqui o link do checkout.
    metodoPrimeiraRenda: "quiz",

    // Checkout do MPR (botões da oferta no fim do quiz) — Kiwify
    checkoutMPR: "https://pay.kiwify.com.br/X9MavXp",

    // Página /espera (Back redirect do checkout da NeonPay): oferta MPV de R$ 47 (Acesso Completo 4.7)
    checkoutVolta: "https://checkout.neonpay.com.br/checkout/cmv6sesvu022k01of5d632afj?offer=ADFRDCX&utm_campaign=mpr&utm_content=volta_checkout&src=espera",

    // UTMs fixas no link do checkout para identificar vendas vindas do quiz.
    // As UTMs do visitante (anúncio, stories etc.) têm prioridade; estas só preenchem o que faltar.
    // utm_term recebe o botão clicado: oferta ou garantia. "src" identifica o quiz nos relatórios de vendas.
    checkoutUtms: { utm_campaign: "mpr", utm_content: "funil_quiz_kiwify", src: "quiz_mpr" },

    // Checkout do quiz por país (desde 10/11): quem está no Brasil vai para a NeonPay (Pix, paga na hora)
    // e quem está fora vai para a Kiwify (cobra em outras moedas). O país vem do fuso horário do celular.
    // Para voltar ao sorteio, troque modo: "pais" por modo: "sorteio" ("neon" = parte sorteada para a NeonPay).
    // Para desligar, coloque ativo: false e todos voltam para checkoutMPR (Kiwify).
    // 18/11: em 24h foram 47 cliques no checkout (38 na NeonPay) e só 1 venda.
    // Desde 18/11: teste 50/50 por 3 dias entre NeonPay e Kiwify para quem está no Brasil (exterior sempre na Kiwify).
    // Cada visitante fica sempre no mesmo lado. Compare vendas ÷ cliques de cada lado no painel (Teste de checkout).
    // 19/11: fim do teste. NeonPay converteu melhor: Brasil volta 100% para a NeonPay, exterior segue na Kiwify.
    // 07/12: a Kiwify saiu do quiz. Novo teste: 60% dos cliques vão para a Cakto (tem recuperação de carrinho
    // por WhatsApp e cobra em dólar) e 40% para a NeonPay. Quem está fora do Brasil vai sempre para a Cakto.
    // Para voltar a mandar todo o Brasil para a NeonPay, troque modo: "sorteio" por modo: "pais".
    // Para mudar a divisão, altere "cakto" (0.6 = 60% Cakto, o resto NeonPay).
    // 10/12: fim do teste. Brasil 100% NeonPay; Cakto fica só para quem está fora do Brasil.
    testeCheckout: {
      ativo: true,
      modo: "pais",
      cakto: 0.6,
      link: "https://checkout.neonpay.com.br/checkout/cmv6sesvu022k01of5d632afj?offer=VNOV5FS",
      utms: { utm_campaign: "mpr", utm_content: "funil_quiz_neonpay", src: "quiz_mpr" },
      caktoLink: "https://pay.cakto.com.br/p3xa4j8_606924", // Cakto · MPV R$ 67 · Checkout Principal
      caktoUtms: { utm_campaign: "mpr", utm_content: "funil_quiz_cakto", src: "quiz_mpr" }
    },

    // Repassa as UTMs do visitante para o link do funil (mantém a origem rastreável)
    repassarUtms: true,

    // UTMs usadas quando o visitante chega sem nenhuma (ex.: clique direto na bio)
    utmPadrao: { utm_source: "instagram", utm_medium: "bio" }
  },

  /* ── Preço exibido na oferta do quiz (confira com o checkout ao mudar o preço) ── */
  oferta: {
    precoDe: "R$ 297", // preço cheio, aparece riscado acima do preço à vista
    precoVista: "R$ 67",
    parcelas: "12x de R$ 6,93" // Kiwify (na NeonPay era 12x de R$ 6,85)
  },

  /* ── Página do grupo VIP do Clube (/clube-vip): link do grupo do WhatsApp e data de abertura ("2026-11-14T19:00:00-03:00") ── */
  clubeVip: { grupo: "https://chat.whatsapp.com/JXfjoL9JCZBL35Au8XWuel", abertura: "2026-11-14T19:00:00-03:00" },

  /* ── Preço exibido na oferta do Clube Dark Viral (confira com o checkout ao mudar o preço) ── */
  ofertaClube: {
    precoDe: "R$ 297", // ancoragem: aparece primeiro e "cai" para o preço à vista
    precoVista: "R$ 97",
    parcelas: "12x de R$ 11,11" // conferido no checkout da NeonPay em 19/11
  },

  /* ── Oferta de Natal no quiz do MPV: aviso no preço + pop-up para quem viu o preço e não clicou ──
     Passou de "ate", os dois somem sozinhos. NO DIA 26/12: trocar precoVista para R$ 97 aqui
     (ofertaNeon e ofertaCakto) e nos checkouts da NeonPay e da Cakto. */
  natal: {
    inicio: "2026-12-01T00:00:00-03:00", // de onde a barra de dias começa a encher
    ate: "2026-12-25T23:59:59-03:00",
    dia: "25/12",
    diaDepois: "26/12",
    precoDepois: "R$ 97"
  },

  /* ── Preço exibido na oferta para quem cai na NeonPay no teste de checkout ── */
  ofertaNeon: {
    precoDe: "R$ 297",
    precoVista: "R$ 67",
    parcelas: "12x de R$ 6,85"
  },

  /* ── Preço exibido na oferta para quem cai na Cakto no teste de checkout ── */
  ofertaCakto: {
    precoDe: "R$ 297",
    precoVista: "R$ 67",
    parcelas: "12x de R$ 6,46" // conferido no checkout da Cakto em 07/12
  },

  /* ── Formulário de aplicação da mentoria ── */
  form: {
    // URL que recebe as respostas via POST. Veja README.md → "Formulário".
    // Opção A: Google Apps Script (planilha Google) → "https://script.google.com/macros/s/XXXX/exec"
    // Opção B: Formspree → "https://formspree.io/f/XXXX"
    // Enquanto estiver vazio, o formulário mostra erro e NÃO finge que enviou.
    endpoint: "https://script.google.com/macros/s/AKfycbxHUSv0yxrKLLKxdQDUslAVdOzAlKkOKllPaICQuDnnhipj7cX9W2g8qKzBNhkMjOEJAA/exec",
    timeoutMs: 20000
  },

  /* ── Rastreamento (fica desligado enquanto os IDs estiverem vazios) ── */
  tracking: {
    gaId: "",          // Google Analytics 4, ex.: "G-XXXXXXXXXX"
    // Meta Pixel "Site MPR - Claude" (BM victor_orsolinofc). Religado em 04/12 para a campanha de remarketing.
    // Para desligar, deixe vazio: sem ID, o aviso de cookies também não aparece.
    metaPixelId: "1708930687553103",

    // false desde 05/12 (pedido do Victor): sem aviso na tela; o link "Cookies" do rodapé continua permitindo recusar.
    // true = só carrega GA/Pixel depois que o visitante aceitar os cookies (mais seguro pela LGPD).
    requireConsent: false,

    // Nomes dos eventos enviados. "meta" usa evento padrão quando o nome for um evento padrão da Meta (ex.: Lead).
    events: {
      clubeClick:    { ga: "click_clube_dark_viral",      meta: "ClickClubeDarkViral" },
      mprClick:      { ga: "click_metodo_primeira_renda", meta: "ClickMetodoPrimeiraRenda" },
      mentoriaClick: { ga: "click_mentoria",              meta: "ClickMentoria" },
      formSubmit:    { ga: "generate_lead",               meta: "Lead" },
      quizStart:     { ga: "quiz_start",                  meta: "QuizStart" },
      quizComplete:  { ga: "quiz_complete",               meta: "ViewContent" },
      checkoutClick: { ga: "begin_checkout",              meta: "InitiateCheckout" }
    }
  },

  // true = mostra no console os eventos e o que está sendo enviado (útil para testar)
  debug: false
};
