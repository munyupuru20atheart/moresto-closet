// 盛れスト♡お買い物リスト（試作）
// 今は data/site.json を読む。本番はサイト用スプシの「ウェブに公開」したデータを読む予定
let DATA = { items: [], posts: [] };
const S = { q: "", cat: "ALL", brand: "ALL", judge: "ALL", sale: false };
const fav = new Set(JSON.parse(localStorage.getItem("fav") || "[]"));
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const JUDGES = ["盛れスト", "普通スト", "惜しスト", "事故スト", "未判定"];
const jOf = (it) => it.judge || "未判定";
const item = (id) => DATA.items.find((i) => i.id === id);
const sold = (it) => it.status === "売り切れ";
const SAMPLE = (it) => /images\/look\d/.test(it.photo || ""); // 仮の写真のときだけ「見本写真」と出す

const VER = (document.currentScript?.src.split("?")[1]) || "";
const vsrc = (src) => VER ? `${src}?${VER}` : src; // 写真を差し替えたとき、古い写真が残らないように
// レビュー：「／」で改行。1行が長いときは句読点などの区切りで折り返す（スマホで文の途中で切れないように）
// 顔文字：明朝体だと「·̫」などの口が消えたり、すき間が空いたりするので、顔文字だけ別のフォントで出す（.kao）
const KAO = /[^\u3040-\u30ff\p{sc=Han}A-Za-z0-9０-９Ａ-Ｚａ-ｚ、。！？!?（）「」『』〜～…◎＆&／/→％%❤\u200d\ufe0e\ufe0f\p{Emoji_Presentation}\p{Emoji_Modifier}\p{Emoji_Modifier_Base}]{4,}/gu;
const kao = (t) => {
  let out = "", at = 0;
  for (const m of t.matchAll(KAO)) {
    const k = m[0].trim(), i = m.index + m[0].indexOf(k);
    if ([...k].length < 4) continue;
    out += esc(t.slice(at, i)) + `<span class="kao">${esc(k)}</span>`; at = i + k.length;
  }
  return out + esc(t.slice(at));
};
const rvChunks = (line) => {
  const out = [];
  for (const c of line.split(/(?<=[、。！？!?＆])(?![）」』)ｗw笑！？!?〜…])|(?=（)/)) {
    const core = c.replace(/[ｗw]/g, "");
    if (out.length && !/[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}A-Za-z0-9０-９Ａ-Ｚａ-ｚ]/u.test(core)) out[out.length - 1] += c;
    else out.push(c);
  }
  // 区切りが無くて長いときは「から」「けど」「ので」のあとでも折り返せるようにする
  const soft = out.flatMap((c) => c.length > 16 ? c.split(/(?<=から|けど|ので|くて|\p{sc=Han}で)(?=.{6,})/u) : [c]);
  return soft.map((c) => `<span class="ck">${kao(c)}</span>`).join("");
};
const rvLines = (b) => b.split(/\s*[／/]\s*/).filter(Boolean).map(rvChunks).join("<br>");
const img = (src, alt) => src ? `<img src="${esc(vsrc(src))}" alt="${esc(alt)}" loading="lazy">` : "";

// 投稿の写真が2枚以上あるとき（photos）は、全部を重ねておいて、3秒ごとに1枚ずつ出す
let slide = 0;
const slides = (p) => (p.photos || []).length > 1
  ? `<div class="ph fade">${p.photos.map((s, n) => img(s, p.title).replace("<img", `<img${n === slide % p.photos.length ? ' class="on"' : ""}`)).join("")}`
  : `<div class="ph">${img(p.photo, p.title)}`;
setInterval(() => {
  if (document.hidden) return;
  slide++;
  document.querySelectorAll(".fade").forEach((f) => { const l = f.querySelectorAll("img"); l.forEach((x, n) => x.classList.toggle("on", n === slide % l.length)); });
}, 3000);

