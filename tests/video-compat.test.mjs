import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import vm from 'node:vm';
import worker from '../cloudflare-worker.mjs';

const bytes = Uint8Array.from({ length: 100 }, (_, i) => i);
const videoUrl = 'https://example.com/assets/video-hero-h264.mp4';
function assets() {
  const requests = [];
  return {
    requests,
    async fetch(request) {
      requests.push(request);
      return new Response(request.method === 'HEAD' ? null : bytes, {
        headers: {
          'Content-Length': '100', 'Content-Type': 'application/octet-stream',
          ETag: '"video-v1"', 'Last-Modified': 'Tue, 01 Dec 2026 00:00:00 GMT',
        },
      });
    },
  };
}
async function rangeResponse(range, extra = {}) {
  return worker.fetch(new Request(videoUrl, { headers: { Range: range, ...extra } }), { ASSETS: assets() });
}

test('Safari byte probes, open ranges, suffixes and clamping return exact bytes', async () => {
  for (const [range, start, end] of [
    ['bytes=0-1', 0, 1], ['bytes=90-', 90, 99], ['bytes=-5', 95, 99],
    ['bytes=95-200', 95, 99], ['bytes=-200', 0, 99],
  ]) {
    const response = await rangeResponse(range);
    assert.equal(response.status, 206);
    assert.equal(response.headers.get('Content-Range'), `bytes ${start}-${end}/100`);
    assert.equal(response.headers.get('Content-Length'), String(end - start + 1));
    assert.equal(response.headers.get('Accept-Ranges'), 'bytes');
    assert.equal(response.headers.get('Content-Type'), 'video/mp4');
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), bytes.slice(start, end + 1));
  }
});

test('unsatisfiable ranges return 416 and the actual resource size', async () => {
  for (const range of ['bytes=100-', 'bytes=10-9', 'bytes=-0']) {
    const response = await rangeResponse(range);
    assert.equal(response.status, 416);
    assert.equal(response.headers.get('Content-Range'), 'bytes */100');
    assert.equal((await response.arrayBuffer()).byteLength, 0);
  }
});

test('unknown/multipart ranges and mismatched If-Range return full responses', async () => {
  for (const range of ['items=0-1', 'bytes=0-1,5-6', 'bytes=-']) {
    assert.equal((await rangeResponse(range)).status, 200);
  }
  for (const value of ['"different"', 'W/"video-v1"', 'Mon, 30 Nov 2026 00:00:00 GMT']) {
    assert.equal((await rangeResponse('bytes=0-1', { 'If-Range': value })).status, 200);
  }
  for (const value of ['"video-v1"', 'Tue, 01 Dec 2026 00:00:00 GMT']) {
    assert.equal((await rangeResponse('bytes=0-1', { 'If-Range': value })).status, 206);
  }
});

test('HEAD advertises ranges, and ASSETS receives no range headers', async () => {
  const binding = assets();
  const response = await worker.fetch(new Request(videoUrl, {
    method: 'HEAD', headers: { Range: 'bytes=0-1', 'If-Range': '"video-v1"' },
  }), { ASSETS: binding });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Accept-Ranges'), 'bytes');
  assert.equal(response.headers.get('Content-Length'), '100');
  assert.equal((await response.arrayBuffer()).byteLength, 0);
  assert.equal(binding.requests[0].headers.has('Range'), false);
  assert.equal(binding.requests[0].headers.has('If-Range'), false);
});

test('ordinary static requests and asset errors pass through', async () => {
  const request = new Request('https://example.com/styles.css');
  let received;
  const response = await worker.fetch(request, { ASSETS: { fetch(r) {
    received = r;
    return new Response('styles');
  } } });
  assert.equal(received, request);
  assert.equal(await response.text(), 'styles');
  const missing = new Response('Missing', { status: 404 });
  assert.equal(await worker.fetch(new Request(videoUrl), { ASSETS: { fetch: () => missing } }), missing);
});

const playerCode = await readFile(new URL('../dist/hero-video.js', import.meta.url), 'utf8');
function player(play, hidden = false) {
  const events = {};
  const video = {
    play,
    getBoundingClientRect: () => ({ top: 0, bottom: 600 }),
    addEventListener: (name, handler) => { events[name] = handler; },
  };
  const button = { hidden: true, addEventListener: (_, handler) => { events.click = handler; } };
  vm.runInNewContext(playerCode, {
    document: { hidden, querySelector: selector => selector === '.hero-video' ? video : button, addEventListener() {} },
    window: { innerHeight: 700, addEventListener() {} },
  });
  return { video, button, events };
}

test('blocked autoplay offers a tap button; playback hides it and stays muted/inline', async () => {
  let allowed = false;
  const { video, button, events } = player(() => allowed ? Promise.resolve() : Promise.reject(new Error('NotAllowedError')));
  await Promise.resolve();
  assert.equal(button.hidden, false);
  assert.equal(video.muted, true);
  assert.equal(video.defaultMuted, true);
  assert.equal(video.playsInline, true);
  allowed = true;
  events.click();
  await Promise.resolve();
  assert.equal(button.hidden, true);
  events.pause();
  assert.equal(button.hidden, false);
  events.playing();
  assert.equal(button.hidden, true);
});

test('synchronous errors are handled and hidden documents do not autoplay', () => {
  assert.equal(player(() => { throw new Error('Blocked'); }).button.hidden, false);
  let attempts = 0;
  player(() => { attempts += 1; }, true);
  assert.equal(attempts, 0);
});
