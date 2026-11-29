// Run after npm run build. Starts a production Next server with disposable SQLite/uploads.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';

const workspace = await mkdtemp(join(tmpdir(), 'with-soo-smoke-'));
const reservation = createServer();
await new Promise((resolve) => reservation.listen(0, '127.0.0.1', resolve));
const port = reservation.address().port;
await new Promise((resolve) => reservation.close(resolve));
const origin = `http://127.0.0.1:${port}`;
const manifest = JSON.parse(await readFile('.next/server/server-reference-manifest.json', 'utf8')).node;
const actionIds = new Map(Object.entries(manifest).map(([id, value]) => [value.exportedName, id]));
let server;
let logs = '';
let fan = 'smoke-alice';
const checks = [];
const cookie = () => `withsoo_demo_user=${fan}`;

async function start() {
  logs = '';
  server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', String(port)], {
    env: { ...process.env, DEMO_MODE: 'true', SQLITE_PATH: join(workspace, 'app.sqlite'), UPLOAD_DIR: join(workspace, 'uploads'), NEXT_TELEMETRY_DISABLED: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Server did not start: ${logs}`)), 30_000);
    const read = (data) => {
      logs += data.toString();
      if (logs.includes('Ready in')) { clearTimeout(timer); resolve(); }
    };
    server.stdout.on('data', read);
    server.stderr.on('data', read);
    server.once('error', (error) => { clearTimeout(timer); reject(error); });
    server.once('exit', (code) => { clearTimeout(timer); reject(new Error(`Server exited ${code}: ${logs}`)); });
  });
}
async function stop() {
  if (!server || server.exitCode !== null) return;
  const exited = once(server, 'exit');
  server.kill('SIGTERM');
  const timer = setTimeout(() => server.kill('SIGKILL'), 5_000);
  await exited;
  clearTimeout(timer);
}

// The pinned Next release uses React Flight records for action responses.
// These app actions return JSON-compatible values; decode their referenced result record.
function actionResult(body) {
  const records = new Map();
  for (const line of body.split('\n')) {
    const match = /^([0-9a-f]+):(.*)$/.exec(line);
    if (match) records.set(match[1], match[2]);
  }
  function record(id) {
    const raw = records.get(id);
    if (!raw) throw new Error(`Missing action response record ${id}`);
    if (raw.startsWith('E')) throw new Error(`Server action rejected: ${raw.slice(1)}`);
    return value(JSON.parse(raw));
  }
  function value(input) {
    if (Array.isArray(input)) return input.map(value);
    if (input && typeof input === 'object') return Object.fromEntries(Object.entries(input).map(([key, item]) => [key, value(item)]));
    if (typeof input !== 'string') return input;
    if (input === '$undefined') return undefined;
    if (input.startsWith('$$')) return input.slice(1);
    if (/^\$@?[0-9a-f]+$/.test(input)) return record(input.replace(/^\$@?/, ''));
    return input;
  }
  const root = JSON.parse(records.get('0') ?? '{}');
  return value(root.a);
}

async function action(name, ...args) {
  const id = actionIds.get(name);
  assert(id, `Built action ${name} is missing`);
  const path = /StudioChallenge/.test(name) ? '/studio/challenges'
    : /CreatorQueue|sendReply/.test(name) ? '/studio/inbox'
    : /Channel|Message/.test(name) ? '/lounge' : '/';
  const response = await fetch(origin + path, {
    method: 'POST', headers: { 'Next-Action': id, 'Content-Type': 'text/plain;charset=UTF-8', Accept: 'text/x-component', Origin: origin, Cookie: cookie() },
    body: JSON.stringify(args),
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}: ${body.slice(0, 250)}`);
  return actionResult(body);
}

