  /* ------------------------------------------------------------------ *
   *  小菜蓝：把家里现成的食材放进来，推荐时优先用上
   * ------------------------------------------------------------------ */
  function pantryItemById(id) {
    var items = state.pantryItems || [];
    for (var i = 0; i < items.length; i++) if (String(items[i].id) === String(id)) return items[i];
    return null;
  }

  function renderPantry() {
    if (!$("#pantryTokens")) return;
    var items = state.pantryItems || [];
    var count = $("#pantryCount"), empty = $("#pantryEmpty"), hint = $("#pantryHint");
    if (count) count.textContent = items.length ? items.length + " 样" : "0 样";
    if (empty) empty.hidden = items.length > 0;
    var list = $("#pantryTokens");
    if (list) {
      list.innerHTML = items.map(function (it) {
        var flagLabel = esc(it.name) + (it.urgent ? "：取消先吃" : "：标为先吃");
        return '<div class="pantry-token' + (it.urgent ? " is-urgent" : "") + '">' +
          '<span class="pantry-token-name">' + esc(it.name) + "</span>" +
          '<button type="button" class="pantry-urgent-btn" data-pantry-urgent="' + esc(it.id) + '" aria-pressed="' + (it.urgent ? "true" : "false") + '" aria-label="' + flagLabel + '">先吃</button>' +
          '<button type="button" class="pantry-remove-btn" data-pantry-remove="' + esc(it.id) + '" aria-label="把' + esc(it.name) + '拿出小菜蓝">×</button>' +
          "</div>";
      }).join("");
    }
    var groups = $("#pantryChipGroups");
    if (groups) {
      groups.innerHTML = PANTRY_CHIP_GROUPS.map(function (g) {
        var html = '<div class="pantry-group tone-' + esc(g.tone || "") + '"><div class="pantry-group-title">' + esc(g.label) + '</div><div class="pantry-chip-list">';
        g.items.forEach(function (name) {
          var canon = canonPantry(name) || name;
          var on = items.some(function (it) { return it.canon === canon; });
          html += '<button type="button" class="pantry-chip' + (on ? " is-in" : "") + '" data-pantry-chip="' + esc(name) + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(name) + "</button>";
        });
        html += "</div></div>";
        return html;
      }).join("");
    }
    if (hint) {
      hint.textContent = items.length >= 60
        ? "小菜蓝已经装满 60 样了。先拿掉几样，再放新的进来。"
        : "可以一次写几样，用顿号、逗号或空格隔开。小菜蓝最多放 60 样，同名食材（比如番茄和西红柿）算一样；只存在你自己的浏览器里。";
    }
  }

  function pantryChanged() {
    renderPantry();
    renderMiniLinks();
    if (state.potOpen) { recomputePot(false); renderPot(); }
  }

  async function addPantryItem(raw, fromInput) {
    var name = String(raw == null ? "" : raw).replace(/\s+/g, " ").trim().slice(0, 20);
    if (!name) { toast("先写个食材名吧。"); return false; }
    var canon = canonPantry(name) || name;
    var same = null;
    (state.pantryItems || []).forEach(function (it) { if (it.canon === canon) same = it; });
    if (same) { toast("小菜蓝里已经有「" + same.name + "」了。"); return false; }
    if ((state.pantryItems || []).length >= 60) { toast("小菜蓝最多放 60 样，先拿掉几样吧。"); return false; }
    var previous = state.pantryItems.slice();
    var item = normalizePantryItem({
      id: "pantry_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      name: name,
      urgent: false,
      addedAt: new Date().toISOString()
    });
    state.pantryItems.push(item);
    try {
      state.pantryItems = await savePantryRows(state.pantryItems);
      if (fromInput) { var input = $("#pantryCustomInput"); if (input) input.value = ""; }
      pantryChanged();
      toast("放进小菜蓝了：" + name + "。");
      return true;
    } catch (err) {
      state.pantryItems = previous;
      console.warn("[dinner] 保存小菜蓝失败", err);
      renderPantry();
      toast(String((err && err.message) || "没存上，再试一次。"));
      return false;
    }
  }

  async function removePantryItem(id) {
    var item = pantryItemById(id);
    if (!item) return;
    var previous = state.pantryItems.slice();
    state.pantryItems = state.pantryItems.filter(function (it) { return String(it.id) !== String(id); });
    try {
      state.pantryItems = await savePantryRows(state.pantryItems);
      pantryChanged();
      toast("拿出小菜蓝了：" + item.name + "。");
    } catch (err) {
      state.pantryItems = previous;
      console.warn("[dinner] 保存小菜蓝失败", err);
      renderPantry();
      toast(String((err && err.message) || "没存上，再试一次。"));
    }
  }

  async function togglePantryUrgent(id) {
    var item = pantryItemById(id);
    if (!item) return;
    var previous = state.pantryItems.slice();
    var next = !item.urgent;
    item.urgent = next;
    try {
      state.pantryItems = await savePantryRows(state.pantryItems);
      pantryChanged();
      toast(next ? item.name + " 标了先吃，小锅会先安排它。" : item.name + " 不用先吃了。");
    } catch (err) {
      state.pantryItems = previous;
      console.warn("[dinner] 保存小菜蓝失败", err);
      renderPantry();
      toast(String((err && err.message) || "没存上，再试一次。"));
    }
  }

  async function togglePantryChip(raw) {
    var canon = canonPantry(raw) || raw;
    var existing = null;
    (state.pantryItems || []).forEach(function (it) { if (it.canon === canon) existing = it; });
    if (existing) await removePantryItem(existing.id);
    else await addPantryItem(raw, false);
  }

  async function addCustomPantryFromInput() {
    var input = $("#pantryCustomInput");
    var raw = String(input ? input.value : "").trim();
    if (!raw) { toast("先写个食材名吧。"); if (input) input.focus(); return; }
    var parts = raw.split(/[，,、;；\s]+/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 10);
    var added = [], skipped = [];
    for (var i = 0; i < parts.length; i++) {
      var name = parts[i].slice(0, 20);
      var canon = canonPantry(name) || name;
      var duplicate = (state.pantryItems || []).some(function (it) { return it.canon === canon; });
      if (duplicate) { skipped.push(name); continue; }
      if ((state.pantryItems || []).length >= 60) { skipped.push(name); break; }
      var previous = state.pantryItems.slice();
      var item = normalizePantryItem({
        id: "pantry_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        name: name,
        urgent: false,
        addedAt: new Date().toISOString()
      });
      state.pantryItems.push(item);
      try {
        state.pantryItems = await savePantryRows(state.pantryItems);
        added.push(name);
      } catch (err) {
        state.pantryItems = previous;
        console.warn("[dinner] 保存小菜蓝失败", err);
        renderPantry();
        toast(String((err && err.message) || "没存上，再试一次。"));
        return;
      }
    }
    if (added.length && input) input.value = "";
    if (added.length) {
      pantryChanged();
      toast("放进小菜蓝了：" + added.join("、") + (skipped.length ? "（" + skipped.length + " 样没放进去）" : ""));
    } else {
      renderPantry();
      toast(skipped.length ? "小菜蓝里已经有「" + skipped[0] + "」了，或者已经装满 60 样。" : "没找到能放进去的食材。");
    }
  }

  function openPantryOverlay() {
    renderPantry();
    showOverlay("pantryOverlay");
  }

  /* ------------------------------------------------------------------ *
   *  推荐：开锅、合盖、换一批、只吃新菜
   * ------------------------------------------------------------------ */
  function recomputePot(resetRound) {
    if (resetRound) { state.round = 0; state.shown = {}; }
    var built = buildCandidates(activeSlot(), pickMode() === "explore" ? "explore" : "mix");
    state.modeNote = built.note || "";
    if (!built.pool.length) {
      state.suggestions = [];
    } else {
      computeSuggestions(built.pool, state.round);
    }
    renderPickerHead();
    renderPantryStrip();
    renderSuggestions();
  }

  function onContextChanged(forceFresh) {
    if (forceFresh) { state.round = 0; state.shown = {}; }
    renderStatus();
    renderMiniLinks();
    if (state.potOpen) recomputePot(false);
  }

  function togglePot() {
    state.potOpen = !state.potOpen;
    if (state.potOpen) {
      recomputePot(false);
      renderPot();
      var result = $("#potResult");
      if (result && result.scrollIntoView) {
        setTimeout(function () { try { result.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { /* 老内核忽略滚动参数 */ } }, 180);
      }
    } else {
      renderPot();
      var stage = $("#potStage");
      if (stage && stage.scrollIntoView) {
        setTimeout(function () { try { stage.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { /* 忽略 */ } }, 120);
      }
    }
  }

  function shufflePot() {
    state.round = (state.round || 0) + 1;
    recomputePot(false);
    paintPot();
  }

  function toggleExplore() {
    state.viewMode = state.viewMode === "explore" ? "fridge" : "explore";
    state.round = 0;
    state.shown = {};
    recomputePot(false);
    renderPot();
  }

  function pickIdea(id) {
    var idea = null;
    (state.suggestions || []).forEach(function (s) { if (String(s.id) === String(id)) idea = s; });
    if (!idea) return;
    state.chosen = idea;
    renderChosen(idea);
  }

  async function saveIdeaToMenu(id) {
    var idea = null;
    (state.suggestions || []).forEach(function (s) { if (String(s.id) === String(id)) idea = s; });
    if (!idea) return;
    if (state.dishes.some(function (d) { return d.name === idea.name; })) { toast("这道已经在小菜单里了。"); return; }
    var slots = MEAL_ORDER.filter(function (s) { return (idea.cand.slots || []).indexOf(s) !== -1; });
    if (!slots.length) slots = ["lunch", "dinner"];
    try {
      var created = await createRecord("dishes", { name: idea.name, slots: slots, createdAt: new Date().toISOString() });
      var nd = normalizeDish(created);
      if (nd) state.dishes.unshift(nd);
      toast("收进常吃了：" + idea.name);
      renderMiniLinks();
      renderMenu();
      recomputePot(false);
      renderPot();
    } catch (err) {
      console.warn("[dinner] 收进菜单失败", err);
      toast(String((err && err.message) || "没存上，再试一次。"));
    }
  }

  async function confirmChosen() {
    var idea = state.chosen;
    if (!idea) return;
    var now = new Date();
    var slot = activeSlot();
    try {
      var created = await createRecord("meal_logs", {
        dishId: idea.dishId || "",
        dishName: idea.name,
        mealSlot: slot,
        mealDate: dateKey(now),
        eatenAt: now.toISOString(),
        source: idea.source || "lib",
        candidateId: idea.id || ""
      });
      var log = normalizeLog(created);
      if (log) {
        state.logs.unshift(log);
        state.logs.sort(function (a, b) { return parseTime(b.eatenAt) - parseTime(a.eatenAt); });
      }
      closeOverlay("chosenOverlay");
      state.chosen = null;
      state.round = (state.round || 0) + 1;
      recomputePot(false);
      renderPot();
      renderMiniLinks();
      toast("记下了：" + idea.name + "。这顿就吃它。");
    } catch (err) {
      console.warn("[dinner] 记下这一顿失败", err);
      toast(String((err && err.message) || "没记上，再试一次。"));
    }
  }

  function changeMindFromChosen() {
    closeOverlay("chosenOverlay");
    state.chosen = null;
    state.round = (state.round || 0) + 1;
    recomputePot(false);
    renderPot();
  }

  /* ------------------------------------------------------------------ *
   *  我的菜单
   * ------------------------------------------------------------------ */
  function resetDeleteArm() {
    if (state.deleteTimer) clearTimeout(state.deleteTimer);
    state.deleteTimer = 0;
    state.deleteArmId = null;
  }

  function resetDishForm() {
    resetDeleteArm();
    state.editDishId = null;
    state.slotDraft = ["lunch", "dinner"];
    var input = $("#dishName");
    if (input) input.value = "";
    var hint = $("#dishFormHint");
    if (hint) hint.textContent = "";
  }

  function openMenuOverlay() {
    resetDishForm();
    renderMenu();
    showOverlay("menuOverlay");
  }

  function startEditDish(id) {
    var dish = findDishById(id);
    if (!dish) return;
    resetDeleteArm();
    state.editDishId = dish.id;
    state.slotDraft = (dish.slots || ["lunch", "dinner"]).slice();
    var input = $("#dishName");
    if (input) input.value = dish.name;
    renderMenu();
    if (input) {
      try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }
      if (input.scrollIntoView) {
        try { input.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e2) { /* 忽略 */ }
      }
    }
    var hint = $("#dishFormHint");
    if (hint) hint.textContent = "正在改「" + dish.name + "」。改完点「保存修改」。";
  }

  async function saveDishFromForm() {
    var input = $("#dishName");
    var name = String(input ? input.value : "").replace(/\s+/g, " ").trim().slice(0, 24);
    if (!name) { toast("先写个菜名吧。"); if (input) input.focus(); return; }
    var slots = MEAL_ORDER.filter(function (s) { return state.slotDraft.indexOf(s) !== -1; });
    if (!slots.length) { toast("至少选一顿能吃的。"); return; }
    var editing = state.editDishId ? findDishById(state.editDishId) : null;
    var duplicate = null;
    state.dishes.forEach(function (d) {
      if (d.name === name && (!editing || String(d.id) !== String(editing.id))) duplicate = d;
    });
    if (duplicate) { toast("常吃里已经有「" + name + "」了。"); return; }
    try {
      if (editing) {
        await updateRecord("dishes", editing.id, { name: name, slots: slots });
        state.dishes = state.dishes.map(function (d) {
          return String(d.id) === String(editing.id) ? normalizeDish(Object.assign({}, d, { name: name, slots: slots })) : d;
        });
        toast("改好了：" + name);
      } else {
        var created = await createRecord("dishes", { name: name, slots: slots.slice(), createdAt: new Date().toISOString() });
        var nd = normalizeDish(created);
        if (nd) state.dishes.unshift(nd);
        toast("收进菜单了：" + name);
      }
      state.shown = {};
      state.round = 0;
      resetDishForm();
      renderMenu();
      renderMiniLinks();
      renderStatus();
      if (state.potOpen) { recomputePot(false); renderPot(); }
    } catch (err) {
      console.warn("[dinner] 保存菜名失败", err);
      toast(String((err && err.message) || "没存上，再试一次。"));
    }
  }

  async function handleDeleteDish(id) {
    var dish = findDishById(id);
    if (!dish) return;
    if (state.deleteArmId !== id) {
      resetDeleteArm();
      state.deleteArmId = id;
      state.deleteTimer = setTimeout(function () { state.deleteArmId = null; state.deleteTimer = 0; renderMenu(); }, 2600);
      renderMenu();
      return;
    }
    try {
      await deleteRecord("dishes", id);
      state.dishes = state.dishes.filter(function (d) { return String(d.id) !== String(id); });
      resetDeleteArm();
      if (state.editDishId === id) resetDishForm();
      state.shown = {};
      state.round = 0;
      renderMenu();
      renderMiniLinks();
      renderStatus();
      if (state.potOpen) { recomputePot(false); renderPot(); }
      toast("从菜单里删掉了：" + dish.name);
    } catch (err) {
      console.warn("[dinner] 删除菜名失败", err);
      resetDeleteArm();
      renderMenu();
      toast(String((err && err.message) || "没删掉，再试一次。"));
    }
  }

  async function fillDemoMenu() {
    if (state.demoFilling) return;
    state.demoFilling = true;
    var btn = $("#demoFillBtn");
    if (btn) { btn.disabled = true; btn.textContent = "正在写示例菜单…"; }
    var added = 0;
    try {
      for (var i = 0; i < STARTER_DISHES.length; i++) {
        var s = STARTER_DISHES[i], exists = false;
        for (var j = 0; j < state.dishes.length; j++) if (state.dishes[j].name === s.name) exists = true;
        if (exists) continue;
        var created = await createRecord("dishes", { name: s.name, slots: s.slots.slice(), createdAt: new Date().toISOString() });
        var nd = normalizeDish(created);
        if (nd) { state.dishes.unshift(nd); added += 1; }
      }
      if (added) {
        state.shown = {};
        state.round = 0;
        toast("放好了 " + added + " 样示例，改成你常吃的就好。");
      } else {
        toast("示例里的菜已经在菜单里了。");
      }
    } catch (err) {
      console.warn("[dinner] 填示例失败", err);
      toast(String((err && err.message) || "示例没填上，再试一次。"));
    } finally {
      state.demoFilling = false;
      renderMenu();
      renderMiniLinks();
      renderStatus();
      if (state.potOpen) { recomputePot(false); renderPot(); }
    }
  }

  function handleSlotChip(slot) {
    if (!MEALS[slot]) return;
    var at = state.slotDraft.indexOf(slot);
    if (at === -1) state.slotDraft.push(slot);
    else state.slotDraft.splice(at, 1);
    state.slotDraft = MEAL_ORDER.filter(function (s) { return state.slotDraft.indexOf(s) !== -1; });
    renderSlotChips();
  }

  /* ------------------------------------------------------------------ *
   *  最近吃过
   * ------------------------------------------------------------------ */
  function openRecentOverlay() {
    renderRecent();
    showOverlay("recentOverlay");
  }

  async function addMealLogFromSelect() {
    var select = $("#logDishSelect");
    var name = select ? String(select.value || "") : "";
    var dish = null;
    state.dishes.forEach(function (d) { if (d.name === name) dish = d; });
    if (!dish) { toast("先到菜单里添一道菜。"); return; }
    var now = new Date();
    var slot = activeSlot();
    try {
      var created = await createRecord("meal_logs", {
        dishId: dish.id,
        dishName: dish.name,
        mealSlot: slot,
        mealDate: dateKey(now),
        eatenAt: now.toISOString(),
        source: "manual"
      });
      var log = normalizeLog(created);
      if (log) {
        state.logs.unshift(log);
        state.logs.sort(function (a, b) { return parseTime(b.eatenAt) - parseTime(a.eatenAt); });
      }
      renderRecent();
      state.shown = {};
      state.round = 0;
      renderMiniLinks();
      renderStatus();
      if (state.potOpen) { recomputePot(false); renderPot(); }
      toast("记下了：" + dish.name + " · " + MEALS[slot].short);
    } catch (err) {
      console.warn("[dinner] 补记一顿失败", err);
      toast(String((err && err.message) || "没记上，再试一次。"));
    }
  }

  /* ------------------------------------------------------------------ *
   *  哪一顿
   * ------------------------------------------------------------------ */
  function openSlotOverlay() {
    renderSlotPicker();
    showOverlay("slotOverlay");
  }

  async function chooseSlot(value) {
    var auto = value === "auto";
    if (!auto && !MEALS[value]) return;
    state.slotAuto = auto;
    state.manualSlot = auto ? "" : value;
    state.slotId = activeSlot();
    state.round = 0;
    state.shown = {};
    closeOverlay("slotOverlay");
    renderStatus();
    if (state.potOpen) { recomputePot(false); renderPot(); }
    try {
      await saveSettingsRecord({ slotAuto: auto, manualSlot: auto ? "" : value });
      toast(auto ? "这一顿跟着时间走了。" : "这一顿按「" + MEALS[value].short + "」来。");
    } catch (err) {
      console.warn("[dinner] 保存饭点失败", err);
      toast("选了，但没记到下次。");
    }
  }

  /* ------------------------------------------------------------------ *
   *  忌口
   * ------------------------------------------------------------------ */
  function openAvoidOverlay() {
    renderAvoid();
    showOverlay("avoidOverlay");
  }

  async function toggleAvoid(id) {
    var opt = AVOID_BY_ID[id];
    if (!opt) return;
    var next = (state.settings.restrictions || []).slice();
    var at = next.indexOf(id);
    var adding = at === -1;
    if (adding) next.push(id); else next.splice(at, 1);
    try {
      await saveSettingsRecord({ restrictions: next });
      renderAvoid();
      if (state.potOpen) { recomputePot(false); renderPot(); }
      toast(adding ? "忌口里加上了「" + opt.label + "」。" : "不再避开「" + opt.label + "」了。");
    } catch (err) {
      console.warn("[dinner] 保存忌口失败", err);
      toast(String((err && err.message) || "没存上，再试一次。"));
    }
  }

  async function addCustomAvoid() {
    var input = $("#avoidCustomInput");
    var raw = String(input ? input.value : "").trim();
    if (!raw) { toast("写个想避开的食材吧。"); if (input) input.focus(); return; }
    var parts = raw.split(/[，,、;；\s]+/);
    var next = (state.settings.customAvoid || []).slice();
    var added = [];
    parts.forEach(function (p) {
      p = String(p || "").trim().slice(0, 20);
      if (!p) return;
      if (next.indexOf(p) === -1 && next.length < 20) { next.push(p); added.push(p); }
    });
    if (!added.length) { toast("这些已经在忌口表里了，或者已经写满了。"); return; }
    try {
      await saveSettingsRecord({ customAvoid: next });
      if (input) input.value = "";
      renderAvoid();
      if (state.potOpen) { recomputePot(false); renderPot(); }
      toast("忌口里加上了：" + added.join("、"));
    } catch (err) {
      console.warn("[dinner] 保存自定义忌口失败", err);
      toast(String((err && err.message) || "没存上，再试一次。"));
    }
  }

  async function removeCustomAvoid(index) {
    var list = (state.settings.customAvoid || []).slice();
    if (index < 0 || index >= list.length) return;
    var removed = list[index];
    list.splice(index, 1);
    try {
      await saveSettingsRecord({ customAvoid: list });
      renderAvoid();
      if (state.potOpen) { recomputePot(false); renderPot(); }
      toast("不再避开「" + removed + "」了。");
    } catch (err) {
      console.warn("[dinner] 移除自定义忌口失败", err);
      toast(String((err && err.message) || "没存上，再试一次。"));
    }
  }

  /* ------------------------------------------------------------------ *
   *  事件
   * ------------------------------------------------------------------ */
  function closeTopOverlay() {
    var open = $$(".overlay.is-open");
    if (!open.length) return false;
    closeOverlay(open[open.length - 1].id);
    return true;
  }

  function bindEvents() {
    var potBtn = $("#potBtn");
    if (potBtn) potBtn.addEventListener("click", togglePot);
    var shuffle = $("#shuffleBtn");
    if (shuffle) shuffle.addEventListener("click", shufflePot);
    var explore = $("#exploreBtn");
    if (explore) explore.addEventListener("click", toggleExplore);
    var pantryStrip = $("#fridgeStrip");
    if (pantryStrip) pantryStrip.addEventListener("click", openPantryOverlay);
    var pantryLink = $("#pantryLink");
    if (pantryLink) pantryLink.addEventListener("click", openPantryOverlay);
    var pantryAdd = $("#pantryAddBtn");
    if (pantryAdd) pantryAdd.addEventListener("click", addCustomPantryFromInput);
    var pantryInput = $("#pantryCustomInput");
    if (pantryInput) pantryInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); addCustomPantryFromInput(); } });
    var avoidBtn = $("#avoidBtn");
    if (avoidBtn) avoidBtn.addEventListener("click", openAvoidOverlay);
    var mealPill = $("#mealPill");
    if (mealPill) mealPill.addEventListener("click", openSlotOverlay);
    var weatherBtn = $("#weatherBtn");
    if (weatherBtn) weatherBtn.addEventListener("click", openWeatherOverlay);
    var menuLink = $("#menuLink");
    if (menuLink) menuLink.addEventListener("click", openMenuOverlay);
    var recentLink = $("#recentLink");
    if (recentLink) recentLink.addEventListener("click", openRecentOverlay);
    var chosenOk = $("#chosenOkBtn");
    if (chosenOk) chosenOk.addEventListener("click", confirmChosen);
    var chosenAgain = $("#chosenAgainBtn");
    if (chosenAgain) chosenAgain.addEventListener("click", changeMindFromChosen);
    var saveDish = $("#saveDishBtn");
    if (saveDish) saveDish.addEventListener("click", saveDishFromForm);
    var cancelEdit = $("#cancelEditBtn");
    if (cancelEdit) cancelEdit.addEventListener("click", function () { resetDishForm(); renderMenu(); });
    var demoBtn = $("#demoFillBtn");
    if (demoBtn) demoBtn.addEventListener("click", fillDemoMenu);
    var manualLog = $("#manualLogBtn");
    if (manualLog) manualLog.addEventListener("click", addMealLogFromSelect);
    var avoidAdd = $("#avoidAddBtn");
    if (avoidAdd) avoidAdd.addEventListener("click", addCustomAvoid);
    var weatherGeo = $("#weatherGeoBtn");
    if (weatherGeo) weatherGeo.addEventListener("click", requestGeoWeather);
    var weatherCity = $("#weatherCityBtn");
    if (weatherCity) weatherCity.addEventListener("click", queryCityWeather);
    var cityInput = $("#weatherCityInput");
    if (cityInput) cityInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); queryCityWeather(); } });
    var dishInput = $("#dishName");
    if (dishInput) dishInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); saveDishFromForm(); } });
    var avoidInput = $("#avoidCustomInput");
    if (avoidInput) avoidInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); addCustomAvoid(); } });

    $$(".overlay").forEach(function (ov) {
      ov.addEventListener("click", function (e) { if (e.target === ov) closeOverlay(ov.id); });
    });
    $$("[data-close]").forEach(function (btn) {
      btn.addEventListener("click", function () { closeOverlay(btn.getAttribute("data-close")); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" || e.key === "Esc") { if (closeTopOverlay()) e.preventDefault(); }
    });

    document.addEventListener("click", function (e) {
      var target = e.target && e.target.closest ? e.target : null;
      if (!target) return;
      var el;
      if ((el = target.closest("[data-pick]"))) { pickIdea(el.getAttribute("data-pick")); return; }
      if ((el = target.closest("[data-save]"))) { saveIdeaToMenu(el.getAttribute("data-save")); return; }
      if ((el = target.closest("[data-edit-dish]"))) { startEditDish(el.getAttribute("data-edit-dish")); return; }
      if ((el = target.closest("[data-delete-dish]"))) { handleDeleteDish(el.getAttribute("data-delete-dish")); return; }
      if ((el = target.closest("[data-slot]"))) { handleSlotChip(el.getAttribute("data-slot")); return; }
      if ((el = target.closest("[data-manual-weather]"))) { setManualWeather(el.getAttribute("data-manual-weather")); return; }
      if ((el = target.closest("[data-slot-pick]"))) { chooseSlot(el.getAttribute("data-slot-pick")); return; }
      if ((el = target.closest("[data-avoid]"))) { toggleAvoid(el.getAttribute("data-avoid")); return; }
      if ((el = target.closest("[data-remove-custom]"))) { removeCustomAvoid(Number(el.getAttribute("data-remove-custom"))); return; }
      if ((el = target.closest("[data-pantry-remove]"))) { removePantryItem(el.getAttribute("data-pantry-remove")); return; }
      if ((el = target.closest("[data-pantry-urgent]"))) { togglePantryUrgent(el.getAttribute("data-pantry-urgent")); return; }
      if ((el = target.closest("[data-pantry-chip]"))) { togglePantryChip(el.getAttribute("data-pantry-chip")); return; }
    });
  }

  /* ------------------------------------------------------------------ *
   *  启动
   * ------------------------------------------------------------------ */
  var clockTimer = 0;
  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    if (!/^https?:$/.test(location.protocol)) return; // file:// 打开时浏览器不允许注册
    var go = function () {
      navigator.serviceWorker.register("./sw.js").catch(function (err) {
        console.warn("[dinner] 离线缓存没有注册（不影响在线使用）", err);
      });
    };
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
  }

  function startClock() {
    if (clockTimer) clearInterval(clockTimer);
    clockTimer = setInterval(function () {
      var key = todayKey();
      var changed = false;
      if (key !== state.dateStr) {
        state.dateStr = key;
        changed = true;
      }
      if (state.slotAuto) {
        var slot = mealForDate(new Date());
        if (slot !== state.slotId) { state.slotId = slot; changed = true; }
      }
      if (!changed) return;
      state.round = 0;
      state.shown = {};
      renderStatus();
      if (state.potOpen) recomputePot(false);
    }, 60000);
  }

  async function init() {
    bindEvents();
    renderMenu();
    renderRecent();
    renderSlotPicker();
    renderAvoid();
    renderPantry();
    renderAll();
    try {
      var results = await Promise.all([loadDishes(), loadLogs(), loadSettings(), loadPantryRows()]);
      state.dishes = results[0];
      state.logs = results[1];
      state.settings = results[2];
      state.pantryItems = results[3];
      state.slotAuto = state.settings.slotAuto !== false;
      state.manualSlot = state.settings.manualSlot || "";
      state.slotId = activeSlot();
      state.dateStr = todayKey();
      state.weather = state.settings.weatherCache ? normalizeWeather(state.settings.weatherCache) : null;
      state.shown = {};
      state.round = 0;
      state.viewMode = "fridge";
      state.loaded = true;
      renderMenu();
      renderRecent();
      renderSlotPicker();
      renderAvoid();
      renderPantry();
      renderAll();
    } catch (err) {
      console.warn("[dinner] 初始化读取失败", err);
      state.loaded = true;
      toast("数据没读全，先按空白菜单来。");
      renderAll();
    }
    startClock();
    maybeRefreshWeather();
    registerServiceWorker();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
