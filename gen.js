/* デュエルラボ 生成エンジン
 * ゲージ(0-100): weird=奇妙さ / gachi=ネタ↔ガチ / cohesion=テーマのまとまり / romance=ロマン度
 * 方式: generate=ゲージで組む / generateMix=テーマがっちゃんこ /
 *       generateVariant=テーマで組む（テーマを1つ選び、そのテーマの派生＝型から生成）
 * ブラウザでは window.DuelGen、Nodeでは module.exports として使う。
 * 同名上限は現行MD禁止・制限（2026-11-05発効、data.ban）に従う:
 * 禁止0枚（プールから除外済み）/ 制限1枚 / 準制限2枚 / 無制限3枚。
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

  const lerp = (a, b, t) => a + (b - a) * t;

  // そのカードの同名上限（禁止・制限リスト適用）。data.ban に無いカードは3枚。
  function capFor(data, id) {
    const b = data.ban;
    if (b && b[id] != null) return b[id];
    return 3;
  }

  function shuffled(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // 手札誘発として扱うカード。deck_themes の汎用パッケージ
  // hand_traps_and_staples_main のうち、手札から誘発する11種のパスコード。
  // パスコードは安定した識別子なので、ここに固定して使う。
  const HAND_TRAP_IDS = new Set([
    23434538, 14558127, 42141493, 84192580, 94145021, 59438930,
    97268402, 10045474, 52038441, 73642296, 27204311,
  ]);

  // テーマ核をアーキタイプ別に分ける。第2アーキタイプが「3種以上・核全体の2割以上」を
  // 占めるテーマは複合テーマとみなす（例：烙印＝Branded＋Despia、水精鱗・海皇＝Mermail＋Atlantean）。
  // アーキタイプ不明のカードは主アーキタイプ側に含める。
  function splitCore(data, theme) {
    const byArch = new Map();
    const noArch = [];
    for (const id of theme.cm) {
      const a = data.cards[id] && data.cards[id].a;
      if (!a) { noArch.push(id); continue; }
      if (!byArch.has(a)) byArch.set(a, []);
      byArch.get(a).push(id);
    }
    const ranked = [...byArch.entries()].sort((x, y) => y[1].length - x[1].length);
    const main = ranked.length ? ranked[0] : [null, []];
    let sub = null;
    if (ranked.length >= 2) {
      const cand = ranked[1];
      if (cand[1].length >= 3 && cand[1].length / Math.max(1, theme.cm.length) >= 0.2) {
        sub = { archetype: cand[0], ids: cand[1] };
      }
    }
    return {
      mainArchetype: main[0],
      mainIds: main[1].concat(noArch),
      sub,
      isComposite: !!sub,
    };
  }

  // 出張エンジン1パッケージの代表アーキタイプ（収録カードのアーキタイプは基本全枚一致。
  // 混在する場合は最頻のもの）。
  function engineArchetypeOf(data, pkg) {
    const cnt = new Map();
    for (const id of pkg) {
      const a = data.cards[id] && data.cards[id].a;
      if (a) cnt.set(a, (cnt.get(a) || 0) + 1);
    }
    let best = null, bestN = 0;
    for (const [a, n] of cnt) if (n > bestN) { best = a; bestN = n; }
    return best;
  }

  // 「テーマで組む」の派生（型）の一覧。そのテーマで実際に作れる型だけを返す。
  // 純構築 → 出張型（エンジン別）→ 混合型（複合テーマのみ）→ 誘発多め型 の順。
  function listVariants(data, themeId) {
    const theme = (data.themes || []).find((t) => t.id === themeId);
    if (!theme) return [];
    const out = [{ kind: "pure" }];
    (theme.en_packages || []).forEach((pkg, i) => {
      const archetype = engineArchetypeOf(data, pkg);
      if (archetype) out.push({ kind: "engine", engineIndex: i, archetype });
    });
    const split = splitCore(data, theme);
    if (split.isComposite) out.push({ kind: "mixed", archetype: split.sub.archetype });
    // カスタム型（テーマ固有の実在する組み方。データ側の cv をそのまま型にする）
    (theme.cv || []).forEach((v, i) => {
      out.push({ kind: "custom", index: i, ja: v.ja, en: v.en, dj: v.dj, de: v.de });
    });
    // 誘発多め型はテーマごとに無効化できる（dv に "handtrap" を含むテーマは出さない）
    if (!(theme.dv || []).includes("handtrap")) out.push({ kind: "handtrap" });
    return out;
  }

  function pickWeightedTheme(themes, target, rng) {
    // 極端側では選出プール自体を帯で絞る。
    // ガチ100（最上域）: ティア1相当（ガチ度90以上）だけ。中位は混ざらない。
    // ガチ90台: ティア1主体＋ティア2（80台）が少しだけ混ざる。
    // ネタ10以下: ガチ度15以下に絞る。中間域はガウス分布のまま。
    let pool = themes;
    let sigma = 24;
    let tier2Factor = 1;
    if (target >= 100) { pool = themes.filter((t) => t.g >= 90); sigma = 5; }
    else if (target >= 90) {
      pool = themes.filter((t) => t.g >= 80); sigma = 8; tier2Factor = 0.45;
    }
    else if (target <= 10) { pool = themes.filter((t) => t.g <= 15); sigma = 7; }
    if (!pool.length) pool = themes;
    let total = 0;
    const weights = pool.map((t) => {
      const d = (t.g - target) / sigma;
      let w = Math.exp(-d * d) * (0.7 + Math.min(t.cm.length, 12) / 20);
      if (tier2Factor !== 1 && t.g < 90) w *= tier2Factor;
      total += w;
      return w;
    });
    let r = rng() * total;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  // opts: { fixedThemeId, recipe }
  // recipe（型のレシピ）: { variant, coreIds, coreExtraIds, engineMode: "off"|"force",
  //   engineIndex, coreBudget, genericBias: "handtrap" }
  // レシピが無い場合は従来どおりゲージだけで動く（ゲージ方式／テーマ固定の旧経路）。
  function generate(data, gauges, seed, opts) {
    opts = opts || {};
    const fixedThemeId = opts.fixedThemeId || null;
    const recipe = opts.recipe || null;
    const rng = mulberry32(seed == null ? (Math.random() * 2 ** 31) | 0 : seed);
    const cards = data.cards;
    const weird = gauges.weird / 100, gachi = gauges.gachi / 100;
    const cohesion = gauges.cohesion / 100, romance = gauges.romance / 100;

    // テーマ固定モードでは選出を固定テーマに差し替える。
    // それ以外のパイプラインはゲージ方式と完全に共用する。
    const fixedTheme = fixedThemeId
      ? data.themes.find((t) => t.id === fixedThemeId)
      : null;
    const theme = fixedTheme || pickWeightedTheme(data.themes, gauges.gachi, rng);
    // レシピで核が差し替えられている場合（複合テーマの純構築など）はそちらを使う。
    const coreList = recipe && recipe.coreIds ? recipe.coreIds : theme.cm;

    /* ---------- メインデッキ 40枚 ---------- */
    const main = new Map(); // id -> copies
    let mainTotal = 0;
    const addMain = (id, want) => {
      if (mainTotal >= 40 || want <= 0) return 0;
      const cur = main.get(id) || 0;
      const n = Math.min(want, capFor(data, id) - cur, 40 - mainTotal);
      if (n <= 0) return 0;
      main.set(id, cur + n);
      mainTotal += n;
      return n;
    };
    const copiesFor = (strong) => {
      // ガチ側ほどキーカードを上限まで積む（ガチ0.9以上では核は常時フル投入）。
      // ネタ側は1〜2枚で散らす。実際の投入数は addMain/addExtra が制限でキャップする。
      if (strong && gachi >= 0.9) return 3;
      const r = rng();
      if (strong) return r < 0.55 + 0.4 * gachi ? 3 : 2;
      return r < 0.45 * gachi + 0.1 ? 2 : 1;
    };

    let coreCopies = 0, engineCopies = 0, genericCopies = 0, weirdCopies = 0;

    // テーマ核として積める最大枚数（禁止・制限の上限込み）。診断の充足度の分母に使う。
    // 出張エンジンは分母に数えない（エンジンの投入は充足度を上げる側だけに効く）。
    const coreMax = coreList.reduce((s, id) => s + capFor(data, id), 0);

    // 核の予算。レシピ指定があればそれを優先する。
    // テーマ固定（旧経路）では、核の予算自体をガチ度で絞る（組み方の本気度）。
    // 緩く組むと核の充足度が下がり、診断スコアもテーマの格から下がっていく。
    const coreBudgetBase = Math.round(lerp(10, 33, cohesion));
    const coreBudget = recipe && recipe.coreBudget != null
      ? recipe.coreBudget
      : fixedTheme
        ? Math.max(4, Math.round(coreBudgetBase * lerp(0.4, 1, gachi)))
        : coreBudgetBase;
    // 出張エンジン。レシピでは「入れない」か「指定パッケージを必ず入れる」かを決め打ちする。
    // 従来経路では、まとまりとガチさがある時だけ確率で入る
    // （テーマ固定の旧経路では「純度」の裏返しとして、まとまりが低いほど確率が上がる）。
    let enginePkg = null;
    if (recipe) {
      if (recipe.engineMode === "force") {
        enginePkg = (theme.en_packages || [])[recipe.engineIndex] || null;
      }
    } else if (theme.en_packages && theme.en_packages.length) {
      const engineOk = fixedTheme
        ? rng() < Math.max(0, 0.9 - cohesion)
        : cohesion > 0.25 && rng() < 0.75;
      if (engineOk) {
        enginePkg = theme.en_packages[Math.floor(rng() * theme.en_packages.length)];
      }
    }
    if (enginePkg) {
      for (const id of enginePkg) engineCopies += addMain(id, copiesFor(false));
    }
    // テーマ核
    for (const id of shuffled(coreList, rng)) {
      if (coreCopies + engineCopies >= coreBudget) break;
      coreCopies += addMain(id, copiesFor(true));
    }

    // テーマ固定の旧経路のみ：まとまりが低いほど他テーマの核が混ざる（混ぜ物枠）。
    // レシピ経路（型）では混ぜ物は使わない（混合は「混合型」が担当する）。
    let splashCopies = 0;
    if (fixedTheme && !recipe) {
      const splashTarget = Math.round((1 - cohesion) * 14);
      if (splashTarget > 0) {
        const others = shuffled(data.themes.filter((t) => t.id !== theme.id), rng);
        for (const t of others) {
          if (splashCopies >= splashTarget || mainTotal >= 40) break;
          for (const id of shuffled(t.cm, rng)) {
            if (splashCopies >= splashTarget || mainTotal >= 40) break;
            splashCopies += addMain(id, rng() < 0.4 ? 2 : 1);
          }
        }
      }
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
    // レシピが「誘発多め」の場合は、手札誘発を先に上限まで厚く積んでから通常の汎用で埋める。
    let handtrapCopies = 0;
    const genPoolAll = [...new Set([...(theme.gm || []), ...data.genMain])];
    if (recipe && recipe.genericBias === "handtrap") {
      const htPool = shuffled(genPoolAll.filter((id) => HAND_TRAP_IDS.has(id)), rng);
      for (const id of htPool) {
        if (mainTotal >= 40) break;
        const n = addMain(id, 3);
        genericCopies += n;
        handtrapCopies += n;
      }
    }
    const genPool = shuffled(genPoolAll, rng);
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
      const n = Math.min(want, capFor(data, id) - cur, 15 - extraTotal);
      if (n <= 0) return 0;
      extra.set(id, cur + n);
      extraTotal += n;
      return n;
    };
    let exCore = 0, exGeneric = 0, exWeird = 0;
    const exCoreBudget = Math.round(lerp(1, 10, cohesion));
    // レシピでエクストラ核が差し替えられている場合（複合テーマの純構築）はそちらを使う。
    const exCoreList = recipe && recipe.coreExtraIds ? recipe.coreExtraIds : (theme.cx || []);
    for (const id of shuffled(exCoreList, rng)) {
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
    // 汎用枠（手札誘発などの定番汎用）はガチ構築でも普通に入るので、枚数で薄めない。
    // 核の充足度は「そのテーマで積める最大枚数（制限込み）」と実績的な核枠26枚の
    // 小さい方を分母にするため、小さいテーマでも核が揃えばテーマのガチ度まで届く。
    const coreTotal = coreCopies + engineCopies;
    const coreSat = Math.min(1, coreTotal / Math.max(1, Math.min(26, coreMax)));
    const weirdShare = weirdCopies / 40;
    // 混ぜ物（他テーマの核）は本物のカードなので、混沌プールより軽い減点にする。
    // ゲージ方式では splashCopies は常に0で、従来の計算と一致する。
    const splashShare = splashCopies / 40;
    let score = theme.g * (0.3 + 0.7 * coreSat) - weirdShare * 55 - splashShare * 25 - romance * weirdShare * 12;
    score = Math.max(0, Math.min(100, Math.round(score)));

    const toList = (map) => [...map.entries()]
      .map(([id, n]) => ({ id: Number(id), n }))
      .sort((a, b) => b.n - a.n || a.id - b.id);

    return {
      mode: recipe ? "variant" : fixedTheme ? "theme" : "gauge",
      variant: recipe ? recipe.variant : null,
      theme: { id: theme.id, en: theme.en, ja: theme.ja, g: theme.g },
      coreIds: coreList.slice(),
      main: toList(main), extra: toList(extra),
      sat: coreSat,
      stats: {
        core: coreCopies + engineCopies, generic: genericCopies,
        weird: weirdCopies + splashCopies, splash: splashCopies,
        handtrap: handtrapCopies,
        exCore, exGeneric, exWeird,
      },
      score,
    };
  }

  /* ---------- テーマ固定＋ゲージ調整（旧経路・互換のため残置） ----------
   * 現在のUIは generateVariant（型方式）に移行済み。 */
  function generateTheme(data, themeId, gauges, seed) {
    const theme = (data.themes || []).find((t) => t.id === themeId);
    if (!theme) return null;
    return generate(data, gauges, seed, { fixedThemeId: themeId });
  }

  /* ---------- テーマで組む（派生＝型から生成） ----------
   * テーマを1つ選び、listVariants が返す型のレシピで生成する。ゲージは使わず、
   * 型ごとに内部の調整値（レシピ）を決め打ちして既存パイプラインに渡す。
   *   純構築     : 核を上限まで、出張なし。複合テーマでは主アーキタイプのみの核にする
   *   出張型     : 指定の出張エンジンを必ず入れる
   *   混合型     : 複合テーマの核を丸ごと使う（主＋副アーキタイプ）
   *   誘発多め型 : 核の枠を少し空け、手札誘発を上限まで厚く積む
   * 診断スコアは theme.g（テーマの格）が上限の式のままなので、弱いテーマの型は
   * 格相応のスコアになる（正直さは維持）。 */
  function generateVariant(data, themeId, variant, seed) {
    const theme = (data.themes || []).find((t) => t.id === themeId);
    if (!theme || !variant) return null;
    const split = splitCore(data, theme);
    let gauges, recipe;
    switch (variant.kind) {
      case "engine": {
        const pkg = (theme.en_packages || [])[variant.engineIndex];
        if (!pkg) return null;
        gauges = { weird: 5, gachi: 85, cohesion: 85, romance: 10 };
        recipe = {
          variant: { kind: "engine", engineIndex: variant.engineIndex, archetype: engineArchetypeOf(data, pkg) },
          engineMode: "force", engineIndex: variant.engineIndex,
        };
        break;
      }
      case "mixed": {
        if (!split.isComposite) return null;
        gauges = { weird: 5, gachi: 85, cohesion: 90, romance: 10 };
        recipe = {
          variant: { kind: "mixed", archetype: split.sub.archetype },
          engineMode: "off",
        };
        break;
      }
      case "handtrap": {
        gauges = { weird: 0, gachi: 85, cohesion: 90, romance: 5 };
        recipe = {
          variant: { kind: "handtrap" },
          engineMode: "off", coreBudget: 20, genericBias: "handtrap",
        };
        break;
      }
      case "custom": {
        const cv = (theme.cv || [])[variant.index];
        if (!cv) return null;
        gauges = { weird: 0, gachi: 90, cohesion: 100, romance: 10 };
        recipe = {
          variant: { kind: "custom", index: variant.index, ja: cv.ja, en: cv.en, dj: cv.dj, de: cv.de },
          engineMode: "off", coreIds: cv.cm, coreExtraIds: cv.cx,
        };
        break;
      }
      case "pure":
      default: {
        gauges = { weird: 0, gachi: 95, cohesion: 100, romance: 10 };
        recipe = { variant: { kind: "pure" }, engineMode: "off" };
        if (split.isComposite) {
          recipe.coreIds = split.mainIds;
          recipe.coreExtraIds = (theme.cx || []).filter((id) => {
            const a = data.cards[id] && data.cards[id].a;
            return !a || a === split.mainArchetype;
          });
        }
        break;
      }
    }
    return generate(data, gauges, seed, { fixedThemeId: themeId, recipe });
  }

  /* ---------- がっちゃんこ（テーマ複合）生成 ----------
   * ユーザーが選んだ2〜3テーマの核を、配分ウェイトに応じて減量して合体させる。
   * 残りは汎用で埋め、エクストラも各テーマの核から合体させる。
   * 同名上限はゲージ方式と同じく現行の禁止・制限に従う。 */
  function generateMix(data, themeIds, weights, seed) {
    const rng = mulberry32(seed == null ? (Math.random() * 2 ** 31) | 0 : seed);
    const themes = (themeIds || [])
      .map((id) => data.themes.find((t) => t.id === id))
      .filter(Boolean);
    if (!themes.length) return null;
    const ws = themes.map((_, i) => Math.max(1, (weights && weights[i]) || 1));
    const wsum = ws.reduce((a, b) => a + b, 0);
    const shares = ws.map((w) => w / wsum);
    const mixCopies = () => (rng() < 0.6 ? 3 : 2);

    /* ----- メイン 40枚 ----- */
    const main = new Map();
    let mainTotal = 0;
    const addMain = (id, want) => {
      if (mainTotal >= 40 || want <= 0) return 0;
      const cur = main.get(id) || 0;
      const n = Math.min(want, capFor(data, id) - cur, 40 - mainTotal);
      if (n <= 0) return 0;
      main.set(id, cur + n);
      mainTotal += n;
      return n;
    };

    const CORE_TARGET = 30;
    const themeCounts = themes.map(() => 0);
    let coreTotal = 0;
    const fillCore = (allocs, target) => {
      themes.forEach((t, i) => {
        for (const id of shuffled(t.cm, rng)) {
          if (themeCounts[i] >= allocs[i] || coreTotal >= target || mainTotal >= 40) break;
          const want = Math.min(mixCopies(), allocs[i] - themeCounts[i], target - coreTotal);
          const n = addMain(id, want);
          themeCounts[i] += n;
          coreTotal += n;
        }
      });
    };
    const baseAllocs = shares.map((s) => Math.max(4, Math.round(CORE_TARGET * s)));
    fillCore(baseAllocs, CORE_TARGET);
    // 小さいテーマで枠が余ったら他のテーマへ回し、核の総量を確保する
    fillCore(baseAllocs.map((a) => a + CORE_TARGET), CORE_TARGET);

    // 汎用（選択テーマの汎用＋全体汎用）
    let genericCopies = 0;
    const genPool = shuffled(
      [...new Set([...themes.flatMap((t) => t.gm || []), ...data.genMain])], rng);
    for (const id of genPool) {
      if (mainTotal >= 40) break;
      genericCopies += addMain(id, mixCopies());
    }
    // 最終手段：核の積み増し → 奇妙さプール
    let weirdCopies = 0;
    if (mainTotal < 40) fillCore(baseAllocs.map(() => 99), 40);
    const wpool = shuffled(data.weirdMain, rng);
    let fi = 0;
    while (mainTotal < 40 && fi < wpool.length) weirdCopies += addMain(wpool[fi++], 1);

    /* ----- エクストラ 15枚 ----- */
    const extra = new Map();
    let extraTotal = 0;
    const addExtra = (id, want) => {
      if (extraTotal >= 15 || want <= 0) return 0;
      const cur = extra.get(id) || 0;
      const n = Math.min(want, capFor(data, id) - cur, 15 - extraTotal);
      if (n <= 0) return 0;
      extra.set(id, cur + n);
      extraTotal += n;
      return n;
    };
    const EX_CORE_TARGET = 11;
    let exCoreTotal = 0;
    themes.forEach((t, i) => {
      const alloc = Math.round(EX_CORE_TARGET * shares[i]);
      let added = 0;
      for (const id of shuffled(t.cx || [], rng)) {
        if (added >= alloc || extraTotal >= 15) break;
        added += addExtra(id, rng() < 0.2 ? 2 : 1);
      }
      exCoreTotal += added;
    });
    let exGeneric = 0;
    const exGenPool = shuffled(
      [...new Set([...data.genExtra, ...data.themes.flatMap((t) => t.cx || [])])], rng);
    for (const id of exGenPool) {
      if (extraTotal >= 15) break;
      exGeneric += addExtra(id, 1);
    }
    let exWeird = 0;
    const exW = shuffled(data.weirdExtra, rng);
    let gi = 0;
    while (extraTotal < 15 && gi < exW.length) exWeird += addExtra(exW[gi++], 1);

    /* ----- 診断（ゲージ方式と同じ考え方：核の充足度×テーマのガチ度加重平均） ----- */
    const coreMaxCombined = themes.reduce(
      (s, t) => s + t.cm.reduce((a, id) => a + capFor(data, id), 0), 0);
    const coreSat = Math.min(1, coreTotal / Math.max(1, Math.min(30, coreMaxCombined)));
    const wG = coreTotal > 0
      ? themes.reduce((s, t, i) => s + t.g * themeCounts[i], 0) / coreTotal
      : themes.reduce((s, t) => s + t.g, 0) / themes.length;
    let score = wG * (0.3 + 0.7 * coreSat) - (weirdCopies / 40) * 55;
    score = Math.max(0, Math.min(100, Math.round(score)));

    const toList = (map) => [...map.entries()]
      .map(([id, n]) => ({ id: Number(id), n }))
      .sort((a, b) => b.n - a.n || a.id - b.id);

    return {
      mode: "mix",
      theme: { id: themes[0].id, en: themes[0].en, ja: themes[0].ja, g: themes[0].g },
      themes: themes.map((t, i) => ({
        id: t.id, en: t.en, ja: t.ja, g: t.g, copies: themeCounts[i],
      })),
      coreIds: [...new Set(themes.flatMap((t) => t.cm))],
      main: toList(main), extra: toList(extra),
      stats: {
        core: coreTotal, generic: genericCopies, weird: weirdCopies,
        themeCounts: themes.map((t, i) => ({ id: t.id, n: themeCounts[i] })),
        exCore: exCoreTotal, exGeneric, exWeird,
      },
      score,
    };
  }

  /* ---------- 初手シミュレーション ----------
   * 初動率 = 初手5枚にテーマ核カード（coreIds）が1枚以上来る確率。
   * 事故率 = 核が1枚も来ない確率。多数回ドローの実測で出す。 */
  function expandMain(mainList) {
    const arr = [];
    for (const c of mainList) for (let i = 0; i < c.n; i++) arr.push(c.id);
    return arr;
  }

  function drawHand(mainList, seed) {
    const rng = mulberry32(seed == null ? (Math.random() * 2 ** 31) | 0 : seed);
    const deck = expandMain(mainList);
    const k = Math.min(5, deck.length);
    for (let i = 0; i < k; i++) {
      const j = i + Math.floor(rng() * (deck.length - i));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck.slice(0, k);
  }

  function simulate(mainList, coreIds, trials, seed) {
    const n = trials || 1000;
    const rng = mulberry32(seed == null ? (Math.random() * 2 ** 31) | 0 : seed);
    const coreSet = new Set(coreIds || []);
    const base = expandMain(mainList);
    const coreCopies = base.reduce((s, id) => s + (coreSet.has(id) ? 1 : 0), 0);
    let starter = 0;
    for (let t = 0; t < n; t++) {
      const deck = base.slice();
      let hit = false;
      const k = Math.min(5, deck.length);
      for (let i = 0; i < k; i++) {
        const j = i + Math.floor(rng() * (deck.length - i));
        [deck[i], deck[j]] = [deck[j], deck[i]];
        if (coreSet.has(deck[i])) hit = true;
      }
      if (hit) starter++;
    }
    return {
      trials: n,
      coreCopies,
      starterRate: Math.round((starter / n) * 1000) / 10,
      brickRate: Math.round(((n - starter) / n) * 1000) / 10,
    };
  }

  const api = { generate, generateMix, generateTheme, generateVariant, listVariants, drawHand, simulate, mulberry32 };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.DuelGen = api;
})(typeof window !== "undefined" ? window : globalThis);
