import { Html5Qrcode } from "html5-qrcode";
import QRCode from "qrcode";
import "./style.css";

const $ = (id) => document.getElementById(id);
const HISTORY_KEY = "scanhub_history_v1";
const MAX_HISTORY = 40;
let scanner = null;
let lastResult = "";

function readHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter(x => x && typeof x.value === "string").slice(0, MAX_HISTORY) : [];
  } catch { return []; }
}
function addHistory(kind, value) {
  const items = readHistory();
  items.unshift({ kind, value: value.slice(0, 2000), time: new Date().toISOString() });
  localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, MAX_HISTORY)));
  renderHistory();
}
function showResult(value, source) {
  lastResult = String(value || "").slice(0, 2000);
  $("scan-result").classList.remove("hidden");
  $("result-text").textContent = lastResult || "No QR content found.";
  const actions = $("result-actions");
  actions.replaceChildren();
  const copy = document.createElement("button");
  copy.className = "secondary"; copy.textContent = "Copy result";
  copy.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(lastResult); copy.textContent = "Copied"; }
    catch { copy.textContent = "Copy not available"; }
  });
  actions.append(copy);
  const safeUrl = getSafeHttpUrl(lastResult);
  if (safeUrl) {
    const open = document.createElement("button");
    open.className = "primary"; open.textContent = "Open website";
    open.addEventListener("click", () => window.open(safeUrl, "_blank", "noopener,noreferrer"));
    actions.append(open);
  }
  addHistory(source, lastResult);
}
function getSafeHttpUrl(value) {
  try {
    const u = new URL(value.trim());
    if (u.protocol === "https:" || u.protocol === "http:") return u.href;
  } catch {}
  return null;
}

document.querySelectorAll(".tab").forEach(btn => btn.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach(x => x.classList.toggle("active", x === btn));
  ["scan","create","history"].forEach(name => $(`${name}-panel`).classList.toggle("hidden", name !== btn.dataset.tab));
}));

async function stopCamera() {
  if (scanner) {
    try { if (scanner.isScanning) await scanner.stop(); } catch {}
    try { await scanner.clear(); } catch {}
    scanner = null;
  }
  $("camera-stop").disabled = true;
  $("camera-start").disabled = false;
  $("reader").replaceChildren();
}
$("camera-start").addEventListener("click", async () => {
  $("camera-start").disabled = true;
  $("camera-stop").disabled = false;
  $("scan-result").classList.add("hidden");
  try {
    scanner = new Html5Qrcode("reader");
    await scanner.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 240, height: 240 }, aspectRatio: 1 },
      async decoded => { showResult(decoded, "Camera scan"); await stopCamera(); },
      () => {}
    );
  } catch {
    await stopCamera();
    $("result-text").textContent = "Camera start nahi ho paya. Browser/app permission allow karein aur camera kisi doosri app mein use na ho.";
    $("scan-result").classList.remove("hidden");
  }
});
$("camera-stop").addEventListener("click", stopCamera);

$("gallery-file").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  $("scan-result").classList.add("hidden");
  if (!file.type.startsWith("image/") || file.size > 12 * 1024 * 1024) {
    $("result-text").textContent = "Please choose an image under 12 MB.";
    $("scan-result").classList.remove("hidden"); event.target.value = ""; return;
  }
  const temp = document.createElement("div");
  temp.id = "gallery-reader-temp"; temp.hidden = true; document.body.append(temp);
  try {
    const imageScanner = new Html5Qrcode(temp.id);
    const decoded = await imageScanner.scanFile(file, true);
    showResult(decoded, "Gallery scan");
    await imageScanner.clear();
  } catch {
    $("result-text").textContent = "Is image mein QR code nahi mila.";
    $("scan-result").classList.remove("hidden");
  } finally { temp.remove(); event.target.value = ""; }
});

