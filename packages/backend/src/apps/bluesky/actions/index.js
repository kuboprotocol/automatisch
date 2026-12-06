import defineAction from '../../../helpers/define-action.js';
import { stringArg } from '../../../helpers/vertal-app-kit.js';
import { createPost } from '../common.js';

const createPostAction = defineAction({
  name: 'Create post',
  key: 'createPost',
  description: 'Publishes a post (up to 300 characters). Links and #hashtags become clickable.',
  arguments: [
    stringArg('text', 'Text', { required: true }),
    stringArg('langs', 'Languages (e.g. pt,en)', { description: 'Optional, comma separated.' }),
  ],
  async run($) {
    const { text, langs } = $.step.parameters;
    $.setActionItem({ raw: await createPost($, { text, langs }) });
  },
});

export default [createPostAction];
