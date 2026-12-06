import { describe, it, expect } from 'vitest';
import app from './index.js';
import auth from './auth.js';
import actions from './actions/index.js';
import { buildFacets, createPost, graphemeCount } from './common.js';

function ctx(data = {}, post) {
  const authData = { identifier: '@loja.bsky.social', appPassword: 'abcd-efgh-ijkl-mnop', ...data };
  const calls = [];
  return {
    calls,
    $: {
      auth: { data: authData, set: async (v) => Object.assign(authData, v) },
      http: {
        post: async (url, body, opts) => {
          calls.push({ url, body, opts });
          return post(url, body, opts);
        },
      },
      step: { parameters: {} },
      setActionItem(item) { this.item = item; },
    },
  };
}

const session = { data: { accessJwt: 'jwt', did: 'did:plc:abc', handle: 'loja.bsky.social' } };

describe('bluesky app', () => {
  it('is registered with app-password fields and one action', () => {
    expect(app.key).toBe('bluesky');
    expect(app.auth.fields.map((f) => f.key)).toEqual(['identifier', 'appPassword', 'service']);
    expect(actions.map((a) => a.key)).toEqual(['createPost']);
  });

  it('verifies with createSession and names the connection', async () => {
    const c = ctx({}, async () => session);
    await auth.verifyCredentials(c.$);
    expect(c.calls[0].url).toBe('https://bsky.social/xrpc/com.atproto.server.createSession');
    expect(c.calls[0].body).toEqual({ identifier: 'loja.bsky.social', password: 'abcd-efgh-ijkl-mnop' });
    expect(c.$.auth.data.screenName).toBe('Bluesky · @loja.bsky.social');
  });

  it('builds link and hashtag facets with UTF-8 byte offsets', () => {
    const text = 'Pão de queijo 🧀 https://loja.com/pao #lanche';
    const f = buildFacets(text);
    const enc = Buffer.from(text, 'utf8');
    expect(enc.subarray(f[0].index.byteStart, f[0].index.byteEnd).toString()).toBe('https://loja.com/pao');
    expect(enc.subarray(f[1].index.byteStart, f[1].index.byteEnd).toString()).toBe('#lanche');
    expect(f[1].features[0].tag).toBe('lanche');
  });

  it('creates the post record with the session DID', async () => {
    const c = ctx({}, async (url) => (url.endsWith('createSession') ? session : { data: { uri: 'at://did:plc:abc/app.bsky.feed.post/1', cid: 'c1' } }));
    const r = await createPost(c.$, { text: 'Oi https://a.com #tag', langs: 'pt' });
    const rec = c.calls[1];
    expect(rec.url).toBe('https://bsky.social/xrpc/com.atproto.repo.createRecord');
    expect(rec.opts.headers.Authorization).toBe('Bearer jwt');
    expect(rec.body.repo).toBe('did:plc:abc');
    expect(rec.body.record.langs).toEqual(['pt']);
    expect(rec.body.record.facets).toHaveLength(2);
    expect(r.uri).toMatch(/^at:/);
  });

  it('refuses posts over 300 graphemes and bad servers', async () => {
    const c = ctx({}, async () => session);
    await expect(createPost(c.$, { text: 'a'.repeat(301) })).rejects.toThrow(/300/);
    const d = ctx({ service: 'http://evil' }, async () => session);
    await expect(createPost(d.$, { text: 'oi' })).rejects.toThrow(/https/);
    expect(graphemeCount('🧀🧀')).toBe(2);
  });
});
