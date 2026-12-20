  /* ------------------------------------------------------------------ *
   *  存储：纯浏览器 localStorage（没有账号、没有服务器、没有小手机桥）
   * ------------------------------------------------------------------ */
  var LOCAL_KEYS = {
    dishes: "dinner_dishes_v1",
    meal_logs: "dinner_logs_v1",
    settings: "dinner_settings_v1",
    pantry: "xiaocailan_pantry_v1"
  };
  var SETTINGS_ID = "dinner-settings";
  var WEATHER_KIND_NAME = { mild: "天气不错", hot: "有点热", cold: "有点冷", rain: "下雨了", snow: "下雪了" };

  function storageErrorMessage() {
    return "浏览器没能保存数据（可能开了无痕模式，或存储空间满了）。";
  }
  function readLocalRows(name) {
    var key = LOCAL_KEYS[name];
    if (!key) return [];
    try {
      var raw = localStorage.getItem(key);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function writeLocalRows(name, rows) {
    var key = LOCAL_KEYS[name];
    if (!key) throw new Error("未知的数据类型：" + name);
    try {
      localStorage.setItem(key, JSON.stringify(rows));
    } catch (e) {
      throw new Error(storageErrorMessage());
    }
  }
  async function loadCollection(name) {
    return readLocalRows(name);
  }
  async function createRecord(collection, data) {
    var row = Object.assign({}, data, { id: data && data.id != null ? String(data.id) : "local_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
    var rows = readLocalRows(collection);
    rows.unshift(row);
    writeLocalRows(collection, rows);
    return row;
  }
  async function updateRecord(collection, id, patch) {
    var rows = readLocalRows(collection), found = false;
    rows = rows.map(function (r) {
      if (String(r.id) !== String(id)) return r;
      found = true;
      return Object.assign({}, r, patch);
    });
    if (!found) throw new Error("找不到这条记录。");
    writeLocalRows(collection, rows);
    return rows.filter(function (r) { return String(r.id) === String(id); })[0];
  }
  async function deleteRecord(collection, id) {
    writeLocalRows(collection, readLocalRows(collection).filter(function (r) { return String(r.id) !== String(id); }));
  }

  /* ------------------------------------------------------------------ *
   *  小工具
   * ------------------------------------------------------------------ */
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function pad2(n) { return String(n).padStart(2, "0"); }
  function dateKey(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function todayKey() { return dateKey(new Date()); }
  function addDays(date, n) { var d = new Date(date.getTime()); d.setDate(d.getDate() + n); return d; }
  function parseTime(v) { var t = new Date(v).getTime(); return isFinite(t) ? t : 0; }
  function dateLabelCN(d) { return (d.getMonth() + 1) + "月" + d.getDate() + "日 " + ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][d.getDay()]; }
  function relativeDayLabel(dateStr) {
    if (dateStr === todayKey()) return "今天";
    var y = addDays(new Date(), -1);
    if (dateStr === dateKey(y)) return "昨天";
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      var p = dateStr.split("-");
      return Number(p[1]) + "月" + Number(p[2]) + "日";
    }
    return dateStr || "";
  }
  function timeHHMM(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }
  function mealForDate(d) {
    var mins = d.getHours() * 60 + d.getMinutes();
    if (mins >= 5 * 60 && mins < 10 * 60 + 30) return "breakfast";
    if (mins >= 10 * 60 + 30 && mins < 14 * 60 + 30) return "lunch";
    if (mins >= 14 * 60 + 30 && mins < 17 * 60) return "tea";
    if (mins >= 17 * 60 && mins < 21 * 60 + 30) return "dinner";
    return "late";
  }
  function hashSeed(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 10000) / 10000;
  }
  function uniqStrings(arr) {
    var out = [];
    (arr || []).forEach(function (x) { var s = String(x == null ? "" : x).trim(); if (s && out.indexOf(s) === -1) out.push(s); });
    return out;
  }
  function tasteTags(dish) {
    var t = traitsForDish(dish), tags = [];
    if (t.spicy) tags.push("够味");
    if (t.cold) tags.push("凉快"); else if (t.warm) tags.push("热乎");
    if (t.fried && tags.length < 2) tags.push("解馋");
    if (t.light && tags.length < 2) tags.push("清淡");
    if (t.rice && tags.length < 2) tags.push("管饱");
    if (!tags.length) tags.push("家常");
    return tags.slice(0, 2);
  }
  function lastLogForName(name, logs) {
    var last = null;
    for (var i = 0; i < (logs || []).length; i++) {
      var l = logs[i];
      if (!l || l.dishName !== name) continue;
      if (!last || parseTime(l.eatenAt) > parseTime(last.eatenAt)) last = l;
    }
    return last;
  }

  /* ------------------------------------------------------------------ *
   *  数据形状
   * ------------------------------------------------------------------ */
  function defaultSettings() {
    return { weatherPref: null, weatherCache: null, restrictions: [], customAvoid: [], favs: [], views: null, slotAuto: true, manualSlot: "" };
  }
  function normalizeDish(row) {
    if (!row || typeof row !== "object") return null;
    var name = String(row.name == null ? "" : row.name).replace(/\s+/g, " ").trim().slice(0, 24);
    if (!name) return null;
    var slots = Array.isArray(row.slots) ? row.slots.filter(function (s) { return !!MEALS[s]; }) : [];
    slots = MEAL_ORDER.filter(function (s) { return slots.indexOf(s) !== -1; });
    if (!slots.length) slots = ["lunch", "dinner"];
    var id = row.id != null ? String(row.id) : "dish_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    return Object.assign({}, row, { id: id, name: name, slots: slots, createdAt: row.createdAt || new Date().toISOString() });
  }
  function normalizeLog(row) {
    if (!row || typeof row !== "object") return null;
    var eaten = new Date(row.eatenAt || Date.now());
    if (isNaN(eaten.getTime())) eaten = new Date();
    var id = row.id != null ? String(row.id) : "log_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    var slot = MEALS[row.mealSlot] ? row.mealSlot : "dinner";
    var dishName = String(row.dishName == null ? "" : row.dishName).trim() || "这一顿";
    return Object.assign({}, row, {
      id: id,
      dishId: row.dishId != null ? String(row.dishId) : "",
      dishName: dishName,
      mealSlot: slot,
      mealDate: /^\d{4}-\d{2}-\d{2}$/.test(String(row.mealDate || "")) ? String(row.mealDate) : dateKey(eaten),
      eatenAt: eaten.toISOString()
    });
  }
  function normalizePantryItem(row) {
    if (!row || typeof row !== "object") return null;
    var name = String(row.name == null ? "" : row.name).replace(/\s+/g, " ").trim().slice(0, 20);
    if (!name) return null;
    var canon = canonPantry(name) || name;
    var id = row.id != null ? String(row.id) : "pantry_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    return { id: id, name: name, canon: canon, urgent: !!row.urgent, addedAt: row.addedAt || new Date().toISOString() };
  }
  function normalizePref(p) {
    if (!p || typeof p !== "object") return null;
    var mode = p.mode === "geo" || p.mode === "city" || p.mode === "manual" ? p.mode : "manual";
    return { mode: mode, cityName: String(p.cityName || ""), lat: p.lat != null && isFinite(Number(p.lat)) ? Number(p.lat) : null, lon: p.lon != null && isFinite(Number(p.lon)) ? Number(p.lon) : null, manualKind: String(p.manualKind || "") };
  }
  function normalizeWeather(w) {
    if (!w || typeof w !== "object") return null;
    var kind = ["mild", "hot", "cold", "rain", "snow"].indexOf(w.kind) !== -1 ? w.kind : "mild";
    var temp = w.tempC === null || w.tempC === undefined || w.tempC === "" ? null : Number(w.tempC);
    if (temp !== null && !isFinite(temp)) temp = null;
    return {
      kind: kind,
      label: String(w.label || WEATHER_KIND_NAME[kind]),
      tempC: temp,
      code: w.code != null && isFinite(Number(w.code)) ? Number(w.code) : null,
      city: String(w.city || ""),
      source: String(w.source || "manual"),
      updatedAt: w.updatedAt || new Date().toISOString()
    };
  }
  function normalizeSettingsRecord(row) {
    if (!row || typeof row !== "object") return defaultSettings();
    var favs = Array.isArray(row.favs) ? row.favs.map(String) : [];
    var views = row.views && typeof row.views === "object" ? row.views : null;
    var normViews = null;
    if (views) {
      normViews = {};
      ["fridge", "explore"].forEach(function (k) {
        var v = views[k];
        if (v && MEALS[v.slot]) normViews[k] = { slot: v.slot, mode: v.mode === "explore" ? "explore" : "mix", round: Math.max(0, Math.floor(Number(v.round) || 0)) };
      });
    }
    return {
      weatherPref: normalizePref(row.weatherPref),
      weatherCache: normalizeWeather(row.weatherCache),
      restrictions: uniqStrings(row.restrictions),
      customAvoid: uniqStrings(row.customAvoid).slice(0, 20),
      favs: favs,
      views: normViews,
      slotAuto: row.slotAuto !== false,
      manualSlot: MEALS[row.manualSlot] ? row.manualSlot : ""
    };
  }
  async function saveSettingsRecord(record) {
    var full = Object.assign({}, state.settings, record, { id: SETTINGS_ID });
    writeLocalRows("settings", [full]);
    state.settings = normalizeSettingsRecord(full);
    state.slotAuto = state.settings.slotAuto;
    state.manualSlot = state.settings.manualSlot;
    return state.settings;
  }
  async function loadDishes() {
    var rows = await loadCollection("dishes");
    return rows.map(normalizeDish).filter(Boolean);
  }
  async function loadLogs() {
    var rows = await loadCollection("meal_logs");
    return rows.map(normalizeLog).filter(Boolean).sort(function (a, b) { return parseTime(b.eatenAt) - parseTime(a.eatenAt); });
  }
  async function loadSettings() {
    var rows = await loadCollection("settings");
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i].id) === SETTINGS_ID) return normalizeSettingsRecord(rows[i]);
    }
    return defaultSettings();
  }
  async function loadPantryRows() {
    var rows = await loadCollection("pantry");
    return rows.map(normalizePantryItem).filter(Boolean);
  }
  async function savePantryRows(items) {
    var clean = (items || []).map(normalizePantryItem).filter(Boolean).slice(0, 60);
    writeLocalRows("pantry", clean);
    return clean;
  }

  /* ------------------------------------------------------------------ *
   *  状态
   * ------------------------------------------------------------------ */
  var state = {
    loaded: false,
    slotAuto: true,
    slotId: mealForDate(new Date()),
    manualSlot: "",
    dateStr: todayKey(),
    dishes: [],
    logs: [],
    weather: null,
    settings: defaultSettings(),
    candidates: [],
    blockedCount: 0,
    shown: {},
    bridgeRound: 0,
    potOpen: false,
    viewMode: "fridge",
    round: 0,
    pantryItems: [],
    editDishId: null,
    slotDraft: ["lunch", "dinner"],
    deleteArmId: null,
    deleteTimer: 0,
    chosen: null,
    weatherBusy: null,
    weatherBusyText: "",
    weatherError: "",
    demoFilling: false,
    quotes: {}
  };
  var toastTimer = 0;

  function activeSlot() { return state.slotAuto ? mealForDate(new Date()) : (state.manualSlot || state.slotId); }
  function savedView(kind) { return state.settings.views && state.settings.views[kind] ? state.settings.views[kind] : null; }

  function toast(message) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-on");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-on"); }, 2600);
  }
  var lastFocusedBeforeOverlay = null;
  function showOverlay(id) {
    var el = document.getElementById(id);
    if (!el) return;
    if (!el.classList.contains("is-open")) {
      var active = document.activeElement;
      if (active && active !== document.body && !active.closest(".overlay.is-open")) lastFocusedBeforeOverlay = active;
    }
    el.classList.add("is-open");
    el.setAttribute("aria-hidden", "false");
  }
  function closeOverlay(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("is-open");
    el.setAttribute("aria-hidden", "true");
    if (lastFocusedBeforeOverlay && typeof lastFocusedBeforeOverlay.focus === "function" && document.contains(lastFocusedBeforeOverlay)) {
      try { lastFocusedBeforeOverlay.focus({ preventScroll: true }); } catch (e) {}
    }
    lastFocusedBeforeOverlay = null;
  }
  function findDishById(id) {
    for (var i = 0; i < state.dishes.length; i++) if (String(state.dishes[i].id) === String(id)) return state.dishes[i];
    return null;
  }

  /* ------------------------------------------------------------------ *
   *  天气：浏览器直连 Open-Meteo（免费、无需密钥；断网时手动选）
   * ------------------------------------------------------------------ */
  function weatherIcon(kind) {
    return { mild: "⛅", hot: "☀️", cold: "🧊", rain: "🌧️", snow: "❄️" }[kind] || "⛅";
  }
  function weatherKindName(kind) { return WEATHER_KIND_NAME[kind] || "天气不错"; }
  function weatherSummary(w) {
    if (!w) return "未设置";
    var bits = [w.label || weatherKindName(w.kind)];
    if (w.tempC !== null && w.tempC !== undefined && isFinite(Number(w.tempC))) bits.push(Math.round(Number(w.tempC)) + "°");
    return bits.join(" ");
  }
  function weatherKindFromCode(code, temp) {
    var c = Number(code);
    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].indexOf(c) !== -1) return "rain";
    if ([71, 73, 75, 77, 85, 86].indexOf(c) !== -1) return "snow";
    var t = Number(temp);
    if (isFinite(t) && t >= 28) return "hot";
    if (isFinite(t) && t <= 12) return "cold";
    return "mild";
  }
  function weatherLabelFromCode(code) {
    var c = Number(code);
    if (c === 0) return "晴朗";
    if (c === 1) return "晴间多云";
    if (c === 2) return "多云";
    if (c === 3) return "阴天";
    if (c === 45 || c === 48) return "有雾";
    if ([51, 53, 55, 56, 57].indexOf(c) !== -1) return "毛毛雨";
    if ([61, 63, 65, 66, 67].indexOf(c) !== -1) return "下雨";
    if ([71, 73, 75, 77].indexOf(c) !== -1) return "下雪";
    if ([80, 81, 82].indexOf(c) !== -1) return "阵雨";
    if (c === 85 || c === 86) return "阵雪";
    if (c === 95 || c === 96 || c === 99) return "雷雨";
    return "天气一般";
  }
  function friendlyWeatherError(err) {
    var m = String((err && err.message) || err || "");
    if (/denied|permission|not allowed|拒绝|权限/i.test(m)) return "没有拿到定位权限；可以再试一次，或在下面手动选今天的天气。";
    if (/geolocation|定位/i.test(m)) return m;
    if (/network|fetch|timeout|Timed out|没回应|连不上|networkerror|load failed/i.test(m)) return "天气服务没连上，检查一下网络；也可以直接手动选今天的天气。";
    return m || "天气没取到，手动选一个吧。";
  }
  async function browserFetchJson(url, timeoutMs) {
    if (typeof fetch !== "function") throw new Error("这个浏览器不支持联网查天气，先手动选一个吧。");
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, timeoutMs || 15000) : 0;
    try {
      var res = await fetch(url, { method: "GET", headers: { "Accept": "application/json" }, signal: controller ? controller.signal : undefined });
      if (!res.ok) throw new Error("天气服务没回应（" + res.status + "）");
      return await res.json();
    } catch (err) {
      if (err && err.name === "AbortError") throw new Error("天气服务 timeout");
      if (err && /Failed to fetch|NetworkError|Load failed/i.test(String(err.message))) throw new Error("network fetch failed");
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  async function fetchWeatherAt(lat, lon, cityName) {
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + encodeURIComponent(lat) + "&longitude=" + encodeURIComponent(lon) + "&current=temperature_2m,apparent_temperature,weather_code,is_day&timezone=auto&forecast_days=1";
    var data = await browserFetchJson(url, 15000);
    var cur = data && data.current;
    if (!cur || cur.temperature_2m === null || cur.temperature_2m === undefined) throw new Error("天气数据不完整。");
    var temp = Number(cur.temperature_2m);
    if (!isFinite(temp)) throw new Error("天气数据不完整。");
    var code = Number(cur.weather_code);
    return { kind: weatherKindFromCode(code, temp), label: weatherLabelFromCode(code), tempC: Math.round(temp * 10) / 10, code: code, city: cityName || "", source: "live", updatedAt: new Date().toISOString() };
  }
  function browserGeolocation() {
    return new Promise(function (resolve, reject) {
      if (!navigator.geolocation) {
        reject(new Error("这个浏览器或当前网址不支持定位（定位需要 HTTPS 或 localhost）。"));
        return;
      }
      navigator.geolocation.getCurrentPosition(function (pos) {
        resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      }, function (err) {
        if (err && err.code === 1) reject(new Error("没有拿到定位权限（permission denied）。"));
        else reject(new Error("定位没成功，可以多试一次，或在下面手动选今天的天气。"));
      }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 });
    });
  }
  async function persistWeather(weather, pref) {
    await saveSettingsRecord({ weatherPref: pref, weatherCache: weather });
    state.weather = normalizeWeather(weather);
    state.weatherError = "";
    renderWeather();
    onContextChanged(true);
  }
  function renderWeatherState() {
    var box = $("#weatherStatus");
    if (!box) return;
    var html = "";
    if (state.weatherBusy) html = esc(state.weatherBusyText || "正在查天气…");
    else if (state.weatherError) html = "天气还没更新成功" + '<span class="ws-err">' + esc(state.weatherError) + "</span>";
    else if (state.weather) html = "现在记下的天气：" + esc(weatherIcon(state.weather.kind) + " " + weatherSummary(state.weather) + (state.weather.city ? " · " + state.weather.city : "") + (state.weather.source === "manual" ? " · 手动" : "")) + '<span class="ws-note">冷天偏热乎，热天偏清爽，下雨天偏暖胃。随时可以点下面的按钮改。</span>';
    else html = "还没设天气。不设置也能推荐，只是少了天气这一点参考。";
    box.innerHTML = html;
    box.classList.toggle("is-error", !!state.weatherError && !state.weatherBusy);
    var disabled = !!state.weatherBusy;
    ["#weatherGeoBtn", "#weatherCityBtn", "#weatherCityInput"].forEach(function (sel) { var el = $(sel); if (el) el.disabled = disabled; });
    $$("#manualWeatherGrid button").forEach(function (b) { b.disabled = disabled; var on = !!(state.weather && state.weather.source !== "live" && state.weather.kind === b.getAttribute("data-manual-weather")); b.classList.toggle("is-on", on && !disabled); });
  }
  function openWeatherOverlay() {
    state.weatherError = "";
    var pref = state.settings && state.settings.weatherPref;
    var input = $("#weatherCityInput");
    if (input && pref && pref.mode === "city" && pref.cityName) input.value = pref.cityName;
    renderWeatherState();
    showOverlay("weatherOverlay");
  }
  async function requestGeoWeather() {
    if (state.weatherBusy) return;
    state.weatherBusy = "geo";
    state.weatherBusyText = "正在定位并读取天气…";
    state.weatherError = "";
    renderWeatherState();
    var started = Date.now();
    try {
      var pos = await browserGeolocation();
      var w = await fetchWeatherAt(Number(pos.lat), Number(pos.lng), "附近");
      await persistWeather(w, { mode: "geo", cityName: "", lat: Number(pos.lat), lon: Number(pos.lng), manualKind: "" });
      closeOverlay("weatherOverlay");
      toast("天气记下了：" + weatherSummary(w));
    } catch (err) {
      console.warn("[dinner] 定位天气失败", err);
      state.weatherError = friendlyWeatherError(err);
      toast("天气没取到，可以手动选一个。");
    } finally {
      // 让「正在查」至少被看见一小会儿，避免闪烁
      var spent = Date.now() - started;
      if (spent < 350 && state.loaded) await new Promise(function (r) { setTimeout(r, 350 - spent); });
      state.weatherBusy = null;
      state.weatherBusyText = "";
      renderWeatherState();
    }
  }
  async function queryCityWeather() {
    if (state.weatherBusy) return;
    var input = $("#weatherCityInput");
    var city = input ? String(input.value || "").trim() : "";
    if (!city) { toast("先写个城市名，比如 杭州。"); if (input) input.focus(); return; }
    state.weatherBusy = "city";
    state.weatherBusyText = "正在查这座城市的天气…";
    state.weatherError = "";
    renderWeatherState();
    var started = Date.now();
    try {
      var geoUrl = "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(city) + "&count=1&language=zh&format=json";
      var geoData = await browserFetchJson(geoUrl, 15000);
      var hit = geoData && geoData.results && geoData.results[0];
      if (!hit) throw new Error("没找到这座城市，换个名字试试。");
      var cityName = String(hit.name || city);
      var w = await fetchWeatherAt(Number(hit.latitude), Number(hit.longitude), cityName);
      await persistWeather(w, { mode: "city", cityName: cityName, lat: Number(hit.latitude), lon: Number(hit.longitude), manualKind: "" });
      closeOverlay("weatherOverlay");
      toast("天气记下了：" + weatherSummary(w) + " · " + cityName);
    } catch (err) {
      console.warn("[dinner] 城市天气失败", err);
      state.weatherError = friendlyWeatherError(err);
      toast("天气没取到，可以手动选一个。");
    } finally {
      var spent = Date.now() - started;
      if (spent < 350 && state.loaded) await new Promise(function (r) { setTimeout(r, 350 - spent); });
      state.weatherBusy = null;
      state.weatherBusyText = "";
      renderWeatherState();
    }
  }
  async function setManualWeather(kind) {
    if (state.weatherBusy) return;
    var labels = { mild: "正常", hot: "有点热", cold: "有点冷", rain: "下雨", snow: "下雪" };
    if (!labels[kind]) return;
    var w = { kind: kind, label: labels[kind], tempC: null, code: null, city: "", source: "manual", updatedAt: new Date().toISOString() };
    state.weatherBusy = "manual";
    state.weatherBusyText = "正在记下天气…";
    state.weatherError = "";
    renderWeatherState();
    try {
      await persistWeather(w, { mode: "manual", cityName: "", lat: null, lon: null, manualKind: kind });
      closeOverlay("weatherOverlay");
      toast("天气记下了：" + labels[kind]);
    } catch (err) {
      console.warn("[dinner] 手动天气保存失败", err);
      state.weatherError = "天气没记上：" + String((err && err.message) || "再试一次。");
      toast("天气没记上，再试一次。");
    } finally {
      state.weatherBusy = null;
      state.weatherBusyText = "";
      renderWeatherState();
    }
  }
  async function maybeRefreshWeather() {
    var pref = state.settings && state.settings.weatherPref;
    if (!pref || (pref.mode !== "city" && pref.mode !== "geo")) return;
    var age = state.weather && state.weather.updatedAt ? Date.now() - parseTime(state.weather.updatedAt) : Infinity;
    if (age < 30 * 60 * 1000) return;
    if (!isFinite(Number(pref.lat)) || !isFinite(Number(pref.lon))) return;
    try {
      var w = await fetchWeatherAt(Number(pref.lat), Number(pref.lon), pref.cityName || "");
      await persistWeather(w, pref);
    } catch (err) { console.warn("[dinner] 自动刷新天气失败", err); }
  }
