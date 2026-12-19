(async () => {
  const { firebase, google, emulador } = window.VOXEL_CONTA || {};
  if (!firebase) return;
  const el = (id) => document.getElementById(id);
  const dialogo = el("conta"), aviso = el("conta-aviso"), enviar = el("conta-enviar");

  let F, auth;
  try {
    const base = "https://www.gstatic.com/firebasejs/13.5.1/";
    const [app, modulo] = await Promise.all([import(base + "firebase-app.js"), import(base + "firebase-auth.js")]);
    F = modulo;
    auth = F.getAuth(app.initializeApp(firebase));
    auth.languageCode = "pt-BR";
    if (emulador) F.connectAuthEmulator(auth, emulador, { disableWarnings: true });
  } catch { return; }

  const TELAS = {
    criar: { titulo: "Criar conta", texto: "Suas consultas no WhatsApp já vão com o seu nome.", botao: "Criar conta", trocar: "Já tenho conta", campos: ["nome", "email", "senha"] },
    entrar: { titulo: "Entrar na conta", texto: "Use o mesmo e-mail do cadastro.", botao: "Entrar", trocar: "Criar conta", campos: ["email", "senha"] },
    recuperar: { titulo: "Recuperar senha", texto: "Enviamos um link para você criar outra senha.", botao: "Enviar link", trocar: "Voltar para entrar", campos: ["email"] },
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
      "auth/invalid-credential": "E-mail ou senha incorretos.",
      "auth/wrong-password": "E-mail ou senha incorretos.",
      "auth/user-not-found": "E-mail ou senha incorretos.",
      "auth/user-disabled": "Esta conta foi desativada. Fale com a loja.",
      "auth/email-already-in-use": "Este e-mail já tem conta. Use Já tenho conta.",
      "auth/account-exists-with-different-credential": "Este e-mail já tem conta com senha. Entre por ela.",
      "auth/weak-password": "Escolha uma senha mais forte.",
      "auth/password-does-not-meet-requirements": "Escolha uma senha mais forte.",
      "auth/invalid-email": "Confira o e-mail digitado.",
      "auth/too-many-requests": "Muitas tentativas. Espere alguns minutos.",
      "auth/popup-blocked": "O navegador bloqueou a janela do Google. Libere e tente de novo.",
    }[e.code] || "Não deu certo agora. Confira sua internet e tente de novo.";
  }
  const limparNome = (n) => String(n || "").replace(/[^\p{L}\p{M}' -]/gu, "").trim().slice(0, 60);

  function atualizar(u) {
    usuario = u;
    window.voxelNome = limparNome(u?.displayName);
    el("conta-rotulo").textContent = u ? (window.voxelNome.split(" ")[0] || "Conta") : "Entrar";
  }
  F.onAuthStateChanged(auth, atualizar);

  el("abrir-conta").hidden = false;
  el("abrir-conta").addEventListener("click", () => { mostrar(usuario ? "dentro" : "criar"); dialogo.showModal(); });
  el("conta-fechar").addEventListener("click", () => dialogo.close());
  dialogo.addEventListener("click", (e) => { if (e.target === dialogo) dialogo.close(); });
  dialogo.addEventListener("close", () => { el("conta-senha").value = ""; });
  el("conta-trocar").addEventListener("click", () => mostrar(tela === "entrar" ? "criar" : "entrar"));
  el("conta-esqueci").addEventListener("click", () => mostrar("recuperar"));
  el("conta-sair").addEventListener("click", async () => { await F.signOut(auth); mostrar("entrar", "Você saiu da conta."); });
  el("conta-google").addEventListener("click", async () => {
    try {
      const r = await F.signInWithPopup(auth, new F.GoogleAuthProvider());
      atualizar(r.user);
      mostrar("dentro", "Tudo certo.");
    } catch (erro) {
      if (!["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(erro.code)) avisar(traduzir(erro), true);
    }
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
      if (tela === "recuperar") {
        await F.sendPasswordResetEmail(auth, email).catch((erro) => { if (erro.code !== "auth/user-not-found") throw erro; });
        return mostrar("entrar", "Se este e-mail tiver conta, o link chega em instantes. Olhe também o spam.");
      }
      let mensagem = "Tudo certo.";
      if (tela === "criar") {
        const { user } = await F.createUserWithEmailAndPassword(auth, email, senha);
        // A conta já existe aqui: falha ao salvar o nome ou mandar o e-mail não pode parecer falha no cadastro.
        const [, envio] = await Promise.allSettled([F.updateProfile(user, { displayName: nome }), F.sendEmailVerification(user)]);
        mensagem = envio.status === "fulfilled" ? "Conta criada. Enviamos um link para confirmar seu e-mail; olhe também o spam." : "Conta criada.";
      } else await F.signInWithEmailAndPassword(auth, email, senha);
      atualizar(auth.currentUser);
      el("conta-senha").value = "";
      mostrar("dentro", mensagem);
    } catch (erro) { avisar(traduzir(erro), true); }
    finally { enviar.disabled = false; }
  });
})();
