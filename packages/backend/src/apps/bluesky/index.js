import defineApp from '../../helpers/define-app.js';
import auth from './auth.js';
import actions from './actions/index.js';

// Bluesky (AT Protocol) por senha de app: o cliente cria uma "App Password" em
// bsky.app → Configurações → Privacidade e segurança → Senhas de app. Sem OAuth,
// sem análise e sem custo. Usado pelos posts automáticos do Vertal Chat.
export default defineApp({
  name: 'Bluesky',
  key: 'bluesky',
  baseUrl: 'https://bsky.app',
  apiBaseUrl: 'https://bsky.social',
  iconUrl: '{BASE_URL}/apps/bluesky/assets/favicon.svg',
  authDocUrl: 'https://bsky.app/settings/app-passwords',
  primaryColor: '#1185FE',
  supportsConnections: true,
  auth,
  actions,
});
