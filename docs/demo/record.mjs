// Records the demo video: the real app (Django API + React frontend) with the fictitious Santarém
// region pack, driven by Playwright on two screens at once. A merchant publishes a promotion on a
// desktop while a visitor searches on a phone; the visitor then finds the new promotion. Both
// recordings are placed on the stage from stage.mjs. See README.md in this folder.
import { execFileSync, spawn } from "node:child_process";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { chromium } from "playwright";
import { DESKTOP_VIEWPORT, MOBILE_VIEWPORT, frameSvg, layout } from "./stage.mjs";

const ROOT = resolve(import.meta.dirname, "../..");
const BACKEND = join(ROOT, "backend");
const ASSETS = join(ROOT, "docs/assets");
const PYTHON = join(BACKEND, ".venv/bin/python");
// Ports of our own, so servers you already have running are left alone.
const API_PORT = 8010;
const APP_PORT = 5180;
const API_URL = `http://127.0.0.1:${API_PORT}`;
const APP_URL = `http://127.0.0.1:${APP_PORT}`;
// Fictitious account from the Santarém pack; the password only exists in this throwaway copy.
const DEMO_USERNAME = "demo-mare-mansa";
const DEMO_PASSWORD = "Demo-Santarem-2026";
// The first moments only show the pages loading.
const TRIM_START_S = 1;

const LABELS = {
  desktopLabel: { device: "Desktop", role: "Painel do estabelecimento" },
  mobileLabel: { device: "Celular", role: "Visitante" },
  address: "guia-promocoes-web.onrender.com",
};

await main();

async function main() {
  const workDir = mkdtempSync(join(tmpdir(), "guia-demo-"));
  const servers = [];
  try {
    servers.push(startApi(workDir));
    servers.push(startFrontend());
    await waitFor(`${API_URL}/api/config/`);
    await waitFor(APP_URL);
    const raw = await record(workDir);
    encode(raw);
  } finally {
    for (const server of servers) server.kill();
    rmSync(workDir, { recursive: true, force: true });
  }
}

// A copy of the backend with its own SQLite file, so your development database is never touched.
function startApi(workDir) {
  const backend = join(workDir, "backend");
  cpSync(BACKEND, backend, {
    recursive: true,
    filter: (src) => !/(\.venv|__pycache__|\.pytest_cache|db\.sqlite3|\.env)$/.test(src),
  });
  const env = {
    ...process.env,
    DJANGO_SECRET_KEY: "demo-recording-only-not-a-real-secret-key-0123456789",
    DJANGO_DEBUG: "true",
    DJANGO_ALLOWED_HOSTS: "127.0.0.1,localhost",
    CORS_ALLOWED_ORIGINS: APP_URL,
    REGION_NAME: "Santarém",
    REGION_TIME_ZONE: "America/Santarem",
    REGION_DEMO_NOTICE:
      "Demonstração com dados fictícios: estabelecimentos e promoções não são reais.",
    REGION_MAP_CENTER: "-2.4188,-54.7084",
    DEMO_LOGIN_USERNAME: DEMO_USERNAME,
    DEMO_MERCHANT_PASSWORD: DEMO_PASSWORD,
  };
  const manage = (...args) =>
    execFileSync(PYTHON, ["manage.py", ...args], { cwd: backend, env, stdio: "ignore" });
  manage("migrate", "--noinput");
  manage("load_region", "regions/santarem");
  return spawn(PYTHON, ["manage.py", "runserver", `127.0.0.1:${API_PORT}`, "--noreload"], {
    cwd: backend,
    env,
    stdio: "ignore",
  });
}

// Vite pointing at the copy above, whatever frontend/.env says.
function startFrontend() {
  return spawn("npx", ["vite", "--port", String(APP_PORT), "--strictPort", "--host", "127.0.0.1"], {
    cwd: join(ROOT, "frontend"),
    env: { ...process.env, VITE_API_URL: `${API_URL}/api` },
    stdio: "ignore",
  });
}

async function waitFor(url) {
  for (let attempt = 0; attempt < 120; attempt++) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // Not up yet.
    }
    await sleep(500);
  }
  throw new Error(`Nothing answered at ${url}.`);
}

async function record(workDir) {
  const browser = await chromium.launch();
  const newPage = async (name, viewport, extra = {}) => {
    const context = await browser.newContext({
      viewport,
      locale: "pt-BR",
      timezoneId: "America/Santarem",
      recordVideo: { dir: join(workDir, name), size: viewport },
      ...extra,
    });
    return context.newPage();
  };

  const startedAt = Date.now();
  const desktop = await newPage("desktop", DESKTOP_VIEWPORT);
  const mobile = await newPage("mobile", MOBILE_VIEWPORT, { isMobile: true, hasTouch: true });
  await Promise.all([desktop.goto(`${APP_URL}/entrar`), mobile.goto(APP_URL)]);

  await visitorSearches(mobile, "acai");
  await merchantPublishes(desktop);
  await visitorSearches(mobile, "peixada");
  await mobile.getByText("Peixada da orla").first().waitFor();
  await sleep(3000);

  const durationS = (Date.now() - startedAt) / 1000 - TRIM_START_S;
  const files = { desktop: await desktop.video().path(), mobile: await mobile.video().path() };
  await desktop.context().close();
  await mobile.context().close();

  const frame = join(workDir, "frame.png");
  const page = await browser.newPage({ viewport: { width: layout.width, height: layout.height } });
  await page.setContent(`<body style="margin:0;background:transparent">${frameSvg(LABELS)}</body>`);
  await page.screenshot({ path: frame, omitBackground: true });
  await browser.close();
  return { ...files, frame, durationS };
}

