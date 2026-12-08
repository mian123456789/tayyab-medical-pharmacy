const { test } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../index');

test('all protected routes still require login after moving into index.js', async () => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const routes = app._router.stack.filter(layer => layer.route && layer.route.path.startsWith('/api/'));
    assert.equal(routes.length, 19);
    for (const { route } of routes) {
      if (['/api/auth/register', '/api/auth/login'].includes(route.path)) continue;
      const response = await fetch(base + route.path.replace(':id', '507f1f77bcf86cd799439011'), {
        method: Object.keys(route.methods)[0].toUpperCase(),
      });
      assert.equal(response.status, 401, route.path);
    }
    const invalidLogin = await fetch(base + '/api/auth/login', {
      method: 'POST', headers: {'Content-Type':'application/json'}, body: '{}',
    });
    assert.equal(invalidLogin.status, 400);
    assert.equal((await fetch(base + '/missing')).status, 404);
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});
