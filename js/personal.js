/* Menyesuaikan templat Word/Excel dengan menu Pengaturan saat diunduh.
   File .docx/.xlsx adalah zip berisi XML: teks bawaan (kop, nama sekolah, pejabat, kode surat, tahun)
   diganti dengan isian pengaturan, dan gambar logo diganti logo pilihan sekolah. */
(() => {
"use strict";
const JSZIP_SRC = "https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js";
const JSZIP_SRI = "sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG";
const K = window.TEMPLAT_KUNCI || {};
const sek = () => (window.__akrSekolah ? window.__akrSekolah() : {});
let jszipP = null;
function loadJSZip() {
  if (window.JSZip) return Promise.resolve(window.JSZip);
  if (!jszipP) jszipP = new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = JSZIP_SRC; s.integrity = JSZIP_SRI; s.crossOrigin = "anonymous";
    s.onload = () => ok(window.JSZip); s.onerror = () => { jszipP = null; no(new Error("Pustaka zip gagal dimuat (cek internet)")); };
    document.head.appendChild(s);
  });
  return jszipP;
}
const xmlEsc = v => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const reEsc = v => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* Pasangan [teks bawaan, teks baru] — hanya yang berubah */
function pasangan(s) {
  const P = [];
  const add = (a, b) => { if (a && b != null && b !== "" && a !== b) P.push([a, b]); };
  const yay = s.yayasan || "";
  add(K.yayasanUp, yay.toUpperCase());
  add(K.yayasan, yay);
  add(K.namaUp, (s.namaResmi || "").toUpperCase());
  add(K.pendek, s.nama);
  add(K.bidang, `Bidang Keahlian: ${s.bidang}  •  Konsentrasi Keahlian: ${s.konsentrasi}`);
  add(K.npsn, "NPSN " + (s.npsn || ""));
  add(K.alamat, s.alamat);
  add(K.kontak, `Telp. ${s.telp}  •  Email: ${s.email}`);
  if (s.kota && s.kota !== K.kota) {
    P.push([K.kota + ", ", s.kota + ", "]); P.push([": " + K.kota, ": " + s.kota]);
    if (!P.some(p => p[0] === K.alamat)) P.push([K.alamat, K.alamat]); // lindungi kata kota di dalam alamat
  }
  add(K.kode, s.kodeSurat);
  add(K.tp, s.tp);
  add(K.kepsek, s.kepsek);
  add(K.niyKs, s.niyKs);
  add(K.ketuaYay, s.ketuaYayasan);
  return P;
}
function berubah(s) { return pasangan(s).length > 0 || !!s.logo; }

function gantiTeks(xml, P) {
  if (!P.length) return xml;
  // Excel (openpyxl) menulis huruf non-ASCII sebagai &#NNNN; — ubah dulu ke huruf aslinya
  xml = xml.replace(/&#(\d+);/g, (m, n) => +n > 127 ? String.fromCodePoint(+n) : m).replace(/&#x([0-9a-f]+);/gi, (m, n) => parseInt(n, 16) > 127 ? String.fromCodePoint(parseInt(n, 16)) : m);
  const sorted = [...P].sort((a, b) => b[0].length - a[0].length);
  const map = new Map(sorted.map(([a, b]) => [xmlEsc(a), xmlEsc(b)]));
  const re = new RegExp([...map.keys()].map(reEsc).join("|"), "g");
  return xml.replace(re, m => map.get(m));
}
function dataUrlKeBytes(url) {
  const b = atob(url.split(",")[1]); const u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u;
}
async function sesuaikan(buf, s) {
  const JSZip = await loadJSZip();
  const z = await JSZip.loadAsync(buf);
  const P = pasangan(s);
  const logo = s.logo ? dataUrlKeBytes(s.logo) : null;
  for (const name of Object.keys(z.files)) {
    const f = z.files[name]; if (f.dir) continue;
    if (/\.xml$/i.test(name) && !/^\[Content_Types\]/.test(name) && P.length) {
      const t = await f.async("string"); const n = gantiTeks(t, P); if (n !== t) z.file(name, n);
    } else if (logo && /\/media\/[^/]+\.png$/i.test(name)) {
      z.file(name, logo);
    }
  }
  return z;
}
function simpanBlob(blob, nama) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const MIME = { docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" };
async function satuFile(url, s) {
  const r = await fetch(url); if (!r.ok) throw new Error("Templat tidak ditemukan");
  const z = await sesuaikan(await r.arrayBuffer(), s);
  const ext = url.split(".").pop();
  return z.generateAsync({ type: "uint8array", compression: "DEFLATE", mimeType: MIME[ext] });
}
function toast(m) { const t = document.getElementById("toast"); if (!t) return; t.textContent = m; t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), 3200); }

