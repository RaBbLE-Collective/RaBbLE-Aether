// build.mjs: draw every boot picture from NeBuLA and Aether as they are in the working tree.
//   node build.mjs [--only plymouth,grub,bg] [--out dir]      (through: bash RaBbLE-Grimoire/spells/boot-art.sh build)
// In:  boot.json, bootlog.json, rabble-aether.script.in, grub-theme.j2.in, NeBuLA src, Aether src, the palette data.
// Out: plymouth/{frames,assets,rabble-aether.script}, grub/{deck.png,select_*.png,theme.j2}, qml/{face.mjs,layout.mjs,assets/*}, boot/stamp.json
// Nothing here draws: NeBuLA draws, Aether styles, this takes pictures.
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, rmSync, existsSync, symlinkSync, copyFileSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir, tmpdir } from 'node:os';

const HERE = dirname(fileURLToPath(import.meta.url)), THEMES = dirname(HERE), AETHER = dirname(THEMES), ROOT = dirname(AETHER);
const NEBULA = join(ROOT, 'RaBbLE-NeBuLA'), PALETTE = join(ROOT, 'RaBbLE-Grimoire/registry/palette/rabble.palette.json');
const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const walk = (d) => readdirSync(d).sort().flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));

// ---- what the pictures depend on, per picture set. check compares these hashes with stamp.json
const neb = (...l) => l.flatMap((p) => { const q = join(NEBULA, 'src', p); return statSync(q).isDirectory() ? walk(q) : [q]; });
const FACE = neb('ui/entity-face.js', 'backends/rig-face.js', 'registry', 'effects/_palette.js', 'utils/math.js');
const AETH = [...walk(join(AETHER, 'assets/palette')), ...walk(join(AETHER, 'assets/components')), ...walk(join(AETHER, 'assets/motion')), ...walk(join(AETHER, 'assets/theme')), join(AETHER, 'src/entry.css')].filter((p) => p.endsWith('.css'));
const OWN = (...l) => l.map((p) => join(THEMES, p));
const SETS = {
  plymouth: [...FACE, ...AETH, PALETTE, ...OWN('boot/boot.json', 'boot/bootlog.json', 'boot/build.mjs', 'boot/rabble-aether.script.in', 'fonts/Orbitron-Variable.ttf', 'fonts/ShareTechMono-Regular.ttf')],
  bg: [...neb('backends/nimbus-backend.js', 'effects/_sky.js', 'effects/backdrop-stars.js', 'registry'), PALETTE, ...OWN('boot/build.mjs')],
  grub: [...neb('elements', 'backends', 'registry'), ...AETH, PALETTE, ...OWN('boot/boot.json', 'boot/build.mjs', 'boot/grub-theme.j2.in')],
  qml: [...FACE, PALETTE, ...OWN('boot/boot.json', 'boot/build.mjs')],
};
const hash = (files) => { const h = createHash('sha256'); for (const f of [...new Set(files)]) { h.update(relative(ROOT, f)); h.update(readFileSync(f)); } return h.digest('hex').slice(0, 16); };
const STAMP = join(HERE, 'stamp.json');
const now = Object.fromEntries(Object.entries(SETS).map(([k, v]) => [k, hash(v)]));
const was = existsSync(STAMP) ? json(STAMP) : {};

if (process.argv.includes('--check')) {
  const stale = Object.keys(SETS).filter((k) => was[k] !== now[k]);
  if (!stale.length) { console.log('boot pictures: current'); process.exit(0); }
  console.log(`boot pictures are older than NeBuLA or Aether: ${stale.join(', ')}\n  bash RaBbLE-Grimoire/spells/boot-art.sh build`);
  process.exit(1);
}
const want = (arg('--only') || (process.argv.includes('--all') || !existsSync(STAMP) ? Object.keys(SETS).join() : Object.keys(SETS).filter((k) => was[k] !== now[k]).join())).split(',').filter(Boolean);
for (const k of want) if (!SETS[k]) { console.error(`no such set: ${k} (${Object.keys(SETS).join(', ')})`); process.exit(2); }
if (!want.length) { console.log('boot pictures: current, nothing to do (--all redraws)'); process.exit(0); }

