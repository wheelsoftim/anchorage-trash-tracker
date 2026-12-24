export const HTML = String.raw`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Anchorage Trash Tracker</title>
<meta name="description" content="Trash, recycling and pink bin days for Anchorage, the Mat-Su and other Alaska Waste towns, holidays included, plus nearby transfer stations.">
<link rel="manifest" href="/trash/manifest.json"><link rel="icon" href="/trash/icon.svg"><link rel="apple-touch-icon" href="/trash/icon.svg">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Trash Day"><meta name="theme-color" content="#0e1512">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>
:root{--bg:#f3f1ea;--card:#fffdf8;--ink:#17231d;--mut:#5f6d65;--line:#e2ddd0;--acc:#1f7a4d;--acc2:#e8f5ee;--warn:#b45309;--warnbg:#fff4e0;--trash:#2f3640;--rec:#1d63b8;--pink:#d9468f;--shadow:0 1px 2px rgba(0,0,0,.05),0 8px 24px rgba(20,40,30,.08);--surface:var(--card);--text:var(--ink);--border:var(--line)}
@media(prefers-color-scheme:dark){:root{--bg:#0e1512;--card:#16201b;--ink:#e9efe9;--mut:#9aaba1;--line:#25332b;--acc:#45c088;--acc2:#183326;--warn:#f0a94b;--warnbg:#2c2213;--trash:#9aa4ae;--rec:#5b9bea;--pink:#f07ab4;--shadow:0 1px 2px rgba(0,0,0,.4),0 8px 24px rgba(0,0,0,.35);--surface:var(--card);--text:var(--ink);--border:var(--line)}}
*{box-sizing:border-box}html,body{margin:0}body{background:var(--bg);color:var(--ink);font:16px/1.5 Inter,system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:560px;margin:0 auto;padding:calc(20px + env(safe-area-inset-top)) 16px 48px}
h1{font:700 2rem/1.1 Fraunces,Georgia,serif;margin:8px 0 6px;letter-spacing:-.01em}h2{font:600 1.15rem/1.3 Fraunces,Georgia,serif;margin:0 0 10px}
.sub{color:var(--mut);margin:0 0 18px}.card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px;margin:14px 0;box-shadow:var(--shadow)}
.search{position:relative}.search input{width:100%;font:500 17px Inter,sans-serif;padding:15px 16px 15px 46px;border-radius:14px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);box-shadow:var(--shadow);outline:none}
.search input:focus{border-color:var(--acc)}.search svg{position:absolute;left:15px;top:50%;transform:translateY(-50%);color:var(--mut)}
#sug{position:absolute;left:0;right:0;top:calc(100% + 6px);background:var(--card);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shadow);z-index:1000;overflow:hidden}
#sug button{display:block;width:100%;text-align:left;padding:12px 16px;border:0;border-top:1px solid var(--line);background:none;color:var(--ink);font:15px Inter,sans-serif;cursor:pointer}#sug button:first-child{border-top:0}#sug button:hover,#sug button.on{background:var(--acc2)}
.chip{display:inline-flex;align-items:center;gap:6px;font-size:.8rem;font-weight:600;padding:4px 10px;border-radius:99px;background:var(--acc2);color:var(--acc)}
.hero{position:relative;border-radius:18px;overflow:hidden;background:#cfd8d2;aspect-ratio:16/10;margin:-16px -16px 14px}.hero img{width:100%;height:100%;object-fit:cover;display:block}
#map{position:absolute;inset:0}.bins{position:absolute;left:12px;bottom:12px;display:flex;gap:8px;z-index:500;align-items:flex-end}
.bin{filter:drop-shadow(0 4px 6px rgba(0,0,0,.35));transition:transform .25s}.bin.off{opacity:.28;transform:scale(.85)}
.tabs{position:absolute;right:10px;top:10px;z-index:600;display:flex;background:rgba(0,0,0,.55);border-radius:99px;padding:3px}.tabs button{border:0;background:none;color:#fff;font:600 12px Inter;padding:6px 12px;border-radius:99px;cursor:pointer}.tabs button.on{background:#fff;color:#111}
.addr{font-weight:700;font-size:1.05rem}.muted{color:var(--mut);font-size:.9rem}
.svc{display:grid;grid-template-columns:1fr;gap:8px;margin-top:6px}.svc label{display:flex;align-items:center;gap:12px;padding:10px 12px;border:1.5px solid var(--line);border-radius:12px;cursor:pointer}
.svc label:has(input:checked){border-color:var(--acc);background:var(--acc2)}.svc input{width:20px;height:20px;accent-color:var(--acc)}.svc small{display:block;color:var(--mut);font-size:.8rem}
.next{display:flex;gap:14px;align-items:center}.next .when{font:700 1.6rem/1.15 Fraunces,Georgia,serif}.next .rel{color:var(--acc);font-weight:700;font-size:.9rem;text-transform:uppercase;letter-spacing:.05em}
.tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.tag{font-size:.78rem;font-weight:700;padding:3px 9px;border-radius:99px;color:#fff}.tag.trash{background:var(--trash)}.tag.recycling{background:var(--rec)}.tag.pink{background:var(--pink)}
ul.list{list-style:none;margin:0;padding:0}ul.list li{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:11px 0;border-top:1px solid var(--line)}ul.list li:first-child{border-top:0}
.note{background:var(--warnbg);color:var(--warn);border-radius:10px;padding:8px 10px;font-size:.85rem;margin-top:6px;font-weight:500}
.cal{display:grid;grid-template-columns:1fr 1fr;gap:8px}.cal a{display:flex;align-items:center;justify-content:center;gap:8px;padding:12px;border-radius:12px;border:1.5px solid var(--line);color:var(--ink);text-decoration:none;font-weight:600;font-size:.92rem;background:var(--card)}
.cal a.pri{grid-column:1/-1;background:var(--acc);border-color:var(--acc);color:#fff}.cal a:hover{border-color:var(--acc)}
.site{padding:10px 0;border-top:1px solid var(--line)}.site:first-child{border-top:0;padding-top:0}.site b{display:block}.site .row{display:flex;gap:14px;flex-wrap:wrap;margin-top:4px;font-size:.9rem;font-weight:600}.site .row a{color:var(--acc)}.mi{float:right;color:var(--mut);font-weight:600;font-size:.9rem}
.err{color:var(--warn);font-weight:600}.foot{color:var(--mut);font-size:.8rem;margin-top:26px;text-align:center}.foot a{color:inherit}
.skel{height:14px;border-radius:7px;background:linear-gradient(90deg,var(--line),var(--acc2),var(--line));background-size:200% 100%;animation:sk 1.2s infinite}@keyframes sk{to{background-position:-200% 0}}
[hidden]{display:none!important}button.link{background:none;border:0;color:var(--acc);font-weight:600;cursor:pointer;padding:0;font-size:.9rem}
</style></head><body><wot-bar></wot-bar><script type="module" src="/trash/shared/bar.js"></script><main>
<span class="chip">♻︎ Anchorage · Mat-Su · Kenai · Juneau · Kodiak · Ketchikan · Sitka · Seward</span>
<h1>When do my bins go out?</h1>
<p class="sub">Type your address. We'll find your provider, pickup days, recycling weeks, holiday changes and the closest transfer stations, and put pickups in your calendar.</p>
<div class="search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
<input id="q" autocomplete="off" inputmode="search" placeholder="e.g. 632 W 6th Ave or 851 E Westpoint Dr" aria-label="Your street address"><div id="sug" hidden></div></div>

<section id="out" hidden>
 <div class="card">
  <div class="hero"><div class="tabs" id="tabs" hidden><button data-v="sv" class="on">Street</button><button data-v="map">Map</button></div>
   <img id="sv" alt="Street View of the address" hidden><div id="map"></div><div class="bins" id="bins"></div></div>
  <div class="addr" id="addr"></div><div class="muted" id="prov"></div><div class="note" id="pnote" hidden></div>
 </div>
 <div class="card" id="svcCard"><h2>Which carts do you have?</h2><div class="svc" id="svc"></div></div>
 <div class="card" id="sched"><div id="nextBox"></div></div>
 <div class="card" id="siteCard"><h2>Closest recycling &amp; drop-off sites</h2><div id="sites"></div></div>
 <div class="card" id="calCard"><h2>Add it to your calendar</h2><p class="muted" style="margin:-4px 0 12px">Subscribing keeps it current, holidays included, with a 06:00 reminder on pickup days.</p><div class="cal" id="cal"></div>
  <p class="muted" style="margin:12px 0 0">Tip: in Safari, tap Share, then <b>Add to Home Screen</b>, to keep this page like an app.</p></div>
</section>
<p class="foot"><b>For informational purposes only.</b> Schedules, holidays, hours and distances come from public data that can be wrong, out of date or incomplete. Always confirm with your hauler or local government; their notices take priority. This free tool is provided "as is" with no warranty, and Wheels of Tim Development isn't responsible for missed pickups, fees or other losses from using it. Not affiliated with SWS, Alaska Waste, the Municipality of Anchorage or the Mat-Su Borough.<br><br>A <a href="https://wheelsoftim.com/apps/#web-apps">Wheels of Tim</a> project · Data: Municipality of Anchorage and Mat-Su Borough GIS, Alaska Waste's ReCollect calendars · <a href="https://github.com/wheelsoftim/anchorage-trash-tracker">Source on GitHub</a></p>
</main>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
const SV="__SV__",$=s=>document.querySelector(s),LBL={trash:"Trash",recycling:"Recycling",pink:"Pink compost bin"},COL={trash:"#2f3640",recycling:"#1d63b8",pink:"#d9468f"};
const DOWN=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let pick=null,info=null,map=null,marker=null,timer=null,active=-1,items=[];
function binSVG(t,h){const c=COL[t];return '<svg class="bin" data-t="'+t+'" width="'+(h*.72)+'" height="'+h+'" viewBox="0 0 72 100"><rect x="8" y="22" width="56" height="70" rx="6" fill="'+c+'"/><rect x="3" y="12" width="66" height="13" rx="4" fill="'+c+'"/><rect x="3" y="12" width="66" height="5" rx="2.5" fill="#fff" opacity=".22"/><circle cx="18" cy="93" r="6" fill="#111"/><circle cx="54" cy="93" r="6" fill="#111"/>'+(t==="recycling"?'<text x="36" y="66" text-anchor="middle" font-size="26" fill="#fff">♻</text>':t==="pink"?'<text x="36" y="66" text-anchor="middle" font-size="24" fill="#fff">🌱</text>':'<rect x="22" y="36" width="5" height="44" rx="2.5" fill="#fff" opacity=".25"/><rect x="33.5" y="36" width="5" height="44" rx="2.5" fill="#fff" opacity=".25"/><rect x="45" y="36" width="5" height="44" rx="2.5" fill="#fff" opacity=".25"/>')+'</svg>'}
const fmt=d=>new Date(d+"T12:00:00").toLocaleDateString(undefined,{weekday:"long",month:"short",day:"numeric"});
function rel(d){const t=new Date(new Date().toLocaleDateString("en-CA",{timeZone:"America/Anchorage"})+"T12:00:00"),n=Math.round((new Date(d+"T12:00:00")-t)/864e5);return n===0?"Today":n===1?"Tomorrow":"In "+n+" days"}
// ---- search ----
$("#q").addEventListener("input",e=>{clearTimeout(timer);const v=e.target.value.trim();if(v.length<3){$("#sug").hidden=true;return}timer=setTimeout(()=>doSuggest(v),220)});
$("#q").addEventListener("keydown",e=>{if($("#sug").hidden)return;const b=[...$("#sug").querySelectorAll("button")];if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();active=(active+(e.key==="ArrowDown"?1:-1)+b.length)%b.length;b.forEach((x,i)=>x.classList.toggle("on",i===active))}if(e.key==="Enter"){e.preventDefault();choose(items[active<0?0:active])}if(e.key==="Escape")$("#sug").hidden=true});
async function doSuggest(v){try{items=await (await fetch("/trash/api/suggest?q="+encodeURIComponent(v))).json()}catch(e){items=[]}active=-1;const s=$("#sug");
 s.innerHTML=items.length?items.map((a,i)=>'<button data-i="'+i+'">'+a.label.replace(/</g,"&lt;")+'</button>').join(""):'<button disabled>No address found. Try the house number and street name, e.g. 710 Mill Bay Rd.</button>';s.hidden=false;
 s.querySelectorAll("button[data-i]").forEach(b=>b.onclick=()=>choose(items[+b.dataset.i]))}
async function choose(a){if(!a)return;$("#sug").hidden=true;$("#q").value=a.label;pick=a;store.set("att2",{a});await resolve(a)}
async function resolve(a,saved){$("#out").hidden=false;$("#addr").textContent=a.label;$("#prov").innerHTML='<div class="skel" style="width:60%"></div>';$("#pnote").hidden=true;
 $("#nextBox").innerHTML='<div class="skel" style="width:40%;height:26px;margin-bottom:10px"></div><div class="skel"></div>';if(a.lat)showPlace(a);
 try{info=await (await fetch("/trash/api/lookup?"+new URLSearchParams({street:a.street||"",lat:a.lat||0,lng:a.lng||0,region:a.region||"anc",community:a.community||"",prov:a.prov||"",place:a.place||""}))).json()}catch(e){info={error:1}}
 if(!a.lat&&info.lat){a.lat=info.lat;a.lng=info.lng;showPlace(a)}
 if(!info.error)showSites(info.sites||[]);
 if(info.error||info.prov==="NONE"){$("#prov").innerHTML='<span class="err">'+(info.error?"Couldn't reach the lookup service. Try again in a minute.":"No curbside pickup found. Please verify with your hauler.")+'</span>';
  $("#pnote").hidden=!!info.error;$("#pnote").innerHTML=(info.note||"")+(info.links?'<br>'+info.links.map(l=>'<a href="'+l[1]+'" target="_blank" rel="noopener" style="color:inherit;font-weight:700">'+l[0]+' ↗</a>').join(" · "):"");["#svcCard","#sched","#calCard"].forEach(s=>$(s).hidden=true);return}
 ["#svcCard","#sched","#calCard"].forEach(s=>$(s).hidden=false);
 const rw=info.prov==="SWS"&&info.rweek?(' · recycling '+DOWN[info.rday]+'s, '+info.rweek+' weeks'):'';
 $("#prov").innerHTML='Served by <b>'+info.name+'</b>'+(info.day!=null?' · trash '+DOWN[info.day]+'s':'')+rw+(info.phone?' · <a href="tel:'+info.phone+'" style="color:inherit">'+info.phone+'</a>':'');
 if(info.note){$("#pnote").hidden=false;$("#pnote").textContent=info.note}
 const prev=(saved&&saved.svc)||(store.get("att2")||{}).svc,def={trash:1,recycling:1,pink:info.pinkKnown?1:0};
 const pinkHelp=info.prov==="SWS"?"Summer only, May through September. Sign up with SWS.":"Compost or yard-waste carts are offered in some areas only.";
 $("#svc").innerHTML=info.services.map(t=>'<label>'+binSVG(t,34)+'<span style="flex:1">'+LBL[t]+'<small>'+(t==="trash"?"Weekly":t==="recycling"?"Every other week":pinkHelp)+'</small></span><input type="checkbox" value="'+t+'"'+((prev?prev.includes(t[0]):def[t])?" checked":"")+'></label>').join("");
 $("#svc").querySelectorAll("input").forEach(i=>i.onchange=load);load()}
function svcCode(){return [...$("#svc").querySelectorAll("input:checked")].map(i=>i.value[0]).join("")}
function params(){const p={prov:info.prov,svc:svcCode()||"t",label:pick.label};if(info.prov==="SWS")Object.assign(p,{day:info.day,rday:info.rday,rweek:info.rweek});else p.place=info.place;return new URLSearchParams(p)}
async function load(){const sv=svcCode();document.querySelectorAll(".bins .bin").forEach(b=>b.classList.toggle("off",!sv.includes(b.dataset.t[0])));
 const s=store.get("att2")||{};s.svc=sv;store.set("att2",s);if(!sv){$("#nextBox").innerHTML='<p class="muted">Pick at least one cart above.</p>';return}
 let ev=[];try{ev=await (await fetch("/trash/api/schedule?"+params())).json()}catch(e){}
 if(!ev.length){$("#nextBox").innerHTML='<p class="err">No upcoming pickups found. Check the carts selected above.</p>';return}
 const n=ev[0],tags=t=>'<div class="tags">'+t.map(x=>'<span class="tag '+x+'">'+LBL[x]+'</span>').join("")+'</div>',note=e=>e.note?'<div class="note">⚠️ '+e.note+'</div>':"";
 $("#nextBox").innerHTML='<div class="next"><div style="display:flex;gap:4px">'+n.types.map(t=>binSVG(t,54)).join("")+'</div><div><div class="rel">'+rel(n.date)+'</div><div class="when">'+fmt(n.date)+'</div>'+tags(n.types)+'</div></div>'+note(n)+
  '<p class="muted" style="margin:12px 0 4px">Carts out by 07:00, not the night before.</p><h2 style="margin-top:14px">Coming up</h2><ul class="list">'+ev.slice(1,8).map(e=>'<li><div><div>'+fmt(e.date)+'</div>'+note(e)+'</div>'+tags(e.types)+'</li>').join("")+'</ul>';
 const https=location.origin+"/trash/cal.ics?"+params(),wc=https.replace(/^https?:/,"webcal:");
 $("#cal").innerHTML='<a class="pri" href="'+wc+'">📱 Apple / iPhone Calendar</a><a href="https://calendar.google.com/calendar/render?cid='+encodeURIComponent(wc)+'" target="_blank" rel="noopener">Google Calendar</a><a href="https://outlook.live.com/calendar/0/addfromweb?url='+encodeURIComponent(https)+'&name='+encodeURIComponent("Trash Pickup")+'" target="_blank" rel="noopener">Outlook.com</a><a href="https://outlook.office.com/calendar/0/addfromweb?url='+encodeURIComponent(https)+'&name='+encodeURIComponent("Trash Pickup")+'" target="_blank" rel="noopener">Outlook (work)</a><a href="'+https+'" download="trash-pickup.ics">Download .ics</a>'}
// ---- visuals ----
function showPlace(a){$("#bins").innerHTML=["trash","recycling","pink"].map(t=>binSVG(t,62)).join("");
 if(!map){map=L.map("map",{zoomControl:false,attributionControl:true}).setView([a.lat,a.lng],17);L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap"}).addTo(map);
  fetch("https://services2.arcgis.com/Ce3DhLRthdwbHlfF/arcgis/rest/services/SWS_Service_Areas_Hosted/FeatureServer/0/query?where=1%3D1&outSR=4326&geometryPrecision=5&f=geojson").then(r=>r.json()).then(g=>L.geoJSON(g,{style:{color:"#1f7a4d",weight:2,fillOpacity:.06,dashArray:"4 4"}}).addTo(map)).catch(()=>{})}
 else map.setView([a.lat,a.lng],17);if(marker)marker.remove();marker=L.circleMarker([a.lat,a.lng],{radius:9,color:"#fff",weight:3,fillColor:"#1f7a4d",fillOpacity:1}).addTo(map);
 setTimeout(()=>map.invalidateSize(),50);const img=$("#sv");img.hidden=true;$("#tabs").hidden=true;$("#map").style.visibility="visible";
 if(SV){img.onload=()=>{img.hidden=false;$("#tabs").hidden=false;view("sv")};img.onerror=()=>{img.hidden=true};img.src="/trash/api/sv?lat="+a.lat+"&lng="+a.lng}}
let siteLayer=null;
function showSites(list){$("#siteCard").hidden=!list.length;const card=x=>'<div class="site"><span class="mi">'+x.miles+' mi</span><b>'+x.name+'</b><span class="muted">'+x.address+'</span><div class="muted" style="font-size:.85rem">'+x.hours+'</div><div class="row"><a href="https://www.google.com/maps/dir/?api=1&destination='+x.lat+','+x.lng+'" target="_blank" rel="noopener">Directions ↗</a><a href="'+x.link+'" target="_blank" rel="noopener">Hours &amp; fees ↗</a></div></div>';const grp=(k,t)=>{const g=list.filter(x=>(x.kind||"dispose")===k);return g.length?'<h3 style="margin:12px 0 4px;font-size:1rem">'+t+'</h3>'+g.map(card).join(""):""};$("#sites").innerHTML=grp("recycle","Recycling drop-off")+grp("dispose","Transfer stations &amp; landfill")+'<p class="muted" style="font-size:.8rem;margin:10px 0 0">Straight-line distance. Hours change seasonally; check before you go.</p>';
 if(!map)return;if(siteLayer)siteLayer.remove();siteLayer=L.layerGroup(list.map(x=>L.circleMarker([x.lat,x.lng],{radius:7,color:"#fff",weight:2,fillColor:"#b45309",fillOpacity:1}).bindTooltip(x.name))).addTo(map)}
function view(v){$("#tabs").querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.v===v));$("#sv").hidden=v!=="sv";$("#map").style.visibility=v==="map"?"visible":"hidden";if(v==="map")map.invalidateSize()}
$("#tabs").onclick=e=>{if(e.target.dataset.v)view(e.target.dataset.v)};
document.addEventListener("click",e=>{if(!e.target.closest(".search"))$("#sug").hidden=true});
const s=store.get("att2");if(s&&s.a){$("#q").value=s.a.label;pick=s.a;resolve(s.a,s)}
</script></body></html>`;
