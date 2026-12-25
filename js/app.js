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
  return { sekolah: { ...SEKOLAH_DEFAULT, upd: 0 }, items: {}, custom: [], deleted: {}, dka: {}, guru: [], tahap: {}, pjFolder: {}, isian: {}, sim: {}, gambar: {}, timDkv: {}, theme: "" };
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
  kesiapan: ["Pusat Kesiapan", "Apa yang sudah, apa yang kurang, apa yang harus dikerjakan", pKesiapan],
  buat: ["Pembuat Dokumen", "Isi formulir → dokumen Word/Excel berkop siap diedit", pBuat],
  berkas: ["Berkas A–M", "Ceklis dokumen sesuai folder BERKAS AKREDITASI 2027", pBerkas],
  instrumen: ["Instrumen & DKA", "4 komponen · 14 butir visitasi (IA 2024 revisi 2025)", pInstrumen],
  simulasi: ["Simulasi Visitasi", "Latihan wawancara asesor per butir", pSimulasi],
  gambar: ["Gambar Tim DKV", "Desain, infografis & foto dokumentasi yang disiapkan guru DKV", pGambar],
  perangkat: ["Perangkat Ajar Guru", "Kelengkapan perangkat setiap guru", pPerangkat],
  tahapan: ["Tahapan & Jadwal", "Langkah menuju visitasi", pTahapan],
  asesor: ["Mode Asesor", "Tampilan rapi untuk ditunjukkan saat visitasi", pAsesor],
  panduan: ["Cara Menggunakan", "Panduan langkah demi langkah untuk koordinator, PJ, dan guru", pPanduan],
  referensi: ["Referensi", "Sumber resmi & bacaan akreditasi", pReferensi],
  pengaturan: ["Pengaturan & Data", "Identitas sekolah, tim, ekspor/impor", pPengaturan]
};
let state = { folder: "SEMUA", status: "", q: "" };
function route() {
  const [r, arg] = (location.hash.slice(1) || "dasbor").split("/");
  const P = PAGES[r] || PAGES.dasbor;
  if (r === "berkas" && arg) state.folder = arg;
  if (r === "buat") state.buatId = arg || "";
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
        <a class="btn btn-ghost" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.3)" href="#panduan">? Cara menggunakan</a>
      </div>
    </div>
    <div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;justify-content:center">
      <div class="ring" style="--p:${st.pct}"><div><span>${st.pct}%</span><small>lengkap</small></div></div>
      <div class="cd">${dd == null ? `<b>—</b><small>Atur tanggal visitasi<br><a href="#pengaturan" style="color:var(--gold)">di Pengaturan</a></small>` : dd >= 0 ? `<b>${dd}</b><small>hari menuju visitasi<br>${fmtDate(S.sekolah.visitasi)}</small>` : `<b>✓</b><small>Visitasi sudah lewat<br>${fmtDate(S.sekolah.visitasi)}</small>`}</div>
    </div>
  </section>

  ${(() => { const K = kesiapan(), [lab, col] = label(K.skor); return `<div class="card sec prio"><div class="sec-h"><h2>Prioritas sekarang</h2><a href="#kesiapan" class="btn btn-sm btn-ghost">Skor kesiapan <b style="color:${col};margin:0 2px 0 4px">${K.skor}</b>/100 · ${lab} →</a></div>
    <ul class="isu-list">${K.isu.slice(0, 5).map(isuHTML).join("") || '<li class="muted">Tidak ada masalah tersisa.</li>'}</ul>
    ${K.isu.length > 5 ? `<div style="text-align:right;margin-top:8px"><a href="#kesiapan">Lihat ${K.isu.length - 5} hal lain yang kurang →</a></div>` : ""}</div>`; })()}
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
  let list = all.filter(i => (state.folder === "SEMUA" || i.f === state.folder) && (state.status === "" || String(i.s) === state.status) && (!state.nolink || (i.s >= 2 && !safeUrl(i.u))) && (!q || (i.n + " " + i.pj + " " + i.c).toLowerCase().includes(q)));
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
    <label style="display:flex;gap:6px;align-items:center;font-size:.88rem;margin:0"><input type="checkbox" id="fNolink" ${state.nolink ? "checked" : ""}> ada tapi belum bertautan</label>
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
  <td>${TPL[i.id] ? `<a class="tpl" href="#buat/${i.id}" title="Isi formulir lalu unduh">✎ Buat</a> ${tplLink(i.id)}` : '<span class="sub">—</span>'}</td>
  <td>${safeUrl(i.u) ? `<a class="drive" href="${esc(i.u)}" target="_blank" rel="noopener">Buka ↗</a>` : '<span class="sub">—</span>'}</td></tr>`).join("")}
  </tbody></table>` : `<div class="empty">Tidak ada berkas yang cocok.</div>`}
  </div>
  <p class="muted" style="font-size:.85rem;margin-top:12px">Klik baris untuk mengisi tautan Google Drive, penanggung jawab, tenggat, dan catatan. Status "Ada" awal = berkas sudah ditemukan di folder BERKAS AKREDITASI 2027.</p>`;
}

const qcekHTML = v => { const q = dkaCek(v); return `<span class="chip ${q.w >= 150 ? "ok" : ""}">${q.w >= 150 ? "✓" : "○"} ≥150 kata</span>` + DKA_CEK.map(c => `<span class="chip ${c[2].test(v || "") ? "ok" : ""}">${c[2].test(v || "") ? "✓" : "○"} ${c[1]}</span>`).join("") + `<span class="chip"><b>${Math.round(q.skor * 100)}%</b> kuat</span>`; };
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
          <div class="qcek" data-q="${b.no}">${qcekHTML(d)}</div>
          <details class="hint bantu" data-bantu="${b.no}"><summary>✎ Bantu susun narasi DKA</summary>
            <p class="muted" style="font-size:.84rem;margin:.2em 0 .6em">Isi poin singkat; web merangkainya menjadi paragraf lalu menambahkannya ke narasi.</p>
            ${[["praktik", "Praktik baik yang dilakukan", "mis. pembelajaran berbasis proyek dengan klien UMKM desa"], ["pelaku", "Siapa yang melakukan", "mis. guru produktif DKV bersama murid kelas XI"], ["frek", "Seberapa rutin", "mis. setiap semester, 2 proyek"], ["dampak", "Dampak nyata + data", "mis. 85% murid menyelesaikan portofolio; 12 UMKM memakai desain murid"], ["refleksi", "Refleksi & perbaikan", "mis. evaluasi tiap akhir proyek; tahun ini ditambah kurasi karya"], ["bukti", "Bukti yang bisa dilihat", ""]].map(([k, l, ph]) => `<label>${l}<input class="in" data-bk="${k}" placeholder="${esc(ph)}" value="${k === "bukti" ? esc(ev.filter(i => i.s >= 2).slice(0, 4).map(i => i.n).join(", ")) : ""}"></label>`).join("")}
            <button type="button" class="btn btn-primary btn-sm" data-susun="${b.no}">Tambahkan ke narasi</button>
          </details>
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

/* ---------- Halaman: Panduan ---------- */
function pPanduan() {
  const P = window.PANDUAN; let no = 0;
  const blok = ([t, sub, steps, href, tip]) => { no++; return `<section class="card pd sec"><div class="pd-h"><span class="pd-no">${no}</span><div><h2>${t}</h2><small class="muted">${sub}</small></div>${href ? `<a class="btn btn-sm btn-ghost no-print" href="${href}">Buka menu →</a>` : ""}</div>
    <ol class="pd-steps">${steps.map(x => `<li>${x}</li>`).join("")}</ol>${tip ? `<div class="note" style="font-size:.86rem"><b>Tips:</b> ${tip}</div>` : ""}</section>`; };
  return `<section class="hero"><div style="position:relative;z-index:1"><span class="eyebrow">Panduan pengguna</span><h1>Cara menggunakan aplikasi akreditasi</h1>
    <p>Alur singkat: <b>atur identitas</b> → <b>lihat yang kurang</b> → <b>buat dokumen</b> → <b>simpan ke Drive & tempel tautan</b> → <b>tulis DKA</b> → <b>latihan wawancara</b> → <b>tampilkan di Mode Asesor</b>.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px"><button class="btn btn-gold" id="pdDoc">Unduh panduan (Word)</button><button class="btn btn-ghost" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.3)" onclick="window.print()">Cetak panduan</button></div></div></section>
  <div class="pd-alur sec">${["Pengaturan", "Pusat Kesiapan", "Pembuat Dokumen", "Drive + Berkas", "DKA", "Simulasi", "Mode Asesor"].map((x, i) => `<span><b>${i + 1}</b>${x}</span>`).join("")}</div>
  <h2 class="sec">A. Persiapan awal (koordinator)</h2>${P.mulai.map(blok).join("")}
  <h2 class="sec">B. Pekerjaan sehari-hari (PJ & guru)</h2>${P.kerja.map(blok).join("")}
  <h2 class="sec">C. Bekerja bersama tim</h2><section class="card sec"><p>${P.tim[0]}</p><ol class="pd-steps">${P.tim[1].map(x => `<li>${x}</li>`).join("")}</ol></section>
  <h2 class="sec">D. Pertanyaan umum</h2><div class="card sec">${P.tanya.map(([q, a]) => `<details class="faq"><summary>${q}</summary><p>${a}</p></details>`).join("")}</div>`;
}
function panduanDoc() {
  const P = window.PANDUAN, s = S.sekolah; let no = 0;
  const blok = ([t, sub, steps, , tip]) => { no++; return `<h3>${no}. ${t}</h3><p><i>${sub}</i></p><ol>${steps.map(x => `<li>${x}</li>`).join("")}</ol>${tip ? `<p style="background:#f6eed8;padding:4pt 6pt"><b>Tips:</b> ${tip}</p>` : ""}`; };
  return `<html><head><meta charset="utf-8"><style>body{font-family:Calibri,Arial;font-size:11pt;line-height:1.45}h1{font-size:16pt;text-align:center;margin:0}h2{font-size:13pt;color:#14254a;border-bottom:1px solid #14254a;margin-top:16pt}h3{font-size:11.5pt;margin:10pt 0 2pt}.kop{text-align:center;border-bottom:3px double #14254a;padding-bottom:6pt;margin-bottom:10pt}.tag{font-weight:bold}</style></head><body>
  <div class="kop"><div style="font-size:10pt">${esc((s.yayasan || "").toUpperCase())}</div><div style="font-size:15pt;font-weight:bold">${esc((s.namaResmi || s.nama).toUpperCase())}</div><div style="font-size:9pt">NPSN ${esc(s.npsn)} · ${esc(s.alamat)}</div></div>
  <h1>PANDUAN PENGGUNAAN<br>APLIKASI ADMINISTRASI AKREDITASI</h1><p style="text-align:center">${esc(s.tahun)} · ${esc(location.origin + location.pathname)}</p>
  <p><b>Alur singkat:</b> Pengaturan → Pusat Kesiapan → Pembuat Dokumen → simpan ke Drive & tempel tautan di Berkas A–M → tulis DKA → Simulasi Visitasi → Mode Asesor.</p>
  <h2>A. Persiapan awal (koordinator)</h2>${P.mulai.map(blok).join("")}
  <h2>B. Pekerjaan sehari-hari (PJ & guru)</h2>${P.kerja.map(blok).join("")}
  <h2>C. Bekerja bersama tim</h2><p>${P.tim[0]}</p><ol>${P.tim[1].map(x => `<li>${x}</li>`).join("")}</ol>
  <h2>D. Pertanyaan umum</h2>${P.tanya.map(([q, a]) => `<p><b>${q}</b><br>${a}</p>`).join("")}</body></html>`;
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

/* ---------- Mesin analisis kesiapan ---------- */
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const kata = v => (v || "").trim().split(/\s+/).filter(Boolean).length;
const DKA_CEK = [
  ["angka", "data/angka", /\d/],
  ["murid", "dampak ke murid", /murid|siswa|peserta didik/i],
  ["rutin", "frekuensi/rutinitas", /setiap|rutin|minggu|bulan|semester|tahun|harian/i],
  ["dampak", "hasil/dampak", /meningkat|dampak|hasil|capaian|persen|%|berhasil|terbukti/i],
  ["bukti", "bukti dokumen", /bukti|dokumen|foto|laporan|daftar hadir|notulen|tautan|portofolio|jurnal/i],
  ["refleksi", "refleksi & perbaikan", /refleksi|evaluasi|perbaikan|tindak lanjut|ditingkatkan/i]
];
function dkaCek(v) {
  const w = kata(v), ok = DKA_CEK.filter(c => c[2].test(v || "")), kurang = DKA_CEK.filter(c => !c[2].test(v || ""));
  return { w, ok, kurang, skor: w ? Math.min(1, w / 150) * 0.5 + ok.length / DKA_CEK.length * 0.5 : 0 };
}
function simButir(b) {
  const v = b.tanya.map((_, i) => S.sim[b.no + "-" + i]?.v || 0);
  return { v, p: v.length ? v.reduce((a, x) => a + x, 0) / (2 * v.length) : 0, siap: v.filter(x => x === 2).length };
}
const LV = { 3: ["Kritis", "s0"], 2: ["Penting", "s1"], 1: ["Perlu", "s4"] };
function kesiapan() {
  const all = allItems(), ok = i => i.s >= 2;
  const wajib = all.filter(i => i.w), wOk = wajib.filter(ok).length;
  const butir = BUTIR.map(b => { const ev = all.filter(i => (i.b || []).includes(b.no)); return { b, ev, st: stats(ev), q: dkaCek(S.dka[b.no]?.v), sim: simButir(b) }; });
  const ada = all.filter(ok), adaLink = ada.filter(i => safeUrl(i.u));
  const gTot = S.guru.length * PERANGKAT.length, gOk = S.guru.reduce((a, x) => a + PERANGKAT.filter(p => x.p?.[p]).length, 0);
  const tDone = TAHAP.filter((_, i) => S.tahap[i]?.done).length;
  const parts = [
    ["Dokumen wajib Sispena", 25, wajib.length ? wOk / wajib.length : 1, "#berkas", `${wOk}/${wajib.length} dokumen`],
    ["Bukti per butir instrumen", 25, avg(butir.map(x => x.st.n ? (x.st.c[2] + x.st.c[3]) / x.st.n : 0)), "#instrumen", `rata-rata 14 butir`],
    ["Narasi DKA 14 butir", 20, avg(butir.map(x => x.q.skor)), "#instrumen", `${butir.filter(x => x.q.skor >= .8).length}/14 butir kuat`],
    ["Tautan Drive berkas yang ada", 10, ada.length ? adaLink.length / ada.length : 0, "#berkas", `${adaLink.length}/${ada.length} bertautan`],
    ["Kesiapan wawancara (simulasi)", 10, avg(butir.map(x => x.sim.p)), "#simulasi", `${butir.reduce((a, x) => a + x.sim.siap, 0)}/${butir.reduce((a, x) => a + x.b.tanya.length, 0)} pertanyaan siap`],
    ["Perangkat ajar guru", 5, gTot ? gOk / gTot : 0, "#perangkat", S.guru.length ? `${gOk}/${gTot} perangkat` : "belum ada data guru"],
    ["Tahapan akreditasi", 5, tDone / TAHAP.length, "#tahapan", `${tDone}/${TAHAP.length} tahap`]
  ];
  const skor = Math.round(parts.reduce((a, [, w, p]) => a + w * p, 0));
  const isu = [];
  const add = (lv, kat, t, d, act) => isu.push({ lv, kat, t, d, act });
  const actItem = i => (TPL[i.id] ? `<a class="btn btn-sm btn-gold" href="#buat/${i.id}">✎ Buat dokumen</a>` : "") + `<button class="btn btn-sm btn-ghost" data-edit="${i.id}">Ubah status/tautan</button>`;
  const dVis = daysTo(S.sekolah.visitasi);
  if (dVis == null) add(2, "Jadwal", "Tanggal visitasi belum diatur", "Tanpa tanggal, tenggat dan hitung mundur tidak bisa dihitung.", `<a class="btn btn-sm btn-ghost" href="#pengaturan">Atur di Pengaturan</a>`);
  wajib.filter(i => !ok(i)).forEach(i => add(3, "Dokumen wajib", `Wajib Sispena belum lengkap: ${i.n}`, `Folder ${i.f} · diunggah ke Sispena sebelum visitasi${i.pj ? " · PJ " + i.pj : ""}`, actItem(i)));
  all.filter(i => !ok(i) && i.t && daysTo(i.t) < 0).forEach(i => add(3, "Tenggat", `Lewat tenggat ${-daysTo(i.t)} hari: ${i.n}`, `Tenggat ${fmtDate(i.t)}${i.pj ? " · PJ " + i.pj : " · PJ belum diisi"}`, actItem(i)));
  butir.forEach(({ b, ev, st, q, sim }) => {
    const pct = st.pct, miss = ev.filter(i => !ok(i));
    if (st.n && pct < 70) add(pct < 40 ? 3 : 2, "Bukti butir", `Butir ${b.no} (${b.judul}) — bukti baru ${pct}%`, `Kurang ${miss.length} berkas: ${miss.slice(0, 4).map(i => i.n).join("; ")}${miss.length > 4 ? "; …" : ""}`, `<button class="btn btn-sm btn-ghost" data-gob="${b.no}">Lihat butir ${b.no}</button>${miss[0] && TPL[miss[0].id] ? `<a class="btn btn-sm btn-gold" href="#buat/${miss[0].id}">✎ Buat yang pertama</a>` : ""}`);
    if (!q.w) add(3, "DKA", `DKA butir ${b.no} belum ditulis`, `Narasi DKA diunggah ke Sispena. Pakai tombol "Bantu susun" agar cepat.`, `<button class="btn btn-sm btn-gold" data-gob="${b.no}">Tulis DKA ${b.no}</button>`);
    else if (q.skor < .8) add(2, "DKA", `DKA butir ${b.no} perlu diperkuat (${q.w} kata)`, `Belum memuat: ${q.kurang.map(c => c[1]).join(", ") || "—"}${q.w < 150 ? " · idealnya ≥150 kata" : ""}`, `<button class="btn btn-sm btn-ghost" data-gob="${b.no}">Perbaiki DKA ${b.no}</button>`);
    if (sim.p < .5) add(1, "Wawancara", `Latihan wawancara butir ${b.no} belum siap`, `${sim.siap}/${b.tanya.length} pertanyaan sudah siap dijawab.`, `<a class="btn btn-sm btn-ghost" href="#simulasi">Latihan</a>`);
  });
  const noLink = ada.filter(i => !safeUrl(i.u));
  if (noLink.length) add(1, "Tautan", `${noLink.length} berkas sudah ada tetapi belum punya tautan Drive`, "Asesor tidak bisa membuka bukti tanpa tautan. Isi tautan Google Drive (akses: siapa saja yang memiliki link).", `<button class="btn btn-sm btn-ghost" data-nolink="1">Tampilkan berkasnya</button>`);
  const noPj = all.filter(i => !ok(i) && !i.pj);
  if (noPj.length) add(2, "Tim", `${noPj.length} berkas yang kurang belum punya penanggung jawab`, "Tetapkan PJ per folder agar pekerjaan terbagi.", `<a class="btn btn-sm btn-ghost" href="#pengaturan">Atur PJ folder</a>`);
  const noT = all.filter(i => !ok(i) && !i.t);
  if (noT.length) add(1, "Jadwal", `${noT.length} berkas yang kurang belum punya tenggat`, "Gunakan Bagi tenggat otomatis di halaman ini.", `<button class="btn btn-sm btn-ghost" data-autot="1">Bagi tenggat otomatis</button>`);
  FOLDER.forEach(f => { const n = all.filter(i => i.f === f.f).length; if (n < f.target) add(1, "Folder", `Folder ${f.f} (${f.nama}) baru ${n} dari target ${f.target} isi`, "Tambahkan berkas yang memang dimiliki sekolah agar folder sesuai target.", `<a class="btn btn-sm btn-ghost" href="#berkas/${f.f}">Buka folder ${f.f}</a>`); });
  if (!S.guru.length) add(2, "Guru", "Data perangkat ajar guru belum diisi", "Asesor biasanya meminta contoh modul ajar, ATP, asesmen dari beberapa guru.", `<a class="btn btn-sm btn-ghost" href="#perangkat">Isi perangkat guru</a>`);
  else S.guru.forEach(g => { const k = PERANGKAT.filter(p => !g.p?.[p]); if (k.length) add(1, "Guru", `Perangkat ${g.n} belum lengkap`, "Kurang: " + k.join(", "), `<a class="btn btn-sm btn-ghost" href="#perangkat">Lengkapi</a>`); });
  TAHAP.forEach(([t], i) => { const o = S.tahap[i] || {}; if (!o.done && o.d && daysTo(o.d) < 0) add(2, "Jadwal", `Tahap "${t}" melewati tanggal rencana`, fmtDate(o.d), `<a class="btn btn-sm btn-ghost" href="#tahapan">Buka tahapan</a>`); });
  isu.sort((a, b) => b.lv - a.lv);
  const kurang = all.filter(i => !ok(i));
  return { all, parts, skor, isu, butir, kurang, dVis };
}
const label = s => s >= 85 ? ["Siap visitasi", "var(--ok)"] : s >= 70 ? ["Hampir siap", "#2f7d6b"] : s >= 50 ? ["Perlu kerja keras", "var(--gold)"] : ["Belum siap", "var(--no)"];
const isuHTML = x => `<li class="isu lv${x.lv}"><div><span class="tag ${LV[x.lv][1]}">${LV[x.lv][0]}</span> <span class="chip">${esc(x.kat)}</span><b>${esc(x.t)}</b><small>${esc(x.d)}</small></div><div class="isu-act">${x.act}</div></li>`;

/* ---------- Halaman: Pusat Kesiapan ---------- */
let isuFilter = "";
function pKesiapan() {
  const K = kesiapan(), [lab, col] = label(K.skor);
  const perMinggu = K.dVis > 0 ? Math.ceil(K.kurang.length / Math.max(1, K.dVis / 7)) : null;
  const list = K.isu.filter(x => !isuFilter || String(x.lv) === isuFilter);
  const byPj = {}; K.kurang.forEach(i => (byPj[i.pj || "Belum ada PJ"] ||= []).push(i));
  const cnt = l => K.isu.filter(x => x.lv === l).length;
  return `
  <section class="hero"><div style="position:relative;z-index:1">
    <span class="eyebrow">Analisis otomatis · diperbarui setiap ada perubahan</span>
    <h1>Skor kesiapan ${K.skor}<small style="font-size:.5em;opacity:.7">/100</small></h1>
    <p><b style="color:${col === "var(--no)" ? "#ffb4a8" : "var(--gold)"}">${lab}.</b> Ada <b>${K.kurang.length} berkas</b> yang belum lengkap, <b>${cnt(3)} masalah kritis</b> dan ${cnt(2)} masalah penting.${perMinggu ? ` Dengan ${K.dVis} hari tersisa, tim perlu menyelesaikan ±<b>${perMinggu} berkas per minggu</b>.` : ""}</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
      <a class="btn btn-gold" href="#buat">✎ Buat dokumen yang kurang</a>
      <button class="btn btn-ghost" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.3)" id="lapDoc">Unduh laporan (Word)</button>
      <button class="btn btn-ghost" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.3)" id="lapCsv">Daftar kekurangan (Excel)</button>
    </div></div>
    <div class="ring" style="--p:${K.skor}"><div><span>${K.skor}</span><small>skor</small></div></div>
  </section>
  <p class="muted" style="font-size:.82rem;margin:12px 0 16px">Skor ini perkiraan internal untuk memantau persiapan, bukan prediksi nilai resmi. Penilaian asesor tetap berdasarkan kinerja nyata yang terlihat saat visitasi.</p>

  <div class="grid g2 sec" style="align-items:start">
    <div class="card"><div class="sec-h"><h2>Rincian skor</h2><span class="muted" style="font-size:.82rem">bobot</span></div>
      ${K.parts.map(([n, w, p, h, d]) => `<a class="part" href="${h}"><div><b>${n}</b><small>${d}</small></div><span class="pbar"><i style="width:${Math.round(p * 100)}%;background:${p >= .85 ? "var(--ok)" : p >= .5 ? "var(--gold)" : "var(--no)"}"></i></span><span class="pv">${Math.round(w * p)}<small>/${w}</small></span></a>`).join("")}
    </div>
    <div class="card"><div class="sec-h"><h2>Tugas per penanggung jawab</h2><button class="btn btn-sm btn-ghost" data-autot="1">Bagi tenggat otomatis</button></div>
      ${Object.keys(byPj).length ? Object.entries(byPj).sort((a, b) => b[1].length - a[1].length).map(([pj, l]) => `<details class="pj"><summary><b>${esc(pj)}</b><span class="tag s1">${l.length} berkas</span></summary>
        <ul class="mini-list">${l.slice(0, 12).map(i => `<li><span>${i.f} · ${esc(i.n)}${i.t ? ` <small class="muted">· ${fmtDate(i.t)}</small>` : ""}</span>${TPL[i.id] ? `<a class="tpl" href="#buat/${i.id}">✎ Buat</a>` : ""}</li>`).join("")}${l.length > 12 ? `<li class="muted">… dan ${l.length - 12} lainnya</li>` : ""}</ul>
        <div class="toolbar" style="margin:10px 0 0"><a class="btn btn-sm btn-ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(waTeks(pj, l))}">Kirim daftar via WhatsApp</a></div></details>`).join("") : `<p class="muted">Semua berkas sudah lengkap. Luar biasa!</p>`}
    </div>
  </div>

  <section class="sec"><div class="sec-h"><h2>Yang kurang & harus dikerjakan (${K.isu.length})</h2>
    <div class="tabs" style="margin:0">${[["", "Semua"], ["3", `Kritis (${cnt(3)})`], ["2", `Penting (${cnt(2)})`], ["1", `Perlu (${cnt(1)})`]].map(([v, t]) => `<button data-lv="${v}" class="${isuFilter === v ? "on" : ""}">${t}</button>`).join("")}</div></div>
    ${list.length ? `<ul class="isu-list">${list.slice(0, isuAll ? 999 : 25).map(isuHTML).join("")}</ul>${list.length > 25 && !isuAll ? `<div style="text-align:center;margin-top:12px"><button class="btn btn-ghost" id="isuAll">Tampilkan semua (${list.length})</button></div>` : ""}` : `<div class="card empty">Tidak ada masalah pada tingkat ini.</div>`}
  </section>`;
}
let isuAll = false;
function waTeks(pj, l) {
  return `*Tugas Akreditasi ${S.sekolah.nama}*\nPenanggung jawab: ${pj}\n\nBerkas yang perlu disiapkan (${l.length}):\n` + l.map((i, k) => `${k + 1}. ${i.n}${i.t ? " — tenggat " + fmtDate(i.t) : ""}`).join("\n") + `\n\nTemplat & pembuat dokumen: ${location.origin + location.pathname}#buat\nSetelah selesai, unggah ke Drive dan kirim tautannya ke koordinator. Terima kasih.`;
}
function autoTenggat() {
  const K = kesiapan(); const l = K.kurang.filter(i => !i.t);
  if (!l.length) return toast("Semua berkas yang kurang sudah punya tenggat");
  const start = new Date(); start.setDate(start.getDate() + 7);
  let end = S.sekolah.visitasi ? new Date(S.sekolah.visitasi + "T00:00:00") : null;
  if (end) end.setDate(end.getDate() - 14); if (!end || end <= start) { end = new Date(start); end.setDate(end.getDate() + 49); }
  if (!confirm(`Bagi tenggat untuk ${l.length} berkas yang belum punya tenggat, antara ${start.toLocaleDateString("id-ID")} dan ${end.toLocaleDateString("id-ID")}? Dokumen wajib Sispena dan bukti butir didahulukan. Tenggat yang sudah diisi tidak diubah.`)) return;
  l.sort((a, b) => (b.w - a.w) || ((b.b || []).length - (a.b || []).length) || a.id.localeCompare(b.id));
  const span = end - start;
  l.forEach((i, k) => { const d = new Date(start.getTime() + span * (l.length > 1 ? k / (l.length - 1) : 0)); const iso = new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); S.items[i.id] = { ...(S.items[i.id] || {}), t: iso, upd: now() }; });
  save(); toast(`Tenggat dibagikan ke ${l.length} berkas`); route();
}
function laporanDoc() {
  const K = kesiapan(), s = S.sekolah, [lab] = label(K.skor);
  const tr = (cells, h) => `<tr>${cells.map(c => `<${h ? "th" : "td"} style="border:1px solid #999;padding:4px 6px;${h ? "background:#14254a;color:#fff" : ""}">${esc(c)}</${h ? "th" : "td"}>`).join("")}</tr>`;
  const tbl = (head, rows) => `<table style="border-collapse:collapse;width:100%;font-size:10pt">${tr(head, 1)}${rows.map(r => tr(r)).join("")}</table>`;
  return `<html><head><meta charset="utf-8"><style>body{font-family:Calibri,Arial;font-size:11pt}h1{font-size:15pt;text-align:center;margin:0}h2{font-size:12.5pt;color:#14254a;margin-top:16pt}.kop{text-align:center;border-bottom:3px double #14254a;padding-bottom:6pt;margin-bottom:10pt}</style></head><body>
  <div class="kop"><div style="font-size:10pt">${esc((s.yayasan || "").toUpperCase())}</div><div style="font-size:15pt;font-weight:bold">${esc((s.namaResmi || s.nama).toUpperCase())}</div><div style="font-size:9pt">NPSN ${esc(s.npsn)} · ${esc(s.alamat)}</div></div>
  <h1>LAPORAN KESIAPAN AKREDITASI</h1><p style="text-align:center">${esc(s.tahun)} · per ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
  <p><b>Skor kesiapan internal: ${K.skor}/100 (${lab}).</b> Berkas belum lengkap: ${K.kurang.length}. ${K.dVis != null ? `Visitasi: ${fmtDate(s.visitasi)} (${K.dVis} hari lagi).` : ""}</p>
  <h2>1. Rincian skor</h2>${tbl(["Aspek", "Capaian", "Nilai"], K.parts.map(([n, w, p, , d]) => [n, d, `${Math.round(w * p)} / ${w}`]))}
  <h2>2. Kesiapan per butir instrumen</h2>${tbl(["Butir", "Bukti lengkap", "DKA", "Wawancara siap"], K.butir.map(x => [`${x.b.no}. ${x.b.judul}`, `${x.st.c[2] + x.st.c[3]}/${x.st.n} (${x.st.pct}%)`, x.q.w ? `${x.q.w} kata · ${Math.round(x.q.skor * 100)}%` : "belum", `${x.sim.siap}/${x.b.tanya.length}`]))}
  <h2>3. Masalah prioritas</h2>${tbl(["No", "Tingkat", "Masalah", "Keterangan"], K.isu.filter(x => x.lv >= 2).map((x, k) => [k + 1, LV[x.lv][0], x.t, x.d]))}
  <h2>4. Daftar berkas yang belum lengkap</h2>${tbl(["No", "Folder", "Berkas", "Butir", "Status", "PJ", "Tenggat"], K.kurang.map((i, k) => [k + 1, i.f, i.n + (i.w ? " (wajib)" : ""), (i.b || []).join(", "), STATUS[i.s], i.pj || "-", i.t ? fmtDate(i.t) : "-"]))}
  <p style="margin-top:24pt">${esc(s.kota)}, ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}<br>Kepala Sekolah,<br><br><br><br><b>${esc(s.kepsek)}</b>${s.niyKs ? "<br>NIY. " + esc(s.niyKs) : ""}</p></body></html>`;
}

