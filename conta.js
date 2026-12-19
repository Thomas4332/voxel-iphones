(async () => {
  const { url, chave, google } = window.VOXEL_CONTA || {};
  if (!url || !chave) return;
  const el = (id) => document.getElementById(id);
  const dialogo = el("conta"), aviso = el("conta-aviso"), enviar = el("conta-enviar");
  const AQUI = location.origin + location.pathname;

  let auth;
  try {
    const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm");
    auth = createClient(url, chave, { auth: { flowType: "pkce" } }).auth;
  } catch { return; }

  const TELAS = {
    criar: { titulo: "Criar conta", texto: "Suas consultas no WhatsApp já vão com o seu nome.", botao: "Criar conta", trocar: "Já tenho conta", campos: ["nome", "email", "senha"] },
    entrar: { titulo: "Entrar na conta", texto: "Use o mesmo e-mail do cadastro.", botao: "Entrar", trocar: "Criar conta", campos: ["email", "senha"] },
    recuperar: { titulo: "Recuperar senha", texto: "Enviamos um link para você criar outra senha.", botao: "Enviar link", trocar: "Voltar para entrar", campos: ["email"] },
    nova: { titulo: "Criar nova senha", texto: "Escolha a nova senha da sua conta.", botao: "Salvar senha", trocar: "", campos: ["senha"] },
    dentro: { titulo: "Sua conta", texto: "", botao: "", trocar: "", campos: [] },
  };
  let tela = "criar", usuario = null;

  function mostrar(nova, mensagem = "") {
    tela = nova;
    const t = TELAS[tela];
    el("conta-titulo").textContent = t.titulo;
    el("conta-texto").textContent = tela === "dentro" ? `${window.voxelNome ? window.voxelNome + ", " : ""}${usuario?.email || ""}` : t.texto;
    for (const c of ["nome", "email", "senha"]) {
      el("c-" + c).hidden = !t.campos.includes(c);
      el("conta-" + c).removeAttribute("aria-invalid");
    }
    el("conta-senha").autocomplete = tela === "entrar" ? "current-password" : "new-password";
    el("senha-dica").hidden = tela === "entrar";
    el("conta-acesso").hidden = !google || !["criar", "entrar"].includes(tela);
    el("conta-form").hidden = tela === "dentro";
    enviar.textContent = t.botao;
    el("conta-trocar").textContent = t.trocar;
    el("conta-trocar").hidden = !t.trocar;
    el("conta-esqueci").hidden = tela !== "entrar";
    el("conta-sair").hidden = tela !== "dentro";
    avisar(mensagem);
  }
  function avisar(texto, erro = false) {
    aviso.textContent = texto;
    aviso.classList.toggle("erro", erro);
  }
  function traduzir(e) {
    return {
      invalid_credentials: "E-mail ou senha incorretos.",
      email_not_confirmed: "Confirme seu e-mail pelo link que enviamos antes de entrar.",
      user_already_exists: "Este e-mail já tem conta. Use Já tenho conta.",
      email_exists: "Este e-mail já tem conta. Use Já tenho conta.",
      weak_password: "Escolha uma senha mais forte.",
      same_password: "Escolha uma senha diferente da atual.",
      email_address_invalid: "Confira o e-mail digitado.",
      over_email_send_rate_limit: "Muitos e-mails enviados agora. Tente de novo mais tarde.",
      over_request_rate_limit: "Muitas tentativas. Espere alguns minutos.",
    }[e.code] || "Não deu certo agora. Confira sua internet e tente de novo.";
  }
  const limparNome = (n) => String(n || "").replace(/[^\p{L}\p{M}' -]/gu, "").trim().slice(0, 60);

  auth.onAuthStateChange((evento, sessao) => {
    usuario = sessao?.user || null;
    const m = usuario?.user_metadata || {};
    window.voxelNome = limparNome(m.nome || m.full_name || m.name);
    el("conta-rotulo").textContent = usuario ? (window.voxelNome.split(" ")[0] || "Conta") : "Entrar";
    if (evento === "PASSWORD_RECOVERY") { mostrar("nova"); if (!dialogo.open) dialogo.showModal(); }
  });

  el("abrir-conta").hidden = false;
  el("abrir-conta").addEventListener("click", () => { mostrar(usuario ? "dentro" : "criar"); dialogo.showModal(); });
  el("conta-fechar").addEventListener("click", () => dialogo.close());
  dialogo.addEventListener("click", (e) => { if (e.target === dialogo) dialogo.close(); });
  dialogo.addEventListener("close", () => { el("conta-senha").value = ""; });
  el("conta-trocar").addEventListener("click", () => mostrar(tela === "entrar" ? "criar" : "entrar"));
  el("conta-esqueci").addEventListener("click", () => mostrar("recuperar"));
  el("conta-sair").addEventListener("click", async () => { await auth.signOut({ scope: "local" }); mostrar("entrar", "Você saiu da conta."); });
  el("conta-google").addEventListener("click", async () => {
    const { error } = await auth.signInWithOAuth({ provider: "google", options: { redirectTo: AQUI } });
    if (error) avisar(traduzir(error), true);
  });

  function invalido(campo, texto) {
    avisar(texto, true);
    el("conta-" + campo).setAttribute("aria-invalid", "true");
    el("conta-" + campo).focus();
  }
  el("conta-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const campos = TELAS[tela].campos;
    campos.forEach((c) => el("conta-" + c).removeAttribute("aria-invalid"));
    const nome = limparNome(el("conta-nome").value), email = el("conta-email").value.trim(), senha = el("conta-senha").value;
    if (campos.includes("nome") && !nome) return invalido("nome", "Escreva seu nome.");
    if (campos.includes("email") && (!email || !el("conta-email").checkValidity())) return invalido("email", "Escreva um e-mail válido.");
    if (campos.includes("senha") && senha.length < (tela === "entrar" ? 1 : 8)) return invalido("senha", tela === "entrar" ? "Escreva sua senha." : "A senha precisa de pelo menos 8 caracteres.");
    enviar.disabled = true;
    avisar("Um instante.");
    try {
      let r;
      if (tela === "criar") {
        r = await auth.signUp({ email, password: senha, options: { data: { nome }, emailRedirectTo: AQUI } });
        if (!r.error && !r.data.session) { el("conta-senha").value = ""; return mostrar("entrar", `Enviamos um link para ${email}. Abra para confirmar a conta.`); }
      } else if (tela === "entrar") r = await auth.signInWithPassword({ email, password: senha });
      else if (tela === "recuperar") {
        r = await auth.resetPasswordForEmail(email, { redirectTo: AQUI });
        if (!r.error) return mostrar("entrar", "Se este e-mail tiver conta, o link chega em instantes.");
      } else r = await auth.updateUser({ password: senha });
      if (r.error) return avisar(traduzir(r.error), true);
      usuario = r.data.user || usuario;
      el("conta-senha").value = "";
      mostrar("dentro", "Tudo certo.");
    } catch (erro) { avisar(traduzir(erro), true); }
    finally { enviar.disabled = false; }
  });
})();