function card(it) {
  return `<div class="it">
    <div class="phw"><a href="#/item/${it.id}" class="ph">${img(it.photo, it.name)}
      ${sold(it) ? '<span class="tag so">SOLD OUT</span>' : ""}
      ${SAMPLE(it) ? '<span class="sample">見本写真</span>' : ""}</a>
      <button class="fav" data-fav="${it.id}" aria-label="お気に入り">${fav.has(it.id) ? "♥" : "♡"}</button></div>
    <a href="#/item/${it.id}"><span class="br">${esc(it.brand)}</span><h4>${esc(it.name)}</h4>
      <span class="j ${it.judge ? "" : "no"}">${it.judge ? "♡ " + it.judge : "判定まだ"}</span></a>
  </div>`;
}

const lookCard = (p) => `<a class="look" href="#/post/${p.id}">${slides(p)}<span>${p.items.length} ITEMS</span></div>
  <h3>${esc(p.title)}</h3><p>${p.date.replaceAll("-", ".")}</p></a>`;

function filtered(list) {
  const q = S.q.trim().toLowerCase();
  return list.filter((it) =>
    (S.cat === "ALL" || it.category === S.cat) &&
    (S.brand === "ALL" || it.brand === S.brand) &&
    (S.judge === "ALL" || jOf(it) === S.judge) &&
    (!S.sale || !sold(it)) &&
    (!q || [it.name, it.brand, it.category, jOf(it), it.good, it.tip].join(" ").toLowerCase().includes(q)));
}

const chips = (key, label, opts) => `<div class="flt"><div class="lb">${label}</div><div class="chips">
  ${["ALL", ...opts].map((o) => `<button class="chip ${S[key] === o ? "on" : ""}" data-k="${key}" data-v="${o}">${o === "ALL" ? "すべて" : o}</button>`).join("")}</div></div>`;

function itemList(list) {
  const uniq = (k) => [...new Set(list.map((i) => i[k]))];
  const r = filtered(list);
  return `<input class="search" id="q" placeholder="キーワードで探す（ピンク・カーデ・盛れスト）" value="${esc(S.q)}">
    ${chips("cat", "CATEGORY", uniq("category"))}
    ${chips("brand", "BRAND", uniq("brand"))}
    ${chips("judge", "MORESTO CHECK", JUDGES)}
    <div class="flt"><button class="chip ${S.sale ? "on" : ""}" data-sale>販売中のみ</button></div>
    <p class="cnt">${r.length} ITEMS</p>
    ${r.length ? `<div class="grid">${r.map(card).join("")}</div>` : `<p class="empty">見つからなかったょ ∪｡･c･｡∪</p>`}`;
}

const title = (en, jp) => `<h2 class="ttl"><span class="en">${en}</span><small>${jp}</small></h2>`;

