  /* ------------------------------------------------------------------ *
   *  画面
   * ------------------------------------------------------------------ */
  function slotText(slots) {
    var list = MEAL_ORDER.filter(function (s) { return (slots || []).indexOf(s) !== -1; });
    if (!list.length) return "午饭 · 晚饭";
    if (list.length === MEAL_ORDER.length) return "每顿都能吃";
    return list.map(function (s) { return MEALS[s].short; }).join(" · ");
  }

  function renderAvoidBadge() {
    var button = $("#avoidBtn"), count = $("#avoidCount");
    if (!button || !count) return;
    var n = (state.settings.restrictions || []).length + (state.settings.customAvoid || []).length;
    count.textContent = String(n);
    count.classList.toggle("is-zero", !n);
    button.setAttribute("aria-label", n ? "忌口表，已避开 " + n + " 项" : "忌口表，还没有忌口");
  }

  function renderStatus() {
    var dateEl = $("#dateLine");
    if (dateEl) dateEl.textContent = dateLabelCN(new Date());
    var slot = activeSlot();
    var pill = $("#mealPill");
    if (pill) {
      pill.textContent = MEALS[slot].short + (state.slotAuto ? " · 跟着时间" : "") + " ▾";
      pill.setAttribute("aria-label", "现在这一顿：" + MEALS[slot].label + "。点这里改");
    }
    var wb = $("#weatherBtn");
    if (wb) {
      var w = state.weather;
      wb.setAttribute("data-kind", w && w.kind ? w.kind : "none");
      var glyph = $(".weather-glyph", wb), text = $(".weather-text", wb);
      var short = { mild: "云", hot: "晴", cold: "冷", rain: "雨", snow: "雪" };
      if (glyph) glyph.textContent = w && w.kind ? (short[w.kind] || "天") : "天";
      if (text) text.textContent = w ? weatherSummary(w) : "设天气";
      wb.setAttribute("aria-label", w ? "天气：" + weatherSummary(w) + "。点这里修改" : "设置天气");
    }
    renderAvoidBadge();
  }

  function renderWeather() {
    renderStatus();
    renderWeatherState();
  }

  function renderMiniLinks() {
    var count = state.dishes.length;
    var m1 = $("#menuCountMini");
    if (m1) m1.textContent = count ? count + " 道常吃" : "还没写菜";
    var m2 = $("#recentMini");
    if (m2) {
      var latest = null;
      state.logs.forEach(function (l) {
        if (!latest || parseTime(l.eatenAt) > parseTime(latest.eatenAt)) latest = l;
      });
      m2.textContent = latest ? relativeDayLabel(latest.mealDate) + " · " + latest.dishName : "还没有记录";
    }
    var pm = $("#pantryMini");
    if (pm) {
      var items = state.pantryItems || [];
      if (!items.length) pm.textContent = "还是空的 · 点点现成食材进来";
      else {
        var names = items.map(function (it) { return it.name; });
        pm.textContent = names.slice(0, 2).join("、") + (names.length > 2 ? " 等" : "") + " " + names.length + " 样 · 优先给你推荐";
      }
    }
  }

  /* ---------------- 那一口像素小锅 ---------------- */
  function pixelPot(ctx) {
    if (!ctx) return;
    ctx.clearRect(0, 0, 96, 100);
    ctx.imageSmoothingEnabled = false;
    function px(x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x * 2, y * 2, w * 2, h * 2); }
    var INK = "#33261f", TOMATO = "#e2664a", TOMATO_D = "#b9432f", LID = "#d45f45";
    var MUSTARD = "#f4b942", LIGHT = "#ffe09a", PINK = "#f4a891", CREAM = "#fff4d8";

    px(9, 47, 30, 1, "rgba(51,38,31,.16)");
    if (!state.potOpen) {
      // 两只小脚
      px(14, 45, 6, 2, INK);
      px(28, 45, 6, 2, INK);
      // 锅身
      px(10, 22, 28, 23, INK);
      px(12, 23, 24, 20, TOMATO);
      px(14, 43, 20, 2, TOMATO_D);
      px(14, 26, 2, 10, "#f08a6e");
      px(15, 26, 1, 6, "#ffc2a3");
      // 小耳朵
      px(6, 28, 4, 5, INK); px(7, 29, 2, 3, MUSTARD);
      px(38, 28, 4, 5, INK); px(39, 29, 2, 3, MUSTARD);
      // 小脸
      px(17, 30, 2, 3, INK); px(29, 30, 2, 3, INK);
      px(17, 30, 1, 1, CREAM); px(29, 30, 1, 1, CREAM);
      px(14, 34, 3, 2, PINK); px(31, 34, 3, 2, PINK);
      px(22, 34, 4, 1, INK); px(21, 33, 1, 1, INK); px(26, 33, 1, 1, INK);
      // 锅盖
      px(18, 12, 12, 1, INK);
      px(15, 13, 18, 1, INK);
      px(12, 14, 24, 1, INK);
      px(10, 15, 28, 4, INK);
      px(19, 13, 10, 1, LID);
      px(16, 14, 16, 1, LID);
      px(13, 15, 22, 3, LID);
      px(16, 15, 3, 1, "#ffe1c4");
      px(21, 16, 12, 2, TOMATO_D);
      px(9, 19, 30, 3, INK);
      px(11, 20, 26, 1, MUSTARD);
      px(13, 20, 4, 1, LIGHT);
      // 盖钮
      px(22, 9, 4, 3, INK);
      px(23, 10, 2, 1, MUSTARD);
    } else {
      // 两只小脚
      px(14, 46, 6, 2, INK);
      px(28, 46, 6, 2, INK);
      // 锅身
      px(10, 24, 28, 21, INK);
      px(12, 26, 24, 17, TOMATO);
      px(14, 42, 20, 2, TOMATO_D);
      px(14, 29, 2, 8, "#f08a6e");
      px(15, 29, 1, 5, "#ffc2a3");
      // 小耳朵
      px(6, 30, 4, 5, INK); px(7, 31, 2, 3, MUSTARD);
      px(38, 30, 4, 5, INK); px(39, 31, 2, 3, MUSTARD);
      // 敞开的锅口和里面的汤料
      px(8, 19, 32, 5, INK);
      px(10, 20, 28, 2, "#6b3a2a");
      px(12, 20, 24, 1, "#f4b942");
      px(14, 20, 4, 2, TOMATO);
      px(22, 19, 4, 2, "#8fbf7a");
      px(29, 20, 4, 1, CREAM);
      px(31, 20, 2, 1, MUSTARD);
      px(10, 22, 28, 2, MUSTARD);
      px(12, 22, 4, 1, LIGHT);
      px(32, 22, 4, 1, LIGHT);
      // 开心的小脸
      px(17, 31, 1, 1, INK); px(18, 32, 2, 1, INK); px(20, 31, 1, 1, INK);
      px(27, 31, 1, 1, INK); px(28, 32, 2, 1, INK); px(30, 31, 1, 1, INK);
      px(14, 35, 3, 2, PINK); px(31, 35, 3, 2, PINK);
      px(22, 35, 4, 1, INK); px(21, 34, 1, 1, INK); px(26, 34, 1, 1, INK);
      px(23, 36, 2, 1, "#6b3a2a");
      // 掀到一边的锅盖
      px(38, 1, 3, 3, INK); px(39, 2, 1, 1, MUSTARD);
      px(34, 4, 10, 2, INK);
      px(31, 6, 17, 2, INK);
      px(29, 8, 21, 2, INK);
      px(35, 5, 8, 1, LID);
      px(32, 7, 15, 1, LID);
      px(31, 8, 17, 1, TOMATO_D);
      px(32, 7, 2, 1, "#ffe1c4");
    }
  }

  function paintPot() {
    var canvas = $("#potCanvas");
    if (!canvas || !canvas.getContext) return;
    pixelPot(canvas.getContext("2d"));
  }
  function paintBrandCanvas() {
    var canvas = $("#brandCanvas");
    if (!canvas || !canvas.getContext) return;
    pixelPot(canvas.getContext("2d"));
  }

  /* ---------------- 推荐结果 ---------------- */
  function pickMode() { return state.viewMode === "explore" ? "explore" : "fridge"; }
  function pickerTitle(slot) { return MEALS[slot] ? MEALS[slot].title : "这顿吃什么？"; }

  function renderPickerHead() {
    var slot = activeSlot();
    var meal = MEALS[slot];
    var k = $("#pickerKicker"), t = $("#pickerTitle");
    if (k) k.textContent = meal.kicker;
    if (t) t.textContent = meal.title;
    var explore = pickMode() === "explore";
    var sub = explore
      ? "这一锅只翻没试过的新菜。"
      : "常吃的和没试过的都有；小菜蓝里现成的食材，会先排到前面来。";
    if (state.blockedCount > 0) sub += "按忌口避开了 " + state.blockedCount + " 道。";
    var se = $("#pickerSub");
    if (se) se.textContent = sub;
    var rb = $("#roundBadge");
    if (rb) rb.textContent = "第 " + (state.round + 1) + " 锅";
    var eb = $("#exploreBtn");
    if (eb) {
      eb.textContent = explore ? "回到混搭推荐" : "来点新鲜的";
      eb.classList.toggle("is-on", explore);
      eb.setAttribute("aria-pressed", explore ? "true" : "false");
    }
    var tip = $("#menuTip");
    if (tip) {
      var text = state.modeNote || "";
      if (!text) {
        if (explore) text = "只端没写过的新菜。合口味就点菜下面「＋ 收进我的常吃」，小锅下次就认得它了。";
        else if (!(state.pantryItems || []).length) text = "把家里现成的食材放进「小菜蓝」，小锅会优先翻能用上它们的菜。";
        else if (state.explorePoolSize) text = "小菜蓝优先，没试过的新菜也在锅里换着翻。点「来点新鲜的」可以只看没试过的。";
        else text = "小菜蓝优先；嫌太熟，可以点「来点新鲜的」翻翻菜本。";
      }
      tip.textContent = text;
    }
  }

  function pantryParts(fridge) {
    var parts = [];
    ((fridge && fridge.hits) || []).slice(0, 3).forEach(function (h) {
      var name = (h.names && h.names[0]) || h.canonical;
      if (name) parts.push(name + (h.urgent ? "（先吃）" : ""));
    });
    return parts;
  }

  function renderPantryStrip() {
    var el = $("#fridgeStrip");
    if (!el) return;
    var items = state.pantryItems || [];
    el.setAttribute("data-state", items.length ? "ready" : "idle");
    var html = '<div class="fs-head"><span class="fs-tag">小菜蓝</span>';
    if (items.length) {
      html += '<span class="fs-items">';
      items.slice(0, 5).forEach(function (it) {
        html += '<span class="fs-item' + (it.urgent ? " is-urgent" : "") + '">' + esc(it.name) + "</span>";
      });
      if (items.length > 5) html += '<span class="fs-more">+' + (items.length - 5) + "</span>";
      html += '</span><span class="fs-refresh" aria-hidden="true">›</span></div>';
      html += '<span class="fs-hint">小菜蓝里有的，会先排到前面来。点这里添减食材。</span>';
    } else {
      html += '<span class="fs-text">还是空的，点点现成食材进来</span><span class="fs-refresh" aria-hidden="true">›</span></div>';
      html += '<span class="fs-hint">点这里把家里现成的食材放进来，小锅优先给你推荐。</span>';
    }
    el.innerHTML = html;
  }

  function renderSuggestions() {
    var list = $("#suggestionList");
    if (!list) return;
    var ideas = state.suggestions || [];
    var explore = pickMode() === "explore";
    if (!ideas.length) {
      var empty = state.modeNote || (explore ? "菜本里能翻的都已经写过一遍了。换回混搭推荐，或者去菜单里加几道新的。" : "这锅暂时没翻出合适的菜。换一批，或者去「我的菜单」添几道常吃的。");
      list.innerHTML = '<div class="list-empty">' + esc(empty) + "</div>";
      return;
    }
    var html = "";
    ideas.forEach(function (s) {
      var saved = state.dishes.some(function (d) { return d.name === s.name; });
      var region = s.cand && s.cand.meta && s.cand.meta.r && s.cand.meta.r !== "家常" ? s.cand.meta.r : "";
      var matched = pantryParts(s.fridge);
      html += '<article class="pick-card' + (s.rank === 1 ? " is-top" : "") + '">';
      html += '<button type="button" class="pick-hit" data-pick="' + esc(s.id) + '" aria-label="就吃 ' + esc(s.name) + '">';
      html += '<span class="pick-rank">' + (s.rank < 10 ? "0" : "") + s.rank + "</span>";
      html += glyphHtml({ name: s.name });
      html += '<span class="pick-main">';
      html += '<span class="pick-name-line"><span class="pick-name">' + esc(s.name) + "</span>";
      if (s.isNew) html += '<span class="tag tag-new">没试过</span>';
      if (s.isFav) html += '<span class="tag tag-fav">心头好</span>';
      html += "</span>";
      html += '<span class="pick-meta">';
      (s.tags || []).forEach(function (t) { html += '<span class="mini-tag">' + esc(t) + "</span>"; });
      if (region) html += '<span class="mini-tag">' + esc(region) + "</span>";
      html += "</span>";
      if (matched.length) html += '<span class="pick-fridge">小菜蓝里有 · ' + esc(matched.join("、")) + "</span>";
      html += '<span class="pick-reason">' + esc(s.reason || "") + "</span>";
      html += "</span>";
      html += '<span class="pick-cta">就它<em>›</em></span>';
      html += "</button>";
      html += '<button type="button" class="pick-save" data-save="' + esc(s.id) + '">' + (saved ? "已收进我的常吃" : "＋ 收进我的常吃") + "</button>";
      html += "</article>";
    });
    list.innerHTML = html;
    paintGlyphs(list);
  }

  function renderPot() {
    var stage = $("#potStage"), btn = $("#potBtn"), hint = $("#potHint"), result = $("#potResult");
    if (!stage || !btn || !hint || !result) return;
    var open = !!state.potOpen;
    stage.setAttribute("data-open", open ? "true" : "false");
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "合上锅盖" : "掀开锅盖，看看这顿吃什么");
    hint.textContent = open ? "轻点小锅 · 合上锅盖" : "掀开锅盖";
    var tip = $("#potTip");
    if (tip) tip.textContent = "肚子饿了吗？点一下小锅，掀开盖子看看这顿吃什么";
    result.hidden = !open;
    paintPot();
    paintBrandCanvas();
    if (open) {
      renderPickerHead();
      renderPantryStrip();
      renderSuggestions();
    }
  }

  function renderAll() {
    renderStatus();
    renderMiniLinks();
    renderPot();
  }

  /* ---------------- 我的菜单 ---------------- */
  function renderSlotChips() {
    var box = $("#slotChips");
    if (!box) return;
    box.innerHTML = MEAL_ORDER.map(function (s) {
      var on = state.slotDraft.indexOf(s) !== -1;
      return '<button type="button" class="slot-chip' + (on ? " is-on" : "") + '" data-slot="' + s + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(MEALS[s].short) + "</button>";
    }).join("");
  }

  function renderMenu() {
    var list = $("#dishList"), count = $("#menuCount");
    if (!list) return;
    var editing = state.editDishId || null;
    var lbl = $("#dishFormLabel"), save = $("#saveDishBtn"), cancel = $("#cancelEditBtn");
    if (lbl) lbl.textContent = editing ? "改一下这道常吃的" : "加一道常吃的";
    if (save) save.textContent = editing ? "保存修改" : "加入菜单";
    if (cancel) cancel.hidden = !editing;
    renderSlotChips();
    if (count) count.textContent = state.dishes.length ? state.dishes.length + " 道" : "";
    var html = "";
    var ordered = state.dishes.slice().sort(function (a, b) { return parseTime(b.createdAt) - parseTime(a.createdAt); });
    if (!ordered.length) {
      html = '<p class="menu-empty">还没有常吃的菜。上面写一道，或者点下面先填几样示例。</p>';
    } else {
      ordered.forEach(function (d) {
        var fav = (state.settings.favs || []).indexOf(d.name) !== -1;
        html += '<div class="dish-row">' + glyphHtml(d);
        html += '<div class="dish-row-info"><div class="dish-row-name">' + esc(d.name) + '</div><div class="dish-row-slots">' + esc(slotText(d.slots) + (fav ? " · 心头好" : "")) + "</div></div>";
        html += '<div class="dish-row-actions"><button type="button" class="mini-btn" data-edit-dish="' + esc(d.id) + '">改</button>';
        html += '<button type="button" class="mini-btn' + (state.deleteArmId === d.id ? " is-danger" : "") + '" data-delete-dish="' + esc(d.id) + '">' + (state.deleteArmId === d.id ? "再点才删" : "删") + "</button></div>";
        html += "</div>";
      });
    }
    list.innerHTML = html;
    paintGlyphs(list);
    var note = $("#menuFootNote");
    if (note) note.textContent = "小菜本里还收着 " + DISH_LIB.length + " 道菜。没写进常吃的，小锅会翻出来标上「没试过」；合口味就收进来。";
    var demo = $("#demoFillBtn");
    if (demo) demo.hidden = state.dishes.length > 0;
  }

  function renderRecent() {
    var list = $("#recentList"), select = $("#logDishSelect"), btn = $("#manualLogBtn");
    if (!list) return;
    var logs = state.logs.slice().sort(function (a, b) { return parseTime(b.eatenAt) - parseTime(a.eatenAt); }).slice(0, 14);
    if (!logs.length) {
      list.innerHTML = '<p class="menu-empty">还没有吃过什么。选一顿开饭，或者下面补记一笔。</p>';
    } else {
      var html = "";
      logs.forEach(function (l) {
        html += '<div class="recent-row">' + glyphHtml({ name: l.dishName });
        html += '<div class="recent-info"><div class="recent-name">' + esc(l.dishName) + '</div><div class="recent-sub">' + esc(relativeDayLabel(l.mealDate) + " " + timeHHMM(l.eatenAt) + " · " + (MEALS[l.mealSlot] ? MEALS[l.mealSlot].label : "")) + "</div></div></div>";
      });
      list.innerHTML = html;
      paintGlyphs(list);
    }
    if (!select || !btn) return;
    var previous = select.value;
    if (!state.dishes.length) {
      select.innerHTML = '<option value="">先到菜单里添一道菜</option>';
      select.disabled = true;
      btn.disabled = true;
      return;
    }
    select.disabled = false;
    btn.disabled = false;
    var names = state.dishes.map(function (d) { return d.name; });
    var keep = names.indexOf(previous) !== -1 ? previous : names[0];
    select.innerHTML = names.map(function (n) { return '<option value="' + esc(n) + '">' + esc(n) + "</option>"; }).join("");
    select.value = keep;
  }

  function renderSlotPicker() {
    var box = $("#slotPickGrid");
    if (!box) return;
    var auto = state.slotAuto;
    var html = '<button type="button" class="slot-pick' + (auto ? " is-on" : "") + '" data-slot-pick="auto" aria-pressed="' + (auto ? "true" : "false") + '"><strong>跟着时间走</strong><span>现在：' + esc(MEALS[mealForDate(new Date())].short) + "</span></button>";
    MEAL_ORDER.forEach(function (s) {
      var on = !auto && activeSlot() === s;
      html += '<button type="button" class="slot-pick' + (on ? " is-on" : "") + '" data-slot-pick="' + s + '" aria-pressed="' + (on ? "true" : "false") + '"><strong>' + esc(MEALS[s].label) + "</strong><span>" + esc(MEALS[s].timeHint) + "</span></button>";
    });
    box.innerHTML = html;
  }

  function renderAvoid() {
    var box = $("#avoidChips"), custom = $("#avoidCustomList");
    if (box) {
      box.innerHTML = AVOID_OPTIONS.map(function (opt) {
        var on = (state.settings.restrictions || []).indexOf(opt.id) !== -1;
        return '<button type="button" class="avoid-chip' + (on ? " is-on" : "") + '" data-avoid="' + esc(opt.id) + '" aria-pressed="' + (on ? "true" : "false") + '">' + (on ? "✓ " : "") + esc(opt.label) + "</button>";
      }).join("");
    }
    if (custom) {
      var items = state.settings.customAvoid || [];
      custom.innerHTML = items.length
        ? items.map(function (name, i) { return '<span class="avoid-token">' + esc(name) + '<button type="button" data-remove-custom="' + i + '" aria-label="去掉 ' + esc(name) + '">×</button></span>'; }).join("")
        : '<span class="avoid-empty">还没自己加过别的。比如：芹菜、芒果、花生。</span>';
    }
    renderAvoidBadge();
  }

  function renderChosen(idea) {
    if (!idea) return;
    var glyph = $("#chosenGlyph");
    if (glyph) {
      var g = dishGroup({ name: idea.name });
      glyph.className = "dish-glyph g-" + g;
      glyph.innerHTML = '<canvas width="64" height="64" data-glyph="' + g + '" aria-hidden="true"></canvas>';
      paintGlyphs(glyph.parentNode || document);
    }
    var name = $("#chosenName"), sub = $("#chosenSub"), note = $("#chosenNote");
    if (name) name.textContent = idea.name;
    if (sub) sub.textContent = MEALS[activeSlot()].label + " · " + (idea.tags || []).join(" · ") + (idea.isNew ? " · 没试过" : "");
    if (note) {
      var bits = [];
      if (idea.reason) bits.push(idea.reason + "。");
      var parts = pantryParts(idea.fridge);
      if (parts.length) bits.push("小菜蓝里现成的是：" + parts.join("、") + "。");
      if (idea.isNew) bits.push("这道还没做过。吃完觉得合口味，记得收进常吃。");
      else bits.push("点「好，开饭」就记进最近吃过，下次小锅不会连着端同一道。");
      note.textContent = bits.join("");
    }
    showOverlay("chosenOverlay");
  }
