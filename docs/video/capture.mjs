// Capture clean screenshots of the live DocketIQ site for the explainer video.
import puppeteer from "puppeteer-core";
import fs from "node:fs";
const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const B = "https://docket-iq-psi.vercel.app";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 720, deviceScaleFactor: 2 });
const shot = async (n) => { await p.screenshot({ path: `${OUT}/${n}.png` }); console.log("shot", n); };
const go = async (path, wait = 2500) => { await p.goto(B + path, { waitUntil: "networkidle2" }); await sleep(wait); };
const closeTour = async () => { await p.keyboard.press("Escape"); await sleep(400); };

await go("/", 500);
await p.evaluate(() => localStorage.setItem("docketiq:mode", "demo"));
await go("/", 2200); await shot("01-hero");
await p.evaluate(() => window.scrollTo(0, 470)); await sleep(2600); await shot("02-numbers");
await p.evaluate(() => document.getElementById("sign-in").scrollIntoView({ block: "start" })); await sleep(1500); await shot("08-signin");

await go("/app/list", 3000); await closeTour();
await p.keyboard.press("r"); await sleep(1500);
await p.keyboard.press("s"); await sleep(6000); await shot("04-list");
await p.keyboard.press("o"); await sleep(6000); await shot("05a-overrun");
await p.keyboard.press("a"); await sleep(6000); await shot("05b-absent");
await p.keyboard.press("i"); await sleep(4500); await shot("06-insights");

await go("/app/register", 2500); await closeTour();
const [btn] = await p.$$("xpath/.//button[contains(., 'Use example')]");
await btn.click(); await sleep(3000); await shot("03-register");

await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await go("/case/DLSA-KHD-26-1418", 2500);
await p.keyboard.type("5249"); await p.keyboard.press("Enter"); await sleep(2500); await shot("07-litigant");
await b.close();