const views = {
  top: () => {
    const p = DATA.posts;
    const by = (j) => DATA.items.find((i) => i.judge === j && i.photo);
    return `<section class="hero">
      <h1>MORESTO<br>CLOSET</h1>
      <div class="card"><p>Real try-on</p><span class="sc">sweet clothes for me</span></div>
      <div class="p1">${img(DATA.hero?.[0] || p[0]?.photo, "")}</div>
      <div class="p2">${img(DATA.hero?.[1] || p[1]?.photo, "")}</div>
      <p class="copy">骨ストの正解より、<br>着たい服。<br>158cmのわたしが<br>ほんとに着て決めた<br>お買い物リスト</p>
    </section>
    <nav class="rank">
      ${["盛れスト", "惜しスト"].map((j) => `<a href="#/items" data-judge="${j}"><div class="ph">${img(DATA.tiles?.[j] || by(j)?.photo, j)}</div>${j}<b>${j === "盛れスト" ? "着て盛れた服" : "工夫で盛れる服"}</b></a>`).join("")}
      <a href="#/fav"><div class="ph">${img(DATA.tiles?.Favorite || DATA.items[2]?.photo, "")}</div>Favorite<b>お気に入り</b></a>
    </nav>
    <section class="sec">${title("NEW LOOK", "新しい投稿で着た服")}
      <div class="looks">${p.map(lookCard).join("")}</div>
      <a class="more" href="#/posts">VIEW ALL</a></section>
    <section class="sec">${title("ITEM", "アイテム")}
      <div class="grid">${DATA.items.filter((i) => !sold(i)).slice(0, 8).map(card).join("")}</div>
      <a class="more" href="#/items">VIEW ALL</a></section>`;
  },
  posts: () => `<section class="sec">${title("LOOK", "投稿から探す")}<div class="lookList">${DATA.posts.map(lookCard).join("")}</div></section>`,
  items: () => `<section class="sec">${title("ITEM", "アイテムから探す")}${itemList(DATA.items)}</section>`,
  fav: () => {
    const l = DATA.items.filter((i) => fav.has(i.id));
    return `<section class="sec">${title("FAVORITE", "お気に入り")}${l.length ? `<div class="grid">${l.map(card).join("")}</div>` : `<p class="empty">♡を押すとここに保存されるょ</p>`}</section>`;
  },
  post: (id) => {
    const p = DATA.posts.find((x) => x.id === id);
    if (!p) return `<p class="empty">投稿が見つからなかったょ</p>`;
    const list = p.items.map(item).filter(Boolean);
    return `<p class="crumb"><a href="#/">HOME</a> / <a href="#/posts">LOOK</a></p>
      <section class="phead">${slides(p)}</div>
        <span class="d">${p.date.replaceAll("-", ".")}</span><h1>${esc(p.title)}</h1><p>${esc(p.desc)}</p>
        <a class="btn" href="${esc(p.reel)}" target="_blank" rel="noopener">リールを見る</a>
        <a class="btn w" href="#/posts">投稿一覧へ</a></section>
      <section class="sec">${title("ITEM", "この投稿で着た服")}${itemList(list)}</section>`;
  },
  item: (id) => {
    const it = item(id);
    if (!it) return `<p class="empty">アイテムが見つからなかったょ</p>`;
    const worn = DATA.posts.filter((p) => it.posts.includes(p.id));
    const buy = sold(it) && it.link ? `<span class="btn off">販売終了</span><a class="btn rose" href="${esc(it.link)}" target="_blank" rel="noopener${it.linkType !== "ふつう" ? " sponsored" : ""}">似ている商品を見る${it.linkType !== "ふつう" ? "（PR）" : ""}</a><p class="pr-note">※この商品は売り切れです。似ている商品のリンクです${it.linkType !== "ふつう" ? "（アフィリエイトリンク）" : ""}</p>`
      : sold(it) ? `<span class="btn off">販売終了</span>`
      : it.link && it.linkType !== "ふつう" ? `<a class="btn rose" href="${esc(it.link)}" target="_blank" rel="noopener sponsored">ショップで見る（PR）</a><p class="pr-note">※アフィリエイトリンクです</p>`
      : it.link ? `<a class="btn rose" href="${esc(it.link)}" target="_blank" rel="noopener">ショップで見る</a>`
      : `<span class="btn off">リンク準備中</span>`;
    const rv = [["♡ 好きなところ", it.good], ["△ 気になるところ", it.bad], ["✦ こう着ると盛れる", it.tip]].filter((x) => x[1]);
    return `<p class="crumb"><a href="#/">HOME</a> / <a href="#/items">ITEM</a></p>
      <article class="detail"><div class="phead"><div class="ph">${img(it.photo, it.name)}</div>${(it.photos || []).length > 1 ? `<div class="thumbs">${it.photos.map((p, n) => `<button data-ph="${esc(p)}"${n ? "" : ' class="on"'}>${img(p, it.name)}</button>`).join("")}</div>` : ""}</div>
      <div class="info"><span class="br">${esc(it.brand)}</span><h1>${esc(it.name)}</h1>
        <table class="spec"><tr><th>判定</th><td>${it.judge ? "♡ " + it.judge : "まだ判定していません"}</td></tr>
          <tr><th>着用サイズ</th><td>${esc(it.size) || "—"}（158cm・骨スト）</td></tr>
          <tr><th>カテゴリ</th><td>${esc(it.category)}</td></tr></table>
        ${buy}
        <button class="btn w" data-fav="${it.id}">${fav.has(it.id) ? "♥ お気に入り済み" : "♡ お気に入りに追加"}</button>
        ${rv.length ? `<div class="rv"><h3>REVIEW</h3><dl>${rv.map(([a, b]) => `<dt>${a}</dt><dd>${rvLines(b)}</dd>`).join("")}</dl></div>` : ""}
        ${worn.length ? `<div class="worn"><h3>WORN IN</h3><p class="sub">この服を着た投稿（${worn.length}）</p>${worn.map((p) => `<a class="wp" href="#/post/${p.id}"><span class="t">${img(p.photo, p.title)}</span><span class="x"><small>${p.date.replaceAll("-", ".")}</small>${esc(p.title)}</span><span class="ar">›</span></a>`).join("")}</div>` : ""}
      </div></article>`;
  },
};

