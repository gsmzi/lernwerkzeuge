const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const REQUESTED_PORT = Number(process.env.PORT || 80);
const ROOT = __dirname;
const MAX_BODY = 16 * 1024;
const VALID_MODES = ['idee', 'viz', 'A', 'B', 'C', 'D'];
const EX_MODES = ['A', 'B', 'C', 'D'];

function clean(value, max = 240) {
  return String(value ?? '').trim().replace(/[<>]/g, '').slice(0, max);
}

function localAddresses() {
  const interfaces = os.networkInterfaces();
  const addresses = [];
  for (const [name, entries] of Object.entries(interfaces)) {
    for (const entry of entries || []) {
      if (entry.family === 'IPv4' && !entry.internal && !entry.address.startsWith('169.254.')) {
        addresses.push({ name, address: entry.address });
      }
    }
  }
  const virtual = /(virtual|vmware|vbox|hyper-v|docker|wsl|loopback)/i;
  return [...addresses.filter(item => !virtual.test(item.name)), ...addresses.filter(item => virtual.test(item.name))];
}

function localAddress() {
  return localAddresses()[0]?.address || '127.0.0.1';
}

function requestIsLocal(req) {
  const rawHost = String(req.headers.host || '');
  const host = (rawHost.startsWith('[') ? rawHost.slice(1, rawHost.indexOf(']')) : rawHost.split(':')[0]).toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '::1';
}