// ---- tools
function playwright() {
  const req = createRequire(import.meta.url), tries = [process.env.PLAYWRIGHT, 'playwright'].filter(Boolean), npx = join(homedir(), '.npm/_npx');
  if (existsSync(npx)) for (const d of readdirSync(npx)) tries.push(join(npx, d, 'node_modules/playwright'));
  for (const t of tries) { try { const m = req(t); if (existsSync(m.chromium.executablePath())) return m.chromium; } catch { /* next */ } }
  console.error('Playwright with its Chromium was not found. Install it once: npx playwright install chromium'); process.exit(3);
}
const esbuild = (dir, ...a) => execFileSync(join(dir, 'node_modules/.bin/esbuild'), a, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
const commit = (d) => { try { return execFileSync('git', ['-C', d, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { return 'nogit'; } };
const CFG = json(join(HERE, 'boot.json')), PAL = Object.fromEntries(Object.entries(json(PALETTE).colors).map(([k, v]) => [k, v.hex]));
const font = (name, file) => `@font-face{font-family:'${name}';src:url(data:font/ttf;base64,${readFileSync(join(THEMES, 'fonts', file)).toString('base64')});font-weight:100 900}`;
const FONTS = font('Orbitron', 'Orbitron-Variable.ttf') + font('Exo 2', 'Exo2-Variable.ttf') + font('Share Tech Mono', 'ShareTechMono-Regular.ttf');
const faceJs = () => esbuild(NEBULA, join(NEBULA, 'src/ui/entity-face.js'), '--bundle', '--format=iife', '--global-name=Face');
const nebulaJs = () => esbuild(NEBULA, join(NEBULA, 'src/index.js'), '--bundle', '--format=iife', '--global-name=NeBuLA', '--external:three');
const aetherCss = () => esbuild(existsSync(join(AETHER, 'node_modules/.bin/esbuild')) ? AETHER : NEBULA, join(AETHER, 'src/entry.css'), '--bundle').replace(/@import[^;]*fonts\.googleapis[^;]*;/g, '');

const browser = await playwright().launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function open(w, h, scale, body, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { console.error('page:', e.message); process.exitCode = 1; });
  await page.route('**/*', (r) => (/^https?:/.test(r.request().url()) ? r.abort() : r.continue())); // offline: only what is in the tree
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>${opts.aether === false ? '' : aetherCss()}</style><style>${FONTS}html,body{margin:0;background:transparent!important}</style>${body}`);
  await page.evaluate(() => Promise.all([document.fonts.load('900 40px Orbitron'), document.fonts.load('16px "Share Tech Mono"'), document.fonts.load('16px "Exo 2"')]));
  return page;
}
/** Keep only the colour a pixel's alpha can show, and drop what cannot be seen: a third of the size, no visible change. crop: one box for all, returned */
function shrink(files, crop) {
  return JSON.parse(execFileSync('python3', ['-c', `
import sys, json, numpy as np
from PIL import Image
crop, files = sys.argv[1] == '1', sys.argv[2:]
def tidy(f):
    a = np.asarray(Image.open(f).convert('RGBA')).astype(np.float32); A = np.where(a[..., 3] < 3, 0, a[..., 3])
    step = np.maximum(2, np.where(A > 0, 255 / np.maximum(A, 1) * 2, 255))[..., None]
    rgb = np.clip(np.round(a[..., :3] / step) * step, 0, 255); rgb[A == 0] = 0
    return Image.fromarray(np.dstack([rgb, A]).astype(np.uint8), 'RGBA')
box = None
if crop:
    for f in files:
        b = Image.open(f).getbbox()
        if b: box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    box = tuple((v // 2) * 2 if i < 2 else ((v + 1) // 2) * 2 for i, v in enumerate(box))
for f in files:
    im = tidy(f)
    if box: im = im.crop(box)
    im.save(f, optimize=True)
print(json.dumps(box))
`, crop ? '1' : '0', ...files], { encoding: 'utf8', maxBuffer: 1 << 24 }));
}
const save = (p, dataUrl) => writeFileSync(p, Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'));
const facts = {};
{ // the entity's own timeline, read from NeBuLA
  const p = await open(100, 100, 1, '', { aether: false }); await p.addScriptTag({ content: faceJs() });
  Object.assign(facts, await p.evaluate(() => ({ boot: Face.FACE_BOOT, loop: Face.FACE_LOOP, frame: Face.FACE_FRAME, version: Face.version }))); await p.context().close();
}
const F = { w: CFG.entity.width, h: Math.round(CFG.entity.width * facts.frame.aspect) };
const N = { intro: Math.round(facts.boot.end * CFG.frames.introFps), loop: Math.round(facts.loop * CFG.frames.loopFps), blink: CFG.frames.blinkFrames };
const log = (...a) => console.log('──', ...a);

// ---- Plymouth
async function plymouth() {
  const dir = join(THEMES, 'plymouth'), fr = join(dir, 'frames'), as = join(dir, 'assets');
  for (const d of [fr, as]) { rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); }
  log(`Plymouth entity: ${N.intro} boot, ${N.loop} loop, ${N.blink} blink frames, ${F.w * 2}x${F.h * 2}`);
  const p = await open(F.w, F.h, 1, '<canvas id=c></canvas>', { aether: false }); await p.addScriptTag({ content: faceJs() });
  await p.evaluate(([w, h, pal]) => { const c = document.getElementById('c'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }), f = Face.createEntityFace({ poles: [pal.cyan, pal.magenta], glow: false, motes: 0 }), g = Face.createEntityFace({ poles: [pal.cyan, pal.magenta] });
    window.shot = (kind, a, b) => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); if (kind === 'light') g.drawLight(x, a, { width: w, height: h }); else if (kind === 'boot') f.drawBoot(x, a, { width: w, height: h }); else f.drawLoop(x, a, { width: w, height: h }, b); return c.toDataURL('image/png'); }; }, [F.w * 2, F.h * 2, PAL]);
  const three = (i) => String(i).padStart(3, '0'), files = [];
  const put = async (name, ...a) => { const f = join(fr, name); save(f, await p.evaluate((q) => window.shot(...q), a)); files.push(f); };
  for (let i = 0; i < N.intro; i++) await put(`boot-${three(i)}.png`, 'boot', i / CFG.frames.introFps);
  for (let i = 0; i < N.loop; i++) await put(`loop-${three(i)}.png`, 'loop', i / N.loop);
  for (let i = 0; i < N.blink; i++) await put(`blink-${three(i)}.png`, 'loop', i / N.loop, Math.sin(Math.PI * (i + 1) / (N.blink + 1)));
  const light = []; for (const k of ['portals', 'eyes', 'motes']) { const f = join(as, `light-${k}.png`); save(f, await p.evaluate((q) => window.shot(...q), ['light', k])); light.push(f); }
  await p.context().close(); const cut = shrink(files, true); shrink(light);

  symlinkSync('../../qml/assets/bg.png', join(as, 'bg.png'));
  log('brandmark, log, bar');
  const C = CFG.column, q = await open(1920, 1200, 2, `
    <style>.pic{display:inline-block;white-space:nowrap;line-height:1} #wm{font-size:${C.wordmarkPx}px;padding:40px 48px}
    .tag{font:400 20px var(--rabble-font-ui);color:var(--rabble-violet);padding:4px} .rdy{font:600 24px var(--rabble-font-ui);color:var(--rabble-text);padding:4px}
    .ln{font:${CFG.log.px}px/${CFG.log.lineHeight}px var(--rabble-font-mono);color:color-mix(in srgb,var(--rabble-text) 72%,var(--rabble-bg));max-width:${CFG.log.width}px;white-space:pre}
    .ts{color:var(--rabble-muted)} .sub{color:var(--rabble-violet)} .ok{color:var(--rabble-cyan)} .tx{color:var(--rabble-text)} .hi{color:var(--rabble-magenta)}
    #fill{width:${CFG.bar.width}px;height:${CFG.bar.height}px;background:linear-gradient(90deg,var(--rabble-cyan),var(--rabble-violet),var(--rabble-magenta))}
    #track{width:${CFG.bar.width}px;height:${CFG.bar.height}px;background:var(--rabble-border)}
    #panel{width:640px;height:150px;box-sizing:border-box;border-radius:var(--rabble-radius-window,10px);border:1px solid var(--rabble-magenta);background:var(--rabble-surface)}
    #scrim{width:${C.scrim[2]}px;height:${C.scrim[1]}px;background:radial-gradient(closest-side,color-mix(in srgb,var(--rabble-bg) 92%,transparent) 55%,transparent)}</style>
    <div><span class="pic rabble-brand-flow" id="wm">RaBbLE</span></div><div><span class="pic tag" id="tag">${C.tagline}</span></div><div><span class="pic rdy" id="rdy">${C.ready}</span></div>
    <div id="lines"></div><div id="fill"></div><div id="track"></div><div id="panel"></div><div id="scrim"></div>`);
  const shot = async (sel, name) => { await q.locator(sel).screenshot({ path: join(as, name), omitBackground: true }); return join(as, name); };
  const small = [];
  for (let i = 0; i < C.wordmarkSteps; i++) {
    await q.evaluate((d) => { for (const a of document.getElementById('wm').getAnimations()) { a.pause(); a.currentTime = d * a.effect.getComputedTiming().duration; } }, i / C.wordmarkSteps);
    small.push(await shot('#wm', `wordmark-${three(i)}.png`));
  }
  await shot('#tag', 'tagline.png'); await shot('#rdy', 'ready.png'); await shot('#fill', 'bar-fill.png'); await shot('#track', 'bar-track.png'); await shot('#panel', 'panel.png'); small.push(await shot('#scrim', 'scrim.png'));
  // the log
  const fill = { nebula: `${facts.version}+${commit(NEBULA)}`, aether: json(join(AETHER, "package.json")).version, ...PAL, frames: N.loop, loop: facts.loop.toFixed(2) };
  const mark = (at) => { if (typeof at === 'number') return at; const m = /^(\w+)\.([01])(?:\+([\d.]+))?$/.exec(at); const b = m && facts.boot[m[1]]; if (b == null) throw new Error(`bootlog: no such mark ${at}`); return (Array.isArray(b) ? b[+m[2]] : b) + (m[3] ? +m[3] : 0); };
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const lines = json(join(HERE, 'bootlog.json')).lines.map((l) => ({ ...l, t: mark(l.at), msg: esc(l.msg.replace(/\{(\w+)\}/g, (m, k) => { if (fill[k] == null) throw new Error(`bootlog: no value for ${m}`); return fill[k]; })) })).sort((a, b) => a.t - b.t);
  const ok = '<span class="tx">[</span><span class="ok">  OK  </span><span class="tx">]</span> ';
  const html = (l) => { const ts = `<span class="ts">[${l.t.toFixed(6).padStart(12)}]</span> `;
    if (l.kind === 'u') return `${ok}Started <span class="tx">${l.msg}</span>.`; if (l.kind === 't') return `${ok}Reached target <span class="hi">${l.msg}</span>.`;
    if (l.kind === 'r') return `${ts}<span class="tx">${l.msg}</span>`; return `${ts}${l.sub ? `<span class="sub">${esc(l.sub)}:</span> ` : ''}${l.msg}`; };
  await q.evaluate((h) => { document.getElementById('lines').innerHTML = h.map((x, i) => `<div><span class="pic ln" id="l${i}">${x}</span></div>`).join(''); }, lines.map(html));
  for (let i = 0; i < lines.length; i++) small.push(await shot(`#l${i}`, `log-${three(i)}.png`));
  await q.context().close(); shrink(small);

  const f = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4)), L = [];
  L.push('# Written by RaBbLE-Aether/themes/boot/build.mjs from boot.json, bootlog.json and the palette. Edit those, not this block.');
  for (const [k, v] of Object.entries(PAL)) { const [r, g, b] = f(v); L.push(`${k}.r = ${r}; ${k}.g = ${g}; ${k}.b = ${b};   # ${v}`); }
  const set = (o) => Object.entries(o).forEach(([k, v]) => L.push(`${k} = ${v};`));
  set({ INTRO_N: N.intro, LOOP_N: N.loop, BLINK_N: N.blink, BLINK_EVERY: CFG.frames.blinkEvery, INTRO_FPS: CFG.frames.introFps, LOOP_FPS: CFG.frames.loopFps, ENTITY_W: F.w, ENTITY_H: F.h, CUT_X: cut[0] / 2, CUT_Y: cut[1] / 2, VOIDS_0: facts.boot.voids[0], VOIDS_1: facts.boot.voids[1], EYES_0: facts.boot.eyes[0], EYES_1: facts.boot.eyes[1], END: facts.boot.end,
    BOOT_X: CFG.entity.bootX, BOOT_Y: CFG.entity.bootY, REST_X: CFG.entity.restX, REST_Y: CFG.entity.restY, COL_X: C.x, WM_Y: C.wordmarkY, WM_N: C.wordmarkSteps,
    BAR_W: CFG.bar.width, BAR_H: CFG.bar.height, LOG_Y: CFG.log.y, LOG_SHOWN: CFG.log.lines, LOG_H: CFG.log.lineHeight, LOG_N: lines.length, SLIDE_S: CFG.slideSeconds, SCRIM_Y: C.scrim[0] });
  lines.forEach((l, i) => L.push(`log_at[${i}] = ${l.t.toFixed(2)};`));
  writeFileSync(join(dir, 'rabble-aether.script'), readFileSync(join(HERE, 'rabble-aether.script.in'), 'utf8').replace('@@GENERATED@@', L.join('\n')));
  // the theme that does not move: the same numbers, one picture, no refresh function
  const sdir = join(THEMES, 'plymouth-static'); rmSync(sdir, { recursive: true, force: true }); mkdirSync(join(sdir, 'assets'), { recursive: true }); mkdirSync(join(sdir, 'frames'), { recursive: true });
  for (const a of ['bg', 'light-portals', 'light-eyes', 'light-motes', 'panel']) copyFileSync(join(as, `${a}.png`), join(sdir, 'assets', `${a}.png`));
  copyFileSync(join(fr, 'loop-000.png'), join(sdir, 'frames/loop-000.png'));
  writeFileSync(join(sdir, 'rabble-static.script'), readFileSync(join(HERE, 'rabble-static.script.in'), 'utf8').replace('@@GENERATED@@', L.join('\n')));
  writeFileSync(join(sdir, 'rabble-static.plymouth'), `[Plymouth Theme]\nName=RaBbLE Static\nDescription=The RaBbLE boot splash with nothing moving: the diagnosis and fallback theme\nModuleName=script\n\n[script]\nImageDir=/usr/share/plymouth/themes/rabble-static\nScriptFile=/usr/share/plymouth/themes/rabble-static/rabble-static.script\n`);
}

// ---- the backdrop: NeBuLA's outrun grid with no entity, for Plymouth, login and lock
async function bg() {
  log('backdrop 3840x2400');
  const p = await open(1920, 1200, 2, '<div id="h" style="position:fixed;inset:0"></div>', { aether: false }); await p.addScriptTag({ content: nebulaJs() });
  const url = await p.evaluate(async () => {
    const h = document.getElementById('h'), e = document.createElement('rabble-entity');
    e.setAttribute('backend', 'nimbus'); e.setAttribute('renderer', '2d'); e.setAttribute('autonomous', 'false'); e.style.cssText = 'position:absolute;inset:0'; h.append(e);
    await new Promise((r) => setTimeout(r, 300)); const n = e._nimbus; n.setQuality(1); n.wake(); await new Promise((r) => setTimeout(r, 1500)); n.pause();
    return n.backdrop(null, { grid: true, haze: false }).toDataURL('image/png');
  });
  await p.context().close();
  const out = join(THEMES, 'qml/assets'); mkdirSync(out, { recursive: true }); save(join(out, 'bg.png'), url);
  execFileSync('python3', ['-c', `
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB'); print('   backdrop', im.size); im.save(sys.argv[1], optimize=True)
`, join(out, 'bg.png')], { stdio: 'inherit' });
}

// ---- GRUB: the Deck
async function grub() {
  const G = CFG.grub, W = 1920, H = 1200, DW = G.deckWidth;
  log('GRUB: the Deck');
  const bgUrl = 'data:image/png;base64,' + readFileSync(join(THEMES, 'qml/assets/bg.png')).toString('base64');
  const p = await open(W, H, 1, `<img id="bg" src="${bgUrl}"><style>body{width:${W}px;height:${H}px;overflow:hidden;background:var(--rabble-bg)!important} #bg{position:absolute;inset:0;width:100%;height:100%}
    #stage{position:absolute;left:${(W - DW) / 2}px;top:50%;width:${DW}px;transform:translateY(-50%)} nebula-deck{max-width:none}
    .strip{display:flex;align-items:center;gap:14px;width:100%;padding:0 22px;font:26px var(--rabble-font-mono);color:var(--rabble-text)} .led{width:14px;height:14px;border-radius:50%;background:var(--rabble-green)}
    .strip b{font:900 30px var(--rabble-font-hero)} .keys{position:absolute;display:flex;flex-direction:column;gap:12px;font:24px var(--rabble-font-mono);color:var(--rabble-text)} .keys i{font-style:normal;color:var(--rabble-muted);margin-left:14px}
    .keys span{display:inline-block;width:1.4em;font-weight:700} .blank{height:100%}</style>
    <div id="stage"><nebula-deck id="deck" layout="wide" docked keyboard="false"><div slot="status" class="strip"><i class="led"></i><b class="rabble-brand-flow">${G.status}</b></div><div slot="screen"><div class="blank">&nbsp;</div></div><nebula-pocket slot="cradle" board="1.75C"></nebula-pocket></nebula-deck></div>`);
  await p.addScriptTag({ content: nebulaJs() });
  await p.evaluate(() => document.querySelector('nebula-pocket').setGlass({ rows: false, wifi: 'on', link: 'on' })); // a still cannot keep time
  await p.waitForTimeout(6000);
  const r = await p.evaluate(([g]) => {
    const d = document.getElementById('deck'), q = (n) => d.shadowRoot.querySelector(`[data-r=${n}]`).getBoundingClientRect(), box = (o) => ({ x: o.x, y: o.y, w: o.width, h: o.height });
    const st = document.createElement('style'); st.textContent = '.vent,.vent-hi{display:none}'; d.shadowRoot.append(st); // the key legend takes the vents' place
    const dv = d.getBoundingClientRect(), k = dv.width / 1140, keys = document.createElement('div'); keys.className = 'keys';
    const tok = { A: 'magenta', B: 'cyan', X: 'violet', Y: 'pink' };
    keys.innerHTML = g.hints.map(([b, key, what]) => `<div><span style="color:var(--rabble-${tok[b]})">${b}</span>${what}<i>${key}</i></div>`).join('');
    keys.style.left = dv.x + 330 * k + 'px'; keys.style.top = dv.y + 462 * k + 'px'; document.body.append(keys);
    return { deck: box(dv), screen: box(q('screen')), status: box(q('status')), k };
  }, [G]);
  await p.waitForTimeout(400);
  await p.screenshot({ path: join(THEMES, 'grub/deck.png') }); await p.context().close();
  execFileSync('python3', ['-c', "import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGB'); im.save(sys.argv[1], optimize=True)", join(THEMES, 'grub/deck.png')]);
  // the selected row: a raised bar with a magenta edge at its left, as the Deck's own lists
  execFileSync('python3', ['-c', "import sys\nfrom PIL import Image\nd,edge,fill=sys.argv[1:]\nh=lambda c:tuple(int(c[i:i+2],16) for i in (1,3,5))+(255,)\nw=Image.new('RGBA',(26,8),h(fill)); w.paste(h(edge),(0,0,6,8)); w.save(d+'/select_w.png'); Image.new('RGBA',(8,8),h(fill)).save(d+'/select_c.png'); Image.new('RGBA',(2,8),h(fill)).save(d+'/select_e.png')", join(THEMES, 'grub'), PAL.magenta, PAL.border]);
  // GRUB reads whole percents plus pixels
  const px = (v, of) => { const n = Math.floor(100 * v / of), rest = v - n * of / 100; return `${n}%+{{ (${rest.toFixed(2)} * k) | round | int }}`; }, S = r.screen, pad = 20;
  const vars = { MENU_X: px(S.x + pad, W), MENU_Y: px(S.y + pad, H), MENU_W: px(S.w - 2 * pad, W), MENU_H: px(S.h - 78, H), TERM_X: px(S.x, W), TERM_Y: px(r.status.y, H), TERM_W: px(S.w, W), TERM_H: px(S.y + S.h - r.status.y, H), TIME_X: px(S.x + pad, W), TIME_Y: px(S.y + S.h - 44, H), TIME_W: px(S.w - 2 * pad, W), TIMEOUT: G.timeout, ...Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, v])) };
  const j2 = readFileSync(join(HERE, 'grub-theme.j2.in'), 'utf8').replace(/@@(\w+)@@/g, (m, k) => { if (vars[k] == null) throw new Error(`theme.j2.in: no value for ${m}`); return vars[k]; });
  writeFileSync(join(THEMES, 'grub/theme.j2'), j2);
}

