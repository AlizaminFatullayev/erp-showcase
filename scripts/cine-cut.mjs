/** Joins the rendered frames: node scripts/cine-cut.mjs <frames folder> <out.mp4> */
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import sharp from "sharp";
import { blend, DISSOLVE, FPS, LENGTH } from "./cine-path.mjs";
const [dir, out] = process.argv.slice(2);
const work = `${dir}/cut`;
mkdirSync(work, { recursive: true });
const raw = (f) => sharp(f).removeAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < LENGTH * FPS; i++) {
  const n = String(i).padStart(4, "0"), a = `${dir}/hall-${n}.jpg`, b = `${dir}/holo-${n}.jpg`, k = blend(i / FPS);
  if (i / FPS <= DISSOLVE[0] || i / FPS > DISSOLVE[1]) { copyFileSync(existsSync(b) && k === 1 ? b : a, `${work}/${n}.jpg`); continue; }
  const [p, q] = await Promise.all([raw(a), raw(b)]);
  for (let j = 0; j < p.data.length; j++) p.data[j] = p.data[j] * (1 - k) + q.data[j] * k;
  await sharp(p.data, { raw: p.info }).jpeg({ quality: 97, chromaSubsampling: "4:4:4" }).toFile(`${work}/${n}.jpg`);
}
execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-framerate", String(FPS), "-i", `${work}/%04d.jpg`,
  "-vf", `fade=t=out:st=${LENGTH - 0.5}:d=0.5,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`,
  "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", out]);
