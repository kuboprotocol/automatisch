import { textField } from '../../helpers/vertal-app-kit.js';
import { createSession, DEFAULT_SERVICE } from './common.js';

export default {
  fields: [
    textField('identifier', 'Handle or e-mail', { description: 'Your Bluesky handle (e.g. loja.bsky.social) or e-mail.' }),
    textField('appPassword', 'App Password', {
      description: 'Create one at bsky.app → Settings → Privacy and security → App passwords. Never use your main password.',
    }),
    textField('service', 'Server', { required: false, value: DEFAULT_SERVICE, description: 'Leave as is unless you host your own PDS.' }),
  ],

  async verifyCredentials($) {
    const s = await createSession($);
    await $.auth.set({ screenName: `Bluesky · @${s.handle}`, did: s.did });
  },

  async isStillVerified($) {
    const s = await createSession($);
    return !!s?.did;
  },
};