function parseCookies(req) {
  const out = {};
  const header = String(req.headers.cookie || '');
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

function keysMatch(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

function baseUrl(port, hostname) {
  return `http://${hostname}${port === 80 ? '' : `:${port}`}`;
}

function configuredBaseUrl(port, hostname) {
  const host = clean(hostname, 120).replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  if (!host) return baseUrl(port, localAddress());
  const hasPort = host.includes(':') && !host.startsWith('[');
  return `http://${host}${hasPort || port === 80 ? '' : `:${port}`}`;
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

function sendFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) return sendJson(res, 404, { error: 'Datei nicht gefunden.' });
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    let tooLarge = false;
    req.on('data', chunk => {
      if (tooLarge) return;
      body += chunk;
      if (body.length > MAX_BODY) {
        tooLarge = true;
        reject(new Error('Anfrage zu groß.'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (tooLarge) return;
      try {
        resolve(JSON.parse(body || '{}'));
      } catch {
        reject(new Error('Ungültige JSON-Daten.'));
      }
    });
    req.on('error', reject);
  });
}

function sanitizeStats(raw) {
  const out = {};
  for (const key of EX_MODES) {
    const entry = raw && typeof raw === 'object' ? raw[key] : null;
    const r = Number.isInteger(entry?.r) && entry.r >= 0 ? entry.r : 0;
    const t = Number.isInteger(entry?.t) && entry.t >= 0 ? entry.t : 0;
    out[key] = { r: Math.min(r, 9999), t: Math.min(Math.max(t, r), 9999) };
  }
  return out;
}

function createClassroomApp(getPort) {
  const students = new Map();
  const settings = { studentHost: '' };
  const sseClients = new Set();
  const teacherKey = crypto.randomBytes(9).toString('base64url');

  function isTeacherAuthorized(req, url) {
    if (requestIsLocal(req)) return true;
    const cookies = parseCookies(req);
    if (keysMatch(cookies.mt_teacher, teacherKey)) return true;
    const queryKey = url?.searchParams?.get('key') || '';
    return keysMatch(queryKey, teacherKey);
  }

  function infoFor(req, url) {
    const port = getPort();
    const addresses = localAddresses();
    const selectedHost = settings.studentHost || addresses[0]?.address || '127.0.0.1';
    const studentUrl = configuredBaseUrl(port, selectedHost);
    const isTeacher = isTeacherAuthorized(req, url);
    return {
      classroom: true,
      isTeacher,
      serverIp: selectedHost,
      serverIps: addresses,
      teacherUrl: baseUrl(port, 'localhost'),
      studentUrl,
      guideUrl: `${studentUrl}/anleitung`,
      ...(isTeacher ? { tabletUrl: `${studentUrl}/lehrer?key=${teacherKey}` } : {}),
      port
    };
  }

  function publicStudent(st) {
    return {
      id: st.id,
      name: st.name,
      nameLocked: st.nameLocked === true,
      joinedAt: st.joinedAt,
      lastSeen: st.lastSeen,
      mode: st.mode,
      level: st.level,
      storyIndex: st.storyIndex,
      storyStep: st.storyStep,
      storyTotal: st.storyTotal,
      stats: st.stats,
      solvedTotal: st.solvedTotal,
      wrongTotal: st.wrongTotal,
      streakWrong: st.streakWrong,
      lastError: st.lastError,
      recentEvents: st.recentEvents.slice(-15)
    };
  }

  function buildSummary(list) {
    const byMode = Object.fromEntries(VALID_MODES.map(m => [m, 0]));
    const errMap = new Map();
    const now = Date.now();
    let activeStudents = 0;
    let solvedTotal = 0;
    let wrongTotal = 0;
    let stuckCount = 0;

    for (const st of list) {
      if (byMode[st.mode] !== undefined) byMode[st.mode]++;
      if (now - Date.parse(st.lastSeen) < 90 * 1000) activeStudents++;
      solvedTotal += st.solvedTotal;
      wrongTotal += st.wrongTotal;
      if (st.streakWrong >= 2) stuckCount++;
      for (const [cat, count] of Object.entries(st.errorCounts)) {
        errMap.set(cat, (errMap.get(cat) || 0) + count);
      }
    }

    const errorCategories = [...errMap.entries()]
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category, 'de'));

    return {
      totalStudents: list.length,
      activeStudents,
      solvedTotal,
      wrongTotal,
      stuckCount,
      byMode,
      errorCategories
    };
  }

  function teacherState(req = null, url = null) {
    const list = [...students.values()];
    const port = getPort();
    const addresses = localAddresses();
    const selectedHost = settings.studentHost || addresses[0]?.address || '127.0.0.1';
    const studentUrl = configuredBaseUrl(port, selectedHost);
    const info = req
      ? infoFor(req, url)
      : {
          classroom: true,
          isTeacher: true,
          serverIp: selectedHost,
          serverIps: addresses,
          teacherUrl: baseUrl(port, 'localhost'),
          studentUrl,
          guideUrl: `${studentUrl}/anleitung`,
          tabletUrl: `${studentUrl}/lehrer?key=${teacherKey}`,
          port
        };
    return {
      info,
      students: list.map(publicStudent),
      summary: buildSummary(list)
    };
  }

  function broadcastState() {
    if (!sseClients.size) return;
    const payload = `event: state\ndata: ${JSON.stringify(teacherState())}\n\n`;
    for (const res of sseClients) {
      try {
        res.write(payload);
      } catch {
        sseClients.delete(res);
      }
    }
  }

  function recordReport(data) {
    const clientId = clean(data?.clientId, 64);
    if (!clientId) return { error: 'clientId fehlt.' };

    const now = new Date().toISOString();
    const name = clean(data.name, 40);
    let st = students.get(clientId);
    if (!st) {
      st = {
        id: clientId,
        name: name || 'Unbenannt',
        nameLocked: false,
        joinedAt: now,
        lastSeen: now,
        mode: 'idee',
        level: 0,
        storyIndex: 0,
        storyStep: 0,
        storyTotal: 0,
        stats: sanitizeStats(null),
        solvedTotal: 0,
        wrongTotal: 0,
        streakWrong: 0,
        lastError: null,
        errorCounts: Object.create(null),
        recentEvents: []
      };
      students.set(clientId, st);
    }

    st.lastSeen = now;
    if (name && !st.nameLocked) st.name = name;
    if (VALID_MODES.includes(data.mode)) st.mode = data.mode;
    if (Number.isInteger(data.level) && data.level >= 0 && data.level <= 2) st.level = data.level;
    if (Number.isInteger(data.storyIndex) && data.storyIndex >= 0) st.storyIndex = data.storyIndex;
    if (Number.isInteger(data.storyStep) && data.storyStep >= 0) st.storyStep = data.storyStep;
    if (Number.isInteger(data.storyTotal) && data.storyTotal >= 0) st.storyTotal = data.storyTotal;
    if (data.stats && typeof data.stats === 'object') st.stats = sanitizeStats(data.stats);

    const ev = data.event && typeof data.event === 'object' ? data.event : null;
    const kind = ev ? clean(ev.kind, 30) : '';
    const pushEvent = entry => {
      st.recentEvents.push(entry);
      if (st.recentEvents.length > 15) st.recentEvents.shift();
    };

    if (kind === 'check') {
      const ok = ev.ok === true;
      const category = clean(ev.category, 60);
      const tries = Number.isInteger(ev.tries) && ev.tries > 0 ? ev.tries : 1;
      if (ok) {
        st.solvedTotal++;
        st.streakWrong = 0;
        pushEvent({ at: now, kind: 'ok', mode: st.mode, level: st.level, tries });
      } else {
        const errCat = category || 'Fehler';
        st.wrongTotal++;
        st.streakWrong++;
        st.lastError = { mode: st.mode, level: st.level, category: errCat, at: now };
        st.errorCounts[errCat] = (st.errorCounts[errCat] || 0) + 1;
        pushEvent({ at: now, kind: 'err', mode: st.mode, level: st.level, tries, category: errCat });
      }
    } else if (kind === 'new-task') {
      st.streakWrong = 0;
      pushEvent({ at: now, kind: 'new-task', mode: st.mode, level: st.level });
    } else if (kind === 'mode' || kind === 'join') {
      pushEvent({ at: now, kind, mode: st.mode, level: st.level });
    }

    broadcastState();
    return { ok: true, student: publicStudent(st) };
  }

  async function handleHttp(req, res) {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;
    const isTeacher = isTeacherAuthorized(req, url);

    if (req.method === 'GET' && pathname === '/') {
      return sendFile(res, path.join(ROOT, isTeacher ? 'lehrer.html' : 'index.html'));
    }
    if (req.method === 'GET' && pathname === '/schueler') {
      return sendFile(res, path.join(ROOT, 'index.html'));
    }
    if (req.method === 'GET' && pathname === '/anleitung') {
      return sendFile(res, path.join(ROOT, 'anleitung.html'));
    }
    if (req.method === 'GET' && pathname === '/lehrer') {
      const queryKey = url.searchParams.get('key');
      if (queryKey !== null) {
        if (!keysMatch(queryKey, teacherKey)) {
          return sendJson(res, 403, { error: 'Ungültiger Sitzungs-Schlüssel.' });
        }
        res.writeHead(302, {
          'Location': '/lehrer',
          'Set-Cookie': `mt_teacher=${encodeURIComponent(teacherKey)}; HttpOnly; SameSite=Lax; Path=/`,
          'Cache-Control': 'no-store'
        });
        res.end();
        return;
      }
      if (!isTeacher) return sendJson(res, 403, { error: 'Die Lehreransicht ist nur für die Lehrkraft verfügbar.' });
      return sendFile(res, path.join(ROOT, 'lehrer.html'));
    }
    if (req.method === 'GET' && pathname === '/api/info') {
      return sendJson(res, 200, infoFor(req, url));
    }
    if (req.method === 'POST' && pathname === '/api/report') {
      try {
        const data = await parseBody(req);
        const result = recordReport(data);
        if (result.error) return sendJson(res, 400, result);
        return sendJson(res, 200, result);
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    // Alle übrigen Endpunkte sind nur für die Lehrkraft (localhost oder gültiger Tablet-Schlüssel) bestimmt
    if (pathname.startsWith('/api/')) {
      if (!isTeacher) return sendJson(res, 403, { error: 'Nur für die Lehrkraft verfügbar.' });

      if (req.method === 'GET' && pathname === '/api/state') {
        return sendJson(res, 200, teacherState(req, url));
      }
      if (req.method === 'GET' && pathname === '/api/stream') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive'
        });
        res.write(`event: state\ndata: ${JSON.stringify(teacherState(req, url))}\n\n`);
        sseClients.add(res);
        const keepAlive = setInterval(() => {
          try {
            res.write(': ping\n\n');
          } catch {
            clearInterval(keepAlive);
            sseClients.delete(res);
          }
        }, 25000);
        keepAlive.unref?.();
        req.on('close', () => {
          clearInterval(keepAlive);
          sseClients.delete(res);
        });
        return;
      }
      if (req.method === 'POST' && pathname === '/api/settings') {
        try {
          const data = await parseBody(req);
          if (data.studentHost !== undefined) settings.studentHost = clean(data.studentHost, 120);
          broadcastState();
          return sendJson(res, 200, { ok: true, state: teacherState(req, url) });
        } catch (err) {
          return sendJson(res, 400, { error: err.message });
        }
      }
      if (req.method === 'POST' && pathname === '/api/rename') {
        try {
          const data = await parseBody(req);
          const id = clean(data.id, 64);
          const name = clean(data.name, 40);
          if (!name) return sendJson(res, 400, { error: 'Bitte einen Namen eingeben.' });
          const st = students.get(id);
          if (!st) return sendJson(res, 404, { error: 'Eintrag nicht gefunden.' });
          st.name = name;
          st.nameLocked = true;
          st.recentEvents.push({ at: new Date().toISOString(), kind: 'rename', mode: st.mode, level: st.level });
          if (st.recentEvents.length > 15) st.recentEvents.shift();
          broadcastState();
          return sendJson(res, 200, { ok: true, student: publicStudent(st) });
        } catch (err) {
          return sendJson(res, 400, { error: err.message });
        }
      }
      if (req.method === 'POST' && pathname === '/api/remove') {
        try {
          const data = await parseBody(req);
          const id = clean(data.id, 64);
          const removed = students.delete(id);
          if (!removed) return sendJson(res, 404, { error: 'Eintrag nicht gefunden.' });
          broadcastState();
          return sendJson(res, 200, { ok: true });
        } catch (err) {
          return sendJson(res, 400, { error: err.message });
        }
      }
      if (req.method === 'POST' && pathname === '/api/reset') {
        students.clear();
        broadcastState();
        return sendJson(res, 200, { ok: true });
      }
    }

    return sendJson(res, 404, { error: 'Nicht gefunden.' });
  }

  return { handleHttp, students, settings, sseClients, teacherState };
}

function startServer(port = REQUESTED_PORT, host = '0.0.0.0') {
  let activePort = port;
  const app = createClassroomApp(() => activePort);
  const server = http.createServer((req, res) => {
    app.handleHttp(req, res);
  });

  return new Promise((resolve, reject) => {
    server.on('error', error => {
      if (!process.env.PORT && port === 80 && ['EACCES', 'EADDRINUSE'].includes(error.code)) {
        console.warn(`Port 80 ist nicht verfügbar (${error.code}). Verwende automatisch Port 8080.`);
        startServer(8080, host).then(resolve, reject);
        return;
      }
      reject(error);
    });
    server.listen(port, host, () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') activePort = addr.port;
      if (require.main === module) {
        const info = app.teacherState().info;
        console.log(`Methoden-Trainer (Lehreransicht) läuft auf ${info.teacherUrl}`);
        console.log(`Schüler-Link im LAN: ${info.studentUrl}`);
      }
      resolve({ server, app, port: activePort });
    });
  });
}

if (require.main === module) {
  startServer(REQUESTED_PORT).catch(err => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { startServer, createClassroomApp, clean, requestIsLocal, localAddresses };
