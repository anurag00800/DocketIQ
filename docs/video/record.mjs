// record-video.mjs DIR MODE  — MODE = stills (QA frames) | video (record MP4) | poster
import puppeteer from "puppeteer-core";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const [dir, mode = "stills"] = process.argv.slice(2);
const types = { ".html": "text/html", ".json": "application/json", ".png": "image/png", ".wav": "audio/wav", ".mp3": "audio/mpeg" };
const srv = http.createServer((req, res) => {
  const f = path.join(path.resolve(dir), decodeURIComponent(req.url.split("?")[0]));
  if (!f.startsWith(path.resolve(dir)) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
}).listen(0, "127.0.0.1");
await new Promise((r) => srv.once("listening", r));
const url = `http://127.0.0.1:${srv.address().port}/anim.html`;
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 720 });
p.on("console", (m) => console.log("page:", m.text()));
p.on("pageerror", (e) => console.log("pageerror:", e.message));
await p.goto(url, { waitUntil: "load" });
await p.evaluate(() => document.fonts.ready);
const info = await p.evaluate(() => window.prepare());
console.log("total seconds", info.total.toFixed(1), "lines", info.lines);
const save = (file, dataUrl) => fs.writeFileSync(file, Buffer.from(dataUrl.split(",")[1], "base64"));
if (mode === "stills") {
  fs.mkdirSync(path.join(dir, "qa"), { recursive: true });
  for (let t = 0; t < info.total; t += 1.5) save(path.join(dir, "qa", `t${String(t.toFixed(0)).padStart(3, "0")}.jpg`), await p.evaluate((x) => window.still(x), t));
} else if (mode === "poster") {
  save(path.join(dir, "poster.jpg"), await p.evaluate(() => window.still(4.8)));
} else {
  const out = path.join(dir, "docketiq-tour.mp4");
  const fd = fs.openSync(out, "w");
  await p.exposeFunction("writeChunk", (b64) => { fs.writeSync(fd, Buffer.from(b64, "base64")); });
  console.log(await p.evaluate(() => window.record("video/mp4;codecs=avc1.640028,mp4a.40.2")));
  fs.closeSync(fd);
  console.log("wrote", out, fs.statSync(out).size);
}
await b.close(); srv.close();
