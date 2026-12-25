/** The floating "download the app" button. It installs the web app, or explains how where the browser has no install window. */
import type { Lang } from "./businesses.js";
import { WORDS } from "./words.js";

const SCRIPT = `(()=>{const b=document.getElementById("get"),d=document.getElementById("how"),n=navigator,u=n.userAgent;let ask=null;
if(matchMedia("(display-mode:standalone)").matches||n.standalone)return;b.hidden=false;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();ask=e});addEventListener("appinstalled",()=>{b.hidden=true;if(d.open)d.close()});
const ios=/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&n.maxTouchPoints>1),droid=/Android/.test(u);
const way=/FBAN|FBAV|Instagram|LinkedInApp|; wv\\)/.test(u)?"inside":ios?"ios":droid?"android":/Edg|Chrome/.test(u)?"desktop":/Macintosh/.test(u)&&/Safari/.test(u)&&!/Firefox/.test(u)?"mac":"other";
b.onclick=()=>{if(ask){const a=ask;ask=null;a.prompt();return}d.querySelectorAll("[data-way]").forEach(x=>x.hidden=x.dataset.way!==way);d.showModal()};
d.onclick=e=>{if(e.target===d||e.target.closest("button"))d.close()}})()`;

export function installButton(lang: Lang) {
  const t = WORDS[lang].install;
  const ways = Object.entries(t.ways).map(([way, steps]) => `<ol data-way="${way}" hidden>${steps.map((s) => `<li>${s}</li>`).join("")}</ol>`).join("");
  return `<button type="button" class="get" id="get" hidden><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M5 19.5h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>${t.button}</button>
<dialog id="how" aria-labelledby="how-title"><h1 id="how-title">${t.title}</h1>${ways}<p class="soft">${t.already}</p><div class="foot"><button type="button" class="btn">${t.ok}</button></div></dialog><script>${SCRIPT}</script>`;
}
