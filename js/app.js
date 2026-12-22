/* Aplikasi Administrasi Akreditasi — logika (JS murni, tanpa server).
   Data disimpan di localStorage perangkat; dibagikan ke tim via Ekspor/Impor JSON. */
(() => {
"use strict";
const KEY = "akreditasi-smki-attadzkir-v1";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = u => /^https:\/\/[^\s"'<>]+$/i.test(u || "") ? u : "";
const now = () => Date.now();
const STATUS = ["Belum ada", "Disiapkan", "Ada", "Terverifikasi"];
const KOM = Object.fromEntries(KOMPONEN.map(k => [k.k, k]));
const FOLD = Object.fromEntries(FOLDER.map(f => [f.f, f]));

/* ---------- Penyimpanan ---------- */
let S;
function blank() {
  return { sekolah: { ...SEKOLAH_DEFAULT, upd: 0 }, items: {}, custom: [], deleted: {}, dka: {}, guru: [], tahap: {}, pjFolder: {}, theme: "" };
}
function load() {
  try { S = JSON.parse(localStorage.getItem(KEY)) || blank(); } catch (e) { S = blank(); }
  const b = blank(); for (const k in b) if (S[k] == null) S[k] = b[k];
  S.sekolah = { ...SEKOLAH_DEFAULT, ...S.sekolah };
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("Gagal menyimpan: memori browser penuh"); } }
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), 2400); }

