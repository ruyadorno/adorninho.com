/**
 * Takes the press kit's screenshots and short clips from the game, as its test bot plays it.
 *
 *     npm run dev                                   # in a checkout of ruyadorno/fuga-de-adorninho
 *     node tools/press/shots.cjs                    # everything in shots.json
 *     node tools/press/shots.cjs 04-city road       # only these
 *
 * It takes base=<the dev server's address> (http://localhost:5173/ if not given).
 *
 * The page's clock is stepped by hand, a sixtieth of a second at a time, so a picture taken again
 * shows the same moment, give or take a sixtieth of a second. `at`, `from` and `to` are seconds of
 * the bot's game from the start of the phase. To find a moment, take a whole phase small and slow
 * and look through the frames.
 *
 * - `stills` are the play view alone, 240 game pixels square at four screen pixels each.
 * - `clips` are the play view at twenty pictures a second, as a GIF at two screen pixels to a game
 *   pixel and as a video at four.
 * - `phone` is the whole page as a phone shows it, with the frame and the three buttons.
 *
 * Needs Playwright and ffmpeg.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const names = process.argv.slice(2).filter((a) => !a.includes('='));
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.includes('=')).map((a) => a.split(/=(.*)/s).slice(0, 2)));
const BASE = opt.base ?? 'http://localhost:5173/';
const KIT = path.join(__dirname, '..', '..', 'site', 'press', 'adorninhos-escape-press-kit');
const TICK = 60;
const GIF_EVERY = 3; // ticks between a clip's pictures: twenty a second

const all = require('./shots.json');
const wanted = (shot) => !names.length || names.includes(shot.name);

/** Runs in the page before anything else: time only passes when `kitTick` is called. */
function stepClock() {
  let now = 1000;
  let queue = [];
  let id = 0;
  performance.now = () => now;
  Date.now = () => 1700000000000 + now;
  window.requestAnimationFrame = (fn) => {
    queue.push([++id, fn]);
    return id;
  };
  window.cancelAnimationFrame = (n) => {
    queue = queue.filter(([i]) => i !== n);
  };
  window.kitTick = (ms) => {
    now += ms;
    const run = queue;
    queue = [];
    for (const [, fn] of run) fn(now);
  };
}

/** Opens the game at a phase, or at its title, and steps it until that scene is running. */
async function open(browser, viewport, scale, level) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: scale, locale: 'en-US' });
  await page.addInitScript(stepClock);
  page.on('pageerror', (e) => console.error(`page error: ${e.message}`));
  await page.goto(level ? `${BASE}?debug=quiet&bot&level=${level}` : `${BASE}?debug=quiet&title`);
  await page.waitForSelector('#view canvas');
  // Real time passes while the pictures load; the game's clock starts when its scene is running.
  const scene = level ? 'Game' : 'Title';
  let ready = false;
  for (let i = 0; i < 400 && !ready; i++) {
    ready = await page.evaluate((key) => {
      window.kitTick(1000 / 60);
      return !!window.game?.scene.isActive(key) && (key !== 'Game' || !!window.game.scene.getScene('Game')?.sim);
    }, scene);
    if (!ready) await page.waitForTimeout(25);
  }
  if (!ready) throw new Error(`The game did not start. Is its dev server running at ${BASE}?`);
  return page;
}

/**
 * Steps the game `ticks` sixtieths of a second on. It is played and not drawn unless `draw`.
 * With `take` it answers with the play view as it was drawn by the last step: the picture has to
 * be read in the same turn as the drawing, or the browser has already cleared it.
 */
async function step(page, ticks, draw, take = false) {
  return page.evaluate(([n, drawing, taking]) => {
    const scenes = window.game.scene;
    if (!drawing && !scenes.keptRender) {
      scenes.keptRender = scenes.render;
      scenes.render = () => {};
    } else if (drawing && scenes.keptRender) {
      scenes.render = scenes.keptRender;
      delete scenes.keptRender;
    }
    for (let i = 0; i < n; i++) window.kitTick(1000 / 60);
    return taking ? document.querySelector('#view canvas').toDataURL('image/png') : null;
  }, [ticks, draw, take]);
}

/** Steps to a tick of the phase, drawing the last half second before it. */
async function stepTo(page, state, tick) {
  if (tick - 30 > state.tick) await step(page, tick - 30 - state.tick, false);
  state.tick = Math.max(state.tick, tick - 30);
  if (tick > state.tick) await step(page, tick - state.tick, true);
  state.tick = Math.max(state.tick, tick);
}