// ---- QML: NeBuLA's face as a module Qt can import, and the layout the splash ends on
async function qml() {
  log('QML face module');
  const b = esbuild(NEBULA, join(NEBULA, 'src/ui/entity-face.js'), '--bundle', '--format=esm', '--target=es2016', '--minify', '--define:Object.fromEntries=__fromEntries', `--banner:js=/* NeBuLA ${facts.version} ui/entity-face. Built by RaBbLE-Aether/themes/boot/build.mjs. */\nconst __fromEntries=(l)=>{const o={};for(const e of l)o[e[0]]=e[1];return o};`);
  writeFileSync(join(THEMES, 'qml/face.mjs'), b);
  const m = join(THEMES, 'qml/assets/motes.png'), p = await open(F.w, F.h, 1, '<canvas id=c></canvas>', { aether: false }); await p.addScriptTag({ content: faceJs() });
  save(m, await p.evaluate(([w, h, pal]) => { const c = document.getElementById('c'); c.width = w; c.height = h; Face.createEntityFace({ poles: [pal.cyan, pal.magenta] }).drawLight(c.getContext('2d', { willReadFrequently: true }), 'motes', { width: w, height: h }); return c.toDataURL('image/png'); }, [F.w, F.h, PAL]));
  await p.context().close(); shrink([m]);
  writeFileSync(join(THEMES, 'qml/layout.mjs'), `// Written by boot/build.mjs from boot.json: login and lock open where the splash ended.\nexport const ENTITY = ${JSON.stringify({ width: F.w, height: F.h, x: CFG.entity.restX, y: CFG.entity.restY })};\n`);
}

const run = { bg, plymouth, grub, qml };
for (const k of ['bg', 'plymouth', 'grub', 'qml']) if (want.includes(k)) await run[k]();
await browser.close();
const next = { ...was, ...Object.fromEntries(want.map((k) => [k, now[k]])) };
writeFileSync(STAMP, JSON.stringify(next, null, 1) + '\n');
log(`done: ${want.join(', ')}`);
