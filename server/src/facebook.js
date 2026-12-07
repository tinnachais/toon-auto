// Facebook Page publishing via the Graph API (auto-posts from the admin).
// Needs FB_PAGE_ID and FB_PAGE_TOKEN (a Page access token with pages_manage_posts) in the
// environment; set them with deploy\set-facebook.ps1. The token is never logged or returned.
const GRAPH = "https://graph.facebook.com/v23.0";

const cfg = () => ({ id: process.env.FB_PAGE_ID || "", token: process.env.FB_PAGE_TOKEN || "" });
export const fbConfigured = () => { const c = cfg(); return !!(c.id && c.token); };

// FB_PAGE_TOKEN may be a User token (with pages_* permissions) instead of the Page token. Posting
// with a User token fails ("publish_actions ... deprecated"), so ask Graph for the Page's own token
// once and use that; a Page token simply gets no access_token field back and is used as is.
let pageToken = null, pageTokenFor = "";
async function publishToken() {
  const { id, token } = cfg();
  if (pageToken && pageTokenFor === token) return pageToken;
  try {
    const qs = new URLSearchParams({ fields: "access_token", access_token: token });
    const j = await (await fetch(`${GRAPH}/${encodeURIComponent(id)}?${qs}`)).json();
    pageToken = j.access_token || token;
  } catch (_) { pageToken = token; }
  pageTokenFor = token;
  return pageToken;
}

async function graph(path, params = {}, method = "GET") {
  const token = method === "GET" ? cfg().token : await publishToken();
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
  if (imageUrl && mediaType === "reel") return publishReel({ message, videoUrl: imageUrl });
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

/**
 * Facebook Reel (9:16, 3-90 s): start an upload session, let Facebook fetch the hosted file,
 * then finish with video_state PUBLISHED. Returns "reel:<video_id>".
 */
async function publishReel({ message, videoUrl }) {
  const { id } = cfg();
  const start = await graph(`/${encodeURIComponent(id)}/video_reels`, { upload_phase: "start" }, "POST");
  const videoId = start.video_id;
  if (!videoId) throw new Error("Reel upload did not start");
  const token = await publishToken();
  const up = await fetch(`https://rupload.facebook.com/video-upload/v23.0/${videoId}`, {
    method: "POST", headers: { Authorization: `OAuth ${token}`, file_url: videoUrl },
  });
  const uj = await up.json().catch(() => ({}));
  if (!up.ok || uj.error || uj.success === false) throw new Error(uj.error?.message || uj.debug_info?.message || `Reel upload failed (HTTP ${up.status})`);
  await graph(`/${encodeURIComponent(id)}/video_reels`, {
    upload_phase: "finish", video_id: videoId, video_state: "PUBLISHED", description: message || "",
  }, "POST");
  return `reel:${videoId}`;
}

/** Public URL of a post id like "<pageId>_<postId>", or a Reel ("reel:<video_id>"). */
export const postUrl = (fbPostId) => !fbPostId ? null
  : fbPostId.startsWith("reel:") ? `https://www.facebook.com/reel/${fbPostId.slice(5)}`
  : `https://www.facebook.com/${fbPostId}`;
