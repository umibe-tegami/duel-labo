/* デュエルラボ UI */
(function () {
"use strict";

const I18N = {
ja: {
tagline: "ゲージで趣向を調整して、デッキを自動生成する実験室。",
unofficial: "非公式ファンツールです。マスターデュエル（現環境）対応。カードのイラストは使用していません。",
format: "フォーマット", soon: "準備中", soon2: "準備中", soon3: "準備中",
era_now: "現環境", era_preset: "時代プリセット",
era_info_top: "この時代の顔",
era_info_line: (era) => `プール ${era.poolCount}枚 ／ 禁止・制限は ${era.banEffective} 発効（禁止 ${era.banCounts.forbidden} ／ 制限 ${era.banCounts.limited} ／ 準制限 ${era.banCounts.semi}）`,
note_ban_era: (name, date) => `※禁止・制限は「${name}」のリスト（${date}発効）に対応しています。禁止カードは生成されず、制限カードは1枚・準制限カードは2枚までです。`,
mode: "構築方式", mode_gauge: "ゲージで組む", mode_mix: "テーマがっちゃんこ", mode_theme: "テーマで組む",
theme_title: "テーマで組む",
theme_note: "テーマを1つ選ぶと、そのテーマの派生（型）が表示されます。型を選んで生成してください。テーマごとに、作れる型だけが出ます。",
theme_warn: "テーマを1つ選んでください",
generate_theme: "この型で生成",
variant_title: "派生（型）",
variant_pure: "純構築",
variant_pure_desc: (theme) => `${theme}の核を上限まで積んだ、出張なしの形。`,
variant_engine: (name) => `${name}出張型`,
variant_engine_desc: (name) => `${name}エンジンを出張採用した形。`,
variant_mixed: (name) => `${name}混合型`,
variant_mixed_desc: (theme, name) => `${theme}に${name}を混ぜた複合構築。`,
variant_handtrap: "誘発多め型",
variant_handtrap_desc: "手札誘発を厚めに積んだ形。",
ht_part: (n) => `誘発 ${n}枚`,
comment_theme_weak: "弱いテーマの本気構築。格はテーマなりでも、組みは限界まで詰めてある。",
gauges: "ゲージ",
g_weird: "奇妙さ", g_weird_l: "まとも", g_weird_r: "混沌",
g_gachi: "ネタ ↔ ガチ", g_gachi_l: "ネタ", g_gachi_r: "ガチ",
g_cohesion: "テーマのまとまり", g_cohesion_l: "寄せ集め", g_cohesion_r: "純構築",
g_romance: "ロマン度", g_romance_l: "実用", g_romance_r: "ロマン",
generate: "デッキを生成", diagnosis: "診断", theme: "テーマ",
neta: "ネタ", gachi: "ガチ",
main_deck: "メインデッキ", extra_deck: "エクストラデッキ",
copy: "結果をコピー", copied: "コピーしました",
mix_title: "テーマがっちゃんこ",
mix_note: "テーマを2〜3個選ぶと、それぞれの核を合体させたデッキを組みます。配分はスライダーで調整できます（既定は均等）。",
mix_search_ph: "テーマ名で検索（日本語／英語）",
mix_warn: "テーマを2つ以上選んでください",
mix_max: "テーマは3つまでです",
mix_weight: "配分",
generate_mix: "がっちゃんこ生成",
sim_title: "初手シミュレーション", redraw: "引き直す",
note_ban: "※禁止・制限は現行のマスターデュエルリスト（2026年11月5日発効）に対応しています。禁止カードは生成されず、制限カードは1枚・準制限カードは2枚までです。",
note_db: "カード名をタップすると公式カードデータベース（遊戯王ニューロン）で詳細を確認できます。",
frame: { M: "モンスター", S: "魔法", T: "罠", X: "エクストラ"},
breakdown: (s) => `核 ${s.core}枚 ／ 汎用 ${s.generic}枚 ／ テーマ外 ${s.weird}枚`,
breakdown_mix: (parts, s) =>
  parts.map((p) => `${p.name} ${p.n}枚`).join(" ／ ") +
  (s.generic ? ` ／ 汎用 ${s.generic}枚` : "") +
  (s.weird ? ` ／ その他 ${s.weird}枚` : ""),
sim_line: (s) => `初動率 ${s.starter}% ／ 事故率 ${s.brick}%（テーマ核 ${s.coreCopies}枚・${s.trials}回試行）`,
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
era_info_top: "Faces of the era",
era_info_line: (era) => `Pool: ${era.poolCount} cards / Banlist effective ${era.banEffective} (Forbidden ${era.banCounts.forbidden} / Limited ${era.banCounts.limited} / Semi-Limited ${era.banCounts.semi})`,
note_ban_era: (name, date) => `* Built to the "${name}" banlist (effective ${date}): forbidden cards never appear, limited cards cap at 1 copy, semi-limited at 2.`,
mode: "Build mode", mode_gauge: "Gauges", mode_mix: "Theme Mashup", mode_theme: "Single Theme",
theme_title: "Build One Theme",
theme_note: "Pick a theme and its variants (build types) appear. Choose a variant to generate. Only variants the data can actually build are shown.",
theme_warn: "Pick a theme",
generate_theme: "Build this variant",
variant_title: "Variants",
variant_pure: "Pure Build",
variant_pure_desc: (theme) => `The ${theme} core at full power, no engines splashed.`,
variant_engine: (name) => `${name} Engine`,
variant_engine_desc: (name) => `Built with a ${name} engine splashed in.`,
variant_mixed: (name) => `${name} Mix`,
variant_mixed_desc: (theme, name) => `A composite build: ${theme} mixed with ${name}.`,
variant_handtrap: "Hand-Trap Heavy",
variant_handtrap_desc: "Loaded with extra hand traps.",
ht_part: (n) => `Hand traps x${n}`,
comment_theme_weak: "A weak theme, built all-out. The ceiling is the theme's — the build itself is maxed.",
gauges: "Gauges",
g_weird: "Weirdness", g_weird_l: "Sane", g_weird_r: "Chaos",
g_gachi: "Joke ↔ Serious", g_gachi_l: "Joke", g_gachi_r: "Serious",
g_cohesion: "Theme cohesion", g_cohesion_l: "Splash", g_cohesion_r: "Pure",
g_romance: "Romance", g_romance_l: "Practical", g_romance_r: "Romance",
generate: "Generate Deck", diagnosis: "Diagnosis", theme: "Theme",
neta: "Joke", gachi: "Serious",
main_deck: "Main Deck", extra_deck: "Extra Deck",
copy: "Copy result", copied: "Copied!",
mix_title: "Theme Mashup",
mix_note: "Pick 2-3 themes and the lab fuses their cores into one deck. Adjust each theme's share with the sliders (equal by default).",
mix_search_ph: "Search themes (Japanese / English)",
mix_warn: "Pick at least 2 themes",
mix_max: "Up to 3 themes",
mix_weight: "Share",
generate_mix: "Mash them up",
sim_title: "Opening Hand Sim", redraw: "Draw again",
note_ban: "* Built to the current Master Duel banlist (effective Nov 5, 2026): forbidden cards never appear, limited cards cap at 1 copy, semi-limited at 2.",
note_db: "Tap a card name to open it in the official card database (Yu-Gi-Oh! Neuron).",
frame: { M: "Monster", S: "Spell", T: "Trap", X: "Extra"},
breakdown: (s) => `Core ${s.core} / Staples ${s.generic} / Off-theme ${s.weird}`,
breakdown_mix: (parts, s) =>
  parts.map((p) => `${p.name} x${p.n}`).join(" / ") +
  (s.generic ? ` / Staples x${s.generic}` : "") +
  (s.weird ? ` / Other x${s.weird}` : ""),
sim_line: (s) => `Starter rate ${s.starter}% / Brick rate ${s.brick}% (${s.coreCopies} theme-core cards, ${s.trials} draws)`,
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
let data = null;           // 現在有効なデータビュー（現環境 or 時代）
let baseData = null;       // data.json（現環境）
let erasDoc = null;        // eras.json（時代プリセット）
const eraViews = {};       // era id -> 時代ビュー（キャッシュ）
let currentEraId = null;   // null = 現環境
let eraListOpen = false;
let lastResult = null;
let lastSim = null;
let mode = "gauge";
let singleThemeId = null;  // テーマで組む: 選んだテーマ (未選択は null)
let singleVariant = null;  // テーマで組む: 選んだ派生（型）のディスクリプタ
const selectedThemes = []; // theme ids, in selection order (max 3)
const themeWeights = {};   // theme id -> weight slider value (default 50)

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
function themeById(id) {
return data ? data.themes.find((t) => t.id === id) : null;
}

/* ---------- 時代プリセット ---------- */
function eraById(id) {
return erasDoc ? erasDoc.eras.find((e) => e.id === id) : null;
}
function eraName(era) {
if (!era) return "";
return lang === "ja" ? (era.nameJa || era.nameEn) : era.nameEn;
}
function eraPeriod(era) {
const [sy, sm] = era.start.split("-").map(Number);
const [ey, em] = era.end.split("-").map(Number);
if (lang === "ja") {
if (sy === ey && sm === em) return sy + "年" + sm + "月";
if (sy === ey) return sy + "年" + sm + "〜" + em + "月";
return sy + "年" + sm + "月〜" + ey + "年" + em + "月";
}
const fmt = (y, m) => y + "-" + String(m).padStart(2, "0");
return sy === ey && sm === em ? fmt(sy, sm) : fmt(sy, sm) + " – " + fmt(ey, em);
}
function eraView(era) {
// 時代ビュー: カードは data.json 優先で補完をマージし、テーマ・プール・
// 禁止制限を時代の3点セットに差し替える。生成エンジンは同じ形で受ける。
if (!eraViews[era.id]) {
eraViews[era.id] = {
meta: baseData.meta,
cards: Object.assign({}, erasDoc.cards, baseData.cards),
themes: era.themes,
genMain: era.genMain, genExtra: era.genExtra,
weirdMain: era.weirdMain, weirdExtra: era.weirdExtra,
ban: era.ban,
};
}
return eraViews[era.id];
}
function updateBanNote() {
if (!baseData) return;
const t = I18N[lang];
const era = currentEraId ? eraById(currentEraId) : null;
$("note-ban").textContent = era ? t.note_ban_era(eraName(era), era.banEffective) : t.note_ban;
}
function renderEraInfo() {
const wrap = $("era-info");
const era = currentEraId ? eraById(currentEraId) : null;
wrap.innerHTML = "";
if (!era) { wrap.classList.add("hidden"); return; }
const t = I18N[lang];
wrap.classList.remove("hidden");
const title = document.createElement("p");
title.className = "era-info-title";
title.textContent = eraName(era) + "（" + eraPeriod(era) + "）";
const meta = document.createElement("p");
meta.className = "era-info-meta";
meta.textContent = t.era_info_line(era);
const top = document.createElement("p");
top.className = "era-info-top";
const tops = era.themes.slice().sort((a, b) => b.g - a.g).slice(0, 3)
.map((th) => themeName(th) + (th.share != null ? " " + th.share + "%" : ""))
.join(" ／ ");
top.textContent = t.era_info_top + ": " + tops;
wrap.append(title, meta, top);
}
function renderEraUI() {
$("era-current-btn").classList.toggle("active", !currentEraId);
$("era-preset-btn").classList.toggle("active", !!currentEraId);
$("era-list").classList.toggle("hidden", !(eraListOpen || currentEraId));
const list = $("era-list");
list.innerHTML = "";
if (erasDoc) {
for (const era of erasDoc.eras) {
const btn = document.createElement("button");
btn.type = "button";
btn.className = "era-item" + (currentEraId === era.id ? " selected" : "");
const nameEl = document.createElement("span");
nameEl.className = "era-item-name";
nameEl.textContent = eraName(era);
const periodEl = document.createElement("span");
periodEl.className = "era-item-period";
periodEl.textContent = eraPeriod(era);
btn.append(nameEl, periodEl);
btn.addEventListener("click", () => setEra(era.id));
list.appendChild(btn);
}
}
renderEraInfo();
}
function setEra(eraId) {
if (eraId && !eraById(eraId)) return;
currentEraId = eraId || null;
data = currentEraId ? eraView(eraById(currentEraId)) : baseData;
// 時代が変わったら選択と結果はリセットする
selectedThemes.length = 0;
singleThemeId = null;
singleVariant = null;
lastResult = null;
lastSim = null;
$("result").classList.add("hidden");
renderEraUI();
renderThemeList(); renderSelected(); renderThemeList1(); renderSelected1(); renderVariants();
updateBanNote();
}
$("era-current-btn").addEventListener("click", () => { eraListOpen = false; setEra(null); });
$("era-preset-btn").addEventListener("click", () => {
if (!erasDoc) { loadEras(); return; }
eraListOpen = !eraListOpen;
renderEraUI();
});

/* 出張エンジン等のアーキタイプ名の表示。
 * テーマとして存在するアーキタイプはテーマ名を使い、それ以外は下の対応表、
 * どちらも無ければ英語名のまま出す（カード名の日英フォールバックと同じ方針）。 */
const ARCHETYPE_JA = {
"Despia": "デスピア", "Atlantean": "海皇", "Bystial": "ビーステッド",
"Dogmatika": "ドラグマ", "Springans": "スプリガンズ", "Kashtira": "クシャトリラ",
"Fiendsmith": "デモンスミス", "Magistus": "マギストス", "Endymion": "エンディミオン",
"Primite": "原石", "Sinful Spoils": "罪宝", "Infinitrack": "無限起動",
"Rescue-ACE": "R-ACE", "Dododo": "ドドド", "Shining Sarcophagus": "光の黄金櫃",
"Predap": "捕食植物", "Prophecy": "魔導",
/* 以下は収録カードの日本語名から確認できたカテゴリ名（2026-11-29、公式DB照合） */
"Mermail": "水精鱗", "Archfiend": "デーモン", "Lightsworn": "ライトロード",
"Shaddoll": "シャドール", "Monarch": "帝王", "Hole": "落とし穴",
"Chaos": "カオス", "Laval": "ラヴァル", "Dragunity": "ドラグニティ",
"Junk": "ジャンク", "Amazoness": "アマゾネス", "Ice Barrier": "氷結界",
"Infernity": "インフェルニティ", "Radiant Typhoon": "絢嵐",
"Magical Musket": "魔弾", "Genex": "ジェネクス", "Gem-": "ジェム",
"Lswarm": "ヴェルズ", "Darklord": "堕天使", "Superheavy": "超重武者",
"Photon": "フォトン", "Nekroz": "影霊衣", "World Legacy": "星遺物",
"Performapal": "EM", "Performage": "Em", "Ursarctic": "ベアルクティ",
"Rokket": "ヴァレット", "Dominus": "霊王", "Ritual Beast": "霊獣",
"Speedroid": "スピードロイド", "Code Talker": "コード・トーカー",
"Prank-Kids": "プランキッズ", "Madolche": "マドルチェ",
"Abyss Actor": "魔界劇団", "Watt": "エレキ", "Gusto": "ガスタ",
"Wind-Up": "ゼンマイ", "Materiactor": "マテリアクトル", "Naturia": "ナチュル",
"Ghostrick": "ゴーストリック", "Chronomaly": "先史遺産",
"Thunder Dragon": "サンダー・ドラゴン", "Goblin": "百鬼羅刹",
"Icejade": "氷水", "Gimmick Puppet": "ギミック・パペット",
"Crystal Beast": "宝玉獣", "Gouki": "剛鬼", "Tearlaments": "ティアラメンツ",
"Bujin": "武神", "Mayakashi": "魔妖", "Danger!": "未界域",
"Gishki": "リチュア", "Mannadium": "マナドゥム", "Virtual World": "電脳堺",
"Tri-Brigade": "鉄獣戦線", "Charmer": "霊使い", "Six Samurai": "六武衆",
"Crystron": "水晶機巧", "Drytron": "竜輝巧", "Trickstar": "トリックスター",
"Phantasm": "幻魔", "with Eyes of Blue": "青き眼", "Mulcharmy": "マルチャミー",
"Ragnaraika": "蕾禍", "Stardust": "スターダスト", "Constellar": "セイクリッド",
"Magikey": "魔鍵", "Dinomorphia": "ダイノルフィア", "Masked HERO": "M・HERO",
"Kaiju": "壊獣", "GMX": "GMX", "Odd-Eyes": "オッドアイズ", "T.G.": "TG",
"Crusadia": "パラディオン", "Adamancipator": "魔救", "Frightfur": "デストーイ",
"Infernoid": "インフェルノイド", "Power Patron": "獄神",
"Theorealize": "テオリアライズ", "Mimighoul": "ミミグル",
"Regenesis": "リジェネシス", "Ryu-Ge": "竜華", "Sangen": "燦幻",
"Eldlich": "エルドリッチ", "Centur-Ion": "センチュリオン",
"K9": "K９", "Maliss": "M∀LICE",
};
function archetypeName(archEn) {
if (!archEn) return "";
const th = data ? data.themes.find((t) => t.en === archEn) : null;
if (th) return themeName(th);
if (lang === "ja" && ARCHETYPE_JA[archEn]) return ARCHETYPE_JA[archEn];
return archEn;
}
function variantName(v) {
const t = I18N[lang];
if (!v) return "";
switch (v.kind) {
case "engine": return t.variant_engine(archetypeName(v.archetype));
case "mixed": return t.variant_mixed(archetypeName(v.archetype));
case "handtrap": return t.variant_handtrap;
case "custom": return lang === "ja" ? (v.ja || v.en || "") : (v.en || v.ja || "");
default: return t.variant_pure;
}
}
function variantDesc(v, theme) {
const t = I18N[lang];
const tn = themeName(theme);
switch (v.kind) {
case "engine": return t.variant_engine_desc(archetypeName(v.archetype));
case "mixed": return t.variant_mixed_desc(tn, archetypeName(v.archetype));
case "handtrap": return t.variant_handtrap_desc;
case "custom": return (lang === "ja" ? v.dj : v.de) || "";
default: return t.variant_pure_desc(tn);
}
}
function sameVariant(a, b) {
return !!a && !!b && a.kind === b.kind &&
a.engineIndex === b.engineIndex && a.archetype === b.archetype &&
a.index === b.index;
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
document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
const key = el.getAttribute("data-i18n-ph");
if (typeof t[key] === "string") el.placeholder = t[key];
});
$("lang-ja").classList.toggle("active", lang === "ja");
$("lang-en").classList.toggle("active", lang === "en");
document.documentElement.lang = lang === "ja"? "ja": "en";
if (data) { renderThemeList(); renderSelected(); renderThemeList1(); renderSelected1(); renderVariants(); }
if (erasDoc) renderEraUI();
updateBanNote();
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
meta.textContent = t.frame[card.f] + (card.a? " ・ " + archetypeName(card.a): "") + (card.atk!= null? " ・ ATK " + card.atk: "");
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

/* ---------- シミュレーション表示 ---------- */
function deckSeed(r) {
// デッキ内容から決定的なシードを作る（言語切替で再描画しても確率がぶれないように）
const s = JSON.stringify(r.main) + "|" + JSON.stringify(r.extra);
let h = 2166136261;
for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
return h >>> 0;
}
function runSim(r) {
lastSim = DuelGen.simulate(r.main, r.coreIds, 1000, deckSeed(r));
$("d-sim").textContent = I18N[lang].sim_line({
starter: lastSim.starterRate, brick: lastSim.brickRate,
coreCopies: lastSim.coreCopies, trials: lastSim.trials,
});
drawNewHand();
}
function drawNewHand() {
if (!lastResult) return;
const hand = DuelGen.drawHand(lastResult.main);
const counts = new Map();
for (const id of hand) counts.set(id, (counts.get(id) || 0) + 1);
renderList($("hand-list"), [...counts.entries()].map(([id, n]) => ({ id, n })));
}

function commentFor(r) {
const t = I18N[lang];
// 弱いテーマを純構築で限界まで組んだ場合は、スコア帯のコメントではなく
// 「弱いテーマの本気構築」と分かる専用コメントにする（スコア自体は格相応のまま）。
const allOutPure = r.mode === "theme" ||
(r.mode === "variant" && r.variant && r.variant.kind === "pure");
if (allOutPure && r.sat >= 0.8 && r.theme.g < 40) return t.comment_theme_weak;
const band = r.score >= 80? 4: r.score >= 60? 3: r.score >= 40? 2: r.score >= 20? 1: 0;
return t.comments[band];
}

function resultThemeLabel(r) {
if (r.mode === "mix" && r.themes) return r.themes.map((th) => themeName(th)).join(" ＋ ");
const theme = data.themes.find((x) => x.id === r.theme.id);
let label = themeName(theme || r.theme);
if (r.mode === "variant" && r.variant) label += "（" + variantName(r.variant) + "）";
return label;
}

function renderResult(r) {
const t = I18N[lang];
lastResult = r;
$("result").classList.remove("hidden");
$("d-theme").textContent = resultThemeLabel(r);
$("d-score").textContent = t.score_label(r.score);
$("meter-marker").style.left = r.score + "%";
$("meter-fill").style.transform = "scaleX(" + (1 - r.score / 100) + ")";
$("d-comment").textContent = commentFor(r);
if (r.stats.themeCounts) {
const parts = r.stats.themeCounts
.filter((tc) => tc.n > 0)
.map((tc) => ({ name: themeName(themeById(tc.id) || { ja: tc.id, en: tc.id }), n: tc.n }));
$("d-breakdown").textContent = t.breakdown_mix(parts, r.stats);
} else {
$("d-breakdown").textContent = t.breakdown(r.stats);
}
if (r.stats.handtrap) {
$("d-breakdown").textContent += " ／ " + t.ht_part(r.stats.handtrap);
}
const mainTotal = r.main.reduce((s, c) => s + c.n, 0);
const extraTotal = r.extra.reduce((s, c) => s + c.n, 0);
$("main-count").textContent = "(" + mainTotal + ")";
$("extra-count").textContent = "(" + extraTotal + ")";
renderList($("main-list"), r.main);
renderList($("extra-list"), r.extra);
runSim(r);
$("copy-done").classList.add("hidden");
}

function summaryText(r) {
const t = I18N[lang];
const lines = [];
const themeLabel = resultThemeLabel(r);
lines.push((lang === "ja"? "": "[Duel Lab] ") +
t.theme + ": " + themeLabel + " / " + t.score_label(r.score));
lines.push(commentFor(r));
if (lastSim) lines.push(t.sim_line({
starter: lastSim.starterRate, brick: lastSim.brickRate,
coreCopies: lastSim.coreCopies, trials: lastSim.trials,
}));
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

/* ---------- 構築方式の切り替え ---------- */
function setMode(next) {
mode = next;
$("mode-gauge-btn").classList.toggle("active", mode === "gauge");
$("mode-mix-btn").classList.toggle("active", mode === "mix");
$("mode-theme-btn").classList.toggle("active", mode === "theme");
// パネルは方式ごとに独立（ゲージは「ゲージで組む」専用）
$("panel-gauge").classList.toggle("hidden", mode !== "gauge");
$("panel-mix").classList.toggle("hidden", mode !== "mix");
$("panel-theme").classList.toggle("hidden", mode !== "theme");
}
$("mode-gauge-btn").addEventListener("click", () => setMode("gauge"));
$("mode-mix-btn").addEventListener("click", () => setMode("mix"));
$("mode-theme-btn").addEventListener("click", () => setMode("theme"));

/* ---------- テーマで組む：テーマ単一選択 ---------- */
function renderThemeList1() {
if (!data) return;
const q = ($("theme-search-1").value || "").trim().toLowerCase();
const list = $("theme-list-1");
list.innerHTML = "";
const sorted = data.themes.slice().sort((a, b) => b.g - a.g || themeName(a).localeCompare(themeName(b)));
for (const theme of sorted) {
const name = themeName(theme);
if (q && !name.toLowerCase().includes(q) && !theme.en.toLowerCase().includes(q)) continue;
const btn = document.createElement("button");
btn.type = "button";
btn.className = "theme-item" + (singleThemeId === theme.id ? " selected" : "");
const nameEl = document.createElement("span");
nameEl.className = "theme-item-name";
nameEl.textContent = name;
const gEl = document.createElement("span");
gEl.className = "theme-item-g";
gEl.textContent = I18N[lang].score_label(theme.g);
btn.append(nameEl, gEl);
btn.addEventListener("click", () => pickSingleTheme(theme.id));
list.appendChild(btn);
}
}
function pickSingleTheme(id) {
singleThemeId = singleThemeId === id ? null : id;
singleVariant = null; // テーマが変わったら型は選び直し（既定で純構築が入る）
renderThemeList1();
renderSelected1();
renderVariants();
}

/* ---------- テーマで組む：派生（型）の選択 ---------- */
function refreshThemeGenerateBtn() {
$("generate-theme").disabled = !(singleThemeId && singleVariant);
}
function renderVariants() {
const wrap = $("variant-list");
wrap.innerHTML = "";
const theme = singleThemeId ? themeById(singleThemeId) : null;
const variants = theme ? DuelGen.listVariants(data, theme.id) : [];
if (!theme || !variants.length) {
singleVariant = null;
refreshThemeGenerateBtn();
return;
}
if (!singleVariant || !variants.some((v) => sameVariant(v, singleVariant))) {
singleVariant = variants[0]; // 既定は純構築
}
for (const v of variants) {
const btn = document.createElement("button");
btn.type = "button";
btn.className = "variant-item" + (sameVariant(v, singleVariant) ? " selected" : "");
const nameEl = document.createElement("span");
nameEl.className = "variant-name";
nameEl.textContent = variantName(v);
const descEl = document.createElement("span");
descEl.className = "variant-desc";
descEl.textContent = variantDesc(v, theme);
btn.append(nameEl, descEl);
btn.addEventListener("click", () => {
singleVariant = v;
renderVariants();
});
wrap.appendChild(btn);
}
refreshThemeGenerateBtn();
}
function renderSelected1() {
const t = I18N[lang];
const wrap = $("theme-selected-1");
wrap.innerHTML = "";
const theme = singleThemeId ? themeById(singleThemeId) : null;
if (theme) {
const row = document.createElement("div");
row.className = "selected-row";
const nameEl = document.createElement("span");
nameEl.className = "selected-name";
nameEl.textContent = themeName(theme);
const gEl = document.createElement("span");
gEl.className = "selected-share";
gEl.textContent = t.score_label(theme.g);
const rm = document.createElement("button");
rm.type = "button";
rm.className = "selected-remove";
rm.textContent = "×";
rm.setAttribute("aria-label", "remove");
rm.addEventListener("click", () => pickSingleTheme(theme.id));
row.append(nameEl, gEl, rm);
wrap.appendChild(row);
}
$("theme-warn").classList.toggle("hidden", !!theme);
}
$("theme-search-1").addEventListener("input", renderThemeList1);

/* ---------- がっちゃんこ：テーマ選択 ---------- */
function renderThemeList() {
if (!data) return;
const q = ($("theme-search").value || "").trim().toLowerCase();
const list = $("theme-list");
list.innerHTML = "";
const sorted = data.themes.slice().sort((a, b) => b.g - a.g || themeName(a).localeCompare(themeName(b)));
for (const theme of sorted) {
const name = themeName(theme);
if (q && !name.toLowerCase().includes(q) && !theme.en.toLowerCase().includes(q)) continue;
const btn = document.createElement("button");
btn.type = "button";
btn.className = "theme-item" + (selectedThemes.includes(theme.id) ? " selected" : "");
const nameEl = document.createElement("span");
nameEl.className = "theme-item-name";
nameEl.textContent = name;
const gEl = document.createElement("span");
gEl.className = "theme-item-g";
gEl.textContent = I18N[lang].score_label(theme.g);
btn.append(nameEl, gEl);
btn.addEventListener("click", () => toggleTheme(theme.id));
list.appendChild(btn);
}
}
function toggleTheme(id) {
const i = selectedThemes.indexOf(id);
if (i >= 0) {
selectedThemes.splice(i, 1);
} else {
if (selectedThemes.length >= 3) {
$("mix-warn").textContent = I18N[lang].mix_max;
$("mix-warn").classList.remove("hidden");
return;
}
selectedThemes.push(id);
if (themeWeights[id] == null) themeWeights[id] = 50;
}
renderThemeList();
renderSelected();
}
function sharePercents() {
const sum = selectedThemes.reduce((s, id) => s + (themeWeights[id] || 50), 0) || 1;
return selectedThemes.map((id) => Math.round(((themeWeights[id] || 50) / sum) * 100));
}
function renderSelected() {
const t = I18N[lang];
const wrap = $("theme-selected");
wrap.innerHTML = "";
const shares = sharePercents();
selectedThemes.forEach((id, idx) => {
const theme = themeById(id);
if (!theme) return;
const row = document.createElement("div");
row.className = "selected-row";
const nameEl = document.createElement("span");
nameEl.className = "selected-name";
nameEl.textContent = themeName(theme);
const slider = document.createElement("input");
slider.type = "range";
slider.min = "5"; slider.max = "100"; slider.step = "5";
slider.value = String(themeWeights[id] || 50);
slider.setAttribute("aria-label", t.mix_weight + ": " + themeName(theme));
slider.addEventListener("input", () => {
themeWeights[id] = Number(slider.value);
const sh = sharePercents();
wrap.querySelectorAll(".selected-share").forEach((el, j) => {
el.textContent = sh[j] + "%";
});
});
const shareEl = document.createElement("span");
shareEl.className = "selected-share";
shareEl.textContent = shares[idx] + "%";
const rm = document.createElement("button");
rm.type = "button";
rm.className = "selected-remove";
rm.textContent = "×";
rm.setAttribute("aria-label", "remove");
rm.addEventListener("click", () => toggleTheme(id));
row.append(nameEl, slider, shareEl, rm);
wrap.appendChild(row);
});
const enough = selectedThemes.length >= 2;
$("generate-mix").disabled = !enough;
if (enough) {
$("mix-warn").classList.add("hidden");
} else {
$("mix-warn").textContent = t.mix_warn;
$("mix-warn").classList.remove("hidden");
}
}
$("theme-search").addEventListener("input", renderThemeList);

/* ---------- 生成 ---------- */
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
if (!r) return;
renderResult(r);
$("result").scrollIntoView({ behavior: "smooth", block: "start"});
});

$("generate-theme").addEventListener("click", () => {
if (!data || !singleThemeId || !singleVariant) return;
const r = DuelGen.generateVariant(data, singleThemeId, singleVariant);
if (!r) return;
renderResult(r);
$("result").scrollIntoView({ behavior: "smooth", block: "start"});
});

$("generate-mix").addEventListener("click", () => {
if (!data || selectedThemes.length < 2) return;
const weights = selectedThemes.map((id) => themeWeights[id] || 50);
const r = DuelGen.generateMix(data, selectedThemes.slice(), weights);
if (!r) return;
renderResult(r);
$("result").scrollIntoView({ behavior: "smooth", block: "start"});
});

$("redraw").addEventListener("click", drawNewHand);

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

const APP_VER = "20261130-3";
function fetchJson(url, retries) {
return fetch(url + "?v=" + APP_VER, retries < 2 ? { cache: "reload" } : undefined)
.then((res) => { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
.catch((e) => {
if (retries > 0) return new Promise((r) => setTimeout(r, 1200)).then(() => fetchJson(url, retries - 1));
throw e;
});
}

fetchJson("data.json", 2)
.then((d) => { baseData = d; data = d; renderThemeList(); renderSelected(); renderThemeList1(); renderSelected1(); renderVariants(); updateBanNote(); })
.catch(() => { $("generate").textContent = "data load error"; });

function loadEras() {
fetchJson("eras.json", 2)
.then((d) => { erasDoc = d; const b = $("era-preset-btn"); b.disabled = false; b.classList.remove("load-error"); renderEraUI(); })
.catch(() => {
const b = $("era-preset-btn");
b.disabled = false;
b.classList.add("load-error");
b.querySelector("span").textContent = "時代プリセット（読込失敗・タップで再試行）";
});
}
loadEras();
})();
