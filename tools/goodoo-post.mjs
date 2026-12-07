// Send a post (e.g. a Kitti video or image) to admin → โพสต์ Facebook as "รออนุมัติ" (pending).
// Nothing is published until an admin approves it.
//
//   node tools/goodoo-post.mjs --message "ข้อความ" [--file clip.mp4|image.png] [--reel yes] [--link https://goodoo.tv] [--source kitti] [--base https://goodoo.tv]
//   --reel yes: a vertical video (3-90 s) goes out as a Facebook Reel
//
// Key: %USERPROFILE%\.goodoo\goodoo-automation.key (created by deploy\set-facebook.ps1; never printed).
import { readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { extname } from "node:path";

const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, "")] = process.argv[i + 1];
const base = (args.base || "https://goodoo.tv").replace(/\/+$/, "");
const key = readFileSync(homedir() + "/.goodoo/goodoo-automation.key", "utf8").trim();
const auth = { Authorization: "Bearer " + key };
const TYPES = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif", ".mp4": "video/mp4", ".mov": "video/quicktime" };

let mediaUrl = "";
if (args.file) {
  const type = TYPES[extname(args.file).toLowerCase()];
  if (!type) throw new Error("unsupported file type: " + extname(args.file));
  const size = statSync(args.file).size;
  if (size > 30 * 1024 * 1024) throw new Error(`file is ${(size / 1048576).toFixed(1)} MB; the web server accepts up to 30 MB`);
  const r = await fetch(base + "/api/automation/fb/media", { method: "POST", headers: { ...auth, "Content-Type": type }, body: readFileSync(args.file) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("upload failed: " + (j.error || r.status));
  mediaUrl = j.url;
}
const r = await fetch(base + "/api/automation/fb/posts", {
  method: "POST", headers: { ...auth, "Content-Type": "application/json" },
  body: JSON.stringify({ message: args.message || "", link: args.link || "", mediaUrl, source: args.source || "kitti", asReel: args.reel === "yes" }),
});
const j = await r.json().catch(() => ({}));
if (!r.ok) throw new Error("create failed: " + (j.error || r.status));
console.log(`pending post #${j.item.id} created${mediaUrl ? " with " + j.item.media_type : ""} — approve it in ${base}/admin → โพสต์ Facebook`);
