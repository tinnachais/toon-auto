// Facebook Page publishing via the Graph API (auto-posts from the admin).
// Needs FB_PAGE_ID and FB_PAGE_TOKEN (a Page access token with pages_manage_posts) in the
// environment; set them with deploy\set-facebook.ps1. The token is never logged or returned.
const GRAPH = "https://graph.facebook.com/v23.0";

const cfg = () => ({ id: process.env.FB_PAGE_ID || "", token: process.env.FB_PAGE_TOKEN || "" });
export const fbConfigured = () => { const c = cfg(); return !!(c.id && c.token); };

async function graph(path, params = {}, method = "GET") {
  const { token } = cfg();
  const qs = new URLSearchParams({ ...params, access_token: token });
  const url = method === "GET" ? `${GRAPH}${path}?${qs}` : `${GRAPH}${path}`;
  const r = await fetch(url, method === "GET" ? {} : {
    method, headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: qs,
  });
  let j = {}; try { j = await r.json(); } catch (_) {}
  if (!r.ok || j.error) {
    const e = new Error(j.error?.message || `Graph API HTTP ${r.status}`);
    e.code = j.error?.code; throw e;
  }
  return j;
}

/** { name, link } of the configured Page, or throws. */
export async function pageInfo() {
  const { id } = cfg();
  return graph(`/${encodeURIComponent(id)}`, { fields: "name,link" });
}

/**
 * Publish now. With imageUrl → a photo post (caption = message); otherwise a feed post
 * (optionally with a link preview). Returns the Facebook post id.
 */
export async function publish({ message, link, imageUrl, mediaType }) {
  const { id } = cfg();
  if (imageUrl && mediaType === "video") {
    // Facebook downloads the video from our public URL and processes it (can take a few minutes).
    const j = await graph(`/${encodeURIComponent(id)}/videos`, { file_url: imageUrl, description: message || "" }, "POST");
    return j.post_id || (j.id ? `${id}_${j.id}` : null);
  }
  if (imageUrl) {
    const j = await graph(`/${encodeURIComponent(id)}/photos`, { url: imageUrl, caption: message || "" }, "POST");
    return j.post_id || j.id;
  }
  const params = { message: message || "" };
  if (link) params.link = link;
  const j = await graph(`/${encodeURIComponent(id)}/feed`, params, "POST");
  return j.id;
}

/** Public URL of a post id like "<pageId>_<postId>". */
export const postUrl = (fbPostId) => fbPostId ? `https://www.facebook.com/${fbPostId}` : null;
