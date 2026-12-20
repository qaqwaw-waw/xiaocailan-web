// 零依赖的本地静态预览服务器（只用于本机 / 局域网预览，不适合直接当公网生产服务器）。
// 用法： node serve.mjs            → http://127.0.0.1:5180
//        node serve.mjs 8080       → 指定端口
//        node serve.mjs 8080 0.0.0.0 → 允许同一 Wi-Fi 下的手机访问（需系统防火墙放行）
import http from "node:http";
import { createReadStream, statSync } from "node:fs";
import { dirname, extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)));
const PORT = Number(process.argv[2] || process.env.PORT || 5180);
const HOST = process.argv[3] || process.env.HOST || "127.0.0.1";
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".zip": "application/zip"
};

const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch (err) {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Bad request");
    return;
  }
  let file = resolve(join(ROOT, normalize(pathname)));
  if (file !== ROOT && !file.startsWith(ROOT + sep)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }
  try {
    if (statSync(file).isDirectory()) file = join(file, "index.html");
    const stat = statSync(file);
    if (!stat.isFile()) throw new Error("not a file");
    const type = MIME[extname(file).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, {
      "Content-Type": type,
      "Content-Length": stat.size,
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff"
    });
    if (req.method === "HEAD") { res.end(); return; }
    createReadStream(file).pipe(res);
  } catch (err) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") console.error(`端口 ${PORT} 已被占用，换一个端口试试：node serve.mjs 5181`);
  else console.error("启动失败：", err.message);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log(`今晚吃什么 · 小菜蓝：http://${HOST === "0.0.0.0" ? "127.0.0.1" : HOST}:${PORT}`);
  if (HOST === "0.0.0.0") console.log(`局域网预览已监听 0.0.0.0:${PORT}（手机需与电脑同一 Wi-Fi，并用电脑的局域网 IP 访问）`);
});