// The home page first, long enough to read the main value (today's promotions), then the list and
// a search typed without accents ("acai" finds "Açaí").
async function visitorSearches(page, term) {
  if (!page.url().includes("/promocoes")) {
    await sleep(3000);
    await page.getByRole("link", { name: "Ver todas as promoções" }).tap();
  }
  const search = page.getByLabel("Buscar por promoção ou estabelecimento");
  await search.waitFor();
  await sleep(800);
  await search.tap();
  await search.fill("");
  await search.pressSequentially(term, { delay: 140 });
  await sleep(400);
  await page.getByRole("button", { name: "Buscar", exact: true }).tap();
  await sleep(1200);
  await page.mouse.wheel(0, 380);
  await sleep(1800);
}

// Demo login, then a new promotion with the currency mask filling in as the digits are typed.
async function merchantPublishes(page) {
  await page.getByRole("button", { name: "Entrar com a conta de demonstração" }).click();
  await page.getByRole("heading", { name: "Meu painel" }).waitFor();
  await sleep(1200);
  await page.getByRole("link", { name: "Nova promoção" }).click();
  await page.getByLabel(/^Título/).waitFor();
  await sleep(600);
  await page.getByLabel(/^Título/).pressSequentially("Peixada da orla", { delay: 70 });
  await page
    .getByLabel(/^Descrição/)
    .pressSequentially("Para duas pessoas, com pirão e arroz.", { delay: 45 });
  await page.getByLabel(/^Preço normal/).pressSequentially("5990", { delay: 160 });
  await page.getByLabel(/^Preço promocional/).pressSequentially("4490", { delay: 160 });
  await sleep(800);
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.getByText("Peixada da orla").first().waitFor();
  await sleep(1500);
}

// WebM from Playwright -> one MP4 per screen, the stage with both, a poster for each and the GIF.
function encode(raw) {
  const timing = ["-ss", String(TRIM_START_S), "-t", raw.durationS.toFixed(2)];
  const asset = (name) => join(ASSETS, name);
  const { desktop: d, mobile: m } = layout;

  toMp4([...timing, "-i", raw.desktop], "fps=30", asset("demo-desktop.mp4"));
  toMp4([...timing, "-i", raw.mobile], "fps=30", asset("demo-celular.mp4"));
  // Stage background, each screen in its hole, then the frame (labels, window, phone) on top.
  toMp4(
    [
      "-f",
      "lavfi",
      "-i",
      `color=c=${layout.background}:s=${layout.width}x${layout.height}:r=30`,
      "-i",
      asset("demo-desktop.mp4"),
      "-i",
      asset("demo-celular.mp4"),
      "-i",
      raw.frame,
    ],
    `[0][1]overlay=${d.x}:${d.y}:shortest=1[a];[a][2]overlay=${m.x}:${m.y}[b];[b][3]overlay=0:0`,
    asset("demo.mp4"),
  );
  for (const view of ["demo-desktop", "demo-celular", "demo"]) {
    poster(asset(`${view}.mp4`), asset(`${view}.jpg`));
  }

  // Smaller and with fewer colors than the MP4, so it stays under ~1.5 MB in the README.
  ffmpeg([
    "-i",
    asset("demo.mp4"),
    "-filter_complex",
    "fps=10,scale=1000:-1:flags=lanczos,split[a][b];" +
      "[a]palettegen=max_colors=96:stats_mode=diff[palette];" +
      "[b][palette]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle",
    "-loop",
    "0",
    asset("demo.gif"),
  ]);
  console.log(`Done: ${ASSETS}/demo.mp4, demo-desktop.mp4, demo-celular.mp4, demo*.jpg, demo.gif`);
}

// H.264 without audio, with the index at the start so the browser plays it before it fully loads.
function toMp4(inputs, filter, output) {
  ffmpeg([
    ...inputs,
    "-an",
    "-filter_complex",
    `${filter},format=yuv420p`,
    "-c:v",
    "libx264",
    "-preset",
    "slow",
    "-crf",
    "24",
    "-movflags",
    "+faststart",
    output,
  ]);
}

// The last moments: the visitor finding the promotion the merchant just published.
function poster(mp4, output) {
  ffmpeg(["-sseof", "-0.5", "-i", mp4, "-frames:v", "1", "-q:v", "3", output]);
}

function ffmpeg(args) {
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args], { stdio: "inherit" });
}
