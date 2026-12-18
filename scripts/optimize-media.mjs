#!/usr/bin/env node
/**
 * Turns the Afternotes brand kit (Instagram export) into web-ready media under public/media.
 *
 *   node scripts/optimize-media.mjs /path/to/afternotes.ccu_brand_kit
 *
 * The kit itself is not stored in the repo; the optimised output is.
 * Needs: sharp (dev dependency) and ffmpeg on PATH.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const kit = process.argv[2];
if (!kit || !fs.existsSync(kit)) {
  console.error("usage: node scripts/optimize-media.mjs <brand-kit-dir>");
  process.exit(1);
}
const out = path.resolve("public/media");
fs.mkdirSync(path.join(out, "img"), { recursive: true });
fs.mkdirSync(path.join(out, "video"), { recursive: true });

const posts = path.join(kit, "02_posts");
const reels = path.join(kit, "03_reels");
const find = (dir, prefix) => {
  const f = fs.readdirSync(dir).find((n) => n.startsWith(prefix));
  if (!f) throw new Error(`missing ${prefix} in ${dir}`);
  return path.join(dir, f);
};

// name → [source file, max width]
const images = {
  "space-fascia": [find(posts, "005_2026-10-07_DeLdF7aFVlj_slide1"), 1080],
  "space-lobby": [find(posts, "005_2026-10-07_DeLdF7aFVlj_slide2"), 1080],
  "space-lounge": [find(posts, "005_2026-10-07_DeLdF7aFVlj_slide3"), 1080],
  "space-hall": [find(posts, "005_2026-10-07_DeLdF7aFVlj_slide4"), 1080],
  "space-studio": [find(posts, "005_2026-10-07_DeLdF7aFVlj_slide5"), 1080],
  "space-corner": [find(posts, "005_2026-10-07_DeLdF7aFVlj_slide6"), 1080],
  "dish-pea": [find(posts, "006_2026-11-15_Dfw-VXrETS-_slide2"), 1080],
  "dish-kunafa": [find(posts, "006_2026-11-15_Dfw-VXrETS-_slide3"), 1080],
  "dish-chongqing": [find(posts, "006_2026-11-15_Dfw-VXrETS-_slide4"), 1080],
  "dish-avocado": [find(posts, "007_2026-11-25_DgKmn_NoAGQ_slide1"), 1080],
  "dish-edamame": [find(posts, "007_2026-11-25_DgKmn_NoAGQ_slide2"), 1080],
  "sip-zeroproof": [find(posts, "003_2026-12-13_Dg4FAaXDi_z"), 1080],
  "sip-doomsday": [find(posts, "004_2026-12-17_DhC3DzKlQpN"), 1080],
  "bar-night": [find(posts, "001_2026-12-10_Dgwf1W-liR-"), 1080],
  "team-pass": [find(posts, "002_2026-12-11_DgyxO6xjVSv_slide1"), 1080],
  "team-kitchen": [find(posts, "002_2026-12-11_DgyxO6xjVSv_slide2"), 1080],
  "team-plating": [find(posts, "002_2026-12-11_DgyxO6xjVSv_slide3"), 1080],
  "team-collage": [find(posts, "002_2026-12-11_DgyxO6xjVSv_slide4"), 1080],
  "brand-door": [find(posts, "009_2026-08-29_DcoVKIRpAaq"), 1080],
  "brand-arch-door": [find(posts, "008_2026-08-29_DcoUP-cCXil_slide2"), 1080],
  "ig-tease": [find(posts, "006_2026-11-15_Dfw-VXrETS-_slide1"), 1080],
};
for (const [name, [src, w]] of Object.entries(images)) {
  await sharp(src).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 76, effort: 5 }).toFile(path.join(out, "img", `${name}.webp`));
}

// Logo: the avatar *is* the wordmark (cream on bottle green). Key the green out so it sits on any dark surface.
const avatar = path.join(kit, "01_profile_pic", "afternotes.ccu_avatar.jpg");
const keyOut = async (region, outFile, width) => {
  const { data, info } = await sharp(avatar).extract(region).greyscale().raw().toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < data.length; i++) {
    const a = Math.max(0, Math.min(255, Math.round(((data[i] - 55) * 255) / (190 - 55))));
    rgba[i * 4] = 245; rgba[i * 4 + 1] = 239; rgba[i * 4 + 2] = 223; rgba[i * 4 + 3] = a;
  }
  await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } }).resize({ width }).png({ compressionLevel: 9 }).toFile(outFile);
};
await keyOut({ left: 95, top: 440, width: 905, height: 250 }, path.join(out, "img", "logo-wordmark.png"), 720);
await sharp(avatar).resize(320).webp({ quality: 90 }).toFile(path.join(out, "img", "logo-card.webp"));
// Favicon / app icon: the underlined "a" on the brand green
const mark = await sharp(avatar).extract({ left: 95, top: 440, width: 150, height: 250 }).resize({ height: 300 }).toBuffer();
for (const [size, file] of [[512, "src/app/icon.png"], [180, "src/app/apple-icon.png"]]) {
  const m = await sharp(mark).resize({ height: Math.round(size * 0.62) }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 3, background: "#0f3b2a" } }).composite([{ input: m, gravity: "centre" }]).png().toFile(path.resolve(file));
}

// Stills pulled from reels (frames with no burned-in captions)
const still = (reel, t, name, width = 1080) => {
  const tmp = path.join(out, `.tmp-${name}.jpg`);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(t), "-i", find(reels, reel), "-frames:v", "1", "-q:v", "2", tmp]);
  return sharp(tmp).resize({ width, withoutEnlargement: true }).webp({ quality: 78 }).toFile(path.join(out, "img", `${name}.webp`)).then(() => fs.unlinkSync(tmp));
};
await still("010", 19.5, "sign-night");
await still("010", 12, "palm-lamp");
await still("008", 9, "glasshouse-sip");
await still("010", 1, "hero-poster", 720);
await still("010", 1, "hero-poster-lg", 1080);

// Video: H.264, no audio, faststart, small enough for a mobile hero
const encode = (reel, name, { crf = 30, width = 720, seconds } = {}) => {
  const args = ["-v", "error", "-y", "-i", find(reels, reel)];
  if (seconds) args.push("-t", String(seconds));
  args.push("-an", "-vf", `scale='min(${width},iw)':-2`, "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-pix_fmt", "yuv420p", "-movflags", "+faststart", path.join(out, "video", `${name}.mp4`));
  execFileSync("ffmpeg", args);
};
// Hero: reel 010 minus the burned-in caption (≈2s–7s): flame opener, then kitchen, spiral staircase, plates, sign.
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", find(reels, "010"), "-filter_complex",
  "[0:v]trim=0:1.9,setpts=PTS-STARTPTS[a];[0:v]trim=7.0:21,setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0,scale=720:-2[v]",
  "-map", "[v]", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "29", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
  path.join(out, "video", "hero.mp4")]);
const strip = { "007": "plates", "009": "plating", "003": "zero-proof", "011": "great-food", "012": "coffee-sips" };
for (const [reel, name] of Object.entries(strip)) {
  encode(reel, `reel-${name}`, { crf: 31, width: 540 });
  await still(reel, 1.2, `reel-${name}`, 540);
}
console.log("done →", out);

// Social share card
await sharp(path.join(out, "img", "sign-night.webp")).resize(1200, 630, { fit: "cover", position: "attention" }).jpeg({ quality: 82 }).toFile(path.resolve("public/og.jpg"));
