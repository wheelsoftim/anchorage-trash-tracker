// Anchorage Trash Tracker v2 — served at wheelsoftim.com/trash
// Address lookup: Municipality of Anchorage GIS (SWS area, trash day, odd/even recycling week)
// and ReCollect (Alaska Waste's own pickup calendar, holidays included).
import { HTML } from "./page.js";

const MOA = "https://services2.arcgis.com/Ce3DhLRthdwbHlfF/arcgis/rest/services";
const RC = "https://api.recollect.net/api";
const RC_AREA = "WC-2411", RC_SVC = 772;          // Alaska Waste - Anchorage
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
  const p = new URLSearchParams({ where: `UPPER(FULL_ADDRESS) LIKE '${q.replace(/'/g, "''")}%'`, outFields: "FULL_ADDRESS,STREET_ADDRESS", outSR: "4326", resultRecordCount: "12", orderByFields: "FULL_ADDRESS", f: "json" });
  const d = await getJSON(`${MOA}/Addresses_Hosted/FeatureServer/0/query?${p}`);
  const seen = new Set(), out = [];
  for (const f of d.features || []) { const a = f.attributes.FULL_ADDRESS; if (seen.has(a)) continue; seen.add(a);
    out.push({ label: a, street: f.attributes.STREET_ADDRESS, lat: +f.geometry.y.toFixed(6), lng: +f.geometry.x.toFixed(6) }); }
  return out.slice(0, 8);
}

// ---------- provider lookup ----------
async function pointQuery(layer, lng, lat) {
  const p = new URLSearchParams({ geometry: `${lng},${lat}`, geometryType: "esriGeometryPoint", inSR: "4326", spatialRel: "esriSpatialRelIntersects", outFields: "*", returnGeometry: "false", f: "json" });
  return (await getJSON(`${MOA}/${layer}/FeatureServer/0/query?${p}`)).features || [];
}
async function lookup(street, lat, lng) {
  const [area, days] = await Promise.all([pointQuery("SWS_Service_Areas_Hosted", lng, lat), pointQuery("SWS_Residential_Curbside_Trash_Days_Hosted", lng, lat)]);
  if (area.length && days.length) {
    const a = days[0].attributes;
    return { prov: "SWS", name: "Solid Waste Services (Municipality)", day: DOW[a.DAY.toUpperCase()], rday: DOW[(a.RecycleDay || a.DAY).toUpperCase()], rweek: (a.RecycleWeek || "").toLowerCase(),
      services: ["trash", "recycling", "pink"], phone: "907-343-6250" };
  }
  const s = await getJSON(`${RC}/areas/${RC_AREA}/services/${RC_SVC}/address-suggest?q=${encodeURIComponent(street)}&locale=en-US`);
  const hit = (s || []).find(x => x.type === "parcel") || (s || [])[0];
  if (hit) {
    const ev = await akwEvents(hit.place_id, todayAK() - 7 * DAY, todayAK() + 120 * DAY);
    const types = new Set(ev.flatMap(e => e.types));
    const services = ["trash", "recycling", "pink"].filter(t => t === "pink" ? true : types.has(t) || t === "trash");
    const first = ev.find(e => e.types.includes("trash"));
    return { prov: "AKW", name: "Alaska Waste", place: hit.place_id, day: first ? new Date(first.date + "T00:00:00Z").getUTCDay() : null,
      services, pinkKnown: types.has("pink"), phone: "907-563-3717" };
  }
  if (area.length) return { prov: "SWS", name: "Solid Waste Services (Municipality)", day: null, services: ["trash", "recycling", "pink"], phone: "907-343-6250", note: "Inside the SWS area but no route found. Call SWS to confirm your day." };
  return { prov: "NONE" };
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
async function akwEvents(place, from, to) {
  const d = await getJSON(`${RC}/places/${place}/services/${RC_SVC}/events?after=${iso(from)}&before=${iso(to)}&locale=en-US`);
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
  if (q.prov === "AKW") return (await akwEvents(q.place, from, to)).map(e => ({ ...e, types: e.types.filter(t => svc[t]) })).filter(e => e.types.length);
  return [];
}

// ---------- calendar ----------
const LABEL = { trash: "Trash", recycling: "Recycling", pink: "Pink compost bin" };
const esc = s => String(s).replace(/[\;,]/g, m => "\\" + m).replace(/\n/g, "\\n");
function ics(ev, q) {
  const now = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z", prov = q.prov === "SWS" ? "Solid Waste Services" : "Alaska Waste";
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
      if (path === "/trash/api/suggest") return json(await suggest(q.q || ""), 200, { "cache-control": "public, max-age=3600" });
      if (path === "/trash/api/lookup") return json(await lookup(q.street || "", +q.lat, +q.lng));
      const valid = (q.prov === "SWS" && /^[0-6]$/.test(q.day || "") && /^(odd|even)$/.test(q.rweek || "")) || (q.prov === "AKW" && /^[0-9A-F-]{36}$/i.test(q.place || ""));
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
