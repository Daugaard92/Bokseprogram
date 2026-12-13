// bygger proto.html: AN3 + modul + model som data-URL
const fs = require('fs'), path = require('path');
const an3 = fs.readFileSync('/home/user/bokseprogram/src/anim3d.js', 'utf8');
const data = fs.readFileSync('/home/user/bokseprogram/src/anim3d-data.js', 'utf8');
const main = fs.readFileSync(path.join(__dirname, 'main.js'), 'utf8');
const glb = fs.readFileSync(path.join(__dirname, 'Xbot.glb')).toString('base64');
const html = `<title>Armbøjning i 3D</title>
<meta name="claude:search" content="Prøve på en 3D-animation af en armbøjning med en rigget figur på en træningsmåtte. Figuren kan drejes og zoomes med musen eller fingeren, og tempo og farver kan skiftes. Mørk scene med grønt og cyan lys.">
<meta name="claude:viewport-fit-sides" content="cover">
<style>
:root{color-scheme:dark;--bg:#0d0d0d;--ink:#fef9f5;--mute:#9a9a9a;--fit:#c8ff00;--line:#2a2a2a}
html,body{margin:0;height:100%;background:var(--bg);color:var(--ink);font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}
canvas#c{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none}
.ui{position:fixed;left:max(16px,env(safe-area-inset-left,0px));right:max(16px,env(safe-area-inset-right,0px));top:calc(14px + env(safe-area-inset-top,0px));display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start;justify-content:space-between;pointer-events:none}
.ui>*{pointer-events:auto}
h1{font-size:18px;margin:0 0 2px;font-weight:700}
p{margin:0;color:var(--mute);font-size:13px;max-width:34em}
.row{display:flex;gap:6px;flex-wrap:wrap}
button{background:#1b1c1f;color:var(--ink);border:1px solid var(--line);border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer}
select{background:#1b1c1f;color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:6px 8px;font:inherit;font-size:14px;max-width:min(80vw,340px)}
button.on{background:var(--fit);color:#0d0d0d;border-color:var(--fit)}
.load{position:fixed;inset:0;display:grid;place-items:center;color:var(--mute)}
</style>
<canvas id="c"></canvas><div class="load" id="load">Henter figuren …</div>
<div class="ui"><div><h1 id="h">Armbøjning</h1><p id="cap"></p><p style="color:#c8ff00;font-size:12px">Under arbejde: alle øvelser overføres automatisk og er endnu ikke gennemgået én for én.</p><p style="margin-top:8px"><select id="ex" aria-label="Øvelse"></select></p></div>
<div style="display:grid;gap:6px;justify-items:end"><div class="row"><button data-look="bp">Grafit og grøn</button><button data-look="hvid">Lys</button></div>
<div class="row"><button data-sp="0.5">Langsomt</button><button data-sp="1" class="on">Normal</button></div></div></div>
<script>${an3}<\/script>
<script>${data}<\/script>
<script>window.XBOT_B64='${glb}';<\/script>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.149.0/examples/jsm/"}}<\/script>
<script type="module">${main}
document.getElementById('load').remove();<\/script>
`.replace(/<\\\/script>/g, '</scr' + 'ipt>');
fs.writeFileSync(path.join(__dirname, 'proto.html'), html);
console.log((html.length / 1e6).toFixed(2) + ' MB');
