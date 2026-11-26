process.env.NODE_ENV = 'test';
const assert = require('node:assert/strict');
const http = require('node:http');
const { test } = require('node:test');
const multer = require('multer');
const app = require('../dist/app').default;
const { errorHandler, notFoundHandler } = require('../dist/middlewares/error.middleware');

function responseRecorder() {
  const state = { statusCode: 200, body: undefined };
  const response = {
    headersSent: false,
    status(code) { state.statusCode = code; return response; },
    json(body) { state.body = body; return response; },
  };
  return { response, state };
}

test('notFoundHandler returns consistent 404 JSON error', () => {
  const { response, state } = responseRecorder();
  notFoundHandler({}, response);
  assert.equal(state.statusCode, 404);
  assert.deepEqual(state.body, { error: 'Route not found' });
});

test('errorHandler maps malformed JSON SyntaxError to 400', () => {
  const { response, state } = responseRecorder();
  const syntaxErr = Object.assign(new SyntaxError('Unexpected token'), { body: '{bad' });
  errorHandler(syntaxErr, {}, response, () => {});
  assert.equal(state.statusCode, 400);
  assert.deepEqual(state.body, { error: 'Invalid JSON payload' });
});

test('errorHandler maps Multer LIMIT_FILE_SIZE to 413', () => {
  const { response, state } = responseRecorder();
  errorHandler(new multer.MulterError('LIMIT_FILE_SIZE'), {}, response, () => {});
  assert.equal(state.statusCode, 413);
  assert.deepEqual(state.body, { error: 'Image must be 10 MB or smaller' });
});

test('errorHandler masks unexpected errors as 500 without leaking stack traces', () => {
  const { response, state } = responseRecorder();
  const origConsoleError = console.error;
  console.error = () => {};
  try {
    errorHandler(new Error('secret database password leaked'), {}, response, () => {});
  } finally {
    console.error = origConsoleError;
  }
  assert.equal(state.statusCode, 500);
  assert.deepEqual(state.body, { error: 'Internal server error' });
});

test('app sets helmet headers, returns JSON 400/401/404, and enforces login rate limit 429', async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    const notFoundRes = await fetch(`${baseUrl}/api/non-existent-route`);
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFoundRes.headers.get('x-content-type-options'), 'nosniff');
    assert.deepEqual(await notFoundRes.json(), { error: 'Route not found' });

    const badJsonRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{invalid-json',
    });
    assert.equal(badJsonRes.status, 400);
    assert.deepEqual(await badJsonRes.json(), { error: 'Invalid JSON payload' });

    const unauthRes = await fetch(`${baseUrl}/api/animals`);
    assert.equal(unauthRes.status, 401);
    assert.deepEqual(await unauthRes.json(), { error: 'Authentication required' });

    for (let i = 0; i < 9; i += 1) {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'bad', password: '' }),
      });
      assert.equal(res.status, 400);
    }

    const limitedRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'bad', password: '' }),
    });
    assert.equal(limitedRes.status, 429);
    assert.deepEqual(await limitedRes.json(), { error: 'Too many login attempts, please try again later' });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
