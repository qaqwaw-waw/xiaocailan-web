// 浏览器端到端回归：用本机 Edge/Chrome 无头模式驱动真实页面（无第三方依赖）。
// 前置：另开终端先启动 `node serve.mjs 5180`。
// 运行：`node tools/e2e.mjs`（可用 EDGE_PATH 指定浏览器，SHOTS_DIR 指定截图目录）。
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const WEB = dirname(HERE);
const BASE = process.env.E2E_URL || "http://127.0.0.1:5180/";
const SHOTS = process.env.SHOTS_DIR || join(WEB, ".shots");
const PROFILE = join(WEB, ".e2e-profile");
const PORT = Number(process.env.E2E_PORT || 9236);
const PROXY = process.env.E2E_PROXY || "";
const EDGE_CANDIDATES = [
  process.env.EDGE_PATH,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
].filter(Boolean);
const browserPath = EDGE_CANDIDATES.find((p) => existsSync(p));
if (!browserPath) throw new Error("没有找到 Edge/Chrome，可用 EDGE_PATH 指定可执行文件路径。");
mkdirSync(SHOTS, { recursive: true });
rmSync(PROFILE, { recursive: true, force: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assert = (cond, msg) => {
  if (!cond) throw new Error("ASSERT FAILED: " + msg);
  console.log("PASS  " + msg);
};

const child = spawn(browserPath, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${PROFILE}`,
  "--remote-allow-origins=*",
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-gpu",
  "--hide-scrollbars",
  ...(PROXY ? [`--proxy-server=${PROXY}`] : []),
  "--window-size=390,860",
  "about:blank"
], { stdio: "ignore" });

let page = null;
let ws = null;

async function connect() {
  let version = null;
  for (let i = 0; i < 80; i++) {
    try {
      version = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
      if (version && version.webSocketDebuggerUrl) break;
    } catch (e) { /* 还没启动好 */ }
    await sleep(150);
  }
  if (!version) throw new Error("浏览器调试端口没有就绪");
  for (let i = 0; i < 40; i++) {
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
    page = list.find((t) => t.type === "page");
    if (page) break;
    await sleep(100);
  }
  if (!page) throw new Error("没有找到页面 target");
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", () => reject(new Error("调试 WebSocket 连接失败")), { once: true });
  });
}

let nextId = 1;
const pending = new Map();
const pageErrors = [];
const pageConsoleErrors = [];
let offlinePhase = false;

function attachSocket() {
  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(String(event.data));
    if (msg.id) {
      const p = pending.get(msg.id);
      if (!p) return;
      pending.delete(msg.id);
      if (msg.error) p.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      else p.resolve(msg.result);
      return;
    }
    if (msg.method === "Runtime.exceptionThrown") {
      pageErrors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
    } else if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
      pageConsoleErrors.push(msg.params.args.map((a) => a.value || a.description || "").join(" "));
    } else if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error" && !offlinePhase) {
      pageConsoleErrors.push("[log] " + msg.params.entry.text + " " + (msg.params.entry.url || ""));
    }
  });
  ws.addEventListener("close", () => {
    for (const p of pending.values()) p.reject(new Error("调试连接已关闭"));
    pending.clear();
  });
}

function send(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function ev(expression) {
  const res = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
  if (res.exceptionDetails) {
    throw new Error("页面脚本出错: " + (res.exceptionDetails.exception?.description || res.exceptionDetails.text) + "\n表达式: " + expression.slice(0, 260));
  }
  return res.result ? res.result.value : undefined;
}

async function waitFor(expression, label, timeout = 9000) {
  const start = Date.now();
  let last;
  while (Date.now() - start < timeout) {
    try {
      last = await ev(expression);
      if (last) return last;
    } catch (e) { last = e.message; }
    await sleep(90);
  }
  throw new Error("等待超时：" + label + "（" + expression.slice(0, 180) + "）最后结果=" + JSON.stringify(last));
}

const q = (sel) => `document.querySelector(${JSON.stringify(sel)})`;
const exists = (sel) => `!!${q(sel)}`;
const isOpen = (id) => `${q("#" + id)}.classList.contains("is-open")`;

async function clickDom(sel) {
  const ok = await ev(`(()=>{const el=${q(sel)}; if(!el) return false; el.click(); return true;})()`);
  if (!ok) throw new Error("找不到要点击的元素：" + sel);
}
async function realClick(sel) {
  const rect = await ev(`(()=>{const el=${q(sel)}; if(!el) return null; el.scrollIntoView({block:"center"}); const r=el.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};})()`);
  if (!rect) throw new Error("找不到要真实点击的元素：" + sel);
  assert(rect.w > 8 && rect.h > 8, `可点击区域足够大：${sel} (${Math.round(rect.w)}×${Math.round(rect.h)})`);
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: rect.x, y: rect.y });
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: rect.x, y: rect.y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: rect.x, y: rect.y, button: "left", clickCount: 1 });
}
async function setInput(sel, value) {
  const ok = await ev(`(()=>{const el=${q(sel)}; if(!el) return false; el.focus(); el.value=${JSON.stringify(value)}; el.dispatchEvent(new Event("input",{bubbles:true})); return true;})()`);
  if (!ok) throw new Error("找不到输入框：" + sel);
}
const readLs = (key) => ev(`JSON.parse(localStorage.getItem(${JSON.stringify(key)}) || "null")`);
const countText = (sel) => ev(`document.querySelectorAll(${JSON.stringify(sel)}).length`);

async function viewport(width, height, mobile = true, dpr = 2) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: dpr, mobile });
}
async function shot(name) {
  await sleep(280);
  const res = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
  const path = join(SHOTS, name);
  writeFileSync(path, Buffer.from(res.data, "base64"));
  console.log("SHOT  " + path);
}
async function checkLayout(label, expectedWidth = 0) {
  // 移动端模拟时页面的最小内容宽度可能把 innerWidth 撑大，所以小屏检查要传入设备真实宽度
  const target = Number(expectedWidth) > 0 ? String(Number(expectedWidth)) : "innerWidth";
  const r = await ev(`(()=>{const vw=${target}; const bad=[]; document.querySelectorAll("body *").forEach(el=>{const cs=getComputedStyle(el); if(cs.display==="none"||cs.visibility==="hidden"||cs.opacity==="0") return; const r=el.getBoundingClientRect(); if(r.width>0&&r.height>0&&(r.right>vw+1||r.left<-1)) bad.push(el.tagName+"."+String(el.className).slice(0,30)+" ["+Math.round(r.left)+","+Math.round(r.right)+"]");}); return {vw,innerWidth,docW:document.documentElement.scrollWidth,bad:bad.slice(0,10)};})()`);
  assert(r.docW <= r.vw + 1 && r.bad.length === 0, `${label} 在 ${r.vw}px 宽没有横向溢出 ${r.bad.length ? JSON.stringify(r.bad) : ""}`);
}
const pantryToken = (name) => `[...document.querySelectorAll("#pantryTokens .pantry-token")].find(t=>t.querySelector(".pantry-token-name").textContent===${JSON.stringify(name)})`;

async function run() {
  await connect();
  attachSocket();
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Log.enable");
  await send("Network.enable");
  await send("Emulation.setTimezoneOverride", { timezoneId: "Asia/Shanghai" });
  await viewport(390, 844);
  await send("Page.navigate", { url: BASE });
  await waitFor(`document.readyState==="complete" && !!document.querySelector("#potHint")`, "首页加载");
  await waitFor(`!!${q("#dateLine")} && ${q("#dateLine")}.textContent.includes("月")`, "状态栏渲染");
  await waitFor(`document.querySelectorAll("#pantryChipGroups .pantry-chip").length > 40`, "小菜蓝常见食材渲染");

  /* ---------- 1. 首屏 ---------- */
  assert((await ev(`document.title`)).includes("今晚吃什么"), "页面标题正确");
  assert(await ev(`${q("#potResult")}.hidden`), "首屏小锅合着，结果区隐藏");
  assert((await ev(`${q("#potHint")}.textContent`)).includes("掀开锅盖"), "锅下提示引导掀盖");
  assert(await ev(`document.querySelectorAll(".quick-btn").length === 3 && !!${q("#pantryLink")}`), "首页有醒目的「小菜蓝」入口和菜单/最近入口");
  assert((await readLs("dinner_dishes_v1")) === null, "全新浏览器没有预置菜单数据");
  await shot("01-home.png");
  await checkLayout("首屏");

  /* ---------- 2. 开锅（空菜单先看菜本） ---------- */
  await realClick("#potBtn");
  await waitFor(`!${q("#potResult")}.hidden && document.querySelectorAll("#suggestionList .pick-card").length === 3`, "真实点击小锅开锅");
  assert((await ev(`${q("#potBtn")}.getAttribute("aria-expanded")`)) === "true", "锅按钮 aria-expanded=true");
  assert((await ev(`document.querySelectorAll("#suggestionList .pick-card").length`)) === 3, "开锅后给出 3 道推荐");
  assert((await ev(`document.querySelectorAll("#suggestionList .tag-new").length`)) === 3, "空菜单时推荐来自没试过的菜本");
  assert((await ev(`${q("#roundBadge")}.textContent`)) === "第 1 锅", "轮次标记为第 1 锅");
  await ev(`window.scrollTo(0, ${q("#potResult")}.offsetTop - 8)`);
  await shot("02-pot-open.png");
  await checkLayout("开锅结果");

  /* ---------- 3. 我的菜单：示例、编辑、二次确认删除、手加 ---------- */
  await clickDom("#menuLink");
  await waitFor(isOpen("menuOverlay"), "打开我的菜单");
  assert((await ev(`${q("#dishList")}.textContent`)).includes("还没有常吃的菜"), "空菜单有引导");
  assert(await ev(`!${q("#demoFillBtn")}.hidden`), "空菜单时显示填示例按钮");
  await clickDom("#demoFillBtn");
  await waitFor(`(JSON.parse(localStorage.getItem("dinner_dishes_v1")||"[]")).length === 12`, "一键填入 12 样示例", 12000);
  await waitFor(`document.querySelectorAll("#dishList .dish-row").length === 12`, "示例菜单渲染 12 行");
  assert((await ev(`${q("#menuCount")}.textContent`)) === "12 道", "菜单计数 12 道");
  assert(await ev(`${q("#demoFillBtn")}.hidden`), "有菜之后隐藏填示例按钮");
  await shot("03-menu-demo.png");
  await checkLayout("我的菜单弹层");

  // 编辑「青椒土豆丝」
  await ev(`(()=>{const row=[...document.querySelectorAll("#dishList .dish-row")].find(r=>r.querySelector(".dish-row-name").textContent==="青椒土豆丝"); row.querySelector("[data-edit-dish]").click();})()`);
  await waitFor(`${q("#dishName")}.value === "青椒土豆丝" && !${q("#cancelEditBtn")}.hidden`, "进入编辑态");
  assert((await ev(`${q("#saveDishBtn")}.textContent`)) === "保存修改", "编辑态按钮文案切换");
  await setInput("#dishName", "家常青椒土豆丝");
  await clickDom(`#slotChips [data-slot="dinner"]`);
  await clickDom("#saveDishBtn");
  await waitFor(`JSON.parse(localStorage.getItem("dinner_dishes_v1")||"[]").some(d=>d.name==="家常青椒土豆丝")`, "编辑保存生效");
  let dishes = await readLs("dinner_dishes_v1");
  assert(dishes.length === 12 && !dishes.some((d) => d.name === "青椒土豆丝"), "编辑是更新原菜名而不是新增一道");
  assert(dishes.find((d) => d.name === "家常青椒土豆丝").slots.indexOf("dinner") === -1, "编辑时取消「晚餐」饭点也保存了");
  assert(await ev(`!${q("#dishName")}.value && ${q("#cancelEditBtn")}.hidden`), "保存后表单重置、退出编辑态");

  // 删除「可乐鸡翅」：先点一次只进入确认，再点才真删
  const clickDelete = (name) => ev(`(()=>{const row=[...document.querySelectorAll("#dishList .dish-row")].find(r=>r.querySelector(".dish-row-name").textContent===${JSON.stringify(name)}); if(!row) return false; row.querySelector("[data-delete-dish]").click(); return true;})()`);
  await clickDelete("可乐鸡翅");
  await waitFor(`[...document.querySelectorAll("#dishList .dish-row")].some(r=>r.querySelector(".dish-row-name").textContent==="可乐鸡翅" && r.querySelector("[data-delete-dish]").textContent==="再点才删")`, "删除第一次点击进入待确认");
  assert((await readLs("dinner_dishes_v1")).some((d) => d.name === "可乐鸡翅"), "第一次点击不会直接删掉");
  await clickDelete("可乐鸡翅");
  await waitFor(`!(JSON.parse(localStorage.getItem("dinner_dishes_v1")||"[]")).some(d=>d.name==="可乐鸡翅")`, "第二次点击真正删除");
  dishes = await readLs("dinner_dishes_v1");
  assert(dishes.length === 11, "删除后剩 11 道");

  // 手动加一道 + 重名校验
  await setInput("#dishName", "番茄鸡蛋面");
  await clickDom("#saveDishBtn");
  await waitFor(`(JSON.parse(localStorage.getItem("dinner_dishes_v1")||"[]")).length === 12`, "手动加一道常吃");
  assert((await ev(`${q("#dishName")}.value`)) === "", "加入成功后清空输入框");
  await setInput("#dishName", "番茄鸡蛋面");
  await clickDom("#saveDishBtn");
  await waitFor(`${q("#toast")}.textContent.includes("已经有")`, "重名菜给出提示");
  assert((await readLs("dinner_dishes_v1")).length === 12, "重名不会写入重复记录");
  await setInput("#dishName", "");
  await clickDom(`[data-close="menuOverlay"]`);
  await waitFor(`!${isOpen("menuOverlay")}`, "关闭我的菜单");
  assert((await ev(`${q("#menuCountMini")}.textContent`)).includes("12 道常吃"), "首页菜单入口同步为 12 道常吃");

  /* ---------- 4. 小菜蓝：点选、手输多种、别名去重、先吃、减项 ---------- */
  await ev(`window.scrollTo(0, 0)`);
  await clickDom("#pantryLink");
  await waitFor(isOpen("pantryOverlay"), "打开小菜蓝");
  assert((await ev(`${q("#pantryCount")}.textContent`)) === "0 样", "小菜蓝初始为空");
  assert(await ev(`!${q("#pantryEmpty")}.hidden`), "空状态引导可见");
  assert((await countText("#pantryChipGroups .pantry-chip")) >= 70, "常见食材芯片充足");
  assert((await countText("#pantryChipGroups .pantry-group")) === 4, "常见食材分 4 类");
  await shot("04-pantry-empty.png");
  await checkLayout("小菜蓝弹层（空）");

  for (const [name, expectedLen] of [["番茄", 1], ["鸡蛋", 2], ["土豆", 3]]) {
    await clickDom(`[data-pantry-chip="${name}"]`);
    await waitFor(`(JSON.parse(localStorage.getItem("xiaocailan_pantry_v1")||"[]")).length === ${expectedLen}`, "点选食材：" + name);
  }
  await setInput("#pantryCustomInput", "鸡腿肉、粉丝 莲藕");
  await clickDom("#pantryAddBtn");
  await waitFor(`(JSON.parse(localStorage.getItem("xiaocailan_pantry_v1")||"[]")).length === 6`, "手输多种食材并拆分保存");
  let pantry = await readLs("xiaocailan_pantry_v1");
  assert(pantry.map((p) => p.name).join("、") === "番茄、鸡蛋、土豆、鸡腿肉、粉丝、莲藕", "小菜蓝保留用户输入的食材写法");
  assert(pantry.find((p) => p.name === "鸡腿肉").canon === "鸡肉", "别名归一：鸡腿肉归到鸡肉料仓");
  assert((await ev(`${q("#pantryCustomInput")}.value`)) === "", "手输成功后清空输入框");
  assert((await countText("#pantryChipGroups .pantry-chip.is-in")) >= 4, "已放入的常见食材芯片打勾（含别名归一的鸡肉、莲藕、粉丝）");
  assert((await ev(`${q('[data-pantry-chip="番茄"]')}.classList.contains("is-in") && ${q('[data-pantry-chip="番茄"]')}.getAttribute("aria-pressed")==="true"`)), "番茄芯片显示已在小菜蓝里");
  assert((await ev(`${q("#pantryCount")}.textContent`)) === "6 样", "小菜蓝计数为 6 样");

  // 重复别名：西红柿 = 番茄
  await setInput("#pantryCustomInput", "西红柿");
  await clickDom("#pantryAddBtn");
  await waitFor(`${q("#toast")}.textContent.includes("已经有")`, "别名重复时提示已有");
  assert((await readLs("xiaocailan_pantry_v1")).length === 6, "西红柿不会重复加进小菜蓝");

  // 取消勾选土豆，再加回来
  await clickDom(`[data-pantry-chip="土豆"]`);
  await waitFor(`(JSON.parse(localStorage.getItem("xiaocailan_pantry_v1")||"[]")).length === 5`, "点已选芯片可拿出食材");
  await clickDom(`[data-pantry-chip="土豆"]`);
  await waitFor(`(JSON.parse(localStorage.getItem("xiaocailan_pantry_v1")||"[]")).length === 6`, "再点一次可放回食材");

  // 番茄标记「先吃」
  await ev(`${pantryToken("番茄")}.querySelector("[data-pantry-urgent]").click()`);
  await waitFor(`(JSON.parse(localStorage.getItem("xiaocailan_pantry_v1")||"[]")).find(p=>p.name==="番茄").urgent === true`, "标记先吃并持久化");
  assert((await ev(`${pantryToken("番茄")}.classList.contains("is-urgent")`)), "先吃食材有高亮样式");
  assert((await ev(`${pantryToken("番茄")}.querySelector("[data-pantry-urgent]").getAttribute("aria-pressed")`)) === "true", "先吃按钮 aria-pressed 正确");
  await ev(`${q("#pantryBody")}.scrollTop = 0`);
  await shot("05-pantry-ready.png");
  await checkLayout("小菜蓝弹层（已有食材）");

  await clickDom(`[data-close="pantryOverlay"]`);
  await waitFor(`!${isOpen("pantryOverlay")}`, "关闭小菜蓝");
  await waitFor(`document.querySelectorAll("#suggestionList .pick-card").length === 3`, "小菜蓝变化后推荐已刷新");
  assert((await ev(`${q("#pantryMini")}.textContent`)).includes("6 样"), "首页小菜蓝入口同步数量");
  const fridgeTexts = await ev(`[...document.querySelectorAll("#suggestionList .pick-card")].map(c=>({name:c.querySelector(".pick-name").textContent, reason:c.querySelector(".pick-reason").textContent, fridge:(c.querySelector(".pick-fridge")||{}).textContent||"", isNew:!!c.querySelector(".tag-new"), isFav:!!c.querySelector(".tag-fav")}))`);
  assert(fridgeTexts[0].fridge.includes("小菜蓝里有"), "推荐第 1 名用上了小菜蓝里的食材");
  assert(fridgeTexts[0].reason.includes("小菜蓝里") && fridgeTexts[0].reason.includes("标了先吃"), "第 1 名优先安排标记先吃的食材");
  const urgentReasons = fridgeTexts.filter((x) => x.reason.includes("标了先吃"));
  assert(urgentReasons.length > 0 && urgentReasons.every((x) => x.reason.includes("番茄标了先吃")), "先吃理由只点名真正标了先吃的番茄，不会误写成其他食材");
  assert(fridgeTexts.some((x) => x.fridge.includes("番茄（先吃）")), "推荐卡展示先吃食材标签");
  assert(fridgeTexts.some((x) => /鸡腿肉|鸡蛋|土豆|莲藕|粉丝/.test(x.fridge)), "推荐卡能匹配别名/其他小菜蓝食材");
  await ev(`document.querySelector("#potResult").scrollIntoView({block:"start"})`);
  await shot("06-pot-priority.png");
  await checkLayout("小菜蓝优先推荐结果");

  /* ---------- 5. 只吃新菜 + 收进常吃 ---------- */
  await clickDom("#exploreBtn");
  await waitFor(`${q("#exploreBtn")}.getAttribute("aria-pressed")==="true" && document.querySelectorAll("#suggestionList .pick-card").length === 3`, "切到只吃新菜");
  let exploreState = await ev(`(()=>{const cards=[...document.querySelectorAll("#suggestionList .pick-card")]; return {newCount:cards.filter(c=>c.querySelector(".tag-new")).length, names:cards.map(c=>c.querySelector(".pick-name").textContent), saveTexts:cards.map(c=>c.querySelector(".pick-save").textContent)};})()`);
  let homeNames = (await readLs("dinner_dishes_v1")).map((d) => d.name);
  assert(exploreState.newCount === 3 && exploreState.names.every((n) => !homeNames.includes(n)), "只吃新菜只端没写进常吃的菜");
  assert((await ev(`${q("#pickerSub")}.textContent`)).includes("只翻没试过的新菜"), "只吃新菜有清楚的说明");
  await shot("07-explore.png");
  const beforeSaveDishes = 12;
  const firstExploreName = exploreState.names[0];
  assert(exploreState.saveTexts[0].includes("收进我的常吃"), "新菜提供收进常吃的入口");
  await ev(`document.querySelector("#suggestionList .pick-save").click()`);
  await waitFor(`(JSON.parse(localStorage.getItem("dinner_dishes_v1")||"[]")).length === ${beforeSaveDishes + 1}`, "把新菜收进我的常吃");
  dishes = await readLs("dinner_dishes_v1");
  assert(dishes[0].name === firstExploreName, "收进常吃的是刚才那道新菜");
  assert(dishes[0].slots.length > 0, "收进常吃时带上适合的饭点");
  await waitFor(`document.querySelectorAll("#suggestionList .pick-card").length === 3`, "收菜后推荐重排完成");
  await clickDom("#exploreBtn");
  await waitFor(`${q("#exploreBtn")}.getAttribute("aria-pressed")==="false"`, "切回混搭推荐");

  /* ---------- 6. 好，就它 + 最近吃过补记 ---------- */
  await ev(`document.querySelector("#suggestionList .pick-hit").click()`);
  await waitFor(isOpen("chosenOverlay"), "打开「好，就吃它」确认弹层");
  const chosenName = await ev(`${q("#chosenName")}.textContent`);
  assert(chosenName.length > 0, "确认弹层显示菜名：" + chosenName);
  assert((await ev(`${q("#chosenSub")}.textContent`)).length > 5, "确认弹层显示饭点与口味标签");
  assert((await ev(`${q("#chosenNote")}.textContent`)).length > 10, "确认弹层显示推荐理由");
  await shot("08-chosen.png");
  await checkLayout("就它了确认弹层");
  await clickDom("#chosenOkBtn");
  await waitFor(`(JSON.parse(localStorage.getItem("dinner_logs_v1")||"[]")).length === 1 && !${isOpen("chosenOverlay")}`, "点「好，开饭」写入最近吃过");
  let logs = await readLs("dinner_logs_v1");
  assert(logs[0].dishName === chosenName, "记录里是刚才选中的菜");
  assert(logs[0].mealDate === (await ev(`(()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");})()`)), "记录日期为今天");
  assert((await ev(`${q("#recentMini")}.textContent`)).includes(chosenName), "首页最近吃过入口同步菜名");

  await clickDom("#recentLink");
  await waitFor(isOpen("recentOverlay"), "打开最近吃过");
  assert((await countText("#recentList .recent-row")) === 1, "最近吃过显示 1 条");
  assert((await ev(`${q("#recentList")}.textContent`)).includes(chosenName), "最近吃过显示了刚选的菜");
  const optionsCount = await ev(`document.querySelectorAll("#logDishSelect option").length`);
  assert(optionsCount === 13, "补记下拉列出全部 13 道菜单菜");
  await ev(`(()=>{const s=document.querySelector("#logDishSelect"); s.selectedIndex = s.options.length > 1 ? 1 : 0; s.dispatchEvent(new Event("change",{bubbles:true}));})()`);
  const manualDishName = await ev(`${q("#logDishSelect")}.value`);
  await clickDom("#manualLogBtn");
  await waitFor(`(JSON.parse(localStorage.getItem("dinner_logs_v1")||"[]")).length === 2`, "手动补记一顿");
  logs = await readLs("dinner_logs_v1");
  assert(logs[0].dishName === manualDishName && logs[0].source === "manual", "补记记录菜名与来源正确");
  await waitFor(`document.querySelectorAll("#recentList .recent-row").length === 2`, "最近吃过列表更新为 2 条");
  await shot("09-recent.png");
  await checkLayout("最近吃过弹层");
  await clickDom(`[data-close="recentOverlay"]`);
  await waitFor(`!${isOpen("recentOverlay")}`, "关闭最近吃过");

  /* ---------- 7. 天气：手动选择（离线也能用） ---------- */
  await clickDom("#weatherBtn");
  await waitFor(isOpen("weatherOverlay"), "打开天气弹层");
  await clickDom(`[data-manual-weather="cold"]`);
  await waitFor(`(()=>{const rows=JSON.parse(localStorage.getItem("dinner_settings_v1")||"[]"); const s=rows.find(r=>r.id==="dinner-settings"); return s && s.weatherCache && s.weatherCache.kind==="cold" && s.weatherCache.source==="manual";})() && !${isOpen("weatherOverlay")}`, "手动选天气并保存");
  const weatherText = await ev(`${q("#weatherBtn")}.querySelector(".weather-text").textContent`);
  assert(weatherText.includes("有点冷"), "首页天气按钮显示「有点冷」，实际：" + weatherText);
  assert((await ev(`${q("#weatherBtn")}.getAttribute("data-kind")`)) === "cold", "天气按钮 data-kind 同步");
  toastAssert: {
    const t = await ev(`${q("#toast")}.textContent`);
    assert(t.includes("天气记下了"), "保存天气有反馈");
  }

  /* ---------- 8. 忌口：预设 + 自定义即时生效 ---------- */
  await clickDom("#avoidBtn");
  await waitFor(isOpen("avoidOverlay"), "打开忌口表");
  assert((await countText("#avoidChips .avoid-chip")) >= 12, "忌口表有足够多的常见忌口");
  await clickDom(`[data-avoid="spicy"]`);
  await waitFor(`(()=>{const rows=JSON.parse(localStorage.getItem("dinner_settings_v1")||"[]"); const s=rows.find(r=>r.id==="dinner-settings"); return s && Array.isArray(s.restrictions) && s.restrictions.includes("spicy");})()`, "勾选不吃辣并保存");
  await waitFor(`${q("#pickerSub")}.textContent.includes("按忌口避开了")`, "忌口影响推荐并显示避开数量");
  const subAfterSpicy = await ev(`${q("#pickerSub")}.textContent`);
  const blockedMatch = subAfterSpicy.match(/避开了 (\d+) 道/);
  const blockedBySpicy = blockedMatch ? Number(blockedMatch[1]) : 0;
  assert(blockedBySpicy > 0, "不吃辣确实筛掉了辣菜（" + blockedBySpicy + " 道）");
  const namesAfterSpicy = await ev(`[...document.querySelectorAll("#suggestionList .pick-name")].map(n=>n.textContent)`);
  assert(namesAfterSpicy.every((n) => !/(辣|麻辣|水煮|红油|香锅|干锅|剁椒|泡椒|藤椒|花椒)/.test(n)), "不吃辣时推荐里没有明显辣菜：" + namesAfterSpicy.join("、"));
  assert((await ev(`${q("#avoidCount")}.textContent`)) === "1", "首页忌口角标同步为 1");
  await shot("10-avoid.png");
  await checkLayout("忌口表弹层");

  await setInput("#avoidCustomInput", "番茄");
  await clickDom("#avoidAddBtn");
  await waitFor(`(()=>{const rows=JSON.parse(localStorage.getItem("dinner_settings_v1")||"[]"); const s=rows.find(r=>r.id==="dinner-settings"); return s && Array.isArray(s.customAvoid) && s.customAvoid.includes("番茄");})()`, "自定义忌口保存");
  assert((await ev(`${q("#avoidCustomInput")}.value`)) === "", "自定义忌口加入后清空输入框");
  waitFor_counts: {
    const subAfterCustom = await waitFor(`${q("#pickerSub")}.textContent.includes("避开了") ? ${q("#pickerSub")}.textContent : ""`, "自定义忌口刷新推荐");
    const m2 = subAfterCustom.match(/避开了 (\d+) 道/);
    assert(m2 && Number(m2[1]) > blockedBySpicy, "自定义忌口让被避开的菜更多（" + blockedBySpicy + " → " + (m2 ? m2[1] : "?") + "）");
  }
  const afterCustom = await ev(`[...document.querySelectorAll("#suggestionList .pick-card")].map(c=>({name:c.querySelector(".pick-name").textContent, fridge:(c.querySelector(".pick-fridge")||{}).textContent||""}))`);
  assert(afterCustom.every((x) => !/番茄|西红柿/.test(x.name) && !/番茄|西红柿/.test(x.fridge)), "自定义避开番茄后推荐不再出现番茄菜或番茄标签：" + afterCustom.map((x) => x.name).join("、"));
  assert((await ev(`${q("#avoidCustomList")}.textContent`)).includes("番茄"), "自定义忌口显示在忌口表里");
  await clickDom(`[data-remove-custom="0"]`);
  await waitFor(`(()=>{const rows=JSON.parse(localStorage.getItem("dinner_settings_v1")||"[]"); const s=rows.find(r=>r.id==="dinner-settings"); return s && Array.isArray(s.customAvoid) && s.customAvoid.length===0;})()`, "移除自定义忌口");
  await clickDom(`[data-avoid="spicy"]`);
  await waitFor(`(()=>{const rows=JSON.parse(localStorage.getItem("dinner_settings_v1")||"[]"); const s=rows.find(r=>r.id==="dinner-settings"); return s && Array.isArray(s.restrictions) && s.restrictions.length===0;})()`, "取消不吃辣");
  assert((await ev(`${q("#avoidCount")}.textContent`)) === "0" && (await ev(`${q("#avoidCount")}.classList.contains("is-zero")`)), "清空忌口后角标归零");
  await clickDom(`[data-close="avoidOverlay"]`);
  await waitFor(`!${isOpen("avoidOverlay")}`, "关闭忌口表");

  /* ---------- 9. 哪一顿：下午茶 → 跟着时间走 ---------- */
  await clickDom("#mealPill");
  await waitFor(isOpen("slotOverlay"), "打开哪一顿");
  assert((await countText("#slotPickGrid .slot-pick")) === 6, "饭点选择有「跟着时间走」+ 5 顿");
  await clickDom(`[data-slot-pick="tea"]`);
  await waitFor(`!${isOpen("slotOverlay")} && ${q("#mealPill")}.textContent.startsWith("下午茶")`, "切到下午茶");
  await waitFor(`${q("#pickerTitle")}.textContent === "下午茶吃点什么？"`, "推荐标题同步为下午茶");
  assert((await countText("#suggestionList .pick-card")) === 3, "下午茶也能给出 3 道推荐");
  let settingsRows = await readLs("dinner_settings_v1");
  let settings = settingsRows.find((r) => r.id === "dinner-settings");
  assert(settings.slotAuto === false && settings.manualSlot === "tea", "饭点选择已持久化");
  await clickDom("#mealPill");
  await waitFor(isOpen("slotOverlay"), "再次打开哪一顿");
  await clickDom(`[data-slot-pick="auto"]`);
  await waitFor(`!${isOpen("slotOverlay")} && ${q("#mealPill")}.textContent.includes("跟着时间")`, "恢复跟着时间走");
  settings = (await readLs("dinner_settings_v1")).find((r) => r.id === "dinner-settings");
  assert(settings.slotAuto === true, "恢复自动饭点已持久化");

  /* ---------- 10. 刷新后数据都在 ---------- */
  await send("Page.reload", { ignoreCache: true });
  await waitFor(`document.readyState==="complete" && !!document.querySelector("#dateLine") && document.querySelector("#dateLine").textContent.includes("月")`, "刷新后页面恢复");
  await waitFor(`(document.querySelector("#menuCountMini")||{}).textContent && document.querySelector("#menuCountMini").textContent.includes("13 道常吃")`, "刷新后菜单仍是 13 道");
  assert((await readLs("xiaocailan_pantry_v1")).length === 6, "刷新后小菜蓝仍是 6 样");
  assert((await readLs("dinner_logs_v1")).length === 2, "刷新后最近吃过仍是 2 条");
  assert((await ev(`${q("#recentMini")}.textContent`)).includes(manualDishName), "刷新后首页最近吃过同步补记的菜");
  assert((await ev(`${q("#weatherBtn")}.querySelector(".weather-text").textContent`)).includes("有点冷"), "刷新后手动天气仍在");
  assert((await ev(`${q("#pantryMini")}.textContent`)).includes("6 样"), "刷新后首页小菜蓝入口显示 6 样");
  await ev(`window.scrollTo(0,0)`);
  await shot("11-home-returning.png");
  await checkLayout("刷新后的首页");

  // 确认小菜蓝先吃标记在刷新后仍生效：开锅第一名仍优先用番茄
  await clickDom("#potBtn");
  await waitFor(`!${q("#potResult")}.hidden && document.querySelectorAll("#suggestionList .pick-card").length === 3`, "刷新后仍能开锅");
  const reasonsReload = await ev(`[...document.querySelectorAll("#suggestionList .pick-card")].map(c=>({reason:c.querySelector(".pick-reason").textContent, fridge:(c.querySelector(".pick-fridge")||{}).textContent||""}))`);
  assert(reasonsReload[0].reason.includes("小菜蓝") && reasonsReload[0].fridge.includes("小菜蓝"), "刷新后小菜蓝优先逻辑仍生效");
  assert(reasonsReload.some((x) => x.reason.includes("标了先吃") && x.fridge.includes("（先吃）")), "刷新后先吃标记仍参与排序并展示");
  assert(reasonsReload.filter((x) => x.reason.includes("标了先吃")).every((x) => x.reason.includes("番茄标了先吃")), "刷新后先吃理由仍只点名番茄");
  await ev(`window.scrollTo(0,0)`);
  await shot("12-home-pot-open.png");

  /* ---------- 11. Service Worker 离线可用 ---------- */
  const swReady = await ev(`(async()=>{ if(!("serviceWorker" in navigator)) return "unsupported"; const reg=await Promise.race([navigator.serviceWorker.ready, new Promise(r=>setTimeout(()=>r(null),7000))]); return reg && reg.active ? reg.active.scriptURL : "not-ready"; })()`);
  assert(String(swReady).endsWith("/sw.js"), "Service Worker 已注册激活：" + swReady);
  let controlled = false;
  try {
    await waitFor(`!!navigator.serviceWorker.controller`, "Service Worker 已接管当前页面", 2500);
    controlled = true;
  } catch (e) { /* 首次安装后通常下一次导航才受控，下面刷新一次 */ }
  if (!controlled) {
    // 注意不能带 ignoreCache：DevTools 的强制忽略缓存重载会绕过 Service Worker，页面就不会被接管
    await send("Page.reload");
    await waitFor(`document.readyState==="complete" && !!document.querySelector("#dateLine") && !!navigator.serviceWorker.controller`, "再次打开后 Service Worker 已接管页面", 10000);
  }
  assert(await ev(`!!navigator.serviceWorker.controller`), "页面由 Service Worker 接管");
  offlinePhase = true;
  await send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await ev(`window.__e2eBeforeOffline = true`);
  await send("Page.reload");
  await waitFor(`typeof window.__e2eBeforeOffline === "undefined" && document.readyState==="complete" && !!document.querySelector("#dateLine") && document.querySelector("#dateLine").textContent.includes("月")`, "断网刷新仍由离线缓存打开", 12000);
  await waitFor(`(document.querySelector("#menuCountMini")||{}).textContent && document.querySelector("#menuCountMini").textContent.includes("13 道常吃")`, "离线打开后本地菜单仍在");
  assert((await ev(`document.title`)).includes("今晚吃什么"), "离线页面标题正确");
  assert((await ev(`document.querySelectorAll("#pantryChipGroups .pantry-chip").length`)) > 40, "离线时小菜蓝面板仍能渲染");
  await shot("13-offline.png");
  offlinePhase = false;
  await send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await send("Page.reload", { ignoreCache: true });
  await waitFor(`document.readyState==="complete" && !!document.querySelector("#dateLine") && document.querySelector("#dateLine").textContent.includes("月")`, "恢复联网后页面正常");

  /* ---------- 11.5 可选联网检查：真实城市搜索 + GPS 定位（E2E_ONLINE=1 时运行） ---------- */
  if (process.env.E2E_ONLINE === "1") {
    await clickDom("#weatherBtn");
    await waitFor(isOpen("weatherOverlay"), "打开天气弹层");
    await setInput("#weatherCityInput", "杭州");
    await clickDom("#weatherCityBtn");
    await waitFor(`(()=>{const rows=JSON.parse(localStorage.getItem("dinner_settings_v1")||"[]"); const s=rows.find(r=>r.id==="dinner-settings"); return s && s.weatherPref && s.weatherPref.mode==="city" && s.weatherCache && s.weatherCache.source==="live" && !${isOpen("weatherOverlay")};})()`, "联网查询杭州天气并保存", 30000);
    let live = await ev(`(()=>{const rows=JSON.parse(localStorage.getItem("dinner_settings_v1")||"[]"); return rows.find(r=>r.id==="dinner-settings").weatherCache;})()`);
    assert(live.city === "杭州" && typeof live.tempC === "number" && typeof live.label === "string" && live.label.length > 0, "真实城市天气含城市、气温与天气描述：" + JSON.stringify({ city: live.city, tempC: live.tempC, label: live.label, kind: live.kind }));
    let liveText = await ev(`${q("#weatherBtn")}.querySelector(".weather-text").textContent`);
    // 首页天气按钮保持紧凑（天气 + 温度），城市名在天气面板的当前天气说明里展示
    assert(liveText.includes(live.label) && liveText.includes("°"), "首页天气按钮显示实时天气，实际：" + liveText);
    await ev(`window.scrollTo(0,0)`);
    await shot("17-weather-city.png");

    await send("Browser.grantPermissions", { permissions: ["geolocation"], origin: new URL(BASE).origin });
    await send("Emulation.setGeolocationOverride", { latitude: 30.2741, longitude: 120.1551, accuracy: 30 });
    await clickDom("#weatherBtn");
    await waitFor(isOpen("weatherOverlay"), "再次打开天气弹层");
    await clickDom("#weatherGeoBtn");
    await waitFor(`(()=>{const rows=JSON.parse(localStorage.getItem("dinner_settings_v1")||"[]"); const s=rows.find(r=>r.id==="dinner-settings"); return s && s.weatherPref && s.weatherPref.mode==="geo" && s.weatherCache && s.weatherCache.source==="live" && !${isOpen("weatherOverlay")};})()`, "按定位读取天气并保存", 30000);
    live = await ev(`(()=>{const rows=JSON.parse(localStorage.getItem("dinner_settings_v1")||"[]"); return rows.find(r=>r.id==="dinner-settings").weatherCache;})()`);
    assert(live.city === "附近" && typeof live.tempC === "number", "定位天气成功并标注附近：" + JSON.stringify({ city: live.city, tempC: live.tempC, label: live.label }));
    await send("Emulation.clearGeolocationOverride");
  }

  /* ---------- 12. 小屏/桌面自适应 ---------- */
  await viewport(320, 720);
  await ev(`window.scrollTo(0,0)`);
  await sleep(250);
  await shot("14-mobile-320.png");
  await checkLayout("320px 小屏首页", 320);
  await clickDom("#potBtn");
  await waitFor(`!${q("#potResult")}.hidden && document.querySelectorAll("#suggestionList .pick-card").length === 3`, "小屏开锅");
  await ev(`document.querySelector("#potResult").scrollIntoView({block:"start"})`);
  await checkLayout("320px 小屏推荐结果", 320);
  await shot("15-mobile-320-pot.png");

  await viewport(1280, 900, false, 1);
  await ev(`window.scrollTo(0,0)`);
  await sleep(250);
  await checkLayout("1280px 桌面", 1280);
  await shot("16-desktop.png");

  assert(pageErrors.length === 0, "全程没有未捕获的页面异常" + (pageErrors.length ? "：" + pageErrors.join(" | ") : ""));
  assert(pageConsoleErrors.length === 0, "全程没有 console.error / 错误日志" + (pageConsoleErrors.length ? "：" + pageConsoleErrors.join(" | ") : ""));
  console.log("\nALL E2E CHECKS PASSED");
}

let exitCode = 0;
try {
  await run();
} catch (err) {
  exitCode = 1;
  console.error("\nE2E FAILED:", err && err.stack ? err.stack : err);
  if (pageErrors.length) console.error("pageErrors:", pageErrors);
  if (pageConsoleErrors.length) console.error("consoleErrors:", pageConsoleErrors);
  try { await shot("99-failure.png"); } catch (e) { /* 忽略截图失败 */ }
} finally {
  try { ws && ws.readyState === 1 && await Promise.race([send("Browser.close"), sleep(1500)]); } catch (e) { /* 忽略 */ }
  try { ws && ws.close(); } catch (e) { /* 忽略 */ }
  await sleep(450);
  try { child.kill(); } catch (e) { /* 忽略 */ }
  await sleep(450);
  try { rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { console.warn("临时浏览器资料目录稍后可手动删除：" + PROFILE); }
  process.exit(exitCode);
}