function updateFields() {
  const type = $("qr-type").value;
  const fields = $("fields"); fields.replaceChildren();
  const addField = (labelText, id, placeholder, inputType = "text") => {
    const label = document.createElement("label"); label.htmlFor = id; label.textContent = labelText;
    const input = document.createElement(inputType === "textarea" ? "textarea" : "input");
    input.id = id; input.maxLength = 2000; input.placeholder = placeholder;
    if (inputType !== "textarea") input.type = inputType;
    fields.append(label, input);
  };
  if (type === "wifi") {
    addField("Wi-Fi name (SSID)", "wifi-name", "Network name");
    addField("Password", "wifi-pass", "Password");
    const wrap = document.createElement("label"); wrap.textContent = "Security";
    const select = document.createElement("select"); select.id = "wifi-security";
    ["WPA","WEP","nopass"].forEach(v => { const o = document.createElement("option"); o.value=v; o.textContent=v==="nopass"?"No password":v; select.append(o); });
    wrap.append(select); fields.append(wrap);
  } else if (type === "phone") addField("Phone number", "qr-value", "Phone number", "tel");
  else if (type === "email") addField("Email address", "qr-value", "name@example.com", "email");
  else addField(type === "url" ? "Website URL" : "Text", "qr-value", type === "url" ? "https://example.com" : "Enter text", "textarea");
}
$("qr-type").addEventListener("change", updateFields);
updateFields();

function escapeWifi(s) { return String(s).replace(/([\\;,:"])/g, "\\$1"); }
$("generate").addEventListener("click", async () => {
  const type = $("qr-type").value;
  let value = "";
  if (type === "wifi") {
    const ssid = $("wifi-name").value.trim(), pass = $("wifi-pass").value;
    const sec = $("wifi-security").value;
    if (!ssid || (sec !== "nopass" && !pass)) return alert("Wi-Fi name aur password bharein.");
    value = `WIFI:T:${sec};S:${escapeWifi(ssid)};P:${escapeWifi(pass)};;`;
  } else {
    value = $("qr-value").value.trim();
    if (!value) return alert("QR content enter karein.");
    if (type === "url") {
      const safe = getSafeHttpUrl(value);
      if (!safe) return alert("Sirf valid http:// ya https:// website URL use karein.");
      value = safe;
    }
    if (type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return alert("Valid email address enter karein.");
    if (type === "phone" && !/^[+0-9 ()-]{5,25}$/.test(value)) return alert("Valid phone number enter karein.");
    if (type === "phone") value = `tel:${value}`;
    if (type === "email") value = `mailto:${value}`;
  }
  try {
    await QRCode.toCanvas($("qr-canvas"), value, { width: 280, margin: 2, errorCorrectionLevel: "M", color: { dark: "#10213d", light: "#ffffff" } });
    $("qr-output").classList.remove("hidden");
    addHistory("QR created", value);
  } catch { alert("QR code generate nahi ho paya."); }
});
$("save-qr").addEventListener("click", () => {
  const a = document.createElement("a"); a.download = "scan-hub-qr.png";
  a.href = $("qr-canvas").toDataURL("image/png"); a.click();
});

function renderHistory() {
  const list = $("history-list"); list.replaceChildren();
  const items = readHistory();
  if (!items.length) { const p = document.createElement("p"); p.className="muted"; p.textContent="Abhi koi activity nahi hai."; list.append(p); return; }
  items.forEach(item => {
    const row = document.createElement("div"); row.className="history-item";
    const title = document.createElement("strong"); title.textContent = item.kind;
    const content = document.createElement("p"); content.textContent = item.value;
    const time = document.createElement("p"); time.textContent = new Date(item.time).toLocaleString();
    row.append(title, content, time); list.append(row);
  });
}
$("clear-history").addEventListener("click", () => {
  if (confirm("Is device ki scan history clear kar dein?")) { localStorage.removeItem(HISTORY_KEY); renderHistory(); }
});
renderHistory();
document.addEventListener("visibilitychange", () => { if (document.hidden) stopCamera(); });
window.addEventListener("pagehide", stopCamera);