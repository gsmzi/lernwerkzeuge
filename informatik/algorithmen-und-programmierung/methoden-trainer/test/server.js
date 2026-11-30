const assert = require('node:assert/strict');
const http = require('node:http');
const { startServer } = require('../server');

function request(port, method, path, { host = 'localhost', body = null, cookie = '' } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body == null ? null : JSON.stringify(body);
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: {
          Host: host,
          ...(cookie ? { Cookie: cookie } : {}),
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {})
        }
      },
      res => {
        let data = '';
        res.on('data', chunk => { data += chunk; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text: data }));
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function readFirstSseEvent(port) {
  return new Promise((resolve, reject) => {
    const req = http.get(
      { hostname: '127.0.0.1', port, path: '/api/stream', headers: { Host: `localhost:${port}` } },
      res => {
        let buf = '';
        res.on('data', chunk => {
          buf += chunk.toString('utf8');
          const end = buf.indexOf('\n\n');
          if (end >= 0) {
            const frame = buf.slice(0, end);
            req.destroy();
            resolve({ status: res.statusCode, headers: res.headers, frame });
          }
        });
      }
    );
    req.on('error', reject);
  });
}

async function run() {
  const { server, port } = await startServer(0, '127.0.0.1');
  try {
    // 1. Routing: localhost -> Lehreransicht, LAN-Host -> Schüleransicht
    const rTeacher = await request(port, 'GET', '/', { host: `localhost:${port}` });
    assert.equal(rTeacher.status, 200);
    assert.match(rTeacher.text, /Lehreransicht/);

    const rStudent = await request(port, 'GET', '/', { host: `192.168.1.50:${port}` });
    assert.equal(rStudent.status, 200);
    assert.match(rStudent.text, /METHODEN-TRAINER/);
    assert.doesNotMatch(rStudent.text, /Lehreransicht \(Beobachten\)/);

    const rPreview = await request(port, 'GET', '/schueler', { host: `localhost:${port}` });
    assert.equal(rPreview.status, 200);
    assert.match(rPreview.text, /window\.__MT__/);

    const rGuideLocal = await request(port, 'GET', '/anleitung', { host: `localhost:${port}` });
    assert.equal(rGuideLocal.status, 200);
    assert.match(rGuideLocal.text, /Öffne diese Adresse im Browser/);

    const rGuideLan = await request(port, 'GET', '/anleitung', { host: `192.168.1.50:${port}` });
    assert.equal(rGuideLan.status, 200);
    assert.match(rGuideLan.text, /Öffne diese Adresse im Browser/);

    // 2. Schutz der Lehrer-Endpunkte bei fremdem Host-Header
    for (const [method, p] of [
      ['GET', '/lehrer'],
      ['GET', '/api/state'],
      ['GET', '/api/stream'],
      ['POST', '/api/settings'],
      ['POST', '/api/rename'],
      ['POST', '/api/remove'],
      ['POST', '/api/reset']
    ]) {
      const blocked = await request(port, method, p, { host: `192.168.1.50:${port}`, body: {} });
      assert.equal(blocked.status, 403, `${method} ${p} sollte mit fremdem Host 403 liefern`);
    }

    // 3. Info-Endpunkt (Schüler sieht keinen Tablet-Schlüssel, localhost schon)
    const infoRes = await request(port, 'GET', '/api/info', { host: `192.168.1.50:${port}` });
    assert.equal(infoRes.status, 200);
    const info = JSON.parse(infoRes.text);
    assert.equal(info.classroom, true);
    assert.equal(info.isTeacher, false);
    assert.equal(info.tabletUrl, undefined);
    assert.equal(info.port, port);

    const teacherInfo = JSON.parse((await request(port, 'GET', '/api/info', { host: `localhost:${port}` })).text);
    assert.equal(teacherInfo.isTeacher, true);
    assert.match(teacherInfo.tabletUrl, /\/lehrer\?key=/);

    // 3b. Tablet-Zugang mit Sitzungs-Schlüssel & Cookie
    const badKey = await request(port, 'GET', '/lehrer?key=falsch', { host: `192.168.1.50:${port}` });
    assert.equal(badKey.status, 403);

    const keyUrl = new URL(teacherInfo.tabletUrl);
    const authRes = await request(port, 'GET', `${keyUrl.pathname}${keyUrl.search}`, { host: `192.168.1.50:${port}` });
    assert.equal(authRes.status, 302);
    assert.equal(authRes.headers.location, '/lehrer');
    const setCookie = Array.isArray(authRes.headers['set-cookie']) ? authRes.headers['set-cookie'][0] : authRes.headers['set-cookie'];
    assert.match(setCookie, /^mt_teacher=/);
    const cookie = setCookie.split(';')[0];

    const tabletDash = await request(port, 'GET', '/lehrer', { host: `192.168.1.50:${port}`, cookie });
    assert.equal(tabletDash.status, 200);
    assert.match(tabletDash.text, /Lehreransicht/);

    const tabletState = await request(port, 'GET', '/api/state', { host: `192.168.1.50:${port}`, cookie });
    assert.equal(tabletState.status, 200);

    // 4. Schüler-Reports, streakWrong & Fehlerkategorien
    const joinRes = await request(port, 'POST', '/api/report', {
      host: `192.168.1.50:${port}`,
      body: {
        clientId: 's1',
        name: '<b>Mia</b>',
        mode: 'A',
        level: 1,
        stats: { A: { r: 0, t: 0 } },
        event: { kind: 'join' }
      }
    });
    assert.equal(joinRes.status, 200);
    const joined = JSON.parse(joinRes.text);
    assert.equal(joined.student.name, 'bMia/b');

    await request(port, 'POST', '/api/report', {
      host: `192.168.1.50:${port}`,
      body: {
        clientId: 's1',
        name: 'Mia',
        mode: 'A',
        level: 1,
        stats: { A: { r: 0, t: 1 } },
        event: { kind: 'check', ok: false, tries: 1, category: 'Übergabe' }
      }
    });
    await request(port, 'POST', '/api/report', {
      host: `192.168.1.50:${port}`,
      body: {
        clientId: 's1',
        name: 'Mia',
        mode: 'A',
        level: 1,
        stats: { A: { r: 0, t: 1 } },
        event: { kind: 'check', ok: false, tries: 2, category: 'Rückgabe' }
      }
    });

    let stateRes = await request(port, 'GET', '/api/state', { host: `localhost:${port}` });
    assert.equal(stateRes.status, 200);
    let state = JSON.parse(stateRes.text);
    assert.equal(state.summary.totalStudents, 1);
    assert.equal(state.summary.stuckCount, 1);
    assert.equal(state.students[0].streakWrong, 2);
    assert.equal(state.students[0].wrongTotal, 2);
    assert.equal(state.students[0].lastError.category, 'Rückgabe');
    assert.equal(state.summary.errorCategories.length, 2);

    // Richtige Lösung setzt streakWrong zurück
    await request(port, 'POST', '/api/report', {
      host: `192.168.1.50:${port}`,
      body: {
        clientId: 's1',
        name: 'Mia',
        mode: 'A',
        level: 1,
        stats: { A: { r: 0, t: 1 } },
        event: { kind: 'check', ok: true, tries: 3 }
      }
    });
    state = JSON.parse((await request(port, 'GET', '/api/state', { host: `localhost:${port}` })).text);
    assert.equal(state.students[0].streakWrong, 0);
    assert.equal(state.students[0].solvedTotal, 1);
    assert.equal(state.summary.stuckCount, 0);

    // 5. SSE-Stream liefert initialen Zustand
    const sse = await readFirstSseEvent(port);
    assert.equal(sse.status, 200);
    assert.match(sse.headers['content-type'], /text\/event-stream/);
    assert.match(sse.frame, /^event: state\ndata: /);

    // 6. Einstellungen, Umbenennen, Entfernen und Zurücksetzen
    const setRes = await request(port, 'POST', '/api/settings', {
      host: `localhost:${port}`,
      body: { studentHost: 'lehrer-pc.local' }
    });
    assert.equal(setRes.status, 200);
    assert.equal(JSON.parse(setRes.text).state.info.studentUrl, `http://lehrer-pc.local:${port}`);

    const renameRes = await request(port, 'POST', '/api/rename', {
      host: `localhost:${port}`,
      body: { id: 's1', name: 'Mia M.' }
    });
    assert.equal(renameRes.status, 200);
    const renamed = JSON.parse(renameRes.text).student;
    assert.equal(renamed.name, 'Mia M.');
    assert.equal(renamed.nameLocked, true);

    const overwriteTry = await request(port, 'POST', '/api/report', {
      host: `192.168.1.50:${port}`,
      body: { clientId: 's1', name: 'Fantasiename', mode: 'A', level: 1 }
    });
    assert.equal(overwriteTry.status, 200);
    assert.equal(JSON.parse(overwriteTry.text).student.name, 'Mia M.');
    assert.equal(JSON.parse(overwriteTry.text).student.nameLocked, true);

    const rmRes = await request(port, 'POST', '/api/remove', {
      host: `localhost:${port}`,
      body: { id: 's1' }
    });
    assert.equal(rmRes.status, 200);
    state = JSON.parse((await request(port, 'GET', '/api/state', { host: `localhost:${port}` })).text);
    assert.equal(state.summary.totalStudents, 0);

    await request(port, 'POST', '/api/report', {
      host: `192.168.1.50:${port}`,
      body: { clientId: 's2', name: 'Tom', mode: 'B', level: 0 }
    });
    const resetRes = await request(port, 'POST', '/api/reset', { host: `localhost:${port}`, body: {} });
    assert.equal(resetRes.status, 200);
    state = JSON.parse((await request(port, 'GET', '/api/state', { host: `localhost:${port}` })).text);
    assert.equal(state.summary.totalStudents, 0);

    console.log('Alle Server-Tests bestanden.');
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
