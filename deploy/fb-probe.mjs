// Run on the server:  node --env-file=C:\goodoo\goodoo.env C:\goodoo\fb-probe.mjs
// Checks the Facebook Page settings. Prints verdicts and the Page name only, never the token.
const { FB_PAGE_ID = "", FB_PAGE_TOKEN = "", GOODOO_AUTOMATION_TOKEN = "" } = process.env;
if (!FB_PAGE_ID || !FB_PAGE_TOKEN) {
  console.log("Facebook: not configured (FB_PAGE_ID / FB_PAGE_TOKEN missing)");
} else {
  const qs = new URLSearchParams({ fields: "name,link", access_token: FB_PAGE_TOKEN });
  const r = await fetch(`https://graph.facebook.com/v23.0/${encodeURIComponent(FB_PAGE_ID)}?${qs}`);
  const j = await r.json().catch(() => ({}));
  if (j.error) console.log("Facebook: token NOT working -", j.error.message);
  else console.log(`Facebook: OK - connected to Page "${j.name}"`);
  // Posting needs the Page's own token; with a User token the server fetches it (never printed).
  const pt = await (await fetch(`https://graph.facebook.com/v23.0/${encodeURIComponent(FB_PAGE_ID)}?fields=access_token&access_token=${encodeURIComponent(FB_PAGE_TOKEN)}`)).json().catch(() => ({}));
  console.log("  Page token for posting:", pt.access_token ? "available (User token given; server uses the Page token)" : (pt.error ? "NOT available - " + pt.error.message : "token given is already a Page token"));
  // Does the token allow posting? (debug_token needs an app token, so check permissions on /me)
  const p = await (await fetch(`https://graph.facebook.com/v23.0/me/permissions?access_token=${encodeURIComponent(FB_PAGE_TOKEN)}`)).json().catch(() => ({}));
  if (Array.isArray(p.data)) {
    const granted = p.data.filter((x) => x.status === "granted").map((x) => x.permission);
    console.log("  pages_manage_posts:", granted.includes("pages_manage_posts") ? "yes" : "NO (posting will fail)");
  }
}
console.log("Automation key for Kitti:", GOODOO_AUTOMATION_TOKEN.length >= 32 ? "set" : "not set");
