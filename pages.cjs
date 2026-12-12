const fs = require('node:fs')
const original = fs.readFileSync('Studio.html','utf8')
const version = require('node:crypto').createHash('sha256').update(original).digest('hex').slice(0,12)
const start = original.lastIndexOf('<script>'), end = original.lastIndexOf('</script>')
if (start < 0 || end < start) throw Error('Rebuild Studio.html before preparing Pages')
fs.mkdirSync('docs', {recursive:true})
fs.writeFileSync('docs/.nojekyll','')
fs.writeFileSync('docs/studio05.js', original.slice(start+8,end))
const html = original.slice(0,start)
 .replace(/<title>.*?<\/title>/, `<title>Maruti Suzuki 800 · Interactive 3D Studio</title>
<meta name="description" content="Explore the Maruti 800 Type 3 in 3D. Open the doors, separate the parts, inspect the F8D and drive on the test track.">
<meta property="og:image" content="https://azaano9.github.io/maruti-800-studio/trailer/poster.jpg">
<meta name="theme-color" content="#111617">
<link rel="icon" href="icon.svg">`)
 .replace('<div id=actions>',`<div id=actions>
 <a id="film" href="trailer/" aria-label="Watch trailer" title="Watch trailer">
 <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M10 9l5 3-5 3z" fill="currentColor"/></svg><span>Trailer</span></a>`)
 .replace('<body>',`<style>
#film{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid #ffffff21;border-radius:7px;text-decoration:none;color:#ecf4ee;height:35px;padding:0 12px;font-weight:600;font-size:12px}
#film:hover,#film:focus-visible{background:#ffffff1a;color:var(--lime)}
body.hide #film{display:none}
#load i{margin:auto}
#load a{color:var(--lime);text-decoration:none;margin:0 8px}
#load a:hover{text-decoration:underline}
#load #status{padding:0 15px;max-width:490px}
@media(max-width:990px){#film span{display:none}#film{padding:0;width:35px}}
@media(max-width:850px){#actions #reset span,#actions #hide span{display:none}}
@media(max-width:800px){#film{height:30px;width:30px}body:not(.hide) #nav{position:static;transform:none}}
@media(max-width:365px){#actions{gap:2px}#actions #hide{display:none}body.hide #actions #hide{display:flex}}
</style><body>`)
 .replace('<div>Building the vehicle</div><i></i>',`<div id="status">Loading the 3D studio</div><i></i><div><a href="trailer/">Watch trailer</a> · <a href="https://github.com/azaanO9/maruti-800-studio/releases/latest/download/Maruti800-Studio05.zip">Download ZIP</a></div>`)
fs.writeFileSync('docs/index.html',html+`
<script>
function unavailable(text) {
 const layer = document.getElementById('load')
 if(window.ready) return
 layer.querySelector('#status').textContent = text
 layer.querySelector('i').hidden = true
}
window.addEventListener('error',function(e) {
 if (!window.ready && e.message) unavailable('The 3D studio could not start. Try a browser with WebGL 2 and hardware acceleration enabled.')
})
const script = document.createElement('script')
script.src='studio05.js?v=${version}'
script.onerror=()=>unavailable('Download interrupted. Refresh to try again.')
script.onload=()=>{ if(!window.ready && !document.querySelector('#load i').hidden)document.querySelector('#status').textContent='Building the vehicle' }
document.body.appendChild(script)
</script></body></html>`)

