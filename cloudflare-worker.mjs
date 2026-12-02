const videoPaths = new Set([
  '/assets/video-hero-h264.mp4',
  '/assets/video-hero-v2.webm',
]);

function rangeAllowed(value, headers) {
  if (!value) return true;
  if (value.startsWith('"') || value.startsWith('W/')) {
    return !value.startsWith('W/') && value === headers.get('ETag');
  }
  const modified = Date.parse(headers.get('Last-Modified') || '');
  const requested = Date.parse(value);
  return Number.isFinite(modified) && Number.isFinite(requested) && modified <= requested;
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (!videoPaths.has(path) || !['GET', 'HEAD'].includes(request.method)) {
      return env.ASSETS.fetch(request);
    }

    // Workers Assets entrega o arquivo completo; o Worker recorta os bytes pedidos pelo Safari.
    const assetHeaders = new Headers(request.headers);
    assetHeaders.delete('Range');
    assetHeaders.delete('If-Range');
    assetHeaders.set('Accept-Encoding', 'identity');
    const asset = await env.ASSETS.fetch(new Request(request, { headers: assetHeaders }));
    if (asset.status !== 200) return asset;

    const headers = new Headers(asset.headers);
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Content-Type', path.endsWith('.mp4') ? 'video/mp4' : 'video/webm');
    const full = () => new Response(request.method === 'HEAD' ? null : asset.body, { status: 200, headers });
    const range = request.headers.get('Range');
    if (request.method === 'HEAD' || !range || !rangeAllowed(request.headers.get('If-Range'), headers)) return full();

    // Intervalos únicos, abertos e de sufixo. Unidades e pedidos multipart desconhecidos são ignorados.
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!match || (!match[1] && !match[2])) return full();

    const bytes = await asset.arrayBuffer();
    const size = bytes.byteLength;
    let start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
    let end = match[1] && match[2] ? Number(match[2]) : size - 1;
    if (!size || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || (!match[1] && Number(match[2]) <= 0) || start >= size || end < start) {
      headers.set('Content-Range', `bytes */${size}`);
      headers.set('Content-Length', '0');
      return new Response(null, { status: 416, headers });
    }
    end = Math.min(end, size - 1);
    headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
    headers.set('Content-Length', String(end - start + 1));
    headers.delete('Content-Encoding');
    headers.delete('Transfer-Encoding');
    return new Response(bytes.slice(start, end + 1), { status: 206, headers });
  },
};
