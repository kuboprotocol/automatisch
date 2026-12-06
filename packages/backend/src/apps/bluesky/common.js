// Bluesky: sessão por senha de app e criação de post (com facets de link e hashtag).
export const DEFAULT_SERVICE = 'https://bsky.social';
export const MAX_GRAPHEMES = 300;

export function serviceUrl($) {
  const raw = String($.auth.data.service || DEFAULT_SERVICE).trim().replace(/\/+$/, '');
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(raw)) throw new Error('Bluesky: the server must be an https:// address.');
  return raw;
}

export function cleanIdentifier(v) {
  return String(v || '').trim().replace(/^@+/, '');
}

export async function createSession($) {
  const identifier = cleanIdentifier($.auth.data.identifier);
  const password = String($.auth.data.appPassword || '').trim();
  if (!identifier || !password) throw new Error('Bluesky: fill in your handle and an App Password.');
  try {
    const { data } = await $.http.post(
      `${serviceUrl($)}/xrpc/com.atproto.server.createSession`,
      { identifier, password },
      { additionalProperties: { skipAddingAuthHeader: true } }
    );
    if (!data?.accessJwt || !data?.did) throw new Error('Bluesky did not return a session.');
    return data;
  } catch (error) {
    const msg = error?.response?.data?.message || error?.message || 'login failed';
    throw new Error(`Bluesky: ${msg}`);
  }
}

export function graphemeCount(text) {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].length;
  return [...text].length;
}

function byteIndex(text, charIndex) {
  return Buffer.byteLength(text.slice(0, charIndex), 'utf8');
}

/** Facets do AT Protocol: links e hashtags clicáveis (índices em bytes UTF-8). */
export function buildFacets(text) {
  const facets = [];
  const urlRe = /https?:\/\/[^\s<>"]+/g;
  let m;
  while ((m = urlRe.exec(text))) {
    const uri = m[0].replace(/[.,;:!?)\]]+$/, '');
    facets.push({
      index: { byteStart: byteIndex(text, m.index), byteEnd: byteIndex(text, m.index + uri.length) },
      features: [{ $type: 'app.bsky.richtext.facet#link', uri }],
    });
  }
  const tagRe = /(^|\s)#([\p{L}\p{N}_]{1,64})/gu;
  while ((m = tagRe.exec(text))) {
    const start = m.index + m[1].length;
    const end = start + 1 + m[2].length;
    facets.push({
      index: { byteStart: byteIndex(text, start), byteEnd: byteIndex(text, end) },
      features: [{ $type: 'app.bsky.richtext.facet#tag', tag: m[2] }],
    });
  }
  return facets;
}

export async function createPost($, { text, langs }) {
  const body = String(text || '').trim();
  if (!body) throw new Error('Bluesky: the post is empty.');
  if (graphemeCount(body) > MAX_GRAPHEMES) throw new Error(`Bluesky: the post has more than ${MAX_GRAPHEMES} characters.`);
  const session = await createSession($);
  const record = {
    $type: 'app.bsky.feed.post',
    text: body,
    createdAt: new Date().toISOString(),
    ...(langs ? { langs: String(langs).split(',').map((l) => l.trim()).filter(Boolean).slice(0, 3) } : {}),
  };
  const facets = buildFacets(body);
  if (facets.length) record.facets = facets;
  try {
    const { data } = await $.http.post(
      `${serviceUrl($)}/xrpc/com.atproto.repo.createRecord`,
      { repo: session.did, collection: 'app.bsky.feed.post', record },
      { headers: { Authorization: `Bearer ${session.accessJwt}` }, additionalProperties: { skipAddingAuthHeader: true } }
    );
    return { uri: data?.uri, cid: data?.cid, handle: session.handle };
  } catch (error) {
    const msg = error?.response?.data?.message || error?.message || 'post failed';
    throw new Error(`Bluesky: ${msg}`);
  }
}
