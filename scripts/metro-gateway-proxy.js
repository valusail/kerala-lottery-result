// 只为本机 Expo Web 开发提供同源转发，目标地址由服务端环境变量指定。
const http = require('node:http');
const https = require('node:https');

const PREFIX = '/_kerala_gateway';
const LOCAL_ADDRESSES = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

function withGatewayProxy(middleware) {
  return (req, res, next) => {
    if (!req.url.startsWith(PREFIX + '/')) return middleware(req, res, next);

    const host = req.headers.host ?? '';
    if (
      !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host) ||
      !LOCAL_ADDRESSES.has(req.socket.remoteAddress) ||
      req.headers['sec-fetch-site'] === 'cross-site' ||
      (req.headers.origin && req.headers.origin !== `http://${host}`)
    ) {
      return res.writeHead(403).end();
    }

    let target;
    try {
      target = new URL(process.env.EXPO_PUBLIC_API_BASE_URL?.trim());
    } catch {
      return res.writeHead(502).end();
    }
    if (
      !['http:', 'https:'].includes(target.protocol) ||
      target.username ||
      target.password ||
      target.search ||
      target.hash
    ) {
      return res.writeHead(502).end();
    }

    // 仅转发客户端使用的请求头，避免把浏览器在 localhost 上的 Cookie 发送给网关。
    const headers = { 'accept-encoding': 'identity' };
    for (const name of ['accept', 'accept-language', 'content-type', 'x-app-version']) {
      if (req.headers[name]) headers[name] = req.headers[name];
    }
    const transport = target.protocol === 'https:' ? https : http;
    const path = target.pathname.replace(/\/+$/, '') + req.url.slice(PREFIX.length);
    const upstream = transport.request(target, { method: req.method, path, headers }, (response) => {
      res.writeHead(response.statusCode, {
        'Content-Type': response.headers['content-type'] ?? 'application/octet-stream',
        ...(response.headers['content-encoding'] ? { 'Content-Encoding': response.headers['content-encoding'] } : {}),
        ...(response.headers['retry-after'] ? { 'Retry-After': response.headers['retry-after'] } : {}),
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      response.on('error', () => res.destroy());
      response.pipe(res);
    });
    upstream.setTimeout(15_000, () => upstream.destroy());
    upstream.on('error', () => {
      if (res.headersSent) res.destroy();
      else res.writeHead(502).end();
    });
    res.on('close', () => upstream.destroy());
    req.pipe(upstream);
  };
}

module.exports = { withGatewayProxy };