/* ---------- Berkas efektif (data dasar + isian tim) ---------- */
function allItems() {
  const base = BERKAS.map(([id, f, n, b, ada, w]) => ({ id, f, n, b, s: ada ? 2 : 0, w: !!w, base: 1 }));
  const list = base.concat(S.custom.map(c => ({ ...c, s: 0, w: false, base: 0 })));
  return list.filter(it => !S.deleted[it.id]).map(it => {
    const o = S.items[it.id] || {};
    return { ...it, n: o.n || it.n, s: o.s ?? it.s, pj: o.pj || S.pjFolder[it.f] || "", u: o.u || "", c: o.c || "", t: o.t || "", b: o.b || it.b };
  });
}
function stats(list) {
  const c = [0, 0, 0, 0]; list.forEach(i => c[i.s]++);
  const n = list.length || 1;
  return { n: list.length, c, pct: Math.round((c[2] + c[3]) / n * 100), ver: Math.round(c[3] / n * 100) };
}
function bar(st) {
  const n = st.n || 1;
  return `<div class="bar" role="img" aria-label="${st.pct}% lengkap"><i class="b3" style="width:${st.c[3] / n * 100}%"></i><i class="b2" style="width:${st.c[2] / n * 100}%"></i><i class="b1" style="width:${st.c[1] / n * 100}%"></i></div>`;
}
const TPL = window.TEMPLAT || {}, TPLZ = window.TEMPLAT_ZIP || {};
const tplLink = (id, cls = "tpl") => TPL[id] ? `<a class="${cls}" href="${TPL[id].f}" download title="Unduh templat ${TPL[id].t === "xlsx" ? "Excel" : "Word"}">${TPL[id].t === "xlsx" ? "⬇ Excel" : "⬇ Word"}</a>` : "";
const tag = s => `<span class="tag s${s}">${STATUS[s]}</span>`;
const chips = b => (b || []).map(x => `<span class="chip">B${x}</span>`).join("");
function daysTo(d) { if (!d) return null; const t = new Date(d + "T00:00:00"); return Math.ceil((t - new Date(new Date().toDateString())) / 864e5); }
function fmtDate(d) { if (!d) return ""; try { return new Date(d + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return d; } }

/* ---------- Router ---------- */
const PAGES = {
  dasbor: ["Dasbor", "Ringkasan kesiapan akreditasi", pDasbor],
  berkas: ["Berkas A–M", "Ceklis dokumen sesuai folder BERKAS AKREDITASI 2027", pBerkas],
  instrumen: ["Instrumen & DKA", "4 komponen · 14 butir visitasi (IA 2024 revisi 2025)", pInstrumen],
  perangkat: ["Perangkat Ajar Guru", "Kelengkapan perangkat setiap guru", pPerangkat],
  tahapan: ["Tahapan & Jadwal", "Langkah menuju visitasi", pTahapan],
  asesor: ["Mode Asesor", "Tampilan rapi untuk ditunjukkan saat visitasi", pAsesor],
  referensi: ["Referensi", "Sumber resmi & bacaan akreditasi", pReferensi],
  pengaturan: ["Pengaturan & Data", "Identitas sekolah, tim, ekspor/impor", pPengaturan]
};
let state = { folder: "SEMUA", status: "", q: "" };
function route() {
  const [r, arg] = (location.hash.slice(1) || "dasbor").split("/");
  const P = PAGES[r] || PAGES.dasbor;
  if (r === "berkas" && arg) state.folder = arg;
  $("#pageTitle").textContent = P[0]; $("#pageSub").textContent = P[1];
  document.title = P[0] + " — Akreditasi " + S.sekolah.nama;
  $$("#menu a").forEach(a => a.classList.toggle("on", a.dataset.r === (PAGES[r] ? r : "dasbor")));
  $("#main").innerHTML = P[2]();
  bind(r);
  side(false);
  refreshSide();
}
function refreshSide() {
  const st = stats(allItems());
  $("#sideCount").innerHTML = `${st.pct}%<small>berkas lengkap · ${st.c[2] + st.c[3]} dari ${st.n}</small>`;
  $("#brandNama").textContent = S.sekolah.nama;
  $("#brandLogo").src = S.sekolah.logo || "assets/logo.png";
  $("#pjList").innerHTML = [...new Set(allItems().map(i => i.pj).filter(Boolean))].map(p => `<option value="${esc(p)}">`).join("");
}

/* ---------- Halaman: Dasbor ---------- */
function pDasbor() {
  const all = allItems(), st = stats(all);
  const dd = daysTo(S.sekolah.visitasi);
  const wajib = all.filter(i => i.w);
  const telat = all.filter(i => i.s < 2 && i.t && daysTo(i.t) <= 7).sort((a, b) => a.t.localeCompare(b.t));
  const butirSt = BUTIR.map(b => ({ b, st: stats(all.filter(i => (i.b || []).includes(b.no))), dka: (S.dka[b.no]?.v || "").trim().length }));
  const dkaDone = butirSt.filter(x => x.dka > 80).length;
  return `
  <section class="hero">
    <div style="position:relative;z-index:1">
      <span class="eyebrow">${esc(S.sekolah.tahun)} · ${esc(S.sekolah.jurusan)}</span>
      <h1>${esc(S.sekolah.nama)}</h1>
      <p>${st.c[0]} berkas belum ada, ${st.c[1]} sedang disiapkan. Prioritaskan dokumen wajib Sispena dan narasi DKA per butir. Tersedia <b>${Object.keys(TPL).length} templat Word/Excel berkop</b> siap unduh di menu Berkas.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
        <a class="btn btn-gold" href="#berkas">Lengkapi berkas</a>
        <a class="btn btn-ghost" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.3)" href="#instrumen">Tulis DKA</a>
      </div>
    </div>
    <div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;justify-content:center">
      <div class="ring" style="--p:${st.pct}"><div><span>${st.pct}%</span><small>lengkap</small></div></div>
      <div class="cd">${dd == null ? `<b>—</b><small>Atur tanggal visitasi<br><a href="#pengaturan" style="color:var(--gold)">di Pengaturan</a></small>` : dd >= 0 ? `<b>${dd}</b><small>hari menuju visitasi<br>${fmtDate(S.sekolah.visitasi)}</small>` : `<b>✓</b><small>Visitasi sudah lewat<br>${fmtDate(S.sekolah.visitasi)}</small>`}</div>
    </div>
  </section>

  <div class="grid g4 sec">
    <div class="card kpi"><div class="k">Total berkas</div><div class="v">${st.n}</div><div class="d">13 folder A–M</div></div>
    <div class="card kpi"><div class="k">Lengkap</div><div class="v" style="color:var(--ok)">${st.c[2] + st.c[3]}</div><div class="d">${st.c[3]} sudah diverifikasi tim</div></div>
    <div class="card kpi"><div class="k">Belum / disiapkan</div><div class="v" style="color:var(--no)">${st.c[0] + st.c[1]}</div><div class="d">${st.c[1]} dalam proses</div></div>
    <div class="card kpi"><div class="k">Narasi DKA</div><div class="v">${dkaDone}<small style="font-size:1rem;color:var(--muted)">/14</small></div><div class="d">butir sudah ditulis</div></div>
  </div>

  <div class="grid g2 sec" style="align-items:start">
    <div class="card">
      <div class="sec-h"><h2>Dokumen wajib Sispena</h2><span class="muted" style="font-size:.85rem">diunggah sebelum visitasi</span></div>
      <ul class="mini-list">${wajib.map(i => `<li><a href="#" data-edit="${i.id}" style="text-decoration:none">${esc(i.n)}</a>${tag(i.s)}</li>`).join("")}</ul>
    </div>
    <div class="card">
      <div class="sec-h"><h2>Tenggat terdekat</h2><a href="#berkas" class="muted" style="font-size:.85rem">semua berkas →</a></div>
      ${telat.length ? `<ul class="mini-list">${telat.slice(0, 8).map(i => { const d = daysTo(i.t); return `<li><a href="#" data-edit="${i.id}" style="text-decoration:none">${esc(i.n)}<br><small class="muted">${esc(i.pj || "PJ belum diisi")}</small></a><span class="tag ${d < 0 ? "s0" : "s1"}">${d < 0 ? -d + " hari lewat" : d === 0 ? "hari ini" : d + " hari lagi"}</span></li>`; }).join("")}</ul>`
      : `<p class="muted">Tidak ada berkas yang tenggatnya ≤ 7 hari. Atur tenggat di setiap berkas agar tim terpantau.</p>`}
    </div>
  </div>

  <section class="sec">
    <div class="sec-h"><h2>Kesiapan per folder</h2><span class="muted" style="font-size:.85rem"><span class="tag s3">Terverifikasi</span> <span class="tag s2">Ada</span> <span class="tag s1">Disiapkan</span></span></div>
    <div class="flist">${FOLDER.map(f => { const s = stats(all.filter(i => i.f === f.f)); return `
      <a class="card fcard" href="#berkas/${f.f}"><div class="fh"><span class="fcode">${f.f}</span><b>${esc(f.nama)}</b></div>${bar(s)}
      <div class="meta"><span>${s.c[2] + s.c[3]}/${s.n} berkas</span><b style="color:var(--text)">${s.pct}%</b></div>
      <div class="meta"><span>PJ: ${esc(S.pjFolder[f.f] || "—")}</span></div></a>`; }).join("")}</div>
  </section>

  <section class="sec">
    <div class="sec-h"><h2>Kesiapan bukti per butir instrumen</h2><a href="#instrumen" class="muted" style="font-size:.85rem">buka instrumen →</a></div>
    <div class="card tbl-wrap"><table class="tbl"><thead><tr><th>Butir</th><th class="hm">Komponen</th><th style="width:30%">Bukti terkait</th><th>DKA</th></tr></thead><tbody>
    ${butirSt.map(({ b, st, dka }) => `<tr><td><b>B${b.no}</b> · ${esc(b.judul)}</td><td class="hm"><span class="chip" style="color:${KOM[b.k].warna}">${b.k}</span></td><td>${bar(st)}<div class="sub">${st.c[2] + st.c[3]}/${st.n} berkas · ${st.pct}%</div></td><td>${dka > 80 ? '<span class="tag s2">Ditulis</span>' : dka ? '<span class="tag s1">Draf</span>' : '<span class="tag s0">Belum</span>'}</td></tr>`).join("")}
    </tbody></table></div>
  </section>`;
}

/* ---------- Halaman: Berkas ---------- */
function pBerkas() {
  const all = allItems();
  const q = state.q.toLowerCase();
  let list = all.filter(i => (state.folder === "SEMUA" || i.f === state.folder) && (state.status === "" || String(i.s) === state.status) && (!q || (i.n + " " + i.pj + " " + i.c).toLowerCase().includes(q)));
  const f = FOLD[state.folder];
  const st = stats(f ? all.filter(i => i.f === f.f) : all);
  return `
  <div class="tabs" role="tablist">${["SEMUA", ...FOLDER.map(x => x.f)].map(k => `<button role="tab" aria-selected="${state.folder === k}" class="${state.folder === k ? "on" : ""}" data-folder="${k}">${k === "SEMUA" ? "Semua" : k + ". " + esc(FOLD[k].nama)}</button>`).join("")}</div>
  <div class="card" style="margin-bottom:16px;display:flex;gap:20px;align-items:center;flex-wrap:wrap">
    <div style="flex:1;min-width:220px"><span class="eyebrow">${f ? "Folder " + f.f : "Semua folder"}</span><h2 style="margin:.1em 0 .3em;font-size:1.4rem">${f ? esc(f.nama) : "Semua berkas akreditasi"}</h2>${bar(st)}<div class="muted" style="font-size:.85rem;margin-top:6px">${st.c[2] + st.c[3]} dari ${st.n} lengkap (${st.pct}%)${f ? ` · target folder ${f.target} isi` : ""}</div></div>
    ${f ? `<label style="min-width:220px">PJ folder ${f.f}<input class="in" id="pjFolder" value="${esc(S.pjFolder[f.f] || "")}" placeholder="Nama penanggung jawab" list="pjList" style="margin-bottom:0"></label>` : ""}
  </div>
  <div class="toolbar">
    <select class="in" id="fStatus" aria-label="Saring status"><option value="">Semua status</option>${STATUS.map((s, i) => `<option value="${i}" ${state.status === String(i) ? "selected" : ""}>${s}</option>`).join("")}</select>
    <span class="sp"></span>
    <a class="btn btn-ghost" href="${f ? (TPLZ[f.f] || TPLZ.semua) : TPLZ.semua}" download>⬇ Templat ${f ? "folder " + f.f : "semua"} (zip)</a>
    <button class="btn btn-ghost" id="csv">Unduh Excel (CSV)</button>
    <button class="btn btn-primary" id="addItem">+ Tambah berkas</button>
  </div>
  <div class="card tbl-wrap">
  ${list.length ? `<table class="tbl"><thead><tr><th>Berkas</th><th class="hm">Butir</th><th class="hm">PJ</th><th>Status</th><th>Templat</th><th>Tautan</th></tr></thead><tbody>
  ${list.map(i => `<tr class="it" data-edit="${i.id}"><td><div class="nm">${esc(i.n)} ${i.w ? '<span class="chip w">Wajib Sispena</span>' : ""}</div><div class="sub">${i.f} · ${esc(FOLD[i.f]?.nama || "")}${i.t ? " · tenggat " + fmtDate(i.t) : ""}${i.c ? " · " + esc(i.c.slice(0, 70)) : ""}</div></td>
  <td class="hm">${chips(i.b) || '<span class="sub">—</span>'}</td><td class="hm sub">${esc(i.pj || "—")}</td>
  <td><select class="sel-s" data-st="${i.id}" aria-label="Status ${esc(i.n)}">${STATUS.map((s, k) => `<option value="${k}" ${i.s === k ? "selected" : ""}>${s}</option>`).join("")}</select></td>
  <td>${tplLink(i.id) || '<span class="sub">—</span>'}</td>
  <td>${safeUrl(i.u) ? `<a class="drive" href="${esc(i.u)}" target="_blank" rel="noopener">Buka ↗</a>` : '<span class="sub">—</span>'}</td></tr>`).join("")}
  </tbody></table>` : `<div class="empty">Tidak ada berkas yang cocok.</div>`}
  </div>
  <p class="muted" style="font-size:.85rem;margin-top:12px">Klik baris untuk mengisi tautan Google Drive, penanggung jawab, tenggat, dan catatan. Status "Ada" awal = berkas sudah ditemukan di folder BERKAS AKREDITASI 2027.</p>`;
}

/* ---------- Halaman: Instrumen ---------- */
function pInstrumen() {
  const all = allItems();
  return `<div class="note no-print">Kriteria penilaian bersifat tertutup, tetapi <b>bukti bersifat terbuka</b>: sekolah boleh memakai dokumen apa pun yang relevan, termasuk yang ditunjukkan saat visitasi. Asesor melakukan triangulasi lewat observasi, wawancara (kepala sekolah, guru, murid, orang tua, dunia kerja), dan telaah dokumen. Tulis narasi <b>DKA</b> berisi praktik nyata + bukti di tiap butir.</div>
  ${KOMPONEN.map(k => {
    const bs = BUTIR.filter(b => b.k === k.k);
    return `<section class="card kom sec" style="--c:${k.warna}"><span class="eyebrow" style="color:${k.warna}">Komponen ${k.k}</span><h2 style="font-size:1.3rem">${esc(k.nama)}</h2><p class="muted" style="margin:0">${esc(k.ket)}</p>
    ${bs.length ? bs.map(b => {
      const ev = all.filter(i => (i.b || []).includes(b.no)); const st = stats(ev); const d = S.dka[b.no]?.v || "";
      return `<details class="butir" data-b="${b.no}"><summary><span class="bno" style="--c:${k.warna}">${b.no}</span><span class="tt"><b>${esc(b.judul)}</b><span class="sub muted" style="font-size:.84rem">${st.c[2] + st.c[3]}/${st.n} bukti lengkap · DKA ${d.trim().length > 80 ? "✓ ditulis" : d.trim() ? "draf" : "belum"}</span></span><span style="width:120px" class="hm">${bar(st)}</span></summary>
      <div class="body">
        <div>
          <b>Yang dilihat asesor</b><ul>${b.ind.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
          <b>Contoh bukti</b><div style="margin:.4em 0 1em">${b.bukti.map(x => `<span class="chip">${esc(x)}</span>`).join("")}</div>
          <b>Latihan pertanyaan wawancara</b><ul>${b.tanya.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
          <b>Berkas terkait (${ev.length})</b><ul class="mini-list">${ev.map(i => `<li><a href="#" data-edit="${i.id}" style="text-decoration:none">${i.f} · ${esc(i.n)}</a><span>${i.s < 2 ? tplLink(i.id, "tpl chip w") + " " : ""}${tag(i.s)}</span></li>`).join("")}</ul>
        </div>
        <div>
          <label for="dka${b.no}">Narasi DKA — Butir ${b.no}</label>
          <textarea class="in dka" id="dka${b.no}" data-dka="${b.no}" rows="9" placeholder="Contoh: Di SMKI At-Tadzkir Nur Ghazali, setiap pembelajaran diawali … (apa yang dilakukan, siapa, seberapa sering, dampaknya pada murid, buktinya di mana).">${esc(d)}</textarea>
          <div class="muted" style="font-size:.8rem;margin-top:-8px"><span data-cnt="${b.no}">${d.trim().split(/\s+/).filter(Boolean).length}</span> kata · tersimpan otomatis${S.dka[b.no]?.upd ? " · " + new Date(S.dka[b.no].upd).toLocaleString("id-ID") : ""}</div>
          <div class="note" style="margin-top:12px;font-size:.85rem"><b>Pola narasi:</b> Praktik baik apa → siapa pelakunya → seberapa rutin → dampak nyata ke murid (data/angka) → refleksi & perbaikan → bukti yang bisa dilihat asesor.</div>
        </div>
      </div></details>`;
    }).join("") : `<div class="grid g3" style="margin-top:16px">
      ${["Literasi", "Numerasi", "Karakter"].map(x => `<div class="card" style="box-shadow:none;background:var(--surface-2)"><b>${x}</b><p class="muted" style="margin:.3em 0 0;font-size:.9rem">Dari ANBK / Rapor Pendidikan. Catat capaian & tindak lanjut di berkas E09.</p></div>`).join("")}
      </div><p class="muted" style="font-size:.88rem;margin-top:12px">Pendukung khas SMK: data keterserapan lulusan (J16), tracer study (J15), sertifikat kompetensi murid (J13).</p>`}
    </section>`;
  }).join("")}
  <div class="toolbar sec"><button class="btn btn-ghost" id="dkaDoc">Unduh semua DKA (Word)</button><button class="btn btn-ghost" id="dkaTxt">Unduh DKA (teks)</button></div>`;
}

/* ---------- Halaman: Perangkat ajar ---------- */
function pPerangkat() {
  const g = S.guru;
  const tot = g.length * PERANGKAT.length, ok = g.reduce((a, x) => a + PERANGKAT.filter(p => x.p?.[p]).length, 0);
  return `<div class="card" style="margin-bottom:16px">
    <form id="fGuru" style="display:grid;grid-template-columns:1fr 1fr auto;gap:12px;align-items:end">
      <label>Nama guru<input class="in" name="n" required style="margin-bottom:0" placeholder="Nama lengkap & gelar"></label>
      <label>Mata pelajaran<input class="in" name="m" style="margin-bottom:0" placeholder="mis. Desain Grafis"></label>
      <button class="btn btn-primary">+ Tambah guru</button>
    </form>
    <p class="muted" style="font-size:.85rem;margin:12px 0 0">Kelengkapan: <b>${tot ? Math.round(ok / tot * 100) : 0}%</b> (${ok}/${tot} perangkat). Tempel tautan folder Drive perangkat ajar setiap guru pada kolom tautan.</p>
  </div>
  <div class="card tbl-wrap">${g.length ? `<table class="tbl pg"><thead><tr><th>Guru</th>${PERANGKAT.map(p => `<th>${p}</th>`).join("")}<th>Tautan</th><th></th></tr></thead><tbody>
  ${g.map((x, i) => `<tr><td><div class="nm">${esc(x.n)}</div><div class="sub">${esc(x.m || "")}</div></td>${PERANGKAT.map(p => `<td><input type="checkbox" data-g="${i}" data-p="${p}" ${x.p?.[p] ? "checked" : ""} aria-label="${p} ${esc(x.n)}"></td>`).join("")}
  <td>${safeUrl(x.u) ? `<a class="drive" href="${esc(x.u)}" target="_blank" rel="noopener">Buka ↗</a> ` : ""}<button class="btn btn-sm btn-ghost" data-gu="${i}">${x.u ? "Ubah" : "+ Tautan"}</button></td><td><button class="iconbtn" style="width:34px;height:34px" data-gdel="${i}" aria-label="Hapus ${esc(x.n)}">✕</button></td></tr>`).join("")}
  </tbody></table>` : `<div class="empty">Belum ada guru. Tambahkan guru di atas — data hanya tersimpan di perangkat ini.</div>`}</div>`;
}

/* ---------- Halaman: Tahapan ---------- */
function pTahapan() {
  const done = TAHAP.filter((_, i) => S.tahap[i]?.done).length;
  return `<div class="card"><div class="sec-h"><h2>${done} dari ${TAHAP.length} tahap selesai</h2><div style="width:220px">${bar({ n: TAHAP.length, c: [0, 0, done, 0] })}</div></div>
  <ol class="steps">${TAHAP.map(([t, d], i) => { const o = S.tahap[i] || {}; return `<li class="${o.done ? "done" : ""}"><span class="n">${i + 1}</span><div><b>${esc(t)}</b><div class="muted" style="font-size:.9rem">${esc(d)}</div></div>
    <div class="ctl"><input type="date" data-td="${i}" value="${esc(o.d || "")}" aria-label="Tanggal tahap ${i + 1}"><button class="btn btn-sm ${o.done ? "btn-ghost" : "btn-primary"}" data-tk="${i}">${o.done ? "Batalkan" : "Selesai"}</button></div></li>`; }).join("")}</ol></div>`;
}

/* ---------- Halaman: Mode Asesor ---------- */
function pAsesor() {
  const all = allItems();
  return `<section class="asesor-head"><span class="eyebrow">Paparan bukti akreditasi</span><h1>${esc(S.sekolah.nama)}</h1><p>${esc(S.sekolah.visi)}</p></section>
  <p class="muted no-print" style="font-size:.88rem">Hanya berkas berstatus <b>Ada</b> atau <b>Terverifikasi</b> yang punya tautan yang bisa dibuka. Pastikan akses Drive diatur "siapa saja yang memiliki link — pelihat".</p>
  ${KOMPONEN.filter(k => k.k !== "D").map(k => `<section class="sec"><span class="eyebrow" style="color:${k.warna}">Komponen ${k.k}</span><h2>${esc(k.nama)}</h2>
  ${BUTIR.filter(b => b.k === k.k).map(b => { const ev = all.filter(i => (i.b || []).includes(b.no) && i.s >= 2); const d = (S.dka[b.no]?.v || "").trim(); return `
    <div class="card" style="margin-top:12px"><div style="display:flex;gap:14px;align-items:center"><span class="bno" style="--c:${k.warna}">${b.no}</span><h3 style="margin:0;font-size:1.08rem">${esc(b.judul)}</h3></div>
    ${d ? `<div class="dka-view" style="margin-top:14px">${esc(d)}</div>` : ""}
    <div class="ev">${ev.length ? ev.map(i => safeUrl(i.u) ? `<a href="${esc(i.u)}" target="_blank" rel="noopener">📄 ${esc(i.n)} ↗</a>` : `<span title="Tautan belum diisi">📄 ${esc(i.n)}</span>`).join("") : `<span>Belum ada bukti lengkap</span>`}</div></div>`; }).join("")}</section>`).join("")}`;
}

/* ---------- Halaman: Referensi ---------- */
function pReferensi() {
  return `<div class="grid g2" style="align-items:start">
  <div class="card"><h2 style="font-size:1.3rem">Sumber & bacaan</h2><ul class="list-ref">${REFERENSI.map(([t, u, d]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ↗</a><div class="muted" style="font-size:.88rem">${esc(d)}</div></li>`).join("")}</ul></div>
  <div class="card"><h2 style="font-size:1.3rem">Poin penting 2026</h2><ul style="padding-left:1.2em;margin:0">
    <li>Instrumen memakai <b>IA 2024 versi revisi 2025</b> (Kepmendikbudristek 246/O/2024, Lampiran 5 untuk SMK/MAK).</li>
    <li><b>4 komponen</b>; <b>14 butir</b> (komponen A–C) digali asesor saat visitasi; komponen D diambil dari ANBK/Rapor Pendidikan.</li>
    <li>Sekolah mengunggah <b>DKA</b> dan dokumen wajib (KSP, RKT, RKAS, kalender pendidikan, contoh modul ajar, foto/video lingkungan) di Sispena pada tahap pra-visitasi.</li>
    <li>Penilaian memotret <b>kinerja nyata</b>, bukan sekadar kelengkapan dokumen; bukti bersifat terbuka.</li>
    <li>Permendikdasmen 14/2026 mengubah BAN-PDM menjadi <b>BSANP</b> dengan komite KAN PF. Status: terakreditasi (A/B/C) atau tidak terakreditasi; berlaku 5 tahun, dapat diperpanjang otomatis berdasarkan pemantauan data.</li>
    <li>Sekolah yang tidak terakreditasi wajib mengajukan kembali paling lambat 2 tahun.</li>
  </ul><p class="muted" style="font-size:.84rem;margin-top:14px">Sebagian ringkasan berasal dari situs pihak ketiga. Cocokkan dengan dokumen resmi BAN-PDM/BSANP provinsi sebelum visitasi.</p></div></div>`;
}

/* ---------- Halaman: Pengaturan ---------- */
function pPengaturan() {
  const s = S.sekolah;
  const fld = (name, label, opt = {}) => `<label${opt.full ? ' class="full"' : ""}>${label}${opt.area ? `<textarea class="in" name="${name}" rows="${opt.rows || 2}" placeholder="${esc(opt.ph || "")}">${esc(s[name] || "")}</textarea>` : `<input class="in" name="${name}" type="${opt.type || "text"}" value="${esc(s[name] || "")}" placeholder="${esc(opt.ph || "")}"${opt.req ? " required" : ""}>`}</label>`;
  return `<form id="fSek">
  <div class="note" style="margin-bottom:16px">Semua isian di halaman ini <b>otomatis dipakai di setiap templat Word & Excel</b> saat diunduh: kop (logo, yayasan, nama sekolah, NPSN, alamat, kontak), nama sekolah di isi dokumen, kode nomor surat, kota & pejabat penanda tangan. Simpan dulu, lalu unduh templat dari menu Berkas.</div>
  <div class="grid g2" style="align-items:start">
  <div>
    <div class="card"><h2 style="font-size:1.3rem">Logo & kop dokumen</h2>
      <div class="logo-row"><img id="logoPrev" src="${s.logo || "assets/logo.png"}" alt="Logo sekolah" width="84" height="84">
        <div><label class="btn btn-ghost" style="font-weight:600">Ganti logo…<input type="file" id="logoFile" accept="image/png,image/jpeg,image/webp" hidden></label>
        ${s.logo ? '<button type="button" class="btn btn-danger btn-sm" id="logoReset" style="margin-left:6px">Pakai logo bawaan</button>' : ""}
        <div class="muted" style="font-size:.82rem;margin-top:6px">PNG/JPG; otomatis dibuat persegi. Disarankan latar transparan.</div></div></div>
      <div class="grid2">
      ${fld("yayasan", "Nama yayasan", { full: 1, ph: "Yayasan …" })}
      ${fld("namaResmi", "Nama resmi sekolah (kop)", { full: 1, req: 1 })}
      ${fld("nama", "Nama singkat (di isi dokumen & web)", { full: 1, req: 1 })}
      ${fld("npsn", "NPSN")}${fld("kodeSurat", "Kode nomor surat", { ph: "SMKI-ANG" })}
      ${fld("bidang", "Bidang keahlian")}${fld("konsentrasi", "Konsentrasi keahlian")}
      ${fld("alamat", "Alamat lengkap", { full: 1, area: 1 })}
      ${fld("telp", "Telepon")}${fld("email", "Email", { type: "email" })}
      </div>
    </div>
    <div class="card sec"><h2 style="font-size:1.3rem">Pejabat penanda tangan</h2>
      <div class="grid2">
      ${fld("kepsek", "Nama kepala sekolah (+ gelar)", { full: 1 })}${fld("niyKs", "NIY / NIP kepala sekolah", { ph: "kosongkan bila belum ada" })}
      ${fld("kota", "Kota/tempat tanda tangan", { ph: "Sepatan" })}${fld("ketuaYayasan", "Nama ketua yayasan", { full: 1, ph: "dipakai di SK yang ditetapkan yayasan" })}
      </div>
    </div>
    <div class="card sec"><h2 style="font-size:1.3rem">Periode & aplikasi</h2>
      <div class="grid2">
      ${fld("tp", "Tahun pelajaran", { ph: "2026/2027" })}${fld("tahun", "Judul periode", { ph: "Akreditasi 2027" })}
      ${fld("jurusan", "Kompetensi keahlian (tampilan web)")}${fld("visitasi", "Tanggal visitasi", { type: "date" })}
      ${fld("visi", "Visi sekolah", { full: 1, area: 1, rows: 3 })}
      </div>
    </div>
    <div class="toolbar sec"><button class="btn btn-primary">Simpan pengaturan</button><button type="button" class="btn btn-ghost" id="sekDefault">Kembalikan isian bawaan</button></div>
  </div>
  <div class="sticky-col">
    <div class="card"><div class="sec-h"><h2 style="font-size:1.3rem">Pratinjau kop</h2><span class="muted" style="font-size:.8rem">berubah saat Anda mengetik</span></div>
      <div class="kop-prev" id="kopPrev"></div>
      <div class="ttd-prev" id="ttdPrev"></div>
      <p class="muted" style="font-size:.82rem;margin:10px 0 0">Bagian berwarna kuning di dokumen tetap perlu diisi manual (nomor surat, tanggal, isi kegiatan).</p>
    </div>
    <div class="card sec"><h2 style="font-size:1.3rem">Penanggung jawab folder</h2>
      ${FOLDER.map(f => `<label style="display:grid;grid-template-columns:44px 1fr;gap:10px;align-items:center"><span class="fcode">${f.f}</span><input class="in" data-pjf="${f.f}" value="${esc(S.pjFolder[f.f] || "")}" placeholder="${esc(f.nama)}" list="pjList" style="margin:4px 0"></label>`).join("")}
    </div>
    <div class="card sec"><h2 style="font-size:1.3rem">Berbagi data dengan tim</h2>
      <p class="muted" style="font-size:.9rem">Data ada di browser perangkat ini. Agar tim bekerja bersama: setiap anggota <b>Ekspor</b> → kirim filenya ke koordinator → koordinator <b>Impor (gabung)</b>. Isian terbaru yang dipakai (termasuk pengaturan & logo).</p>
      <div class="toolbar"><button type="button" class="btn btn-primary" id="exp">Ekspor data (.json)</button>
      <label class="btn btn-ghost" style="font-weight:600">Impor & gabung<input type="file" id="imp" accept=".json,application/json" hidden></label></div>
      <hr style="border:0;border-top:1px solid var(--line);margin:16px 0">
      <button type="button" class="btn btn-danger" id="reset">Kosongkan semua isian</button>
    </div>
  </div></div></form>`;
}
function kopHTML(s) {
  return `<div class="kp"><img src="${s.logo || "assets/logo.png"}" alt=""><div><small>${esc((s.yayasan || "").toUpperCase())}</small><b>${esc((s.namaResmi || "").toUpperCase())}</b>
  <small>Bidang Keahlian: ${esc(s.bidang)} • Konsentrasi Keahlian: ${esc(s.konsentrasi)}</small><small><b style="font-size:.95em">NPSN ${esc(s.npsn)}</b></small>
  <small>${esc(s.alamat)}</small><small>Telp. ${esc(s.telp)} • Email: ${esc(s.email)}</small></div></div>`;
}
function ttdHTML(s) {
  return `<div><span>${esc(s.kota)}, … 2026</span><span>Kepala Sekolah,</span><br><br><b>( ${esc(s.kepsek || "…………")} )</b><span>NIY. ${esc(s.niyKs || "……………")}</span></div>`;
}

/* ---------- Dialog edit berkas ---------- */
let editing = null;
function openEdit(id, folderForNew) {
  const d = $("#dlg"), f = $("#dlgForm");
  if (id) {
    const it = allItems().find(i => i.id === id); if (!it) return;
    editing = it;
    $("#dlgKode").textContent = `${it.f} · ${FOLD[it.f]?.nama || ""}${it.w ? " · Wajib Sispena" : ""}`;
    $("#dlgTitle").textContent = "Ubah berkas";
    f.n.value = it.n; f.s.value = it.s; f.t.value = it.t; f.pj.value = S.items[it.id]?.pj || ""; f.pj.placeholder = S.pjFolder[it.f] ? "PJ folder: " + S.pjFolder[it.f] : "mis. Waka Kurikulum";
    f.u.value = it.u; f.b.value = (it.b || []).join(", "); f.c.value = it.c;
    $("#dlgHapus").hidden = false;
    $("#dlgTpl").innerHTML = TPL[it.id] ? `<a class="btn btn-gold btn-sm" href="${TPL[it.id].f}" download>⬇ Unduh templat ${TPL[it.id].t === "xlsx" ? "Excel" : "Word"} berkop</a> <small class="muted">isi, simpan ke Drive, lalu tempel tautannya di bawah</small>` : "";
  } else {
    editing = { id: null, f: folderForNew };
    $("#dlgKode").textContent = `${folderForNew} · ${FOLD[folderForNew].nama}`;
    $("#dlgTitle").textContent = "Tambah berkas";
    f.reset(); f.s.value = 0; $("#dlgHapus").hidden = true; $("#dlgTpl").innerHTML = "";
  }
  d.showModal();
}
function saveEdit() {
  const f = $("#dlgForm");
  const u = f.u.value.trim();
  if (u && !safeUrl(u)) { toast("Tautan harus diawali https://"); return false; }
  const b = f.b.value.split(/[,\s]+/).map(Number).filter(n => n >= 1 && n <= 14);
  let id = editing.id;
  if (!id) { id = "X" + now().toString(36); S.custom.push({ id, f: editing.f, n: f.n.value.trim(), b }); }
  S.items[id] = { n: f.n.value.trim(), s: +f.s.value, t: f.t.value, pj: f.pj.value.trim(), u, b, c: f.c.value.trim(), upd: now() };
  save(); toast("Berkas tersimpan"); route(); return true;
}

/* ---------- Ekspor / impor ---------- */
function download(name, data, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
function mergeIn(inc) {
  if (!inc || typeof inc !== "object" || !inc.items) throw new Error("Format file tidak dikenali");
  const newer = (a, b) => (b?.upd || 0) > (a?.upd || 0);
  for (const id in inc.items) if (newer(S.items[id], inc.items[id])) S.items[id] = inc.items[id];
  for (const id in inc.dka || {}) if (newer(S.dka[id], inc.dka[id])) S.dka[id] = inc.dka[id];
  for (const i in inc.tahap || {}) if (newer(S.tahap[i], inc.tahap[i])) S.tahap[i] = inc.tahap[i];
  const ids = new Set(S.custom.map(c => c.id)); (inc.custom || []).forEach(c => { if (c && c.id && !ids.has(c.id)) S.custom.push(c); });
  Object.assign(S.deleted, inc.deleted || {});
  for (const k in inc.pjFolder || {}) if (!S.pjFolder[k]) S.pjFolder[k] = inc.pjFolder[k];
  const gn = new Set(S.guru.map(g => g.n.toLowerCase()));
  (inc.guru || []).forEach(g => { if (!g?.n) return; const ex = S.guru.find(x => x.n.toLowerCase() === g.n.toLowerCase()); if (!ex) S.guru.push(g); else if (newer(ex, g)) Object.assign(ex, g); });
  if (newer(S.sekolah, inc.sekolah)) S.sekolah = { ...S.sekolah, ...inc.sekolah };
}
function dkaText() { return BUTIR.map(b => `BUTIR ${b.no} — ${b.judul}\n${"-".repeat(40)}\n${(S.dka[b.no]?.v || "(belum ditulis)").trim()}\n`).join("\n"); }
function dkaDoc() {
  const body = KOMPONEN.map(k => `<h2 style="color:#14254a">Komponen ${k.k}. ${esc(k.nama)}</h2>` + BUTIR.filter(b => b.k === k.k).map(b => `<h3>Butir ${b.no}. ${esc(b.judul)}</h3><p>${esc((S.dka[b.no]?.v || "(belum ditulis)").trim()).replace(/\n/g, "<br>")}</p>`).join("")).join("");
  return `<html><head><meta charset="utf-8"><style>body{font-family:Calibri,Arial;font-size:12pt;line-height:1.5}h1{font-size:16pt;text-align:center}h2{font-size:14pt;margin-top:18pt}h3{font-size:12pt}</style></head><body><h1>DESKRIPSI KINERJA ASESI (DKA)<br>${esc(S.sekolah.nama.toUpperCase())}</h1><p style="text-align:center">${esc(S.sekolah.tahun)}</p>${body}</body></html>`;
}

/* ---------- Pengikatan event per halaman ---------- */
function bind(r) {
  $$("[data-edit]").forEach(el => el.addEventListener("click", e => { if (e.target.closest("select,a.drive,a.tpl")) return; e.preventDefault(); openEdit(el.dataset.edit); }));
  if (r === "berkas") {
    $$("[data-folder]").forEach(b => b.onclick = () => { state.folder = b.dataset.folder; history.replaceState(null, "", "#berkas" + (state.folder === "SEMUA" ? "" : "/" + state.folder)); route(); });
    $("#fStatus").onchange = e => { state.status = e.target.value; route(); };
    $$("[data-st]").forEach(s => s.onchange = () => { const id = s.dataset.st; S.items[id] = { ...(S.items[id] || {}), s: +s.value, upd: now() }; save(); toast("Status: " + STATUS[s.value]); route(); });
    $("#addItem").onclick = () => openEdit(null, state.folder === "SEMUA" ? "A" : state.folder);
    $("#csv").onclick = () => { const rows = allItems().map(i => [i.f, FOLD[i.f]?.nama, i.n, (i.b || []).map(x => "B" + x).join(" "), STATUS[i.s], i.pj, i.t, i.u, i.c].map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")); download("ceklis-berkas-akreditasi.csv", "\ufeffFolder;Nama Folder;Berkas;Butir;Status;PJ;Tenggat;Tautan;Catatan\n" + rows.join("\n"), "text/csv"); };
    const pj = $("#pjFolder"); if (pj) pj.onchange = () => { S.pjFolder[state.folder] = pj.value.trim(); save(); toast("PJ folder disimpan"); route(); };
  }
  if (r === "instrumen") {
    $$("[data-dka]").forEach(t => { t.oninput = () => { const n = t.dataset.dka; S.dka[n] = { v: t.value, upd: now() }; $(`[data-cnt="${n}"]`).textContent = t.value.trim().split(/\s+/).filter(Boolean).length; clearTimeout(t._h); t._h = setTimeout(save, 400); }; });
    $("#dkaTxt").onclick = () => download("DKA-" + S.sekolah.nama.replace(/\W+/g, "-") + ".txt", dkaText(), "text/plain");
    $("#dkaDoc").onclick = () => download("DKA-" + S.sekolah.nama.replace(/\W+/g, "-") + ".doc", dkaDoc(), "application/msword");
    const open = sessionStorage.getItem("openB"); if (open) { const d = $(`details[data-b="${open}"]`); if (d) d.open = true; }
    $$("details.butir").forEach(d => d.ontoggle = () => { if (d.open) sessionStorage.setItem("openB", d.dataset.b); });
  }
  if (r === "perangkat") {
    $("#fGuru").onsubmit = e => { e.preventDefault(); const f = e.target; S.guru.push({ n: f.n.value.trim(), m: f.m.value.trim(), p: {}, upd: now() }); save(); route(); };
    $$("[data-g]").forEach(c => c.onchange = () => { const g = S.guru[c.dataset.g]; g.p = { ...(g.p || {}), [c.dataset.p]: c.checked }; g.upd = now(); save(); });
    $$("[data-gu]").forEach(b => b.onclick = () => { const g = S.guru[b.dataset.gu]; const u = prompt("Tautan folder Google Drive perangkat ajar " + g.n + ":", g.u || ""); if (u === null) return; if (u && !safeUrl(u.trim())) return toast("Tautan harus diawali https://"); g.u = u.trim(); g.upd = now(); save(); route(); });
    $$("[data-gdel]").forEach(b => b.onclick = () => { const g = S.guru[b.dataset.gdel]; if (confirm("Hapus " + g.n + " dari daftar?")) { S.guru.splice(b.dataset.gdel, 1); save(); route(); } });
  }
  if (r === "tahapan") {
    $$("[data-tk]").forEach(b => b.onclick = () => { const i = b.dataset.tk; S.tahap[i] = { ...(S.tahap[i] || {}), done: !S.tahap[i]?.done, upd: now() }; save(); route(); });
    $$("[data-td]").forEach(d => d.onchange = () => { const i = d.dataset.td; S.tahap[i] = { ...(S.tahap[i] || {}), d: d.value, upd: now() }; save(); toast("Tanggal disimpan"); });
  }
  if (r === "pengaturan") {
    const form = $("#fSek");
    const readForm = () => { const o = { ...S.sekolah }; $$("input[name],textarea[name]", form).forEach(el => o[el.name] = el.value.trim()); return o; };
    const prev = () => { const o = readForm(); $("#kopPrev").innerHTML = kopHTML(o); $("#ttdPrev").innerHTML = ttdHTML(o); };
    form.addEventListener("input", prev); prev();
    form.onsubmit = e => { e.preventDefault(); S.sekolah = { ...readForm(), upd: now() }; save(); toast("Pengaturan disimpan — templat akan mengikuti"); route(); };
    $("#sekDefault").onclick = () => { if (confirm("Kembalikan semua isian identitas, kop & pejabat ke bawaan? Logo juga kembali ke bawaan.")) { S.sekolah = { ...SEKOLAH_DEFAULT, visitasi: S.sekolah.visitasi, upd: now() }; save(); toast("Isian bawaan dipulihkan"); route(); } };
    $("#logoFile").onchange = e => { const file = e.target.files[0]; if (!file) return; Personal.logoDariFile(file).then(url => { S.sekolah = { ...readForm(), logo: url, upd: now() }; save(); toast("Logo diganti"); route(); }).catch(() => toast("Gambar tidak bisa dibaca")); };
    const lr = $("#logoReset"); if (lr) lr.onclick = () => { S.sekolah = { ...readForm(), logo: "", upd: now() }; save(); toast("Logo bawaan dipakai"); route(); };
    $$("[data-pjf]").forEach(i => i.onchange = () => { S.pjFolder[i.dataset.pjf] = i.value.trim(); save(); toast("PJ folder " + i.dataset.pjf + " disimpan"); refreshSide(); });
    $("#exp").onclick = () => download(`akreditasi-data-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(S, null, 1), "application/json");
    $("#imp").onchange = e => { const file = e.target.files[0]; if (!file) return; const rd = new FileReader(); rd.onload = () => { try { mergeIn(JSON.parse(rd.result)); save(); toast("Data tim berhasil digabung"); route(); } catch (err) { toast("Gagal impor: " + err.message); } }; rd.readAsText(file); };
    $("#reset").onclick = () => { if (confirm("Kosongkan SEMUA isian (status, tautan, DKA, guru)? Ekspor dulu bila perlu. Tindakan ini tidak bisa dibatalkan.")) { const th = S.theme; S = blank(); S.theme = th; save(); toast("Isian dikosongkan"); route(); } };
  }
}

