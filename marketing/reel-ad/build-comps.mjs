// Builds the 4 scene compositions ({markup, css, animation}) for the GooDoo Reel ad (1080x1920).
// Screens are embedded as JPEG data URIs. Output: marketing/reel-ad/comps/scene-N.json
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "source");
const out = join(here, "comps"); mkdirSync(out, { recursive: true });

// PNG -> compact JPEG data URI via PowerShell System.Drawing (no extra deps)
function jpegDataUri(png, width) {
  const tmp = join(out, "_tmp.jpg");
  execFileSync("powershell", ["-NoProfile", "-Command", `
    Add-Type -AssemblyName System.Drawing
    $s=[System.Drawing.Image]::FromFile('${png}'); $h=[int]($s.Height*${width}/$s.Width)
    $b=New-Object System.Drawing.Bitmap ${width},$h; $g=[System.Drawing.Graphics]::FromImage($b)
    $g.InterpolationMode='HighQualityBicubic'; $g.DrawImage($s,0,0,${width},$h)
    $c=[System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders()|?{$_.MimeType -eq 'image/jpeg'}
    $p=New-Object System.Drawing.Imaging.EncoderParameters 1; $p.Param[0]=New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality,[long]86)
    $b.Save('${tmp}',$c,$p); $g.Dispose(); $b.Dispose(); $s.Dispose()`]);
  return "data:image/jpeg;base64," + readFileSync(tmp).toString("base64");
}
const pngUri = (p) => "data:image/png;base64," + readFileSync(p).toString("base64");

const LISTEN = jpegDataUri(join(src, "01-listen.png"), 1500);
const WATCH = jpegDataUri(join(src, "02-watch.png"), 1500);
const ICON = pngUri(join(src, "04-icon.png"));

// Shared design system: dark stage, one red accent, bold Thai type, screens in a car-display frame.
// Subtitle band: bottom 1440-1720 px is kept free of graphics.
const baseCss = `
.stage{position:absolute;inset:0;overflow:hidden;font-family:"Kanit","Noto Sans Thai","Leelawadee UI",sans-serif;color:#fff;
  background:radial-gradient(60% 40% at 20% 18%,rgba(255,59,59,.38),transparent 70%),radial-gradient(50% 35% at 90% 85%,rgba(255,90,60,.16),transparent 70%),linear-gradient(160deg,#26262c,#0b0b0e 60%)}
.brand{position:absolute;left:72px;top:96px;display:flex;align-items:center;gap:18px}
.brand img{width:84px;height:84px;border-radius:22px;box-shadow:0 12px 32px rgba(213,8,12,.45)}
.brand b{font-size:46px;font-weight:800;letter-spacing:-.01em}
.tag{display:inline-block;padding:10px 28px;border-radius:999px;background:linear-gradient(90deg,#ff4d4d,#d5080c);font-weight:800;font-size:40px}
.h{font-weight:800;line-height:1.12;margin:0}
.g{background:linear-gradient(90deg,#ff6a6a,#ff2d2d);-webkit-background-clip:text;background-clip:text;color:transparent}
.dash{position:absolute;left:50%;width:1000px;margin-left:-500px;border-radius:44px;padding:16px;background:#0e0c10;
  box-shadow:0 40px 110px rgba(0,0,0,.7),0 0 0 2px rgba(255,255,255,.07)}
.dash img{display:block;width:100%;border-radius:30px}
.dash:before{content:"";position:absolute;left:8%;right:8%;bottom:-44px;height:44px;border-radius:0 0 40px 40px;background:linear-gradient(#1b1b20,#0f0f12)}
`;

