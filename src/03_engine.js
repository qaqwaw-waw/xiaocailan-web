  /* ------------------------------------------------------------------ *
   *  菜品气质、分类、像素小画
   * ------------------------------------------------------------------ */
  function traitsForDish(dish) {
    var meta = (dish && dish.meta) || {};
    var n = [dish && dish.name || ""].concat(meta.i || []).join(" ");
    var warm = /(汤|粥|面|粉|锅|炖|煲|麻辣烫|米线|馄饨|云吞|饺子|水饺|砂锅|冒菜|羹|饭|炒|焖|铁板|烤肉|咖喱|锅巴|热|包子|小笼|烫|煮|烤|饼|馍|油条|烧卖)/.test(n);
    var cold = /(凉皮|凉面|冷面|沙拉|轻食|寿司|刺身|冰|凉菜|凉拌|三明治|饭团|冷饮|酸奶|凉粉|水果|豆花|甜品|布丁|双皮奶|姜撞奶|杨枝甘露|大福|雪媚娘|糯米糍|驴打滚|抹茶)/.test(n);
    var spicy = /(辣|麻|川|湘|水煮|冒菜|火锅|串串|钵钵鸡|酸辣|剁椒|椒麻|红油|重口)/.test(n);
    var fried = /(炸|烤|煎|汉堡|披萨|薯条|烧烤|油条|锅贴|煎饼|铁板|红烧|糖醋|干锅|锅包肉|小贝|酥|肉夹馍|火烧)/.test(n);
    var light = /(粥|汤|面|粉|米线|馄饨|云吞|饺子|水饺|沙拉|轻食|三明治|寿司|蒸|煮|清炒|青菜|豆腐|蒸蛋|白灼|清汤|素|时蔬|西兰花|黄瓜|水果|酸奶|布丁)/.test(n);
    var rice = /(饭|盖饭|炒饭|拌饭|煲仔饭|焖饭|咖喱饭|便当|寿司|糍粑)/.test(n);
    return { warm: warm && !cold, cold: cold, spicy: spicy, fried: fried, light: light, rice: rice, group: dishGroup(dish) };
  }
  function dishGroup(dish) {
    var n = String((dish && dish.name) || "");
    if (/(拿铁|奶茶|咖啡|果汁|饮料|奶昔|冰沙|豆浆)/.test(n)) return "drink";
    if (/(蛋糕|提拉米苏|巴斯克|蛋挞|司康|布丁|双皮奶|姜撞奶|杨枝甘露|桂花糕|绿豆糕|驴打滚|荷花酥|糖葫芦|鸡蛋仔|蛋卷|铜锣烧|曲奇|肉松小贝|蛋黄酥|糯米糍|雪媚娘|华夫|泡芙|水果捞|肉桂卷|大福|班戟|汤圆|糖水|冰淇淋|雪糕|丸子（甜）)/.test(n)) return "dessert";
    if (/(面|粉|米线|馄饨|云吞|粉丝|粉条|豆腐脑)/.test(n)) return "noodle";
    if (/(饭|寿司)/.test(n)) return "rice";
    if (/(汤|粥|羹|锅|煲|麻辣烫|冒菜|豆浆|胡辣汤|关东煮)/.test(n)) return "soup";
    if (/(饺子|水饺|包子|小笼|生煎|馒头|花卷|烧卖|烧麦|锅贴|灌饼|馅饼|菜盒|肉夹馍|馍|火烧|烧饼|煎饼|窝头|可颂|贝果)/.test(n)) return "dough";
    if (/(沙拉|轻食|三明治|吐司|青菜|西兰花|凉拌|时蔬|生菜|水果)/.test(n)) return "light";
    if (/(汉堡|披萨|炸鸡|薯条|烤串|串串|串|烧烤|炸|烤肉|热狗)/.test(n)) return "fast";
    return "dish";
  }
  function glyphHtml(dish) {
    var g = dishGroup(dish);
    return '<span class="dish-glyph g-' + g + '" aria-hidden="true"><canvas width="64" height="64" data-glyph="' + g + '"></canvas></span>';
  }
  function paintGlyph(canvas, group) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var g = group || "dish";
    var size = Math.max(canvas.width || 64, canvas.height || 64);
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.scale(size / 64, size / 64);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    var INK = "#33261f";
    var CREAM = "#fff4da", MUSTARD = "#f4b942", TOMATO = "#e2664a", LEAF = "#5b9f63", DEEP = "#376a41", BROWN = "#8b5a3c", WHITE = "#fffaf0", PINK = "#f2a9b5";
    function fs(color) { ctx.fillStyle = color; ctx.fill(); ctx.stroke(); }
    function rr(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
    }
    function steam(x, y0, y1) {
      ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.globalAlpha = 0.45;
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.bezierCurveTo(x - 4, y0 - 4, x + 4, y0 - 7, x, y1); ctx.stroke(); ctx.restore();
    }
    function face(cx, cy, gap, smile) {
      ctx.save(); ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(cx - gap, cy, 2.1, 0, Math.PI * 2); ctx.arc(cx + gap, cy, 2.1, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(cx, cy + smile, gap * 0.8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); ctx.restore();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;

    if (g === "noodle") {
      steam(24, 18, 8); steam(41, 16, 6);
      // 碗
      ctx.beginPath(); ctx.moveTo(7, 35); ctx.lineTo(57, 35); ctx.bezierCurveTo(54, 54, 10, 54, 7, 35); ctx.closePath(); fs("#f0a06c");
      // 面条
      ctx.save(); ctx.strokeStyle = "#f4b942"; ctx.lineWidth = 3.8;
      [17, 25, 33, 41].forEach(function (x) { ctx.beginPath(); ctx.moveTo(x - 1, 21); ctx.bezierCurveTo(x + 5, 25, x - 4, 29, x + 2, 35); ctx.stroke(); });
      ctx.restore();
      // 筷子
      ctx.save(); ctx.strokeStyle = BROWN; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(38, 8); ctx.lineTo(57, 30); ctx.moveTo(45, 6); ctx.lineTo(62, 27); ctx.stroke(); ctx.restore();
      // 碗沿
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(5, 35); ctx.lineTo(59, 35); ctx.stroke(); ctx.lineWidth = 3.2;
      face(32, 43, 8, 2);
    } else if (g === "rice") {
      steam(26, 20, 9); steam(40, 18, 8);
      ctx.beginPath(); ctx.ellipse(32, 48, 26, 10, 0, 0, Math.PI * 2); fs("#e7c58c");
      ctx.beginPath(); ctx.moveTo(12, 47); ctx.bezierCurveTo(9, 24, 55, 24, 52, 47); ctx.closePath(); fs(WHITE);
      ctx.save(); ctx.fillStyle = "#e7d2a8";
      [[19, 36], [26, 30], [41, 34], [45, 42], [20, 44], [37, 26]].forEach(function (p) { ctx.beginPath(); ctx.ellipse(p[0], p[1], 2, 1.2, 0.5, 0, Math.PI * 2); ctx.fill(); });
      ctx.restore();
      ctx.beginPath(); ctx.arc(32, 33, 6, 0, Math.PI * 2); fs(TOMATO);
      ctx.beginPath(); ctx.moveTo(42, 30); ctx.quadraticCurveTo(49, 26, 50, 33); ctx.quadraticCurveTo(44, 34, 42, 30); ctx.closePath(); fs(LEAF);
      face(32, 43, 8, 2);
    } else if (g === "soup") {
      steam(22, 20, 8); steam(32, 18, 6); steam(42, 20, 8);
      ctx.save(); ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(8, 40, 5, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
      ctx.beginPath(); ctx.arc(56, 40, 5, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke(); ctx.restore();
      ctx.beginPath(); ctx.moveTo(8, 31); ctx.lineTo(56, 31); ctx.bezierCurveTo(54, 56, 10, 56, 8, 31); ctx.closePath(); fs(TOMATO);
      ctx.beginPath(); ctx.ellipse(32, 32, 24, 6, 0, 0, Math.PI * 2); fs("#f6d48a");
      ctx.save();
      ctx.fillStyle = LEAF; ctx.beginPath(); ctx.ellipse(24, 32, 4, 2.2, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(41, 31, 3.2, 2, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = TOMATO; ctx.beginPath(); ctx.arc(33, 33, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      face(32, 43, 8, 2);
    } else if (g === "dough") {
      steam(25, 18, 8); steam(39, 17, 7);
      ctx.beginPath(); ctx.moveTo(7, 42); ctx.quadraticCurveTo(17, 21, 32, 18); ctx.quadraticCurveTo(47, 21, 57, 42); ctx.quadraticCurveTo(32, 53, 7, 42); ctx.closePath(); fs("#f3d79c");
      ctx.save(); ctx.lineWidth = 2.4;
      [19, 25, 32, 39, 45].forEach(function (x) { ctx.beginPath(); ctx.moveTo(x, x === 32 ? 21 : 22); ctx.lineTo(x + (x - 32) * -0.1, 29); ctx.stroke(); });
      ctx.restore();
      face(32, 40, 9, 1);
    } else if (g === "light") {
      // 沙拉碗：菜叶和番茄
      ctx.save();
      [[22, 27, -0.7], [32, 23, 0], [42, 27, 0.7]].forEach(function (p) {
        ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(p[2]); ctx.beginPath(); ctx.ellipse(0, 0, 9, 12, 0, 0, Math.PI * 2); fs(p[0] === 32 ? "#79b36f" : LEAF); ctx.restore();
      });
      ctx.restore();
      ctx.beginPath(); ctx.arc(40, 33, 4.2, 0, Math.PI * 2); fs(TOMATO);
      ctx.beginPath(); ctx.moveTo(8, 36); ctx.lineTo(56, 36); ctx.bezierCurveTo(52, 55, 12, 55, 8, 36); ctx.closePath(); fs(WHITE);
      ctx.save(); ctx.strokeStyle = LEAF; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(15, 44); ctx.quadraticCurveTo(32, 50, 49, 44); ctx.stroke(); ctx.restore();
      face(32, 43, 8, 1);
    } else if (g === "fast") {
      // 底层小面包
      rr(12, 42, 40, 9, 3); fs(MUSTARD);
      // 肉饼
      rr(9, 35, 46, 9, 3); fs(BROWN);
      // 芝士
      ctx.beginPath(); ctx.moveTo(9, 32); ctx.lineTo(55, 32); ctx.lineTo(50, 41); ctx.lineTo(30, 38); ctx.lineTo(22, 43); ctx.closePath(); fs("#f9d76b");
      // 顶层小面包
      ctx.beginPath(); ctx.moveTo(10, 32); ctx.bezierCurveTo(8, 7, 56, 7, 54, 32); ctx.closePath(); fs(MUSTARD);
      ctx.save(); ctx.fillStyle = WHITE;
      [[26, 20, -0.5], [36, 17, 0.3], [43, 23, 0.5], [20, 26, 0.2]].forEach(function (p) { ctx.beginPath(); ctx.ellipse(p[0], p[1], 2.6, 1.3, p[2], 0, Math.PI * 2); ctx.fill(); });
      ctx.restore();
    } else if (g === "dessert") {
      // 纸杯
      ctx.beginPath(); ctx.moveTo(18, 37); ctx.lineTo(46, 37); ctx.lineTo(42, 56); ctx.lineTo(22, 56); ctx.closePath(); fs(PINK);
      ctx.save(); ctx.strokeStyle = "#c97a8a"; ctx.lineWidth = 2.2;
      [24, 32, 40].forEach(function (x) { ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x + (32 - x) * 0.25, 53); ctx.stroke(); });
      ctx.restore();
      // 奶油顶
      ctx.beginPath(); ctx.moveTo(16, 38); ctx.bezierCurveTo(12, 30, 20, 24, 23, 24); ctx.bezierCurveTo(23, 12, 39, 10, 41, 20); ctx.bezierCurveTo(50, 19, 53, 30, 48, 38); ctx.closePath(); fs(CREAM);
      // 樱桃
      ctx.beginPath(); ctx.arc(31, 14, 5, 0, Math.PI * 2); fs(TOMATO);
      ctx.save(); ctx.strokeStyle = DEEP; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(32, 9); ctx.quadraticCurveTo(36, 5, 39, 7); ctx.stroke(); ctx.restore();
      // 彩针
      ctx.save(); ctx.lineWidth = 2.4;
      ctx.strokeStyle = TOMATO; ctx.beginPath(); ctx.moveTo(22, 32); ctx.lineTo(25, 30); ctx.stroke();
      ctx.strokeStyle = LEAF; ctx.beginPath(); ctx.moveTo(37, 29); ctx.lineTo(40, 31); ctx.stroke();
      ctx.strokeStyle = "#86bccb"; ctx.beginPath(); ctx.moveTo(28, 34); ctx.lineTo(30, 35); ctx.stroke(); ctx.restore();
    } else if (g === "drink") {
      // 吸管
      ctx.save(); ctx.strokeStyle = TOMATO; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(38, 24); ctx.lineTo(45, 5); ctx.stroke(); ctx.restore();
      // 杯身
      ctx.beginPath(); ctx.moveTo(16, 24); ctx.lineTo(48, 24); ctx.lineTo(43, 56); ctx.lineTo(21, 56); ctx.closePath(); fs(WHITE);
      // 奶茶
      ctx.save(); ctx.fillStyle = "#efc58f"; ctx.beginPath(); ctx.moveTo(19, 30); ctx.lineTo(45, 30); ctx.lineTo(41, 52); ctx.lineTo(23, 52); ctx.closePath(); ctx.fill(); ctx.restore();
      // 珍珠
      ctx.save(); ctx.fillStyle = BROWN;
      [[26, 49], [32, 50], [38, 48], [29, 44], [36, 43]].forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 2.6, 0, Math.PI * 2); ctx.fill(); });
      ctx.restore();
      // 杯口 + 盖
      ctx.beginPath(); ctx.moveTo(16, 24); ctx.lineTo(48, 24); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(13, 24); ctx.bezierCurveTo(15, 16, 22, 19, 24, 14); ctx.quadraticCurveTo(32, 8, 40, 14); ctx.bezierCurveTo(42, 19, 49, 16, 51, 24); ctx.closePath(); fs("#fff4da");
      // 小手
      face(32, 37, 6, 1);
    } else {
      // 一盘热菜
      ctx.beginPath(); ctx.ellipse(32, 47, 27, 10, 0, 0, Math.PI * 2); fs(WHITE);
      steam(24, 22, 9); steam(40, 21, 8);
      ctx.beginPath(); ctx.moveTo(15, 44); ctx.bezierCurveTo(14, 24, 50, 24, 49, 44); ctx.quadraticCurveTo(32, 51, 15, 44); ctx.closePath(); fs("#e9a05e");
      ctx.save();
      ctx.fillStyle = TOMATO; ctx.beginPath(); ctx.arc(25, 36, 4, 0, Math.PI * 2); ctx.arc(40, 39, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = LEAF; ctx.beginPath(); ctx.ellipse(33, 32, 5, 2.6, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(37, 44, 4, 2.2, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      face(32, 44, 8, 1);
    }
    ctx.restore();
  }
  function paintGlyphs(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var canvases = scope.querySelectorAll ? Array.prototype.slice.call(scope.querySelectorAll("canvas[data-glyph]")) : [];
    if (scope.matches && scope.matches("canvas[data-glyph]") && canvases.indexOf(scope) === -1) canvases.push(scope);
    canvases.forEach(function (c) {
      var group = c.getAttribute("data-glyph");
      if (c.getAttribute("data-painted") === group) return;
      paintGlyph(c, group);
      c.setAttribute("data-painted", group);
    });
  }

  /* ------------------------------------------------------------------ *
   *  菜单、菜本、小菜蓝 → 候选菜与推荐
   * ------------------------------------------------------------------ */
  function libraryCandidate(raw) {
    return { id: "lib:" + raw.n, source: "lib", name: raw.n, slots: raw.s.slice(), meta: { i: raw.i.slice(), r: raw.r, x: raw.x.slice() } };
  }
  function homeCandidate(dish) {
    return { id: "home:" + dish.id, source: "home", dishId: dish.id, name: dish.name, slots: dish.slots.slice(), meta: {} };
  }
  function buildPantryIndex() {
    var idx = {};
    (state.pantryItems || []).forEach(function (it) {
      var c = it.canon || canonPantry(it.name);
      if (!c) return;
      if (!idx[c]) idx[c] = { canonical: c, names: [], urgent: false };
      var rec = idx[c];
      if (rec.names.indexOf(it.name) === -1) rec.names.push(it.name);
      if (it.urgent) rec.urgent = true;
    });
    return idx;
  }
  function pantryCanonicalsForCandidate(cand) {
    var meta = cand.meta || {};
    var out = [];
    if (meta.i && meta.i.length) {
      meta.i.forEach(function (ing) { var c = canonPantry(ing); if (c && out.indexOf(c) === -1) out.push(c); });
      return out;
    }
    var n = String(cand.name || "");
    PANTRY_GROUPS.forEach(function (g) {
      var hit = g[1].some(function (alias) { return alias.length >= 2 && n.indexOf(alias) !== -1; });
      if (hit && out.indexOf(g[0]) === -1) out.push(g[0]);
    });
    return out;
  }
  function pantryMatchFor(cand, index) {
    var idx = index || state._pantryIndex || {};
    var hits = [];
    pantryCanonicalsForCandidate(cand).forEach(function (c) { if (idx[c]) hits.push(idx[c]); });
    var urgent = false;
    hits.forEach(function (h) { if (h.urgent) urgent = true; });
    return { hits: hits, urgent: urgent };
  }

  /* 根据当前饭点、模式（mix = 常吃 + 新菜；explore = 只看新菜）构建候选 */
  function buildCandidates(slot, mode) {
    var ids = state.settings.restrictions || [];
    var customs = state.settings.customAvoid || [];
    state._pantryIndex = buildPantryIndex();
    var homeAll = state.dishes.map(homeCandidate);
    var homeNames = {};
    homeAll.forEach(function (c) { homeNames[c.name] = true; });
    var homeForSlot = homeAll.filter(function (c) { return c.slots.indexOf(slot) !== -1; });
    var homeAllowed = homeForSlot.filter(function (c) { return !blockedByAvoid(c, ids, customs); });
    var libForSlotAll = DISH_LIB.map(libraryCandidate).filter(function (c) { return c.slots.indexOf(slot) !== -1 && !homeNames[c.name]; });
    var libAllowed = libForSlotAll.filter(function (c) { return !blockedByAvoid(c, ids, customs); });
    var homeBlockedCount = homeAll.filter(function (c) { return blockedByAvoid(c, ids, customs); }).length;
    var libBlockedCount = libForSlotAll.length - libAllowed.length;
    state.blockedCount = homeBlockedCount + libBlockedCount;
    state.explorePoolSize = libAllowed.length;
    state.mixPoolSize = homeAllowed.length + libAllowed.length;
    var pool = [];
    var note = "";
    var actualMode = mode === "explore" ? "explore" : "mix";
    if (actualMode === "explore") {
      pool = libAllowed;
      if (!pool.length) { pool = homeAllowed.concat(libAllowed); actualMode = "mix"; note = "今天没有别的新菜了，先看看这些。"; }
    } else {
      pool = homeAllowed.concat(libAllowed);
    }
    if (!pool.length) {
      note = ids.length || customs.length ? "忌口卡得有点严，这顿没有能推荐的菜。去「忌口」里放宽一点试试。" : "菜本还是空的，先去「我的菜单」添几道爱吃的。";
    }
    return { pool: pool, mode: actualMode, note: note };
  }

  function computeSuggestions(pool, round) {
    var slot = activeSlot();
    if (!pool || !pool.length) { state.suggestions = []; return []; }
    var wk = state.weather && state.weather.kind ? state.weather.kind : "";
    var favs = state.settings.favs || [];
    var idx = state._pantryIndex || {};
    var scored = pool.map(function (cand, i) {
      var t = traitsForDish(cand);
      var f = pantryMatchFor(cand, idx);
      var noise = hashSeed(String(cand.id) + "|" + state.dateStr + "|" + slot + "|" + round);
      var score = 44 + noise * 22;
      if (f.hits.length) {
        // 小菜蓝优先：能用到现成食材的菜，明显排在用不上的菜前面
        score += 70 + Math.min(3, f.hits.length) * 20;
        if (f.urgent) score += 12;
      }
      var last = lastLogForName(cand.name, state.logs);
      var days = last ? (Date.now() - parseTime(last.eatenAt)) / 86400000 : Infinity;
      if (!last) score += 10;
      else if (days < 0.8) score -= 55;
      else if (days < 2) score -= 30;
      else if (days < 4) score -= 10;
      else if (days >= 7) score += 6;
      if (last && last.mealSlot === slot && days < 1.6) score -= 8;
      if (wk === "hot") {
        if (t.cold) score += 18;
        if (t.warm) score -= 4;
        if (t.spicy) score -= 8;
        if (t.fried) score -= 4;
        if (t.light) score += 6;
      } else if (wk === "cold") {
        if (t.warm) score += 16;
        if (t.spicy) score += 4;
        if (t.cold) score -= 14;
        if (t.light) score += 2;
      } else if (wk === "rain" || wk === "snow") {
        if (t.warm) score += 16;
        if (t.cold) score -= 12;
        if (t.light) score += 2;
      } else if (wk === "mild") {
        if (t.light) score += 4;
      }
      if (slot === "breakfast") {
        if (t.light) score += 5;
        if (t.fried) score -= 4;
        if (t.spicy) score -= 8;
      } else if (slot === "lunch") {
        if (t.rice) score += 4;
        if (t.fried) score += 3;
      } else if (slot === "tea") {
        if (t.light) score += 3;
        if (t.spicy) score -= 8;
        if (t.group === "dessert" || t.group === "drink") score += 10;
      } else if (slot === "dinner") {
        if (t.warm) score += 4;
        if (t.light) score += 3;
        if (t.fried) score -= 2;
      } else if (slot === "late") {
        if (t.light) score += 6;
        if (t.spicy) score -= 8;
        if (t.fried) score -= 6;
        if (t.group === "noodle" || t.group === "soup") score += 5;
      }
      if (favs.indexOf(cand.name) !== -1) score += 4;
      score -= (state.shown[cand.id] || 0) * 32;
      return { cand: cand, traits: t, fridge: f, last: last, days: days, score: score, used: false };
    });
    var picked = [];
    var want = Math.min(3, scored.length);
    while (picked.length < want) {
      var best = null, bestVal = -Infinity;
      for (var i = 0; i < scored.length; i++) {
        var it = scored[i];
        if (it.used) continue;
        var sc = it.score;
        for (var j = 0; j < picked.length; j++) {
          if (picked[j].traits.group === it.traits.group) sc -= 11;
        }
        if (sc > bestVal) { bestVal = sc; best = it; }
      }
      if (!best) break;
      best.used = true;
      picked.push(best);
    }
    var ideas = picked.map(function (it, i) {
      state.shown[it.cand.id] = (state.shown[it.cand.id] || 0) + 1;
      var tags = tasteTags(it.cand);
      return {
        rank: i + 1,
        id: it.cand.id,
        source: it.cand.source,
        name: it.cand.name,
        dishId: it.cand.dishId || "",
        tags: tags,
        fridge: it.fridge,
        reason: reasonFor(it, slot),
        isNew: it.cand.source === "lib",
        isFav: favs.indexOf(it.cand.name) !== -1,
        traits: it.traits,
        cand: it.cand
      };
    });
    state.suggestions = ideas;
    return ideas;
  }
  function reasonFor(item, slot) {
    var f = item.fridge;
    if (f && f.hits.length) {
      var names = [];
      f.hits.forEach(function (h) { h.names.forEach(function (n) { if (names.indexOf(n) === -1) names.push(n); }); });
      if (f.urgent) {
        // 只点名真正标了「先吃」的食材，不能拿同一道菜里其他普通食材顶替
        var urgentNames = [];
        f.hits.forEach(function (h) {
          if (!h.urgent) return;
          h.names.forEach(function (n) { if (urgentNames.indexOf(n) === -1) urgentNames.push(n); });
        });
        return "小菜蓝里的" + urgentNames.slice(0, 2).join("、") + "标了先吃，先安排它";
      }
      return "小菜蓝里有" + names.slice(0, 2).join("、") + (f.hits.length > 2 ? " 等" : "");
    }
    var wk = state.weather && state.weather.kind ? state.weather.kind : "";
    var t = item.traits;
    if (wk === "hot" && t.cold) return "热天，来点凉的";
    if ((wk === "cold" || wk === "snow") && t.warm) return "天冷，想吃点热乎的";
    if (wk === "rain" && t.warm) return "下雨天，热乎一点";
    if (!item.last) return item.cand.source === "lib" ? "没吃过，试试看" : "还没做过，试试看";
    if (item.days >= 7) return "一周没吃了";
    if (item.days >= 3) return "有几天没吃了";
    if (item.last && item.last.mealSlot === slot && item.days < 1.6) return "这顿换换样";
    return "换个口味";
  }
  function dishPantryHitsForName(name) {
    var cand = { name: name, meta: {} };
    var idx = state._pantryIndex || (state._pantryIndex = buildPantryIndex());
    return pantryMatchFor(cand, idx);
  }
