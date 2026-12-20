// Assemble src/01..05 into the single browser script app.js.
// No dependencies. Usage: node tools/build.mjs
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const web = dirname(here);
const parts = ["01_data.js", "02_state.js", "03_engine.js", "04_render.js", "05_app.js"];
const banner = [
  "/* 今晚吃什么 · 小菜蓝 网页版 —— 应用脚本（由 src/01..05 合并生成，请改 src 后重新构建） */",
  "/* 纯静态、无依赖：数据只存在浏览器 localStorage，不上传。 */",
  ""
].join("\n");
const source = banner + parts.map((name) => readFileSync(join(web, "src", name), "utf8").replace(/\r\n/g, "\n")).join("\n");
writeFileSync(join(web, "app.js"), source, "utf8");
console.log("built app.js", (statSync(join(web, "app.js")).size / 1024).toFixed(1) + " KB");
