// Anchorage Trash Tracker v4 (Anchorage, Mat-Su and other Alaska Waste towns) — served at wheelsoftim.com/trash
// Address lookup: Municipality of Anchorage GIS (SWS area, trash day, odd/even recycling week)
// and ReCollect (Alaska Waste's own pickup calendar, holidays included).
import { HTML } from "./page.js";
// Shared header bar + its config, served as plain JS under /trash (no cross-site
// dependency, so forks work on their own). `with { type: "text" }` imports the
// file text — `?raw` / `?text` and [[rules]] do not work for .js files in
// wrangler 4 (verified with wrangler dev 4.173.1: both fail the build).
import barJS from "./shared/bar.js" with { type: "text" };
import configJS from "./config.js" with { type: "text" };

const MOA = "https://services2.arcgis.com/Ce3DhLRthdwbHlfF/arcgis/rest/services";
const RC = "https://api.recollect.net/api";
const MSB = "https://maps.matsugov.us/map/rest/services/OpenData";
// Alaska Waste ReCollect calendars: Anchorage/Eagle River/Chugiak/Girdwood and Wasilla/Mat-Su
const AKW = { AKW: { area: "WC-2411", svc: 772, name: "Alaska Waste", phone: "907-563-3717" },
              AKWM: { area: "WC-2420", svc: 1158, name: "Alaska Waste (Mat-Su)", phone: "907-376-2158" },
              // Other Alaska Waste towns: address search runs through their ReCollect calendar directly
              JNU: { area: "WC-2436", svc: 1153, name: "Alaska Waste (Juneau)", town: true },
              SOL: { area: "WC-2430", svc: 1152, name: "Alaska Waste (Kenai Peninsula)", town: true },
              SWD: { area: "WC-2432", svc: 1156, name: "Alaska Waste (Seward)", town: true },
              KDK: { area: "WC-2440", svc: 1155, name: "Alaska Waste (Kodiak)", town: true },
              KTN: { area: "WC-2438", svc: 1154, name: "Alaska Waste (Ketchikan)", town: true },
              SIT: { area: "WC-2437", svc: 1157, name: "Alaska Waste (Sitka)", town: true } };
const AREA2KEY = Object.fromEntries(Object.entries(AKW).map(([k, v]) => [v.area, k]));
const EVEN_ANCHOR = Date.UTC(2026, 2, 9);          // Monday 03/09/2026 is an SWS "EVEN" week (2026 SWS calendar)
const DOW = { SUNDAY:0, MONDAY:1, TUESDAY:2, WEDNESDAY:3, THURSDAY:4, FRIDAY:5, SATURDAY:6 };
const WEEK = 6048e5, DAY = 864e5;

const json = (o, s = 200, extra = {}) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", ...extra } });
const iso = d => new Date(d).toISOString().slice(0, 10);
function todayAK() { return Date.parse(new Date().toLocaleDateString("en-CA", { timeZone: "America/Anchorage" }) + "T00:00:00Z"); }
async function getJSON(url) { const r = await fetch(url, { headers: { "user-agent": "AnchorageTrashTracker/2 (wheelsoftim.com)" }, cf: { cacheTtl: 3600 } }); if (!r.ok) throw new Error(url + " " + r.status); return r.json(); }