async function unduhSatu(url) {
  const s = sekCopy();
  toast("Menyesuaikan templat dengan pengaturan…");
  const bytes = await satuFile(url, s);
  simpanBlob(new Blob([bytes], { type: MIME[url.split(".").pop()] }), decodeURIComponent(url.split("/").pop()));
  toast("Templat diunduh");
}
async function unduhZip(folder) {
  const s = sekCopy(); const JSZip = await loadJSZip();
  const TPL = window.TEMPLAT || {}; const FOLD = Object.fromEntries((window.FOLDER || []).map(f => [f.f, f.nama]));
  const ids = Object.keys(TPL).filter(id => !folder || id[0] === folder).sort();
  const out = new JSZip(); let i = 0;
  for (const id of ids) {
    i++; toast(`Menyiapkan templat ${i}/${ids.length}…`);
    const bytes = await satuFile(TPL[id].f, s);
    const nm = TPL[id].f.split("/").pop();
    out.file(folder ? nm : `${id[0]}. ${FOLD[id[0]] || ""}/${nm}`, bytes);
  }
  toast("Membuat file zip…");
  const blob = await out.generateAsync({ type: "blob", compression: "DEFLATE" });
  const slugNama = (s.nama || "sekolah").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  simpanBlob(blob, folder ? `templat-${folder}-${slugNama}.zip` : `semua-templat-akreditasi-${slugNama}.zip`);
  toast(`${ids.length} templat diunduh`);
}
const sekCopy = () => JSON.parse(JSON.stringify(sek()));

/* Ubah gambar apa pun jadi PNG persegi 400×400 (agar tidak gepeng di kop) */
function logoDariFile(file) {
  return new Promise((ok, no) => {
    if (file.size > 8e6) return no(new Error("terlalu besar"));
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const N = 400, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d");
      const r = Math.min(N / img.width, N / img.height); const w = img.width * r, h = img.height * r;
      g.drawImage(img, (N - w) / 2, (N - h) / 2, w, h); URL.revokeObjectURL(url); ok(c.toDataURL("image/png"));
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error("gambar rusak")); };
    img.src = url;
  });
}

/* Cegat klik tautan templat: bila pengaturan berbeda dari bawaan, unduh versi yang disesuaikan */
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="templat/"]'); if (!a) return;
  const s = sek(); if (!berubah(s)) return; // sama dengan bawaan → pakai file asli
  e.preventDefault(); e.stopPropagation();
  const href = a.getAttribute("href");
  const m = href.match(/templat\/templat-([A-M])-/);
  const job = /\.zip$/.test(href) ? unduhZip(m ? m[1] : null) : unduhSatu(href);
  a.style.pointerEvents = "none";
  job.catch(err => { toast("Gagal: " + err.message + " — mengunduh versi bawaan"); location.href = href; }).finally(() => { a.style.pointerEvents = ""; });
}, true);

window.Personal = { pasangan, berubah, logoDariFile, unduhSatu, unduhZip, sesuaikan };
})();
