const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../index');

const server = app.listen(0);
const baseUrl = 'http://127.0.0.1:' + server.address().port;

test('health route returns an ok status', async function () {
    const response = await fetch(baseUrl + '/api/health');
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.status, 'ok');
    assert.equal(typeof data.supabaseConfigured, 'boolean');
});

test('external route rejects an unknown type', async function () {
    const response = await fetch(baseUrl + '/api/external?type=not-real');
    const data = await response.json();

    assert.equal(response.status, 400);
    assert.match(data.error, /Unknown external data type/);
});

test('history route rejects an unsupported activity type', async function () {
    const response = await fetch(baseUrl + '/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            activityType: 'unsupported',
            description: 'Test record',
            details: {}
        })
    });
    const data = await response.json();

    assert.equal(response.status, 400);
    assert.match(data.error, /activityType/);
});

test.after(function () {
    server.close();
});

test('home page is served from the starter template app', async function () {
    const response = await fetch(baseUrl + '/');
    const html = await response.text();

    assert.equal(response.status, 200);
    assert.match(html, /Global Student Toolkit/);
});

test('about and explore pages are available', async function () {
    const aboutResponse = await fetch(baseUrl + '/about.html');
    const exploreResponse = await fetch(baseUrl + '/explore.html');

    assert.equal(aboutResponse.status, 200);
    assert.equal(exploreResponse.status, 200);
});