/* ---------- Halaman: Pembuat Dokumen ---------- */
let buatQ = "", buatSemua = false;
function pBuat() {
  const all = allItems().filter(i => TPL[i.id]);
  const id = state.buatId, it = id && all.find(i => i.id === id);
  const q = buatQ.toLowerCase();
  const list = all.filter(i => (buatSemua || i.s < 2) && (!q || i.n.toLowerCase().includes(q)));
  const g = {}; list.forEach(i => (g[i.f] ||= []).push(i));
  return `<div class="note" style="margin-bottom:16px">Pilih dokumen, isi formulir singkat, lalu klik <b>Buat & unduh</b>. Kop, logo, nama sekolah, pejabat, nomor surat, dan tanggal langsung terpasang. Bagian yang tidak diisi tetap berwarna kuning untuk dilengkapi di Word/Excel.</div>
  <div class="build">
    <div class="card build-list">
      <div class="toolbar" style="margin-bottom:10px"><input class="in" id="buatQ" type="search" placeholder="Cari dokumen…" value="${esc(buatQ)}" style="flex:1;min-width:0">
      <label style="display:flex;gap:6px;align-items:center;font-size:.85rem;margin:0"><input type="checkbox" id="buatSemua" ${buatSemua ? "checked" : ""}> semua</label></div>
      <div class="muted" style="font-size:.8rem;margin-bottom:6px">${list.length} dokumen ${buatSemua ? "" : "yang belum lengkap"}</div>
      ${Object.entries(g).map(([f, l]) => `<div class="bl-f"><span class="fcode">${f}</span> ${esc(FOLD[f].nama)}</div>${l.map(i => `<a class="bl-i ${i.id === id ? "on" : ""}" href="#buat/${i.id}"><span>${esc(i.n)}${i.w ? ' <span class="chip w">Wajib</span>' : ""}</span><small>${TPL[i.id].t === "xlsx" ? "Excel" : "Word"}${S.isian[i.id] ? " · ada isian" : ""}</small></a>`).join("")}`).join("") || `<div class="empty">Tidak ada dokumen.</div>`}
    </div>
    <div class="card build-form" id="buatPanel">${it ? buatPanel(it) : `<div class="empty"><b style="font-size:1.1rem">Pilih dokumen di sebelah kiri</b><br>Mulailah dari yang berlabel <span class="chip w">Wajib</span> dan butir dengan bukti paling sedikit (lihat Pusat Kesiapan).</div>`}</div>
  </div>`;
}
function buatPanel(it) {
  const bs = (it.b || []).map(n => BUTIR.find(b => b.no === n)).filter(Boolean);
  return `<span class="eyebrow">${it.f} · ${esc(FOLD[it.f]?.nama || "")} · ${TPL[it.id].t === "xlsx" ? "Excel" : "Word"}</span>
  <h2 style="font-size:1.35rem;margin:.15em 0 .4em">${esc(it.n)}</h2>
  <div style="margin-bottom:10px">${tag(it.s)} ${chips(it.b)} ${it.w ? '<span class="chip w">Wajib Sispena</span>' : ""}</div>
  ${bs.length ? `<details class="hint"><summary>Apa yang dicari asesor dari dokumen ini?</summary>${bs.map(b => `<b>Butir ${b.no} · ${esc(b.judul)}</b><ul>${b.ind.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`).join("")}<p class="muted" style="font-size:.84rem;margin:0">Tuliskan isi yang menggambarkan praktik nyata sekolah; asesor mencocokkan dokumen dengan wawancara & observasi.</p></details>` : ""}
  <form id="fBuat" data-id="${it.id}"><div id="buatFields"><div class="empty">Membaca isian templat…</div></div></form>`;
}
const scanCache = {};
async function isiFormBuat(it) {
  const box = $("#buatFields"); if (!box) return;
  let sc;
  try { sc = scanCache[it.id] ||= await Personal.pindaiIsian(TPL[it.id].f); }
  catch (e) { box.innerHTML = `<div class="note">Tidak bisa membaca templat (${esc(e.message)}). Periksa internet, atau <a href="${TPL[it.id].f}" download>unduh templat biasa</a>.</div>`; return; }
  if (state.buatId !== it.id || !$("#buatFields")) return;
  const sv = S.isian[it.id] || {}, m = sv.map || {};
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const pre = k => m[k] ?? (k === "[NUPTK/NIY]" ? S.sekolah.niyKs || "" : "");
  const area = k => k.length > 28 || /Tambahkan|Tulis|refleksi|Contoh|kondisi|apersepsi|Bagaimana/i.test(k);
  box.innerHTML = `
  ${sc.nomor || sc.tanggal ? `<div class="grid2">
    ${sc.nomor ? `<label>Nomor urut surat<input class="in" name="_nomor" value="${esc(sv.nomor || "")}" placeholder="mis. 012" inputmode="numeric"></label>` : ""}
    <label>Tanggal dokumen<input class="in" type="date" name="_tanggal" value="${esc(sv.tanggal || today)}"></label>
    ${sc.nomor ? `<div class="full muted" style="font-size:.82rem;margin-top:-6px">Hasil nomor: <b id="nomorPrev"></b> — bulan romawi & tahun otomatis dari tanggal.</div>` : ""}
  </div>` : ""}
  ${sc.isian.length ? `<h3 style="font-size:1rem;margin:14px 0 6px">Isian dokumen (${sc.isian.length})</h3>
  ${sc.isian.map((x, k) => x.n > 1 ? `<label>${esc(x.k.slice(1, -1))} <small class="muted">(muncul ${x.n}× — tulis 1 baris untuk semua, atau ${x.n} baris untuk isi berbeda sesuai urutan di dokumen)</small><textarea class="in" rows="${Math.min(x.n, 6)}" data-ph="${k}">${esc(pre(x.k))}</textarea></label>` : `<label>${esc(x.k.slice(1, -1))}${area(x.k) ? `<textarea class="in" rows="3" data-ph="${k}">${esc(pre(x.k))}</textarea>` : `<input class="in" data-ph="${k}" value="${esc(pre(x.k))}">`}</label>`).join("")}` : `<p class="muted" style="font-size:.9rem">Templat ini tidak punya isian bernama; kop & identitas tetap otomatis.</p>`}
  ${sc.kosong ? `<label style="display:flex;gap:8px;align-items:flex-start;font-weight:500"><input type="checkbox" name="_bersih" ${sv.bersih ? "checked" : ""} style="margin-top:4px"> <span>Hapus ${sc.kosong} kolom kosong bertanda [ ] (mis. sel tabel) agar dokumen bersih. <small class="muted">Biarkan tidak dicentang bila ingin mengisinya di Word/Excel.</small></span></label>` : ""}
  <label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" name="_tandai" checked> Ubah status berkas jadi "Disiapkan" setelah diunduh</label>
  <div class="toolbar" style="margin-top:12px"><button class="btn btn-primary" value="buat">⬇ Buat & unduh ${TPL[it.id].t === "xlsx" ? "Excel" : "Word"}</button><button class="btn btn-ghost" value="simpan">Simpan isian</button><button type="button" class="btn btn-ghost" data-edit="${it.id}">Isi tautan Drive</button></div>`;
  const form = $("#fBuat");
  const nomorPrev = () => { const n = $("#nomorPrev"); if (!n) return; const d = form._tanggal.value ? new Date(form._tanggal.value + "T00:00:00") : new Date(); n.textContent = `${form._nomor.value || "…"}/${S.sekolah.kodeSurat}/${["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][d.getMonth()]}/${d.getFullYear()}`; };
  form.oninput = nomorPrev; nomorPrev();
  $$("[data-edit]", box).forEach(b => b.onclick = () => openEdit(b.dataset.edit));
  const read = () => { const map = {}, multi = {}; $$("[data-ph]", form).forEach(el => { const v = el.value.trim(), x = sc.isian[el.dataset.ph]; if (v) map[x.k] = v; if (x.n > 1) multi[x.k] = 1; }); return { map, multi, nomor: form._nomor?.value.trim() || "", tanggal: form._tanggal?.value || "", bersih: !!form._bersih?.checked, upd: now() }; };
  form.onsubmit = async e => {
    e.preventDefault(); const isi = read(); S.isian[it.id] = isi;
    if (e.submitter?.value === "buat") {
      const btn = e.submitter; btn.disabled = true;
      try { await Personal.buatDokumen(TPL[it.id].f, isi); if (form._tandai.checked && it.s === 0) { S.items[it.id] = { ...(S.items[it.id] || {}), s: 1, upd: now() }; } }
      catch (err) { toast("Gagal membuat: " + err.message); }
      btn.disabled = false;
    } else toast("Isian disimpan");
    save(); refreshSide();
  };
}

