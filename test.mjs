// Run: node test.mjs   (needs numpy, pillow and imageio-ffmpeg; set PYTHON to choose which Python)   Checks that the Python the app writes draws the same frames as the preview.
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert";

const html = readFileSync(new URL("index.html", import.meta.url), "utf8");
const core = html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];
const { cell, python, encode, EFFECTS, oneColumn, plain } =
  new Function(core + "; return { cell, python, encode, EFFECTS, oneColumn, plain };")();
const dir = mkdtempSync(join(tmpdir(), "picture-app-"));
const run = process.env.PYTHON || "python3";
const width = 40, height = 17, times = [0, 0.7, 2.3, 5, 8.6, 31.4];
const pixels = Uint8Array.from({ length: width * height * 3 }, (_, i) => (i * 73 + (i >> 4) * 31) % 256);
const nasty = 'He said "hi" \\ """ ${x} {y} \n\u001b[2J ção 🌹';

for (const effect of Object.keys(EFFECTS)) for (const letters of ["", oneColumn(nasty)]) {
  const art = { width, height, pixels, letters, message: plain(nasty), effect, output: "terminal", cell: 5, caption: 40 };
  const file = join(dir, "animation.py");
  writeFileSync(file, python(art, encode(pixels)));
  const script = `import sys, json; sys.dont_write_bytecode = True; sys.path.insert(0, ${JSON.stringify(dir)})
import animation as a
assert a.MESSAGE == json.loads(sys.argv[1])
for size in [(120, 40), (30, 10), (1, 1)]: a.draw(3.0, *size, True); a.draw(3.0, *size, False)
print(json.dumps([a.cell(x, y, t) for t in ${JSON.stringify(times)} for y in range(a.HEIGHT) for x in range(a.WIDTH)]))`;
  const fromPython = JSON.parse(execFileSync(run, ["-c", script, JSON.stringify(art.message)], { maxBuffer: 1e8 }));
  const fromPreview = [];
  for (const t of times) for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) fromPreview.push(cell(art, x, y, t));
  assert.deepStrictEqual(fromPython, fromPreview, effect);

  art.output = "video";
  writeFileSync(file, python(art, encode(pixels)));
  const video = `import sys, json; sys.dont_write_bytecode = True; sys.path.insert(0, ${JSON.stringify(dir)})
import animation as a
assert a.MESSAGE == json.loads(sys.argv[1])
assert a.draw(3.0, a.glyphs()).shape == (a.HEIGHT * a.CELL_H + a.CAPTION_H, a.WIDTH * a.CELL_W, 3)
out = []
for t in ${JSON.stringify(times)}:
    shown, index, color = a.cells(t)
    out += [[(a.LETTERS or a.RAMP)[i], c] if s else None for s, i, c in zip(shown.ravel(), index.ravel(), color.reshape(-1, 3).tolist())]
print(json.dumps(out))`;
  const fromVideo = JSON.parse(execFileSync(run, ["-c", video, JSON.stringify(art.message)], { maxBuffer: 1e8 }));
  // numpy rounds sines a hair differently, so allow a stray cell
  const off = fromVideo.filter((c, i) => JSON.stringify(c) !== JSON.stringify(fromPreview[i])).length;
  assert(fromVideo.length === fromPreview.length && off <= fromPreview.length / 1000, `${effect} video: ${off} cells differ`);
}
assert(!plain(nasty).includes("\u001b"));
console.log("ok: Python and preview match for", Object.keys(EFFECTS).join(", "));
