import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler from '../api/tiles.js';

function createResponse() {
  return {
    statusCode: null,
    headers: {},
    body: undefined,
    ended: false,
    status(code) {
      this.statusCode = code;
      return this;
    },
    setHeader(name, value) {
      this.headers[name] = value;
    },
    send(body) {
      this.body = body;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    },
  };
}

function pngResponse() {
  return {
    ok: true,
    status: 200,
    headers: { get: () => 'image/png' },
    arrayBuffer: async () => new Uint8Array([137, 80, 78, 71]).buffer,
  };
}

beforeEach(() => {
  process.env.OPENWEATHER_API_KEY = 'server-key';
});

afterEach(() => {
  delete process.env.OPENWEATHER_API_KEY;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('tile proxy', () => {
  it('rejects non-GET requests', async () => {
    const res = createResponse();
    await handler({ method: 'POST', query: {} }, res);
    expect(res.statusCode).toBe(405);
  });

  it('requires a server API key', async () => {
    delete process.env.OPENWEATHER_API_KEY;
    const res = createResponse();
    await handler({ method: 'GET', query: { layer: 'temp_new', z: '3', x: '2', y: '3' } }, res);
    expect(res.statusCode).toBe(500);
  });

  it('rejects an unknown layer', async () => {
    const res = createResponse();
    await handler({ method: 'GET', query: { layer: 'nope', z: '3', x: '2', y: '3' } }, res);
    expect(res.statusCode).toBe(400);
  });

  it('rejects out-of-range coordinates', async () => {
    const res = createResponse();
    await handler({ method: 'GET', query: { layer: 'temp_new', z: '3', x: '9', y: '2' } }, res);
    expect(res.statusCode).toBe(400);
  });

  it('streams an upstream tile with cache headers', async () => {
    const fetchMock = vi.fn().mockResolvedValue(pngResponse());
    vi.stubGlobal('fetch', fetchMock);

    const res = createResponse();
    await handler({ method: 'GET', query: { layer: 'temp_new', z: '3', x: '2', y: '3' } }, res);

    expect(res.statusCode).toBe(200);
    expect(res.headers['Content-Type']).toBe('image/png');
    expect(res.headers['Cache-Control']).toContain('max-age=600');
    expect(Buffer.isBuffer(res.body)).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/map/temp_new/3/2/3.png?appid=server-key'),
    );
  });

  it('forwards upstream errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        headers: { get: () => null },
      }),
    );

    const res = createResponse();
    await handler({ method: 'GET', query: { layer: 'precipitation_new', z: '2', x: '1', y: '1' } }, res);

    expect(res.statusCode).toBe(404);
    expect(res.ended).toBe(true);
  });

  it('maps network failures to 502', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));

    const res = createResponse();
    await handler({ method: 'GET', query: { layer: 'temp_new', z: '3', x: '2', y: '3' } }, res);

    expect(res.statusCode).toBe(502);
  });
});