/* ---------- Halaman: Simulasi Visitasi ---------- */
let latih = null;
function pSimulasi() {
  const K = kesiapan();
  const pool = []; BUTIR.forEach(b => b.tanya.forEach((t, i) => { if ((S.sim[b.no + "-" + i]?.v || 0) < 2) pool.push([b.no, i]); }));
  if (!latih || (S.sim[latih[0] + "-" + latih[1]]?.v || 0) === 2) latih = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  const lb = latih && BUTIR.find(b => b.no === latih[0]);
  const ev = lb ? allItems().filter(i => (i.b || []).includes(lb.no) && i.s >= 2) : [];
  const V = ["Belum", "Ragu", "Siap"];
  const tot = BUTIR.reduce((a, b) => a + b.tanya.length, 0), siap = K.butir.reduce((a, x) => a + x.sim.siap, 0);
  return `<div class="grid g2 sec" style="align-items:start;margin-top:0">
  <div class="card latih">${lb ? `<span class="eyebrow">Latihan acak · Butir ${lb.no} · ${esc(lb.judul)}</span>
    <p class="q">"${esc(lb.tanya[latih[1]])}"</p>
    <p class="muted" style="font-size:.88rem">Jawab dengan suara keras seolah di depan asesor: sebut praktik nyata, contoh, data, dan dokumen buktinya.</p>
    <details class="hint"><summary>Lihat panduan jawaban</summary><b>Yang ingin dilihat asesor</b><ul>${lb.ind.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
    <b>Bukti yang bisa ditunjukkan</b><div>${ev.length ? ev.map(i => `<span class="chip">${esc(i.n)}</span>`).join("") : '<span class="muted">Belum ada bukti lengkap untuk butir ini.</span>'}</div>
    ${(S.dka[lb.no]?.v || "").trim() ? `<b>Ringkas dari DKA Anda</b><p style="font-size:.9rem">${esc((S.dka[lb.no].v).trim().slice(0, 400))}${S.dka[lb.no].v.length > 400 ? "…" : ""}</p>` : ""}</details>
    <div class="toolbar" style="margin-top:12px"><button class="btn btn-primary" data-lt="2">Siap menjawab</button><button class="btn btn-ghost" data-lt="1">Masih ragu</button><button class="btn btn-ghost" data-lt="0">Belum bisa</button><button class="btn btn-ghost" id="ltNext">Pertanyaan lain ↻</button></div>`
    : `<h2>Semua pertanyaan sudah siap 🎉</h2><p class="muted">Ulangi latihan bersama guru, murid, dan orang tua yang akan diwawancarai.</p>`}
  </div>
  <div class="card"><div class="sec-h"><h2>${siap}/${tot} pertanyaan siap</h2></div>${bar({ n: tot, c: [0, 0, siap, 0] })}
    <p class="muted" style="font-size:.88rem;margin:10px 0 0">Asesor mewawancarai kepala sekolah, guru, tenaga kependidikan, murid, orang tua, dan mitra dunia kerja. Latih setiap kelompok dengan pertanyaan yang sesuai, lalu tandai kesiapannya di sini.</p>
    <ul class="mini-list" style="margin-top:10px">${K.butir.map(x => `<li><span>B${x.b.no} · ${esc(x.b.judul)}</span><span class="tag ${x.sim.p >= .85 ? "s2" : x.sim.p >= .5 ? "s1" : "s0"}">${x.sim.siap}/${x.b.tanya.length}</span></li>`).join("")}</ul></div></div>
  ${KOMPONEN.filter(k => k.k !== "D").map(k => `<section class="sec"><span class="eyebrow" style="color:${k.warna}">Komponen ${k.k}</span><h2 style="font-size:1.25rem">${esc(k.nama)}</h2>
    ${BUTIR.filter(b => b.k === k.k).map(b => `<div class="card simb"><div style="display:flex;gap:12px;align-items:center;margin-bottom:6px"><span class="bno" style="--c:${k.warna}">${b.no}</span><b>${esc(b.judul)}</b></div>
      ${b.tanya.map((t, i) => { const v = S.sim[b.no + "-" + i]?.v || 0; return `<div class="simq"><span>${esc(t)}</span><span class="seg" role="group" aria-label="Kesiapan">${V.map((l, j) => `<button class="${v === j ? "on v" + j : ""}" data-sim="${b.no}-${i}" data-v="${j}">${l}</button>`).join("")}</span></div>`; }).join("")}</div>`).join("")}</section>`).join("")}`;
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
    $("#dlgTpl").innerHTML = TPL[it.id] ? `<a class="btn btn-gold btn-sm" href="#buat/${it.id}" data-close>✎ Isi & buat dokumen</a> <a class="btn btn-ghost btn-sm" href="${TPL[it.id].f}" download>⬇ Templat ${TPL[it.id].t === "xlsx" ? "Excel" : "Word"}</a> <small class="muted">lalu simpan ke Drive & tempel tautannya di bawah</small>` : "";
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
  for (const id in inc.isian || {}) if (newer(S.isian[id], inc.isian[id])) S.isian[id] = inc.isian[id];
  for (const id in inc.sim || {}) if (newer(S.sim[id], inc.sim[id])) S.sim[id] = inc.sim[id];
  for (const id in inc.gambar || {}) if (newer(S.gambar[id], inc.gambar[id])) S.gambar[id] = inc.gambar[id];
  for (const id in inc.timDkv || {}) if (newer(S.timDkv[id], inc.timDkv[id])) S.timDkv[id] = inc.timDkv[id];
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

/* ---------- Gambar Tim DKV ---------- */
let gSt = { p: "", s: "" };
const GLIST = window.GAMBAR || [], GPERAN = window.GAMBAR_PERAN || {};
const gNama = p => (S.timDkv[p]?.n || "").trim() || GPERAN[p] || p;
const gStat = k => S.gambar[k]?.st || 0;
function gWa(p) {
  const l = GLIST.filter(g => g.p === p && gStat(g.k) < 2);
  return `*Tugas Gambar Akreditasi ${S.sekolah.nama}*\nPenanggung jawab: ${gNama(p)} (${GPERAN[p]})\n\nGambar yang perlu disiapkan (${l.length}):\n` +
    l.map((g, i) => `${i + 1}. [${g.id}] ${g.g} — ${g.u} — tenggat ${g.t}`).join("\n") +
    `\n\nKetentuan: pakai foto asli kegiatan sekolah, logo resmi, resolusi min. 1600 px. Simpan di Drive akreditasi sesuai kode berkas, lalu tandai selesai di ${location.origin + location.pathname}#gambar`;
}
function pGambar() {
  const V = ["Belum", "Proses", "Selesai"];
  const c = [0, 0, 0]; GLIST.forEach(g => c[gStat(g.k)]++);
  const N = GLIST.length || 1, pct = Math.round(c[2] / N * 100);
  const list = GLIST.filter(g => (!gSt.p || g.p === gSt.p) && (gSt.s === "" || gStat(g.k) === +gSt.s));
  const docs = [...new Set(list.map(g => g.id))];
  const AI = allItems(), nm = id => AI.find(i => i.id === id)?.n || id;
  return `<div class="grid g2 sec" style="margin-top:0;align-items:start">
  <div class="card"><div class="sec-h"><h2>${c[2]}/${GLIST.length} gambar selesai · ${pct}%</h2></div>
    <div class="bar" role="img" aria-label="${pct}% selesai"><i class="b2" style="width:${c[2] / N * 100}%"></i><i class="b1" style="width:${c[1] / N * 100}%"></i></div>
    <p class="muted" style="font-size:.88rem;margin:10px 0 0">Semua gambar, desain, dan foto dokumentasi akreditasi dikerjakan guru Konsentrasi Keahlian DKV. Setiap gambar punya kotak <b>TEMPAT GAMBAR</b> di dokumennya. Setelah jadi: simpan ke Drive, tempel tautannya di sini, lalu tandai <b>Selesai</b>.</p>
    <div class="toolbar" style="margin-top:10px"><button class="btn btn-sm btn-ghost" id="gCsv">⬇ Unduh daftar (CSV)</button></div></div>
  <div class="card"><div class="sec-h"><h2>Tim DKV</h2></div>
    <form id="fTim" class="tim">${Object.keys(GPERAN).map(p => { const n = GLIST.filter(g => g.p === p), d = n.filter(g => gStat(g.k) === 2).length; return `<div class="tim-r">
      <label><span>${esc(GPERAN[p])}</span><input name="${p}" value="${esc(S.timDkv[p]?.n || "")}" placeholder="Nama guru DKV" autocomplete="off"></label>
      <span class="tag ${d === n.length ? "s2" : d ? "s1" : "s0"}">${d}/${n.length}</span>
      <a class="btn btn-sm btn-ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(gWa(p))}" title="Kirim daftar tugas via WhatsApp">WA</a></div>`; }).join("")}
      <button class="btn btn-sm btn-primary" type="submit">Simpan nama tim</button></form></div></div>
  <div class="toolbar sec"><label class="sr-only" for="gP">Peran</label><select id="gP"><option value="">Semua peran</option>${Object.keys(GPERAN).map(p => `<option value="${p}" ${gSt.p === p ? "selected" : ""}>${esc(gNama(p))}</option>`).join("")}</select>
    <label class="sr-only" for="gS">Status</label><select id="gS"><option value="">Semua status</option>${V.map((v, i) => `<option value="${i}" ${gSt.s === String(i) ? "selected" : ""}>${v}</option>`).join("")}</select>
    <span class="muted">${list.length} gambar</span></div>
  ${docs.length ? docs.map(id => `<div class="card gdoc"><div class="gdoc-h"><b>${esc(id)} · ${esc(nm(id))}</b><span>${tplLink(id)} <a class="tpl" href="#buat/${id}">✎ Buat</a></span></div>
    ${list.filter(g => g.id === id).map(g => { const v = gStat(g.k), u = S.gambar[g.k]?.url; return `<div class="grow">
      <div><div>${esc(g.g)}</div><div class="muted" style="font-size:.82rem">${esc(g.j)} · ${esc(g.u)} · ${esc(gNama(g.p))} · tenggat ${esc(g.t)}</div></div>
      <div class="gact">${u ? `<a class="drive" href="${esc(u)}" target="_blank" rel="noopener">Buka</a>` : ""}<button class="btn btn-sm btn-ghost" data-gurl="${g.k}">${u ? "Ubah tautan" : "+ Tautan"}</button>
      <span class="seg" role="group" aria-label="Status gambar">${V.map((l, j) => `<button class="${v === j ? "on v" + j : ""}" data-gst="${g.k}" data-v="${j}">${l}</button>`).join("")}</span></div></div>`; }).join("")}</div>`).join("")
    : `<div class="card"><p class="muted">Tidak ada gambar untuk filter ini.</p></div>`}`;
}

/* ---------- Pengikatan event per halaman ---------- */
function bind(r) {
  $$("[data-edit]").forEach(el => el.addEventListener("click", e => { if (e.target.closest("select,a.drive,a.tpl")) return; e.preventDefault(); openEdit(el.dataset.edit); }));
  if (r === "berkas") {
    $$("[data-folder]").forEach(b => b.onclick = () => { state.folder = b.dataset.folder; history.replaceState(null, "", "#berkas" + (state.folder === "SEMUA" ? "" : "/" + state.folder)); route(); });
    $("#fStatus").onchange = e => { state.status = e.target.value; route(); };
    $("#fNolink").onchange = e => { state.nolink = e.target.checked; route(); };
    $$("[data-st]").forEach(s => s.onchange = () => { const id = s.dataset.st; S.items[id] = { ...(S.items[id] || {}), s: +s.value, upd: now() }; save(); toast("Status: " + STATUS[s.value]); route(); });
    $("#addItem").onclick = () => openEdit(null, state.folder === "SEMUA" ? "A" : state.folder);
    $("#csv").onclick = () => { const rows = allItems().map(i => [i.f, FOLD[i.f]?.nama, i.n, (i.b || []).map(x => "B" + x).join(" "), STATUS[i.s], i.pj, i.t, i.u, i.c].map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")); download("ceklis-berkas-akreditasi.csv", "\ufeffFolder;Nama Folder;Berkas;Butir;Status;PJ;Tenggat;Tautan;Catatan\n" + rows.join("\n"), "text/csv"); };
    const pj = $("#pjFolder"); if (pj) pj.onchange = () => { S.pjFolder[state.folder] = pj.value.trim(); save(); toast("PJ folder disimpan"); route(); };
  }
  if (r === "instrumen") {
    $$("[data-dka]").forEach(t => { t.oninput = () => { const n = t.dataset.dka; S.dka[n] = { v: t.value, upd: now() }; $(`[data-cnt="${n}"]`).textContent = t.value.trim().split(/\s+/).filter(Boolean).length; $(`[data-q="${n}"]`).innerHTML = qcekHTML(t.value); clearTimeout(t._h); t._h = setTimeout(save, 400); }; });
    $$("[data-susun]").forEach(btn => btn.onclick = () => {
      const n = btn.dataset.susun, box = $(`[data-bantu="${n}"]`), v = k => $(`[data-bk="${k}"]`, box).value.trim();
      if (!v("praktik")) return toast("Isi dulu praktik baik yang dilakukan");
      const kal = [`${S.sekolah.nama} melaksanakan ${v("praktik")}.`, v("pelaku") && `Kegiatan ini dilakukan oleh ${v("pelaku")}${v("frek") ? " secara rutin, " + v("frek") : ""}.`, !v("pelaku") && v("frek") && `Kegiatan ini dilaksanakan ${v("frek")}.`, v("dampak") && `Dampaknya terlihat nyata pada murid: ${v("dampak")}.`, v("refleksi") && `Sekolah melakukan refleksi dan perbaikan berkelanjutan melalui ${v("refleksi")}.`, v("bukti") && `Bukti pendukung dapat dilihat pada dokumen ${v("bukti")}.`].filter(Boolean).join(" ");
      const t = $(`[data-dka="${n}"]`); t.value = (t.value.trim() ? t.value.trim() + "\n\n" : "") + kal; t.dispatchEvent(new Event("input")); $$("[data-bk]", box).forEach(i => { if (i.dataset.bk !== "bukti") i.value = ""; }); box.open = false; toast("Paragraf ditambahkan ke narasi DKA " + n);
    });
    $("#dkaTxt").onclick = () => download("DKA-" + S.sekolah.nama.replace(/\W+/g, "-") + ".txt", dkaText(), "text/plain");
    $("#dkaDoc").onclick = () => download("DKA-" + S.sekolah.nama.replace(/\W+/g, "-") + ".doc", dkaDoc(), "application/msword");
    const open = sessionStorage.getItem("openB"); if (open) { const d = $(`details[data-b="${open}"]`); if (d) d.open = true; }
    $$("details.butir").forEach(d => d.ontoggle = () => { if (d.open) sessionStorage.setItem("openB", d.dataset.b); });
  }
  $$("[data-gob]").forEach(b => b.onclick = () => { sessionStorage.setItem("openB", b.dataset.gob); location.hash = "#instrumen"; });
  $$("[data-autot]").forEach(b => b.onclick = autoTenggat);
  $$("[data-nolink]").forEach(b => b.onclick = () => { state.nolink = true; state.folder = "SEMUA"; state.status = ""; location.hash = "#berkas"; });
  if (r === "kesiapan") {
    $$("[data-lv]").forEach(b => b.onclick = () => { isuFilter = b.dataset.lv; isuAll = false; route(); });
    const ia = $("#isuAll"); if (ia) ia.onclick = () => { isuAll = true; route(); };
    $("#lapDoc").onclick = () => download(`Laporan-Kesiapan-Akreditasi-${new Date().toISOString().slice(0, 10)}.doc`, laporanDoc(), "application/msword");
    $("#lapCsv").onclick = () => { const K = kesiapan(); const rows = K.kurang.map(i => [i.f, FOLD[i.f]?.nama, i.n, i.w ? "Wajib" : "", (i.b || []).map(x => "B" + x).join(" "), STATUS[i.s], i.pj, i.t].map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")); download("daftar-kekurangan-akreditasi.csv", "\ufeffFolder;Nama Folder;Berkas;Wajib;Butir;Status;PJ;Tenggat\n" + rows.join("\n"), "text/csv"); };
  }
  if (r === "buat") {
    const q = $("#buatQ"); q.oninput = () => { buatQ = q.value; const pos = q.selectionStart; route(); const n = $("#buatQ"); n.focus(); n.setSelectionRange(pos, pos); };
    $("#buatSemua").onchange = e => { buatSemua = e.target.checked; route(); };
    const it = allItems().find(i => i.id === state.buatId); if (it && TPL[it.id]) { isiFormBuat(it); if (matchMedia("(max-width:860px)").matches) setTimeout(() => $("#buatPanel")?.scrollIntoView({ behavior: "smooth" }), 50); }
  }
  if (r === "panduan") $("#pdDoc").onclick = () => download("Panduan-Aplikasi-Akreditasi.doc", panduanDoc(), "application/msword");
  if (r === "gambar") {
    $("#gP").onchange = e => { gSt.p = e.target.value; route(); };
    $("#gS").onchange = e => { gSt.s = e.target.value; route(); };
    $("#fTim").onsubmit = e => { e.preventDefault(); Object.keys(GPERAN).forEach(p => { const v = e.target[p].value.trim(); if (v !== (S.timDkv[p]?.n || "")) S.timDkv[p] = { n: v, upd: now() }; }); save(); toast("Nama tim DKV disimpan"); route(); };
    $$("[data-gst]").forEach(b => b.onclick = () => { const k = b.dataset.gst; S.gambar[k] = { ...(S.gambar[k] || {}), st: +b.dataset.v, upd: now() }; save(); route(); });
    $$("[data-gurl]").forEach(b => b.onclick = () => { const k = b.dataset.gurl, o = S.gambar[k] || {}; const u = prompt("Tautan Google Drive gambar ini:", o.url || ""); if (u === null) return; const t = u.trim(); if (t && !safeUrl(t)) return toast("Tautan harus diawali https://"); S.gambar[k] = { ...o, url: t, st: t && !o.st ? 1 : (o.st || 0), upd: now() }; save(); route(); });
    $("#gCsv").onclick = () => { const rows = GLIST.map(g => [g.id, g.g, g.j, g.u, gNama(g.p), g.t, ["Belum", "Proses", "Selesai"][gStat(g.k)], S.gambar[g.k]?.url].map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")); download("tugas-gambar-tim-dkv.csv", "\ufeffKode;Gambar;Jenis;Ukuran;PJ;Tenggat;Status;Tautan\n" + rows.join("\n"), "text/csv"); };
  }
  if (r === "simulasi") {
    $$("[data-sim]").forEach(b => b.onclick = () => { S.sim[b.dataset.sim] = { v: +b.dataset.v, upd: now() }; save(); $$(`[data-sim="${b.dataset.sim}"]`).forEach(x => x.className = x === b ? "on v" + b.dataset.v : ""); refreshSide(); });
    $$("[data-lt]").forEach(b => b.onclick = () => { S.sim[latih[0] + "-" + latih[1]] = { v: +b.dataset.lt, upd: now() }; save(); latih = null; route(); window.scrollTo(0, 0); });
    const nx = $("#ltNext"); if (nx) nx.onclick = () => { latih = null; route(); };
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
  $("#dlgTpl").addEventListener("click", e => { if (e.target.closest("[data-close]")) $("#dlg").close(); });
  addEventListener("hashchange", route);
  route();
}
init();
})();