try {
  await start();
  for (const path of ['/', '/together', '/me', '/me/map', '/circle', '/lounge', '/studio', '/studio/inbox', '/studio/challenges']) {
    const response = await fetch(origin + path, { headers: { Cookie: cookie() } });
    assert.equal(response.status, 200, path);
    assert.match(await response.text(), /with soo/i);
  }
  checks.push('Nine production routes return 200');

  const photo = await readFile('public/assets/rice-1.jpg');
  const form = new FormData();
  form.append('file', new File([photo], 'smoke.jpg', { type: 'image/jpeg' }));
  const upload = await fetch(origin + '/api/uploads', { method: 'POST', headers: { Cookie: cookie() }, body: form });
  assert.equal(upload.status, 200);
  const { url: image } = await upload.json();
  assert.match(image, /^\/api\/uploads\/[0-9a-f-]+\.jpg$/);
  assert.deepEqual(Buffer.from(await (await fetch(origin + image)).arrayBuffer()), photo);
  const badForm = new FormData();
  badForm.append('file', new File(['not a photo'], 'text.txt', { type: 'text/plain' }));
  assert.equal((await fetch(origin + '/api/uploads', { method: 'POST', headers: { Cookie: cookie() }, body: badForm })).status, 415);
  checks.push('Local upload, file retrieval and unsupported-type rejection');

  await action('joinCircle');
  const creatorDraft = {
    requestId: randomUUID(), title: 'A quiet test cup', short: 'Smoke tea', category: 'constructor', cover: image, time: '',
    description: 'Runtime verification', tiny: '', full: '', ingredients: [{ name: 'Tea' }], steps: ['Steep'], status: 'live', startsOn: '',
  };
  const challenge = await action('saveStudioChallenge', creatorDraft);
  assert.equal(challenge.category, 'constructor');
  assert.equal((await action('saveStudioChallenge', creatorDraft)).id, challenge.id);
  assert.equal((await action('loadStudioChallenges')).filter((item) => item.id === challenge.id).length, 1);
  assert.equal((await action('loadState')).challenges[0].id, challenge.id);
  const input = { challenge: challenge.id, note: 'A local moment', privacy: 'community', youtube: false, request: true, image, filename: 'smoke.jpg' };
  const onlyMe = await action('addAttempt', { ...input, privacy: 'private', request: false, note: 'Never sent to Soo' });
  const photoDraft = { ...input, requestId: randomUUID() };
  const shared = await action('addAttempt', photoDraft);
  assert.equal((await action('addAttempt', photoDraft)).id, shared.id);
  const hidden = await action('addAttempt', { ...input, privacy: 'private', note: 'A private local moment' });
  assert.equal(hidden.parentId, shared.id);
  const queue = await action('loadCreatorQueue');
  assert(queue.records.some((record) => record.id === `local:${hidden.id}`));
  const retryCard = queue.records.find((record) => record.id === `local:${shared.id}`);
  assert.equal(retryCard.firstNote, '');
  assert.equal(retryCard.firstImage, '');
  assert(!queue.records.some((record) => record.id === `local:${onlyMe.id}`));
  await action('sendReply', `local:${hidden.id}`, 'Your cup, your moment.');
  assert.equal((await action('loadState')).creatorReplies[`local:${hidden.id}`], 'Your cup, your moment.');
  const messageDraft = { channel: 'lounge', text: 'A cup together', image, requestId: randomUUID() };
  const message = await action('sendMessage', messageDraft);
  assert.equal((await action('sendMessage', messageDraft)).id, message.id);
  checks.push('Published challenge → fan participation → Inbox → saved reply');

  fan = 'smoke-bob';
  const bob = await action('loadState');
  assert(bob.community.some((post) => post.id === shared.id));
  assert(!bob.community.some((post) => post.id === hidden.id));
  assert(!bob.community.some((post) => post.id === onlyMe.id));
  assert(!bob.creatorReplies[`local:${hidden.id}`]);
  await assert.rejects(action('loadChannel', 'lounge'));
  await assert.rejects(action('castVote', 'walk'));
  await assert.rejects(action('toggleLike', hidden.id));
  assert.equal(await action('toggleLike', shared.id), true);
  await action('joinCircle');
  assert.equal(await action('toggleMessageHeart', message.id), true);
  await action('castVote', 'walk');
  checks.push('Second fan public/private boundaries, member gates, likes, hearts and voting');

  await stop();
  await start();
  const persisted = await action('loadState');
  assert.equal(persisted.vote, 'walk');
  assert(persisted.likes.includes(shared.id));
  assert.equal(persisted.community.find((post) => post.id === shared.id).likes, 1);
  assert.equal((await action('loadChannel', 'lounge')).find((m) => m.id === message.id).hearted, true);
  assert.deepEqual(Buffer.from(await (await fetch(origin + image)).arrayBuffer()), photo);
  fan = 'smoke-alice';
  const alice = await action('loadState');
  assert.equal(alice.submissions.length, 3);
  assert.equal(alice.creatorReplies[`local:${hidden.id}`], 'Your cup, your moment.');
  assert.equal((await action('addAttempt', photoDraft)).id, shared.id);
  assert.equal((await action('sendMessage', messageDraft)).id, message.id);
  assert.equal((await action('loadChannel', 'lounge')).filter((item) => item.id === message.id).length, 1);
  checks.push('Unshared previous photos stay private; replayed drafts do not duplicate photos or messages');
  await action('saveStudioChallenge', { ...creatorDraft, id: challenge.id, title: 'An updated quiet cup' });
  const creatorReplay = await action('saveStudioChallenge', creatorDraft);
  assert.equal(creatorReplay.id, challenge.id);
  assert.equal(creatorReplay.title, 'An updated quiet cup');
  checks.push('Creator draft replay preserves one challenge and later edits; arbitrary category text serializes');
  await action('deleteStudioChallenge', challenge.id);
  await assert.rejects(action('addAttempt', input));
  assert.equal((await action('loadState')).submissions.find((moment) => moment.id === hidden.id).title, 'Smoke tea');
  checks.push('Process restart preserves SQLite data, uploaded bytes and archived history');
  console.log(JSON.stringify({ result: 'passed', checks }, null, 2));
} catch (error) {
  console.error(error);
  console.error(logs.slice(-4000));
  process.exitCode = 1;
} finally {
  await stop();
  await rm(workspace, { recursive: true, force: true });
}