/* ---------- Global ---------- */
function side(open) { $("#side").classList.toggle("open", open); $("#menuBtn").setAttribute("aria-expanded", open); }
function applyTheme() { const t = S.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); document.documentElement.dataset.theme = t; }
function init() {
  load(); applyTheme();
  window.__akrSekolah = () => S.sekolah;
  $("#menuBtn").onclick = e => { e.stopPropagation(); side(!$("#side").classList.contains("open")); };
  document.addEventListener("click", e => { if ($("#side").classList.contains("open") && !e.target.closest("#side")) side(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") side(false); });
  $("#themeBtn").onclick = () => { S.theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; save(); applyTheme(); };
  $("#cari").oninput = e => { state.q = e.target.value; if (!location.hash.startsWith("#berkas")) { location.hash = "#berkas"; } else route(); setTimeout(() => { const c = $("#cari"); c.focus(); }, 0); };
  $("#dlgForm").addEventListener("submit", e => { if (e.submitter?.value === "simpan") { if (!saveEdit()) e.preventDefault(); } });
  $("#dlgHapus").onclick = () => { if (!editing?.id) return; if (confirm("Hapus berkas \"" + editing.n + "\" dari ceklis?")) { S.deleted[editing.id] = now(); save(); $("#dlg").close(); toast("Berkas dihapus dari ceklis"); route(); } };
  addEventListener("hashchange", route);
  route();
}
init();
})();
