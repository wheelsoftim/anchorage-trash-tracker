# Anchorage Trash Tracker

Live at **https://wheelsoftim.com/trash** and **https://49thstateproperties.com/trash**. Covers Anchorage, Eagle River/Chugiak, Girdwood and the Mat-Su. Type an address to get trash, recycling and pink-bin pickup days, holiday changes included, and subscribe in Apple, Google or Outlook calendars.

## How it works
- **Address search**: Municipality of Anchorage official address points (`Addresses_Hosted`).
- **SWS customers**: point-in-polygon against `SWS_Service_Areas_Hosted` and `SWS_Residential_Curbside_Trash_Days_Hosted` (trash day, recycle day, odd/even week). Odd/even is anchored on the 2026 SWS calendar (week of 03/09/2026 = EVEN). SWS skips Christmas and New Year's Day and notifies a make-up day.
- **Alaska Waste customers**: their public ReCollect calendar (area `WC-2411`, service `772`), which already includes holiday delays.
- **Mat-Su**: Borough address points (`PublicSafety_Addresses`) and Alaska Waste's Mat-Su ReCollect calendar (area `WC-2420`, service `1158`). No account found → links to haulers and the Borough.
- **Drop-off sites**: the two closest transfer stations/landfills in the same region (MOA `SWS_Facilities_Hosted`, MSB Public Facilities), with directions links.
- **Pink bin**: SWS runs it weekly May through September on the trash day (sign-up required).
- **Calendar**: `/trash/cal.ics?...` is a live feed that recalculates each time a calendar app refreshes it.

## Files
- `src/worker.js`: Cloudflare Worker (API, calendar feed, Street View proxy)
- `src/page.js`: the web page (installable to the home screen)
- `src/config.js`: one config file — app name, base path, brand, and the apps list for the shared header bar. `brand.hideOnHosts` hides the bar on 49thstateproperties.com, where its links would break.
- `src/shared/bar.js`: shared `<wot-bar>` header (copy of wheelsoftim-site's `assets/wot-bar.js`; plain ES module, Shadow DOM, no framework)
- `test/bar.test.mjs`: header bar tests (`node test/bar.test.mjs`)
- `wrangler.toml`: routes `wheelsoftim.com/trash*` to this Worker. The rest of wheelsoftim.com is unaffected.

## Deploy
`npx wrangler deploy`. Optional Street View: `npx wrangler secret put GMAPS_KEY` (Google Maps Platform key with the Street View Static API enabled).

## Use it for your rentals
Link tenants to https://wheelsoftim.com/trash, or fork this repo and deploy your own copy. MIT licensed.

## Disclaimer
For informational purposes only. Data comes from public sources that can be wrong or out of date; always confirm with your hauler. Provided "as is" under the MIT License, with no warranty.
