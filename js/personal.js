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
/* ---------- Pengisian isian [dalam kurung] (Pembuat Dokumen) ---------- */
const RE_NOMOR = /^\[\s*(?:\.\.\.|…)\s*\]$/, RE_KOSONG = /^\[\s*\]$/;
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const unesc = v => v.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const decNum = x => x.replace(/&#(\d+);/g, (m, n) => +n > 127 ? String.fromCodePoint(+n) : m).replace(/&#x([0-9a-f]+);/gi, (m, n) => parseInt(n, 16) > 127 ? String.fromCodePoint(parseInt(n, 16)) : m);
function siapkanIsi(isi) {
  if (!isi) return null;
  const o = { ...isi, map: isi.map || {}, multi: isi.multi || {}, occ: {} };
  if (isi.tanggal) { const d = new Date(isi.tanggal + "T00:00:00"); o.dm = d.getDate() + " " + BULAN[d.getMonth()]; o.th = String(d.getFullYear()); o.rom = ROMAWI[d.getMonth()]; }
  return o;
}
/* ganti satu teks (sudah di-escape XML); ctr menghitung urutan "[ … ]" (nomor urut lalu bulan romawi) */
function isiTeks(t, o, ctr) {
  return t.replace(/\[[^\[\]<>]+\]/g, m => {
    const raw = unesc(m);
    if (raw === "[tanggal bulan]" && o.dm) return xmlEsc(o.dm) + "\u0001";
    if (RE_NOMOR.test(raw)) { const k = ctr.n++ % 2; if (k === 0 && o.nomor) return xmlEsc(o.nomor); if (k === 1 && o.rom && o.nomor) return o.rom + "\u0002"; return m; }
    let v = o.map[raw];
    if (v != null && o.multi[raw]) { const k = o.occ[raw] = (o.occ[raw] || 0) + 1; const lines = String(v).split("\n").map(x => x.trim()); v = lines.length > 1 ? (lines[k - 1] || "") : v; }
    if (v != null && String(v).trim() !== "") return xmlEsc(String(v).trim());
    if (o.bersih && RE_KOSONG.test(raw)) return "";
    return m;
  });
}
function isiXml(xml, o) {
  const ctr = { n: 0 };
  if (/<w:document|<w:hdr|<w:ftr/.test(xml)) {
    xml = xml.replace(/<w:r(?:\s[^>]*)?>[\s\S]*?<\/w:r>/g, run => {
      if (run.indexOf("[") < 0) return run;
      let changed = false;
      let r2 = run.replace(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g, (all, t) => {
        const n = isiTeks(t, o, ctr); if (n === t) return all; changed = true;
        return '<w:t xml:space="preserve">' + n.split("\n").join('</w:t><w:br/><w:t xml:space="preserve">') + "</w:t>";
      });
      if (changed && !/<w:t[^>]*>[^<]*\[/.test(r2)) r2 = r2.replace(/<w:highlight[^>]*\/>/g, "");
      return r2;
    });
    if (o.th) {
      xml = xml.replace(/\u0001(<\/w:t><\/w:r><w:r(?:\s[^>]*)?>(?:<w:rPr>[\s\S]*?<\/w:rPr>)?<w:t[^>]*>)\s*\d{4}/g, (m, mid) => "\u0001" + mid + " " + o.th);
      xml = xml.replace(/\u0002(<\/w:t><\/w:r><w:r(?:\s[^>]*)?>(?:<w:rPr>[\s\S]*?<\/w:rPr>)?<w:t[^>]*>[^<]*?\/)\d{4}/g, (m, mid) => "\u0002" + mid + o.th);
    }
  } else {
    xml = xml.replace(/<t(\s[^>]*)?>([^<]*)<\/t>/g, (all, at, t) => { const n = isiTeks(t, o, ctr); return n === t ? all : `<t xml:space="preserve">${n}</t>`; });
  }
  return xml.replace(/[\u0001\u0002]/g, "");
}
/* daftar isian [ ] di templat (urutan muncul) */
async function pindaiIsian(url) {
  const JSZip = await loadJSZip();
  const r = await fetch(url); if (!r.ok) throw new Error("Templat tidak ditemukan");
  const z = await JSZip.loadAsync(await r.arrayBuffer());
  const out = new Map(); let nomor = 0, kosong = 0, tanggal = false;
  const names = Object.keys(z.files).filter(n => /(document|header\d*|footer\d*|sheet\d+|sharedStrings)\.xml$/.test(n)).sort();
  for (const n of names) {
    const x = decNum(await z.files[n].async("string"));
    const re = /<(?:w:)?t(?:\s[^>]*)?>([^<]*)<\/(?:w:)?t>/g; let m;
    while ((m = re.exec(x))) for (const ph of unesc(m[1]).match(/\[[^\[\]]+\]/g) || []) {
      if (ph === "[tanggal bulan]") { tanggal = true; continue; }
      if (RE_NOMOR.test(ph)) { nomor++; continue; }
      if (RE_KOSONG.test(ph)) { kosong++; continue; }
      out.set(ph, (out.get(ph) || 0) + 1);
    }
  }
  return { isian: [...out].map(([k, n]) => ({ k, n })), nomor: nomor > 0, kosong, tanggal };
}

async function sesuaikan(buf, s, isi) {
  const JSZip = await loadJSZip();
  const z = await JSZip.loadAsync(buf);
  const P = pasangan(s);
  const o = siapkanIsi(isi);
  const logo = s.logo ? dataUrlKeBytes(s.logo) : null;
  for (const name of Object.keys(z.files)) {
    const f = z.files[name]; if (f.dir) continue;
    if (/\.xml$/i.test(name) && !/^\[Content_Types\]/.test(name) && (P.length || o)) {
      const t = await f.async("string"); let n = gantiTeks(t, P);
      if (o && /(document|header\d*|footer\d*|sheet\d+|sharedStrings)\.xml$/.test(name)) n = isiXml(decNum(n), o);
      if (n !== t) z.file(name, n);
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
async function satuFile(url, s, isi) {
  const r = await fetch(url); if (!r.ok) throw new Error("Templat tidak ditemukan");
  const z = await sesuaikan(await r.arrayBuffer(), s, isi);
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
const sekCopy = () => JSON.parse(JSON.stringify({ ...(typeof SEKOLAH_DEFAULT === "object" ? SEKOLAH_DEFAULT : {}), ...sek() }));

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

/* Buat dokumen jadi dari isian formulir lalu unduh */
async function buatDokumen(url, isi, namaFile) {
  toast("Menyusun dokumen…");
  const bytes = await satuFile(url, sekCopy(), isi);
  const ext = url.split(".").pop();
  simpanBlob(new Blob([bytes], { type: MIME[ext] }), namaFile || decodeURIComponent(url.split("/").pop()));
  toast("Dokumen jadi diunduh");
}
window.Personal = { pasangan, berubah, logoDariFile, unduhSatu, unduhZip, sesuaikan, pindaiIsian, buatDokumen, loadJSZip };
})();