function render() {
  const [, page = "", id] = location.hash.split("/");
  const v = views[page] ? page : "top";
  document.getElementById("app").innerHTML = views[v](id);
  document.getElementById("favn").textContent = fav.size || "";
}

document.addEventListener("click", (e) => {
  if (e.target.closest("#menuBtn")) { document.getElementById("drawer").classList.toggle("open"); return; }
  if (e.target.closest("#drawer a")) document.getElementById("drawer").classList.remove("open");
  const t = e.target.closest("[data-k],[data-fav],[data-sale],[data-judge]");
  if (!t) return;
  if (t.dataset.judge) { setTimeout(() => { S.judge = t.dataset.judge; render(); }); return; }
  if (t.dataset.k) S[t.dataset.k] = t.dataset.v;
  if (t.hasAttribute("data-sale")) S.sale = !S.sale;
  if (t.dataset.fav) {
    const id = t.dataset.fav;
    fav.has(id) ? fav.delete(id) : fav.add(id);
    localStorage.setItem("fav", JSON.stringify([...fav]));
  }
  const y = scrollY; render(); scrollTo(0, y);
});
document.addEventListener("input", (e) => {
  if (e.target.id !== "q") return;
  S.q = e.target.value; const pos = e.target.selectionStart; render();
  const q = document.getElementById("q"); q.focus(); q.setSelectionRange(pos, pos);
});
window.addEventListener("hashchange", () => { Object.assign(S, { q: "", cat: "ALL", brand: "ALL", judge: "ALL", sale: false }); slide = 0; render(); scrollTo(0, 0); });

// スプシの「商品」タブ（服1着＝1列、A列が項目名）を、サイトで使う形に直す
const KEYS = { "商品ID": "id", "写真ファイル名": "photo", "公開": "public", "ブランド": "brand", "商品名": "name", "カテゴリ": "category",
  "着用サイズ": "size", "判定": "judge", "販売状況": "status", "好きなところ": "good", "気になるところ": "bad", "こう着ると盛れる": "tip",
  "購入リンク": "link", "リンクの種類": "linkType", "投稿ID": "posts" };
function itemsFromColumns(rows) {
  const out = [];
  for (let c = 1; c < (rows[0] || []).length; c++) {
    const it = {};
    rows.forEach((r) => { const k = KEYS[r[0]]; if (k) it[k] = (r[c] || "").trim(); });
    if (!it.id || it.public !== "はい") continue;
    it.photos = it.photo ? it.photo.split(/[,、\n]/).map((s) => s.trim()).filter(Boolean).map((s) => "images/" + s) : [];
    it.photo = it.photos[0] || "";
    it.posts = it.posts ? it.posts.split(",").map((s) => s.trim()) : [];
    out.push(it);
  }
  return out;
}

// 写真が2枚以上ある服は、下の小さい写真を押すと大きい写真が切り替わる
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-ph]");
  if (!b) return;
  b.closest(".phead").querySelector(".ph img").src = vsrc(b.dataset.ph);
  b.parentNode.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
});

// スプシの「公開」が「はい」の服・投稿だけ出す
fetch("data/site.json").then((r) => r.json()).then((d) => {
  d.items = d.items.filter((i) => i.public === "はい").sort((a, b) => b.id.localeCompare(a.id)); /* 新しく足した服（IDが大きい）を前に */
  d.posts = d.posts.filter((p) => p.public === "はい");
  // レビューに出てくる顔文字の記号だけ、Noto Sans から読み込む（端末によって口が消えないように）
  const k = [...new Set(d.items.flatMap((i) => [i.good, i.bad, i.tip].join("／").match(KAO) || []).join(""))].join("");
  if (k) document.head.insertAdjacentHTML("beforeend", `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans&text=${encodeURIComponent(k)}&display=swap">`);
  DATA = d; render();
});