const save = (file, dataUrl) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
};
const TITLE_TICKS = 150; // long enough for the title to have settled

/** Every still and clip of one phase, in one game of the bot. */
async function phase(browser, level, stills, clips) {
  const page = await open(browser, { width: 270, height: 480 }, 4, level);
  const state = { tick: 0 };
  const jobs = [
    ...stills.map((s) => ({ tick: Math.round(s.at * TICK), still: s })),
    ...clips.map((c) => ({ tick: Math.round(c.from * TICK), clip: c })),
  ].sort((a, b) => a.tick - b.tick);
  const still = (job, picture) => {
    save(path.join(KIT, 'screenshots', `${job.still.name}.png`), picture);
    console.log(`${job.still.name}: ${level} at ${job.still.at} s`);
  };
  for (const job of jobs) {
    if (job.done) continue;
    await stepTo(page, state, job.tick - 1);
    if (job.still) {
      still(job, await step(page, 1, true, true));
      job.done = true;
      state.tick += 1;
      continue;
    }
    const frames = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-clip-'));
    const last = Math.round(job.clip.to * TICK);
    let n = 0;
    for (; state.tick < last; n++) {
      const picture = await step(page, GIF_EVERY, true, true);
      state.tick += GIF_EVERY;
      save(path.join(frames, `${String(n).padStart(5, '0')}.png`), picture);
      // A still that falls inside the clip is the clip's own picture of that moment.
      for (const other of jobs.filter((j) => j.still && !j.done && j.tick <= state.tick)) {
        still(other, picture);
        other.done = true;
      }
    }
    const gif = path.join(KIT, 'clips', `${job.clip.name}.gif`);
    fs.mkdirSync(path.dirname(gif), { recursive: true });
    // Half the size, pixel for pixel, with one palette for the whole clip and no dither.
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(TICK / GIF_EVERY), '-i', path.join(frames, '%05d.png'),
      '-vf', 'scale=iw/2:ih/2:flags=neighbor,split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none', '-loop', '0', gif]);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(TICK / GIF_EVERY), '-i', path.join(frames, '%05d.png'),
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', gif.replace(/gif$/, 'mp4')]);
    fs.rmSync(frames, { recursive: true, force: true });
    console.log(`${job.clip.name}: ${level} from ${job.clip.from} s to ${job.clip.to} s, ${n} pictures`);
  }
  await page.close();
}

/** The whole page on a phone: the leather frame, the displays and the three buttons. */
async function phone(browser, shot) {
  const page = await open(browser, { width: 393, height: 852 }, 3, shot.title ? null : shot.level);
  if (shot.title) await step(page, TITLE_TICKS, true);
  else await stepTo(page, { tick: 0 }, Math.round(shot.at * TICK));
  const file = path.join(KIT, 'screenshots', `${shot.name}.png`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file });
  await page.close();
  console.log(`${shot.name}: the page on a phone`);
}

(async () => {
  const stills = all.stills.filter(wanted);
  const clips = all.clips.filter(wanted);
  const phones = all.phone.filter(wanted);
  const missing = names.filter((n) => ![...all.stills, ...all.clips, ...all.phone].some((s) => s.name === n));
  if (missing.length) throw new Error(`Nothing called ${missing.join(', ')} in shots.json`);

  const browser = await chromium.launch();
  const work = [];
  for (const shot of stills.filter((s) => s.title)) {
    work.push(async () => {
      const page = await open(browser, { width: 270, height: 480 }, 4, null);
      save(path.join(KIT, 'screenshots', `${shot.name}.png`), await step(page, TITLE_TICKS, true, true));
      await page.close();
      console.log(`${shot.name}: the title`);
    });
  }
  const levels = [...new Set([...stills, ...clips].filter((s) => s.level).map((s) => s.level))];
  for (const level of levels) {
    work.push(() => phase(browser, level, stills.filter((s) => s.level === level), clips.filter((c) => c.level === level)));
  }
  for (const shot of phones) work.push(() => phone(browser, shot));
  const worker = async () => {
    for (let job = work.shift(); job; job = work.shift()) await job();
  };
  await Promise.all(Array.from({ length: 3 }, worker));
  await browser.close();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
