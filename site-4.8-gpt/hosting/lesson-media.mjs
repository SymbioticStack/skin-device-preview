export function lessonMedia(bytes, extension, request, baseHeaders = {}) {
  const headers = new Headers(baseHeaders);
  headers.set('Content-Type', extension === 'mp4' ? 'video/mp4' : 'text/vtt; charset=utf-8');
  headers.set('Cache-Control', 'private, no-store');
  if (extension === 'mp4') headers.set('Accept-Ranges', 'bytes');
  const range = extension === 'mp4' ? request.headers.get('range') : null;
  let start = 0, end = bytes.length - 1, status = 200;
  if (range) {
    const parts = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (parts && (parts[1] || parts[2])) {
      start = parts[1] ? Number(parts[1]) : Math.max(0, bytes.length - Number(parts[2]));
      end = parts[1] && parts[2] ? Math.min(Number(parts[2]), end) : end;
    }
    if (!parts || (!parts[1] && !parts[2]) || start > end) {
      headers.set('Content-Range', 'bytes */' + bytes.length);
      return new Response(null, { status: 416, headers });
    }
    headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + bytes.length);
    status = 206;
  }
  headers.set('Content-Length', String(end - start + 1));
  return new Response(request.method === 'HEAD' ? null : bytes.subarray(start, end + 1), { status, headers });
}
