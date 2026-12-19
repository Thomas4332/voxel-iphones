// Assistente de respostas prontas. Só informa o que a loja já divulga; o resto vai para a equipe no WhatsApp.
(() => {
  const abrir = $("bot-abrir"), painel = $("bot"), conversa = $("bot-conversa"), campo = $("bot-texto");
  const MAPA = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("Rua Estácio Coimbra, 21, Sirinhaém, PE");
  const INICIO = ["Escolher iPhone", "Parcelamento", "Garantia", "Entrega", "Endereço", "Falar com a equipe"];
  const MODELOS = ["iPhone 17 Pro Max", "iPhone 17", "iPhone Air", "iPhone 16 Pro", "iPhone 16", "iPhone 15 Pro", "iPhone 15", "iPhone 14 Pro", "iPhone 13 Pro"];
  const valor = (n) => `Olá, Voxel! Vim pelo site e quero consultar: ${n}. Pode me passar valor e disponibilidade?`;

  const TEMAS = [
    { nome: "Falar com a equipe", chaves: /\b(atendente|humano|pessoa|equipe|vendedor|whats\w*|zap)\b/, texto: "A equipe atende pelo WhatsApp. Toque no botão e envie a mensagem.", zap: "Olá, Voxel! Vim pelo site e quero falar com a equipe." },
    { nome: "Parcelamento", chaves: /\b(parcel\w*|cartao|credito|12x|24x|pagar|pagamento|pix|vezes)\b/, texto: "A Voxel parcela em até 12x. O valor de cada parcela é passado no atendimento.", zap: "Olá, Voxel! Vim pelo site e quero saber sobre o parcelamento." },
    { nome: "Garantia", chaves: /\b(garantia|defeito|revisad\w*|procedencia)\b/, texto: "Os seminovos são revisados e têm 6 meses de garantia. Peça as condições à equipe antes de comprar.", zap: "Olá, Voxel! Vim pelo site e quero saber as condições da garantia." },
    { nome: "Entrega", chaves: /\b(entrega\w*|envi\w*|frete|receber|correios)\b/, texto: "Você pode retirar na loja ou combinar o envio para sua casa. A equipe confirma se atende sua cidade.", zap: "Olá, Voxel! Vim pelo site e quero saber sobre entrega na minha cidade." },
    { nome: "Horário", chaves: /\b(horario|hora|horas|abre|aberto|aberta|fecha|funciona\w*|sabado|domingo)\b/, texto: "Ainda não tenho o horário da loja. Confirme com a equipe antes de ir.", zap: "Olá, Voxel! Vim pelo site. Qual é o horário de funcionamento?" },
    { nome: "Endereço", chaves: /\b(endereco|onde|localiza\w*|loja|mapa|chegar|rua)\b/, texto: "Rua Estácio Coimbra, 21, Empresarial Valentinna Doblin, 2º andar, salas 08 e 09, Sirinhaém. Fica descendo a ladeira da prefeitura velha, ao lado da @NET.", link: ["Abrir mapa", MAPA], opcoes: ["Horário", "Entrega"] },
    { nome: "Aparelho na troca", chaves: /\b(troca|trocar|usado meu|meu usado|dar de entrada)\b/, texto: "A equipe precisa avaliar esse pedido. Envie o modelo e o estado do seu aparelho.", zap: "Olá, Voxel! Vim pelo site e quero saber se vocês aceitam meu aparelho na troca." },
    { nome: "Instagram", chaves: /\b(instagram|insta)\b/, texto: "O perfil da loja é @voxeliphones.", link: ["Abrir Instagram", "https://www.instagram.com/voxeliphones/"] },
    { nome: "Xiaomi", chaves: /\b(xiaomi|redmi|poco|importad\w*)\b/, texto: "A Voxel também trabalha com Xiaomi e importados. A equipe informa os modelos disponíveis.", zap: "Olá, Voxel! Vim pelo site e quero saber sobre Xiaomi e importados." },
    { nome: "Acessórios", chaves: /\b(acessorio\w*|capinha\w*|capa|carregador\w*|cabo\w*|fone\w*|airpods|airtag|pencil|caneta|ipad|watch|relogio|magsafe)\b/, texto: "O site mostra fones, Apple Watch, iPad, carregadores e capinhas. Valor e disponibilidade são sob consulta.", link: ["Ver acessórios", "#acessorios"], zap: "Olá, Voxel! Vim pelo site e quero consultar acessórios." },
    { nome: "Escolher iPhone", chaves: /\b(iphone\w*|celular|modelo|aparelho|comprar|seminovo\w*|novo)\b/, texto: "Qual modelo você quer consultar?", opcoes: [...MODELOS, "Ainda não sei"] },
    { nome: "Ainda não sei", chaves: /\b(nao sei|duvida|ajuda)\b/, texto: "Conte à equipe quanto pretende gastar e para que usa o celular. Assim ela indica um modelo.", zap: "Olá, Voxel! Vim pelo site e quero ajuda para escolher um iPhone." },
    { nome: "Preço", chaves: /\b(preco\w*|valor\w*|custa\w*|quanto|promoc\w*|desconto\w*|estoque|disponi\w*)\b/, texto: "Valor e disponibilidade são passados pela equipe. Qual modelo você quer consultar?", opcoes: [...MODELOS, "Acessórios"] },
  ];

  const simples = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const criar = (tag, classe, texto) => Object.assign(document.createElement(tag), { className: classe || "", textContent: texto || "" });

  function falar(quem, texto) {
    const balao = criar("p", "balao " + quem, texto);
    conversa.append(balao);
    return balao;
  }
  function responder({ texto, zap: mensagem, link, opcoes }) {
    const balao = falar("loja", texto);
    if (link || mensagem) {
      const acoes = criar("div", "bot-acoes");
      if (link) {
        const a = criar("a", "btn btn-linha", link[0]);
        a.href = link[1];
        if (link[1].startsWith("#")) a.addEventListener("click", fechar); else { a.target = "_blank"; a.rel = "noopener"; }
        acoes.append(a);
      }
      if (mensagem) {
        const a = criar("a", "btn btn-marinho", "Chamar no WhatsApp");
        a.href = zap(mensagem); a.target = "_blank"; a.rel = "noopener";
        acoes.append(a);
      }
      conversa.append(acoes);
    }
    const lista = criar("div", "bot-opcoes");
    for (const o of opcoes || ["Ver outros assuntos"]) {
      const b = criar("button", "", o);
      b.type = "button";
      b.addEventListener("click", () => { perguntar(o); campo.focus({ preventScroll: true }); });
      lista.append(b);
    }
    conversa.append(lista);
    conversa.scrollTop = balao.offsetTop - conversa.offsetTop - 60;
  }
  function perguntar(texto) {
    conversa.querySelectorAll(".bot-opcoes").forEach((x) => x.remove());
    falar("cliente", texto);
    if (texto === "Ver outros assuntos") return responder({ texto: "Sobre o que você quer saber?", opcoes: INICIO });
    const t = simples(texto);
    const exato = TEMAS.find((x) => x.nome === texto);
    if (exato) return responder(exato);
    // Modelo citado por inteiro, do nome mais longo para o mais curto (Pro Max antes de Pro).
    const modelo = t.match(/\b(?:iphone\s*)?(1[1-8])\s*(pro max|pro|plus|mini|e)?\b/) || t.match(/\biphone (air)\b/);
    const soModelo = modelo && (/iphone/.test(t) || modelo[2]);
    const tema = TEMAS.find((x) => x.chaves.test(t));
    if (soModelo && (!tema || ["Escolher iPhone", "Preço"].includes(tema.nome))) {
      const nome = modelo[1] === "air" ? "iPhone Air" : `iPhone ${modelo[1]}${modelo[2] ? (modelo[2] === "e" ? "e" : " " + modelo[2].replace(/\b\w/g, (l) => l.toUpperCase())) : ""}`;
      return responder({ texto: `Vou deixar a mensagem pronta para você consultar o ${nome}.`, zap: valor(nome), opcoes: ["Parcelamento", "Garantia", "Ver outros assuntos"] });
    }
    if (tema) return responder(tema);
    if (/^(oi|ola|bom dia|boa tarde|boa noite|opa|e ai)\b/.test(t)) return responder({ texto: "Oi! Sobre o que você quer saber?", opcoes: INICIO });
    if (/\b(obrigad\w*|valeu)\b/.test(t)) return responder({ texto: "Por nada! Se precisar, é só escrever.", opcoes: INICIO });
    responder({ texto: "Essa eu não sei responder. Você pode mandar a pergunta para a equipe.", zap: `Olá, Voxel! Vim pelo site e tenho uma pergunta: ${texto}`, opcoes: ["Ver outros assuntos"] });
  }
  function fechar() {
    painel.hidden = true;
    abrir.setAttribute("aria-expanded", "false");
    document.body.classList.remove("bot-aberto");
    abrir.focus({ preventScroll: true });
  }
  abrir.addEventListener("click", () => {
    if (!painel.hidden) return fechar();
    painel.hidden = false;
    abrir.setAttribute("aria-expanded", "true");
    document.body.classList.add("bot-aberto");
    if (!conversa.childElementCount) responder({ texto: "Oi! Sou o assistente virtual da Voxel. Como posso ajudar?", opcoes: INICIO });
    $("bot-fechar").focus({ preventScroll: true });
  });
  $("bot-fechar").addEventListener("click", fechar);
  painel.addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });
  $("bot-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const texto = campo.value.trim();
    if (!texto) return campo.focus();
    campo.value = "";
    perguntar(texto);
  });
})();