const scenes = [
  { // 1. Hook
    name: "scene-1-hook",
    markup: `<div class="stage">
  <div class="brand" id="b"><img src="${ICON}" alt=""/><b>GooDoo</b></div>
  <h1 class="h" id="t1" style="position:absolute;left:72px;right:72px;top:300px;font-size:120px">จอรถคุณ</h1>
  <h1 class="h" id="t2" style="position:absolute;left:72px;right:72px;top:450px;font-size:120px">ทำได้<span class="g">มากกว่า</span><br/>แผนที่</h1>
  <div class="dash" id="d" style="top:880px"><img id="scr" src="${LISTEN}" alt=""/><div id="off" style="position:absolute;inset:16px;border-radius:30px;background:#050507"></div></div>
</div>`,
    animation: `gsap.set('#t1,#t2,#b',{opacity:0,y:40});gsap.set('#d',{opacity:0,y:80,scale:.96});
tl.to('#b',{opacity:1,y:0,duration:.4},0.05).to('#t1',{opacity:1,y:0,duration:.45},0.15).to('#t2',{opacity:1,y:0,duration:.45},0.45)
  .to('#d',{opacity:1,y:0,scale:1,duration:.6,ease:'expo.out'},0.6).to('#off',{opacity:0,duration:.35},1.4)
  .fromTo('#d',{scale:1},{scale:1.04,duration:Math.max(.5,DURATION-1.6),ease:'none'},1.6);`,
  },
  { // 2. Listen in car
    name: "scene-2-listen",
    markup: `<div class="stage">
  <div style="position:absolute;left:72px;top:160px" id="tg"><span class="tag">ฟังในรถ</span></div>
  <div id="n" style="position:absolute;left:66px;top:260px;font-weight:800;font-size:260px;line-height:1" class="g"><span id="num">0</span>+</div>
  <h1 class="h" id="t" style="position:absolute;left:72px;right:72px;top:540px;font-size:84px">สถานีวิทยุไทย<br/>เลือกจาก<span class="g">จอรถ</span>ได้เลย</h1>
  <div class="dash" id="d" style="top:900px"><img src="${LISTEN}" alt=""/></div>
</div>`,
    animation: `gsap.set('#tg,#n,#t',{opacity:0,y:30});gsap.set('#d',{opacity:0,y:90});
const c={v:0};tl.to('#tg',{opacity:1,y:0,duration:.35},0).to('#n',{opacity:1,y:0,duration:.35},.1)
  .to(c,{v:60,duration:1,ease:'power2.out',onUpdate:()=>{document.getElementById('num').textContent=Math.round(c.v)}},.15)
  .to('#t',{opacity:1,y:0,duration:.45},.45).to('#d',{opacity:1,y:0,duration:.6,ease:'expo.out'},.55)
  .fromTo('#d img',{scale:1,transformOrigin:'30% 40%'},{scale:1.12,duration:Math.max(.5,DURATION-1),ease:'none'},1);`,
  },
  { // 3. Watch in car (parked)
    name: "scene-3-watch",
    markup: `<div class="stage">
  <div style="position:absolute;left:72px;top:160px" id="tg"><span class="tag">ดูในรถ</span></div>
  <h1 class="h" id="t" style="position:absolute;left:72px;right:72px;top:270px;font-size:96px">ทีวีออนไลน์<br/>+ <span class="g">หนังในรถ</span></h1>
  <p id="s" style="position:absolute;left:72px;right:72px;top:530px;margin:0;font-size:46px;font-weight:600;opacity:.85">หนังในมือถือ ดูต่อจากที่ค้างไว้</p>
  <div class="dash" id="d" style="top:760px"><img src="${WATCH}" alt=""/></div>
  <div id="p" style="position:absolute;left:72px;right:72px;top:1450px;text-align:center;font-size:34px;font-weight:600;color:#ffd0d0">⚠️ ดูวิดีโอเฉพาะตอนจอดรถ</div>
</div>`,
    animation: `gsap.set('#tg,#t,#s,#p',{opacity:0,y:30});gsap.set('#d',{opacity:0,x:120});
tl.to('#tg',{opacity:1,y:0,duration:.35},0).to('#t',{opacity:1,y:0,duration:.45},.1).to('#s',{opacity:1,y:0,duration:.4},.4)
  .to('#d',{opacity:1,x:0,duration:.6,ease:'expo.out'},.45).to('#p',{opacity:1,y:0,duration:.4},.9)
  .fromTo('#d img',{scale:1,transformOrigin:'50% 30%'},{scale:1.08,duration:Math.max(.5,DURATION-1),ease:'none'},1);`,
  },
  { // 4. CTA
    name: "scene-4-cta",
    markup: `<div class="stage" style="display:flex;flex-direction:column;align-items:center;text-align:center">
  <img id="i" src="${ICON}" alt="" style="margin-top:330px;width:300px;height:300px;border-radius:24%;box-shadow:0 30px 80px rgba(213,8,12,.55)"/>
  <div id="nm" style="margin-top:44px;font-weight:800;font-size:96px;line-height:1">GooDoo <span style="opacity:.7;font-size:64px">กูดู</span></div>
  <h1 class="h" id="t" style="margin-top:50px;font-size:118px"><span class="g">ฟรี</span> ทุกฟีเจอร์</h1>
  <div id="c" style="margin-top:60px"><span class="tag" style="font-size:52px;padding:22px 56px">ดาวน์โหลด goodoo.tv</span></div>
</div>`,
    animation: `gsap.set('#i',{opacity:0,scale:.6});gsap.set('#nm,#t,#c',{opacity:0,y:40});
tl.to('#i',{opacity:1,scale:1,duration:.6,ease:'back.out(1.6)'},0).to('#nm',{opacity:1,y:0,duration:.4},.35)
  .to('#t',{opacity:1,y:0,duration:.45},.6).to('#c',{opacity:1,y:0,duration:.45},.9)
  .to('#c',{scale:1.05,duration:.4,yoyo:true,repeat:Math.max(1,Math.floor((DURATION-1.4)/.8)*2-1),ease:'sine.inOut'},1.4);`,
  },
];

for (const s of scenes) {
  writeFileSync(join(out, s.name + ".json"), JSON.stringify({ markup: s.markup, css: baseCss, animation: s.animation }));
  console.log(s.name, Math.round(JSON.stringify(s).length / 1024) + " KB");
}
