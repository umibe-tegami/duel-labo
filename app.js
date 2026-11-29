/* デュエルラボ UI */
(function () {
"use strict";

const I18N = {
ja: {
tagline: "ゲージで趣向を調整して、デッキを自動生成する実験室。",
unofficial: "非公式ファンツールです。マスターデュエル（現環境）対応。カードのイラストは使用していません。",
format: "フォーマット", soon: "準備中", soon2: "準備中", soon3: "準備中",
era_now: "現環境", era_preset: "時代プリセット",
gauges: "ゲージ",
g_weird: "奇妙さ", g_weird_l: "まとも", g_weird_r: "混沌",
g_gachi: "ネタ ↔ ガチ", g_gachi_l: "ネタ", g_gachi_r: "ガチ",
g_cohesion: "テーマのまとまり", g_cohesion_l: "寄せ集め", g_cohesion_r: "純構築",
g_romance: "ロマン度", g_romance_l: "実用", g_romance_r: "ロマン",
generate: "デッキを生成", diagnosis: "診断", theme: "テーマ",
neta: "ネタ", gachi: "ガチ",
main_deck: "メインデッキ", extra_deck: "エクストラデッキ",
copy: "結果をコピー", copied: "コピーしました",
note_ban: "※現行のマスターデュエル禁止・制限リストは未収録のため、同名カード3枚までの上限のみ守っています。テーマ核と汎用カードは実デッキの採用実績から選んでいます。",
note_db: "カード名をタップすると公式カードデータベース（遊戯王ニューロン）で詳細を確認できます。",
frame: { M: "モンスター", S: "魔法", T: "罠", X: "エクストラ"},
breakdown: (s) => `核 ${s.core}枚 ／ 汎用 ${s.generic}枚 ／ テーマ外 ${s.weird}枚`,
score_label: (n) => `ガチ度 ${n}`,
comments: [
"伝説級のネタデッキ。ロマンが溢れている。",
"ネタの香りが漂ってきた。",
"惜しい。成立しかけているのに、何かおかしい。",
"かなり本物寄り。あと一歩でガチ。",
"大会に持っていける。本気の構築。",
],
},
en: {
tagline: "Tune the gauges, generate a deck. A little laboratory for deck ideas.",
unofficial: "Unofficial fan tool for Yu-Gi-Oh! Master Duel (current format). No card artwork is used.",
format: "Format", soon: "Soon", soon2: "Soon", soon3: "Soon",
era_now: "Current", era_preset: "Era presets",
gauges: "Gauges",
g_weird: "Weirdness", g_weird_l: "Sane", g_weird_r: "Chaos",
g_gachi: "Joke ↔ Serious", g_gachi_l: "Joke", g_gachi_r: "Serious",
g_cohesion: "Theme cohesion", g_cohesion_l: "Splash", g_cohesion_r: "Pure",
g_romance: "Romance", g_romance_l: "Practical", g_romance_r: "Romance",
generate: "Generate Deck", diagnosis: "Diagnosis", theme: "Theme",
neta: "Joke", gachi: "Serious",
main_deck: "Main Deck", extra_deck: "Extra Deck",
copy: "Copy result", copied: "Copied!",
note_ban: "* The current Master Duel banlist is not included yet, so only the 3-copy limit is enforced. Theme cores and staples are picked from real decklists.",
note_db: "Tap a card name to open it in the official card database (Yu-Gi-Oh! Neuron).",
frame: { M: "Monster", S: "Spell", T: "Trap", X: "Extra"},
breakdown: (s) => `Core ${s.core} / Staples ${s.generic} / Off-theme ${s.weird}`,
score_label: (n) => `Seriousness ${n}`,
comments: [
"A legendary joke deck. Pure romance.",
"The joke is starting to show.",
"So close. It almost works — but something's off.",
"Almost the real thing. One step from serious.",
"Tournament-ready. This is a real build.",
],
},
};

let lang = "ja";
let data = null;
let lastResult = null;

const $ = (id) => document.getElementById(id);
const gauges = { weird: $("g-weird"), gachi: $("g-gachi"), cohesion: $("g-cohesion"), romance: $("g-romance")};
const gaugeVals = { weird: $("v-weird"), gachi: $("v-gachi"), cohesion: $("v-cohesion"), romance: $("v-romance")};

function cardName(card) {
if (lang === "ja") return card.j || card.e;
return card.e;
}
function themeName(theme) {
if (lang === "ja") return theme.ja || theme.en;
return theme.en;
}
function dbUrl(card) {
if (!card.k) return null;
return "https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=" +
card.k + "&request_locale=" + (lang === "ja"? "ja": "en");
}

function applyI18n() {
const t = I18N[lang];
document.querySelectorAll("[data-i18n]").forEach((el) => {
const key = el.getAttribute("data-i18n");
if (typeof t[key] === "string") el.textContent = t[key];
});
$("lang-ja").classList.toggle("active", lang === "ja");
$("lang-en").classList.toggle("active", lang === "en");
document.documentElement.lang = lang === "ja"? "ja": "en";
if (lastResult) renderResult(lastResult);
}

function renderList(ul, list) {
const t = I18N[lang];
ul.innerHTML = "";
const order = { M: 0, S: 1, T: 2, X: 3};
const sorted = list.slice().sort((a, b) => {
const ca = data.cards[String(a.id)], cb = data.cards[String(b.id)];
return (order[ca.f] - order[cb.f]) || (b.n - a.n) || cardName(ca).localeCompare(cardName(cb));
});
for (const item of sorted) {
const card = data.cards[String(item.id)];
if (!card) continue;
const li = document.createElement("li");
const rar = document.createElement("span");
rar.className = "rarity " + card.r;
rar.textContent = card.r;
const nameWrap = document.createElement("span");
nameWrap.className = "card-name";
const url = dbUrl(card);
const nameEl = document.createElement(url? "a": "span");
nameEl.textContent = cardName(card);
if (url) { nameEl.href = url; nameEl.target = "_blank"; nameEl.rel = "noopener";}
nameWrap.appendChild(nameEl);
const meta = document.createElement("span");
meta.className = "card-meta";
meta.textContent = t.frame[card.f] + (card.a? " ・ " + card.a: "") + (card.atk!= null? " ・ ATK " + card.atk: "");
nameWrap.appendChild(meta);
const copies = document.createElement("span");
copies.className = "copies";
copies.textContent = "×" + item.n;
li.append(rar, nameWrap, copies);
if (url) {
const link = document.createElement("a");
link.className = "db-link";
link.href = url; link.target = "_blank"; link.rel = "noopener";
link.textContent = "↗";
link.setAttribute("aria-label", "official database");
li.appendChild(link);
}
ul.appendChild(li);
}
}

function renderResult(r) {
const t = I18N[lang];
lastResult = r;
$("result").classList.remove("hidden");
const theme = data.themes.find((x) => x.id === r.theme.id);
$("d-theme").textContent = themeName(theme || r.theme);
$("d-score").textContent = t.score_label(r.score);
$("meter-marker").style.left = r.score + "%";
$("meter-fill").style.transform = "scaleX(" + (1 - r.score / 100) + ")";
const band = r.score >= 80? 4: r.score >= 60? 3: r.score >= 40? 2: r.score >= 20? 1: 0;
$("d-comment").textContent = t.comments[band];
$("d-breakdown").textContent = t.breakdown(r.stats);
const mainTotal = r.main.reduce((s, c) => s + c.n, 0);
const extraTotal = r.extra.reduce((s, c) => s + c.n, 0);
$("main-count").textContent = "(" + mainTotal + ")";
$("extra-count").textContent = "(" + extraTotal + ")";
renderList($("main-list"), r.main);
renderList($("extra-list"), r.extra);
$("copy-done").classList.add("hidden");
}

function summaryText(r) {
const t = I18N[lang];
const theme = data.themes.find((x) => x.id === r.theme.id);
const lines = [];
lines.push((lang === "ja"? "": "[Duel Lab] ") +
t.theme + ": " + themeName(theme || r.theme) + " / " + t.score_label(r.score));
lines.push(t.comments[r.score >= 80? 4: r.score >= 60? 3: r.score >= 40? 2: r.score >= 20? 1: 0]);
const dump = (title, list) => {
lines.push("■ " + title);
for (const item of list) {
const card = data.cards[String(item.id)];
if (card) lines.push(cardName(card) + " x" + item.n);
}
};
dump(t.main_deck + " (40)", r.main);
dump(t.extra_deck + " (15)", r.extra);
lines.push("#デュエルラボ #DuelLab");
return lines.join("\n");
}

for (const key of Object.keys(gauges)) {
gauges[key].addEventListener("input", () => { gaugeVals[key].textContent = gauges[key].value;});
}
$("lang-ja").addEventListener("click", () => { lang = "ja"; applyI18n();});
$("lang-en").addEventListener("click", () => { lang = "en"; applyI18n();});

$("generate").addEventListener("click", () => {
if (!data) return;
const g = {
weird: Number(gauges.weird.value), gachi: Number(gauges.gachi.value),
cohesion: Number(gauges.cohesion.value), romance: Number(gauges.romance.value),
};
const r = DuelGen.generate(data, g);
renderResult(r);
$("result").scrollIntoView({ behavior: "smooth", block: "start"});
});

$("copy").addEventListener("click", async () => {
if (!lastResult) return;
const text = summaryText(lastResult);
try {
await navigator.clipboard.writeText(text);
} catch (e) {
const ta = document.createElement("textarea");
ta.value = text;
document.body.appendChild(ta);
ta.select();
document.execCommand("copy");
ta.remove();
}
$("copy-done").classList.remove("hidden");
});

fetch("data.json")
.then((res) => res.json())
.then((d) => { data = d;})
.catch(() => { $("generate").textContent = "data load error";});
})();
