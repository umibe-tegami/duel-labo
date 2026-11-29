/* デュエルラボ 生成エンジン
 * ゲージ(0-100): weird=奇妙さ / gachi=ネタ↔ガチ / cohesion=テーマのまとまり / romance=ロマン度
 * ブラウザでは window.DuelGen、Nodeでは module.exports として使う。
 * 同名上限は一律3枚（現行MD禁止・制限はデータ基盤に無いため、テーマ核と汎用は
 * 実デッキ由来＝適法な前提。その旨はUIとREADMEに明記）。
 */
(function (global) {
  "use strict";

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const CAP = 3;
  const lerp = (a, b, t) => a + (b - a) * t;

  function shuffled(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function pickWeightedTheme(themes, target, rng) {
    const sigma = 24;
    let total = 0;
    const weights = themes.map((t) => {
      const d = (t.g - target) / sigma;
      const w = Math.exp(-d * d) * (0.7 + Math.min(t.cm.length, 12) / 20);
      total += w;
      return w;
    });
    let r = rng() * total;
    for (let i = 0; i < themes.length; i++) {
      r -= weights[i];
      if (r <= 0) return themes[i];
    }
    return themes[themes.length - 1];
  }

  function generate(data, gauges, seed) {
    const rng = mulberry32(seed == null ? (Math.random() * 2 ** 31) | 0 : seed);
    const cards = data.cards;
    const weird = gauges.weird / 100, gachi = gauges.gachi / 100;
    const cohesion = gauges.cohesion / 100, romance = gauges.romance / 100;

    const theme = pickWeightedTheme(data.themes, gauges.gachi, rng);

    /* ---------- メインデッキ 40枚 ---------- */
    const main = new Map(); // id -> copies
    let mainTotal = 0;
    const addMain = (id, want) => {
      if (mainTotal >= 40 || want <= 0) return 0;
      const cur = main.get(id) || 0;
      const n = Math.min(want, CAP - cur, 40 - mainTotal);
      if (n <= 0) return 0;
      main.set(id, cur + n);
      mainTotal += n;
      return n;
    };
    const copiesFor = (strong) => {
      // ガチ側ほどキーカードを3枚積む。ネタ側は1〜2枚で散らす。
      const r = rng();
      if (strong) return r < 0.55 + 0.4 * gachi ? 3 : 2;
      return r < 0.45 * gachi + 0.1 ? 2 : 1;
    };

    let coreCopies = 0, engineCopies = 0, genericCopies = 0, weirdCopies = 0;

    // 出張エンジン（まとまりとガチさがある時だけ、予算内）
    const coreBudget = Math.round(lerp(10, 33, cohesion));
    if (theme.en_packages && theme.en_packages.length && cohesion > 0.25 && rng() < 0.75) {
      const pkg = theme.en_packages[Math.floor(rng() * theme.en_packages.length)];
      for (const id of pkg) engineCopies += addMain(id, copiesFor(false));
    }
    // テーマ核
    for (const id of shuffled(theme.cm, rng)) {
      if (coreCopies + engineCopies >= coreBudget) break;
      coreCopies += addMain(id, copiesFor(true));
    }

    // 残り枠を「奇妙さ」で 汎用 vs テーマ外 に分配
    let rest = 40 - mainTotal;
    const weirdTarget = Math.round(rest * weird * 0.92);
    const weirdPool = shuffled(data.weirdMain, rng);
    const bigPool = weirdPool.filter((id) => (cards[id] && cards[id].atk || 0) >= 2500);
    let wi = 0, bi = 0;
    while (weirdCopies < weirdTarget && mainTotal < 40) {
      let id;
      if (romance > 0.3 && bigPool.length && rng() < romance) {
        id = bigPool[bi++ % bigPool.length];
      } else {
        id = weirdPool[wi++];
        if (id === undefined) break;
      }
      weirdCopies += addMain(id, rng() < 0.12 ? 2 : 1);
    }

    // 汎用（テーマ別汎用＋全体汎用）
    const genPool = shuffled([...new Set([...(theme.gm || []), ...data.genMain])], rng);
    for (const id of genPool) {
      if (mainTotal >= 40) break;
      genericCopies += addMain(id, copiesFor(true));
    }
    // それでも足りなければ別テーマの核を少し混ぜ（出張の事故感）、最後は奇妙さプールで埋める
    if (mainTotal < 40) {
      const others = shuffled(data.themes.filter((t) => t.id !== theme.id), rng);
      for (const t of others.slice(0, 3)) {
        for (const id of shuffled(t.cm, rng)) {
          if (mainTotal >= 40) break;
          weirdCopies += addMain(id, 1);
        }
        if (mainTotal >= 40) break;
      }
    }
    let fi = 0;
    while (mainTotal < 40 && fi < weirdPool.length) {
      weirdCopies += addMain(weirdPool[fi++], 1);
    }

    /* ---------- エクストラデッキ 15枚 ---------- */
    const extra = new Map();
    let extraTotal = 0;
    const addExtra = (id, want) => {
      if (extraTotal >= 15 || want <= 0) return 0;
      const cur = extra.get(id) || 0;
      const n = Math.min(want, CAP - cur, 15 - extraTotal);
      if (n <= 0) return 0;
      extra.set(id, cur + n);
      extraTotal += n;
      return n;
    };
    let exCore = 0, exGeneric = 0, exWeird = 0;
    const exCoreBudget = Math.round(lerp(1, 10, cohesion));
    for (const id of shuffled(theme.cx || [], rng)) {
      if (exCore >= exCoreBudget) break;
      exCore += addExtra(id, gachi > 0.6 && rng() < 0.4 ? 2 : 1);
    }
    const exRest = 15 - extraTotal;
    const exWeirdTarget = Math.round(exRest * weird * 0.9);
    const exWeirdPool = shuffled(data.weirdExtra, rng);
    const exBig = exWeirdPool.filter((id) => (cards[id] && cards[id].atk || 0) >= 2800);
    let ei = 0, eb = 0;
    while (exWeird < exWeirdTarget && extraTotal < 15) {
      let id;
      if (romance > 0.3 && exBig.length && rng() < romance) id = exBig[eb++ % exBig.length];
      else { id = exWeirdPool[ei++]; if (id === undefined) break; }
      exWeird += addExtra(id, 1);
    }
    // 汎用エクストラ＋他テーマのエクストラ核
    const exGenPool = shuffled([...new Set([
      ...data.genExtra,
      ...data.themes.flatMap((t) => t.cx || []),
    ])], rng);
    for (const id of exGenPool) {
      if (extraTotal >= 15) break;
      if (theme.cx && theme.cx.includes(id)) continue;
      exGeneric += addExtra(id, 1);
    }
    let gi = 0;
    while (extraTotal < 15 && gi < exWeirdPool.length) exWeird += addExtra(exWeirdPool[gi++], 1);

    /* ---------- 診断 ---------- */
    const coreShare = (coreCopies + engineCopies) / 40;
    const genShare = genericCopies / 40;
    const weirdShare = weirdCopies / 40;
    let score = theme.g * (0.3 + 0.7 * coreShare) + genShare * 14 - weirdShare * 48 - romance * weirdShare * 12;
    score = Math.max(0, Math.min(100, Math.round(score)));

    const toList = (map) => [...map.entries()]
      .map(([id, n]) => ({ id: Number(id), n }))
      .sort((a, b) => b.n - a.n || a.id - b.id);

    return {
      theme: { id: theme.id, en: theme.en, ja: theme.ja, g: theme.g },
      main: toList(main), extra: toList(extra),
      stats: {
        core: coreCopies + engineCopies, generic: genericCopies, weird: weirdCopies,
        exCore, exGeneric, exWeird,
      },
      score,
    };
  }

  const api = { generate, mulberry32 };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.DuelGen = api;
})(typeof window !== "undefined" ? window : globalThis);