// ---------- address search (official MOA address points) ----------
async function suggest(q) {
  q = q.replace(/[^0-9A-Za-z #.\-]/g, "").trim().toUpperCase();
  if (q.length < 3) return [];
  const like = q.replace(/'/g, "''");
  const moa = getJSON(`${MOA}/Addresses_Hosted/FeatureServer/0/query?${new URLSearchParams({ where: `UPPER(FULL_ADDRESS) LIKE '${like}%'`, outFields: "FULL_ADDRESS,STREET_ADDRESS", outSR: "4326", resultRecordCount: "10", orderByFields: "FULL_ADDRESS", f: "json" })}`).catch(() => ({}));
  const msb = getJSON(`${MSB}/PublicSafety_Addresses/MapServer/0/query?${new URLSearchParams({ where: `UPPER(ADDRESS) LIKE '${like}%'`, outFields: "ADDRESS,COMMUNITY,LAT,LONG", returnGeometry: "false", resultRecordCount: "10", orderByFields: "ADDRESS", f: "json" })}`).catch(() => ({}));
  const towns = /^\d+\s+\S/.test(q) ? Object.entries(AKW).filter(([k]) => k === "JNU").map(([k, v]) =>
    getJSON(`${RC}/areas/${v.area}/services/${v.svc}/address-suggest?q=${encodeURIComponent(q)}&locale=en-US`).then(r => (r || []).map(x => ({ label: x.name + ", AK", region: "rc", prov: AREA2KEY[x.area_name] || k, place: x.place_id }))).catch(() => [])) : [];
  const [a, b, ...t] = await Promise.all([moa, msb, ...towns]);
  const seen = new Set(), out = [];
  for (const f of a.features || []) { const l = f.attributes.FULL_ADDRESS; if (seen.has(l)) continue; seen.add(l);
    out.push({ label: l, street: f.attributes.STREET_ADDRESS, region: "anc", lat: +f.geometry.y.toFixed(6), lng: +f.geometry.x.toFixed(6) }); }
  for (const f of b.features || []) { const t = f.attributes, c = (t.COMMUNITY || "").toLowerCase().replace(/\b\w/g, m => m.toUpperCase()), l = `${t.ADDRESS}, ${c}, AK`;
    if (seen.has(l) || !t.LAT) continue; seen.add(l); out.push({ label: l, street: t.ADDRESS, region: "msb", community: c, lat: +(+t.LAT).toFixed(6), lng: +(+t.LONG).toFixed(6) }); }
  for (const x of t.flat()) if (AKW[x.prov]?.town && !seen.has(x.label)) { seen.add(x.label); out.push(x); }
  return out.slice(0, 8);
}

// ---------- disposal sites (MOA SWS_Facilities_Hosted + MSB Public Facilities) ----------
const SITES = [
  ["SWS Central Transfer Station", "1310 E 56th Ave, Anchorage (residential entrance)", 61.169144, -149.858551, "Mon–Sat 08:00–16:30. Trash and household hazardous waste.", "https://www.muni.org/Departments/SWS/Pages/default.aspx"],
  ["Anchorage Regional Landfill", "15500 E Eagle River Loop Rd, Eagle River", 61.29588, -149.59539, "Mon–Fri 07:30–17:00, Sat 08:00–17:00. Recycling drop-off on site.", "https://www.muni.org/Departments/SWS/Pages/default.aspx"],
  ["Girdwood Transfer Station", "Ruane Rd, Girdwood", 60.94901, -149.15879, "Mon, Thu, Fri, Sat 09:30–12:30 and 13:30–17:00.", "https://www.muni.org/Departments/SWS/Pages/default.aspx"],
  ["Mat-Su Central Landfill", "1201 N 49th State St, Palmer", 61.59106, -149.20869, "Check current hours with the Borough.", "https://matsu.gov/departments/solid-waste-division"],
  ["Big Lake Transfer Station", "13582 W Hollywood Rd, Big Lake", 61.54368, -149.79073, "Check current hours with the Borough.", "https://matsu.gov/departments/solid-waste-division"],
  ["Butte Transfer Station", "17390 E Butte Transfer Rd, Palmer", 61.53831, -149.01443, "Check current hours with the Borough.", "https://matsu.gov/departments/solid-waste-division"],
  ["Sutton Transfer Station", "11065 N Crag Mountain Pl, Sutton", 61.70892, -148.89429, "Check current hours with the Borough.", "https://matsu.gov/departments/solid-waste-division"],
  ["Willow Transfer Station", "15469 N Willow Station Rd, Willow", 61.7614, -150.03925, "Check current hours with the Borough.", "https://matsu.gov/departments/solid-waste-division"],
  ["Talkeetna Transfer Station", "25195 S Talkeetna Spur, Talkeetna", 62.29428, -150.076, "Check current hours with the Borough.", "https://matsu.gov/departments/solid-waste-division"],
  ["Point MacKenzie Transfer Site", "22481 W Point MacKenzie Rd", 61.42478, -150.00851, "Check current hours with the Borough.", "https://matsu.gov/departments/solid-waste-division"],
  ["Trapper Creek Transfer Site", "22401 S Parks Hwy, Trapper Creek", 62.32497, -150.23794, "Check current hours with the Borough.", "https://matsu.gov/departments/solid-waste-division"],
];
// Recycling drop-offs (SWS "Where to recycle" page, MOA SWS_Facilities_Hosted, MSB address points).
const RECYCLE = [
  ["WestRock Anchorage Recycling Center", "6161 Rosewood St, Anchorage", 61.165044, -149.861034, "Open 24/7. Cardboard, paper, cans, #1 and #2 plastic bottles, glass, clean foil, scrap metal. Privately run.", "https://www.muni.org/Departments/SWS/Recycling/Pages/WhereandWhat.aspx"],
  ["Anchorage Regional Landfill recycling", "15500 E Eagle River Loop Rd, Eagle River", 61.29588, -149.59539, "Mon–Sat. Cardboard, paper, cans, #1 and #2 plastic bottles, glass, car batteries (fee), household hazardous waste.", "https://www.muni.org/Departments/SWS/Recycling/Pages/WhereandWhat.aspx"],
  ["SWS Material Recovery Facility", "E 56th Ave, Anchorage", 61.17144, -149.86195, "May–Oct, Thu–Sat 08:30–15:30. Plastics (Alaska Plastic Recovery), wood lot, organics.", "https://www.muni.org/Departments/SWS/Recycling/Pages/Default.aspx"],
  ["Valley Community for Recycling Solutions (VCRS)", "9465 E Chanlyut Cir, Palmer", 61.59203, -149.21316, "Mat-Su household recycling center. Check current hours and accepted items before you go.", "https://www.valleyrecycling.org"],
];

function rank(list, lat, lng, region) {
  const R = 3958.8, r = x => x * Math.PI / 180;
  return list.map(([name, address, la, lo, hours, link]) => {
    const d = 2 * R * Math.asin(Math.sqrt(Math.sin(r(la - lat) / 2) ** 2 + Math.cos(r(lat)) * Math.cos(r(la)) * Math.sin(r(lo - lng) / 2) ** 2));
    return { name, address, lat: la, lng: lo, hours, link, miles: Math.round(d * 10) / 10 };
  }).filter(x => (region === "msb") === !/Anchorage|Eagle River|Girdwood/.test(x.address)).sort((a, b) => a.miles - b.miles);
}
// Recycling first (most useful), then the two closest transfer stations / landfills.
function nearest(lat, lng, region, n = 2) {
  const m = new Date().getUTCMonth() + 1, open = m >= 5 && m <= 10; // MRF is May–Oct only
  return [...rank(RECYCLE.filter(x => open || !/Material Recovery/.test(x[0])), lat, lng, region).slice(0, 2).map(x => ({ ...x, kind: "recycle" })),
          ...rank(SITES, lat, lng, region).slice(0, n).map(x => ({ ...x, kind: "dispose" }))];
}

// ---------- provider lookup ----------
async function pointQuery(layer, lng, lat) {
  const p = new URLSearchParams({ geometry: `${lng},${lat}`, geometryType: "esriGeometryPoint", inSR: "4326", spatialRel: "esriSpatialRelIntersects", outFields: "*", returnGeometry: "false", f: "json" });
  return (await getJSON(`${MOA}/${layer}/FeatureServer/0/query?${p}`)).features || [];
}
async function rcFind(prov, street) {
  const { area, svc } = AKW[prov], q = s => getJSON(`${RC}/areas/${area}/services/${svc}/address-suggest?q=${encodeURIComponent(s)}&locale=en-US`).catch(() => []);
  let s = await q(street);
  if (!s.length) { const base = street.replace(/\s+(APT|UNIT|STE|SUITE|#|SPC|TRLR|BLDG)\b.*$/i, ""); if (base !== street) s = await q(base); }
  return (s || []).find(x => x.type === "parcel") || (s || [])[0];
}
async function akwInfo(prov, place) {
  const ev = await akwEvents(prov, place, todayAK() - 7 * DAY, todayAK() + 120 * DAY);
  const types = new Set(ev.flatMap(e => e.types)), first = ev.find(e => e.types.includes("trash"));
  return { prov, name: AKW[prov].name, place, phone: AKW[prov].phone, day: first ? new Date(first.date + "T00:00:00Z").getUTCDay() : null,
    services: ["trash", ...(types.has("recycling") || prov === "AKW" ? ["recycling"] : []), ...(types.has("pink") ? ["pink"] : [])], pinkKnown: types.has("pink") };
}
async function lookup(street, lat, lng, region, community, prov, place) {
  if (region === "rc" && AKW[prov] && /^[0-9A-F-]{36}$/i.test(place || "")) {
    const pl = (await getJSON(`${RC}/places/${place}?locale=en-US`)).place || {};
    return { ...(await akwInfo(prov, place)), lat: +pl.lat, lng: +pl.lng, sites: [] };
  }
  const sites = nearest(lat, lng, region);
  if (region === "msb") {
    const hit = await rcFind("AKWM", street);
    if (hit) return { ...(await akwInfo("AKWM", hit.place_id)), sites };
    return { prov: "NONE", region: "msb", sites, note: "We couldn't find curbside pickup for this address. That doesn't always mean there isn't any, so please check with your hauler. In the Mat-Su, trash pickup is by private haulers" + (/palmer/i.test(community || "") ? " or the City of Palmer (some areas)" : "") + ", or you can haul to a transfer station.",
      links: [["Start Alaska Waste service", "https://www.alaskawaste.com/service-areas/wasilla"], ...(/palmer/i.test(community || "") ? [["City of Palmer", "https://www.palmerak.org/"]] : []), ["Mat-Su Solid Waste", "https://matsu.gov/departments/solid-waste-division"]] };
  }
  const [area, days] = await Promise.all([pointQuery("SWS_Service_Areas_Hosted", lng, lat), pointQuery("SWS_Residential_Curbside_Trash_Days_Hosted", lng, lat)]);
  if (area.length && days.length) {
    const a = days[0].attributes;
    return { prov: "SWS", name: "Solid Waste Services (Municipality)", day: DOW[a.DAY.toUpperCase()], rday: DOW[(a.RecycleDay || a.DAY).toUpperCase()], rweek: (a.RecycleWeek || "").toLowerCase(),
      services: ["trash", "recycling", "pink"], phone: "907-343-6250", sites };
  }
  const hit = await rcFind("AKW", street);
  if (hit) return { ...(await akwInfo("AKW", hit.place_id)), sites };
  if (area.length) return { prov: "NONE", sites, note: "Inside the SWS area but no route found. Call SWS at 907-343-6250 to confirm your day.", links: [["SWS", "https://www.muni.org/Departments/SWS/Pages/default.aspx"]] };
  return { prov: "NONE", sites, note: "We couldn't find curbside pickup for this address. Please check with Alaska Waste, which serves areas outside the SWS boundary.", links: [["Start Alaska Waste service", "https://www.alaskawaste.com/service-areas/anchorage"]] };
}

// ---------- schedules ----------
const HOLIDAY_SWS = y => [[`${y}-12-25`, "Christmas"], [`${y}-01-01`, "New Year's Day"]];
function swsEvents(o, from, to) {
  const out = [], hol = new Map([...HOLIDAY_SWS(new Date(from).getUTCFullYear()), ...HOLIDAY_SWS(new Date(to).getUTCFullYear())]);
  for (let t = from; t <= to; t += DAY) {
    const dow = new Date(t).getUTCDay(), types = [];
    const wk = Math.floor((t - EVEN_ANCHOR - (dow === 0 ? 6 : dow - 1) * DAY) / WEEK);
    const parity = ((wk % 2) + 2) % 2 === 0 ? "even" : "odd";
    if (o.svc.trash && dow === o.day) types.push("trash");
    if (o.svc.recycling && dow === o.rday && parity === o.rweek) types.push("recycling");
    const m = new Date(t).getUTCMonth();
    if (o.svc.pink && dow === o.day && m >= 4 && m <= 8) types.push("pink");
    if (!types.length) continue;
    const h = hol.get(iso(t));
    out.push({ date: iso(t), types, note: h ? `${h}: SWS doesn't collect today. They notify customers of a make-up day (usually the next weekday).` : null });
  }
  return out;
}
const RC_MAP = s => /garbage|trash|refuse/i.test(s) ? "trash" : /recycl/i.test(s) ? "recycling" : /yard|compost|organic|green/i.test(s) ? "pink" : null;
async function akwEvents(prov, place, from, to) {
  const d = await getJSON(`${RC}/places/${place}/services/${AKW[prov].svc}/events?after=${iso(from)}&before=${iso(to)}&locale=en-US`);
  const out = [], hols = [];
  for (const e of d.events || []) {
    const types = [], names = [];
    for (const f of e.flags || []) { const t = f.event_type === "pickup" ? RC_MAP(f.subject || f.name || "") : null; if (t) types.push(t); else if (f.subject) names.push(f.subject); }
    if (types.length) out.push({ date: e.day, types: [...new Set(types)], note: null });
    else if (names.length) hols.push({ date: e.day, name: names.join(", ") });
  }
  for (const h of hols) {   // flag pickups in the same week on/after a holiday
    const ht = Date.parse(h.date), wEnd = ht + (6 - new Date(ht).getUTCDay()) * DAY;
    const hit = out.find(e => { const t = Date.parse(e.date); return t >= ht && t <= wEnd; });
    if (hit && /christmas day|new year.?s day|thanksgiving|memorial|independence|labor/i.test(h.name)) hit.note = `${h.name} week: Alaska Waste's calendar already includes any delay.`;
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
async function events(q, days) {
  const from = todayAK(), to = from + days * DAY;
  const svc = { trash: q.svc.includes("t"), recycling: q.svc.includes("r"), pink: q.svc.includes("p") };
  if (q.prov === "SWS") return swsEvents({ day: +q.day, rday: +(q.rday ?? q.day), rweek: q.rweek, svc }, from, to);
  if (AKW[q.prov]) return (await akwEvents(q.prov, q.place, from, to)).map(e => ({ ...e, types: e.types.filter(t => svc[t]) })).filter(e => e.types.length);
  return [];
}

// ---------- calendar ----------
const LABEL = { trash: "Trash", recycling: "Recycling", pink: "Pink compost bin" };
const esc = s => String(s).replace(/[\;,]/g, m => "\\" + m).replace(/\n/g, "\\n");
function ics(ev, q) {
  const now = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z", prov = q.prov === "SWS" ? "Solid Waste Services" : AKW[q.prov].name;
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//wheelsoftim//Anchorage Trash Tracker//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:Trash Pickup${q.label ? " – " + esc(q.label.split(",")[0]) : ""}`, "X-WR-TIMEZONE:America/Anchorage", "REFRESH-INTERVAL;VALUE=DURATION:P1D", "X-PUBLISHED-TTL:P1D"];
  for (const e of ev) {
    const d = e.date.replace(/-/g, ""), next = iso(Date.parse(e.date) + DAY).replace(/-/g, "");
    L.push("BEGIN:VEVENT", `UID:${d}-${q.prov}-${q.place || q.day}@trash.wheelsoftim.com`, `DTSTAMP:${now}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${next}`,
      `SUMMARY:${e.note ? "⚠️ " : ""}Bins out: ${e.types.map(t => LABEL[t]).join(" + ")}`,
      `DESCRIPTION:${esc((e.note ? e.note + "\n\n" : "") + `${prov}. Carts at the curb by 07:00 on pickup day, not the night before. Lids closed, 3 ft of space around each cart.\n\nhttps://wheelsoftim.com/trash`)}`,
      "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Bins out by 07:00", "TRIGGER:PT6H", "END:VALARM", "END:VEVENT");
  }
  L.push("END:VCALENDAR");
  return L.map(l => l.length > 74 ? l.match(/.{1,70}/gu).join("\r\n ") : l).join("\r\n") + "\r\n";
}

// ---------- router ----------
export default {
  async fetch(req, env) {
    const u = new URL(req.url), path = u.pathname.replace(/\/+$/, "") || "/", q = Object.fromEntries(u.searchParams);
    try {
      if (path === "/trash") return new Response(HTML.replace("__SV__", env.GMAPS_KEY ? "1" : ""), { headers: { "content-type": "text/html;charset=utf-8", "cache-control": "public, max-age=300" } });
      if (path === "/trash/manifest.json") return json({ name: "Anchorage Trash Tracker", short_name: "Trash Day", start_url: "/trash", scope: "/trash", display: "standalone", background_color: "#0e1512", theme_color: "#0e1512", icons: [{ src: "/trash/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }] });
      if (path === "/trash/icon.svg") return new Response(ICON, { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=86400" } });
      if (path === "/trash/shared/bar.js") return new Response(barJS, { headers: { "content-type": "text/javascript;charset=utf-8", "cache-control": "public, max-age=3600" } });
      if (path === "/trash/config.js") return new Response(configJS, { headers: { "content-type": "text/javascript;charset=utf-8", "cache-control": "public, max-age=3600" } });
      if (path === "/trash/api/suggest") return json(await suggest(q.q || ""), 200, { "cache-control": "public, max-age=3600" });
      if (path === "/trash/api/lookup") return json(await lookup(q.street || "", +q.lat, +q.lng, q.region, q.community, q.prov, q.place));
      const valid = (q.prov === "SWS" && /^[0-6]$/.test(q.day || "") && /^(odd|even)$/.test(q.rweek || "")) || (!!AKW[q.prov] && /^[0-9A-F-]{36}$/i.test(q.place || ""));
      if (path === "/trash/api/schedule") return valid ? json(await events({ ...q, svc: q.svc || "tr" }, 70)) : json({ error: "bad request" }, 400);
      if (path === "/trash/cal.ics") return valid ? new Response(ics(await events({ ...q, svc: q.svc || "tr" }, 400), q), { headers: { "content-type": "text/calendar;charset=utf-8", "cache-control": "public, max-age=21600", "content-disposition": 'inline; filename="trash-pickup.ics"' } }) : new Response("Bad request", { status: 400 });
      if (path === "/trash/api/sv" && env.GMAPS_KEY) {
        const loc = `${+q.lat},${+q.lng}`, base = "https://maps.googleapis.com/maps/api/streetview";
        const meta = await (await fetch(`${base}/metadata?location=${loc}&source=outdoor&key=${env.GMAPS_KEY}`)).json();
        if (meta.status !== "OK") return new Response("none", { status: 404 });
        const ml = meta.location, toRad = Math.PI / 180, dy = (+q.lat - ml.lat), dx = (+q.lng - ml.lng) * Math.cos(+q.lat * toRad);
        const heading = ((Math.atan2(dx, dy) / toRad) + 360) % 360;
        const img = await fetch(`${base}?size=640x400&scale=2&pano=${meta.pano_id}&heading=${heading.toFixed(0)}&fov=75&pitch=-4&key=${env.GMAPS_KEY}`, { cf: { cacheTtl: 604800 } });
        return new Response(img.body, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=604800" } });
      }
      return new Response("Not found", { status: 404 });
    } catch (e) { return json({ error: "Lookup service unavailable, try again shortly.", detail: String(e.message || e).slice(0, 200) }, 502); }
  }
};

const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#0e1512"/><g transform="translate(96 88)"><rect x="34" y="78" width="252" height="270" rx="26" fill="#3fb37a"/><rect x="10" y="40" width="300" height="46" rx="20" fill="#e8f5ee"/><rect x="128" y="10" width="64" height="38" rx="12" fill="#e8f5ee"/><rect x="90" y="130" width="22" height="170" rx="11" fill="#0e1512" opacity=".35"/><rect x="149" y="130" width="22" height="170" rx="11" fill="#0e1512" opacity=".35"/><rect x="208" y="130" width="22" height="170" rx="11" fill="#0e1512" opacity=".35"/></g></svg>`;
