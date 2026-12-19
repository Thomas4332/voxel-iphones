const NUMERO = "5581995488579";
const zap = (t) => `https://wa.me/${NUMERO}?text=${encodeURIComponent(t)}`;
const $ = (id) => document.getElementById(id);

const LINHA = {
  "17pm": { nome: "iPhone 17 Pro Max", cores: [["Laranja-cósmico", "17pm-laranja", "#d9824a"], ["Azul-profundo", "17pm-azul", "#323b55"], ["Prateado", "17pm-prata", "#dcdad6"]] },
  "17": { nome: "iPhone 17", cores: [["Azul-névoa", "17-azul", "#96aec9"], ["Sálvia", "17-salvia", "#a6b49a"], ["Lavanda", "17-lavanda", "#d8cbe2"], ["Branco", "17-branco", "#f3f3f1"], ["Preto", "17-preto", "#35373a"]] },
  air: { nome: "iPhone Air", cores: [["Preto-espacial", "air-preto", "#1c1d20"], ["Azul-céu", "air-azul", "#dbe8f2"], ["Dourado-claro", "air-dourado", "#f1e8d6"]] },
};

const foto = $("cor-foto");
let pedido = 0;
function mostrarCor(modelo, i, trocarFoto = true) {
  const { nome, cores } = LINHA[modelo];
  const [cor, arquivo] = cores[i];
  $("cor-nome").textContent = cor;
  $("cor-cta").textContent = `Consultar ${nome}`;
  $("cor-link").href = zap(`Olá, Voxel! Vim pelo site e quero consultar: ${nome}, cor ${cor.toLowerCase()}. Pode me passar valor e disponibilidade?`);
  if (!trocarFoto) return;
  const meu = ++pedido;
  const nova = new Image();
  nova.src = `img/${arquivo}.jpg`;
  foto.classList.add("troca");
  const pronta = () => {
    if (meu !== pedido) return;
    foto.src = nova.src;
    foto.alt = `${nome} ${cor.toLowerCase()} visto de trás`;
    foto.classList.remove("troca");
  };
  nova.decode().then(pronta, pronta);
}
function montarCores(modelo, trocarFoto) {
  $("tons").innerHTML = LINHA[modelo].cores.map(([cor, , hex], i) =>
    `<label title="${cor}"><input type="radio" name="cor" value="${i}" aria-label="${cor}"${i ? "" : " checked"}><span style="--t:${hex}"></span></label>`).join("");
  mostrarCor(modelo, 0, trocarFoto);
}
const modeloAtual = () => document.querySelector("[name=modelo]:checked").value;
document.querySelectorAll("[name=modelo]").forEach((r) => r.addEventListener("change", () => montarCores(r.value)));
$("tons").addEventListener("change", (e) => mostrarCor(modeloAtual(), Number(e.target.value)));
document.querySelector("[name=modelo][value='17pm']").checked = true;
montarCores("17pm", false);

const form = $("form");
function atualizarMensagem() {
  const d = new FormData(form);
  const extras = [d.get("cond"), d.get("pag") && `pagamento ${d.get("pag")}`, d.get("rec") && `quero ${d.get("rec")}`].filter(Boolean);
  const texto = `Olá, Voxel! Vim pelo site e procuro ${$("f-modelo").value}${extras.length ? `, ${extras.join(", ")}` : ""}. Pode me passar valor e disponibilidade?`;
  $("previa").textContent = texto;
  $("form-link").href = zap(texto);
}
form.addEventListener("change", atualizarMensagem);
form.addEventListener("submit", (e) => e.preventDefault());
atualizarMensagem();

// A barra do celular sai de cena quando a tela já mostra um botão de WhatsApp.
const barra = document.querySelector(".barra");
const visiveis = new Set();
const olho = new IntersectionObserver((es) => {
  es.forEach((e) => (e.isIntersecting ? visiveis.add(e.target) : visiveis.delete(e.target)));
  barra.classList.toggle("some", visiveis.size > 0);
});
document.querySelectorAll(".hero .btn, #cor-link, #form-link").forEach((el) => olho.observe(el));

// Com a conta aberta, a mensagem do WhatsApp já vai com o nome do cliente.
document.addEventListener("click", (e) => {
  const link = e.target.closest?.('a[href^="https://wa.me/"]');
  if (!link) return;
  const url = new URL(link.href);
  const texto = (url.searchParams.get("text") || "").replace(/^Olá, Voxel!( Sou [^.]*\.)?/, "Olá, Voxel!" + (window.voxelNome ? ` Sou ${window.voxelNome}.` : ""));
  link.href = zap(texto);
}, true);
