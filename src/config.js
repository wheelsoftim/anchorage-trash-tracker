// Shared config for the Anchorage Trash Tracker — the shape
// knowledge/web-app-standard.md describes. The <wot-bar> component
// (src/shared/bar.js) reads brand and apps from here. Keep it simple:
// one config file holds everything that differs between sites.
// Forks: edit this one file to rebrand; set brand.show to false to hide
// the bar. Gemini's copyable-template work builds on this file next.
export const config = {
  app: {
    name: "Anchorage Trash Tracker",
    basePath: "/trash",
  },
  brand: {
    name: "Wheels of Tim",
    link: "/",
    show: true,
    // This app is also served at 49thstateproperties.com/trash, where the
    // bar must not show: its links to /vote would break on that domain.
    hideOnHosts: ["49thstateproperties.com", "www.49thstateproperties.com"],
  },
  // App switcher, in the order the bar shows them. Paths are wheelsoftim.com
  // routes; Vote and Trash live in their own repos under /vote and /trash.
  apps: [
    { name: "Vote", href: "/vote" },
    { name: "Trash", href: "/trash" },
    { name: "Apps", href: "/apps/" },
    { name: "Home", href: "/" },
  ],
};
