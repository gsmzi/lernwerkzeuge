const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));

let pendingSend = null;
let taskReadyAt = 0, taskTimer = null;
let classicReplyId = null;
const drafts = {};

let ws, info, areas = {}, links = [], roleForms = {}, me = null, state = null, mode = null, replyTargetId = null, viewedParticipantId = null, selectedGender = 'female';

function toast(message, error = false) {
  const element = $('#toast');
  element.textContent = message;
  element.className = `toast show ${error ? 'error' : ''}`;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => element.className = 'toast', 3500);
}
function connection(online) {
  $('#connection').className = `connection ${online ? 'online' : ''}`;
  $('#connection').innerHTML = `<i></i> ${online ? 'verbunden' : 'nicht verbunden'}`;
}
async function api(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Fehler');
  return data;
}
function show(id) { ['landing', 'setup', 'student', 'teacher'].forEach(name => $(`#${name}`).classList.toggle('hidden', name !== id)); }
function openSocket() {
  if (ws && ws.readyState < 2) ws.close();
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);
  const socket = ws;
  socket.onopen = () => { if (ws === socket) connection(true); };
  socket.onclose = () => { if (ws !== socket) return; connection(false); pendingSend = null; if (mode === 'student') leaveStudent('Die Verbindung wurde beendet. Öffne die Rollenliste, um dich erneut anzumelden.'); };
  socket.onmessage = event => { if (ws === socket) handle(JSON.parse(event.data)); };
}
function leaveStudent(message) {
  me = null; state = null; pendingSend = null; replyTargetId = null; classicReplyId = null;
  taskReadyAt = 0; clearInterval(taskTimer);
  Object.keys(drafts).forEach(key => delete drafts[key]);
  $('#student').innerHTML = ''; delete $('#student').dataset.stage;
  mode = 'picker'; show('setup');
  $('#setup').innerHTML = `<div class="picker-wrap"><h1>Erneut anmelden</h1><p class="sub">${esc(message)}</p><button class="button primary" id="rejoin">Rollenliste öffnen</button></div>`;
  $('#rejoin').onclick = bootstrap;
}
function send(data) {
  if (!ws || ws.readyState !== WebSocket.OPEN) { toast('Verbindung zum Server fehlt. Dein Entwurf bleibt erhalten.', true); return false; }
  ws.send(JSON.stringify(data));
  return true;
}
function messageStorageKey(kind) { return `palastnetzwerk:${kind}:${state?.code || 'unknown'}:${me?.address || 'unknown'}`; }
function storedMessageIds(kind) {
  try { return new Set(JSON.parse(localStorage.getItem(messageStorageKey(kind)) || '[]')); } catch { return new Set(); }
}
function saveMessageIds(kind, ids) {
  try { localStorage.setItem(messageStorageKey(kind), JSON.stringify([...ids])); } catch { /* local storage can be unavailable */ }
}
function markMessageRead(messageId) {
  if (!messageId) return;
  const read = storedMessageIds('read');
  if (read.has(messageId)) return;
  read.add(messageId); saveMessageIds('read', read);
  const card = document.querySelector(`.student-messages [data-message-id="${messageId}"]`);
  if (card) { card.classList.remove('unread'); card.querySelector('.unread-badge')?.remove(); }
}
function handle(data) {
  if (data.type === 'removed') { leaveStudent(data.message); ws.close(); return; }
  if (data.type === 'error') { pendingSend = null; if (mode === 'student') renderStudent(); return toast(data.error, true); }
  if (data.type === 'action-ok') { if (data.message === 'Brief an den Meister übergeben.') finishSend(); return toast(data.message || 'Erledigt.'); }
  if (data.state?.myTaskWait != null) taskReadyAt = Date.now() + data.state.myTaskWait;
  if (data.type === 'joined') { me = data.me; state = data.state; areas = data.areas; links = data.links; roleForms = data.roleForms || roleForms; renderStudent(); return; }
  if (data.type === 'teacher-ready') { state = data.state; areas = data.areas; links = data.links; roleForms = data.roleForms || roleForms; renderTeacher(); return; }
  if (data.type === 'participant-view') { if (data.participant.id === viewedParticipantId) renderParticipantView(data); return; }
  if (data.type === 'state') { state = data.state; if (mode === 'student') renderStudent(); if (mode === 'teacher') { if (viewedParticipantId && !participantById(viewedParticipantId)) closeParticipantView(); renderTeacher(); if (viewedParticipantId) send({ type: 'participant-view', id: viewedParticipantId }); } return; }
  if (data.type === 'message') {
    if (!state.messages.some(message => message.id === data.message.id)) state.messages.push(data.message);
    if (data.direction === 'sent') finishSend();
    if (mode === 'student') { renderStudent(); if (data.direction === 'received') toast(`Neue Nachricht von ${data.message.fromName}`); }
    if (mode === 'teacher') { renderTeacher(); if (viewedParticipantId) send({ type: 'participant-view', id: viewedParticipantId }); }
  }
}
function copyText(text) { navigator.clipboard?.writeText(text).then(() => toast('Link kopiert.')).catch(() => toast(text)); }
function configuredHost() { return info.serverIp || info.serverIps?.[0]?.address || ''; }
function hostOptions() {
  const selected = configuredHost();
  const candidates = (info.serverIps || []).map(item => item.address);
  const values = selected && !candidates.includes(selected) ? [selected, ...candidates] : candidates;
  return `<option value="" ${!info.serverIp ? 'selected' : ''}>Automatisch ermittelte Adresse</option>${values.map(value => `<option value="${esc(value)}" ${value === selected ? 'selected' : ''}>${esc(value)}${(info.serverIps || []).find(item => item.address === value)?.name ? ` · ${esc((info.serverIps || []).find(item => item.address === value).name)}` : ''}</option>`).join('')}`;
}
function cleanHost(value) { return String(value || '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').replace(/\/$/, ''); }
function urlForHost(value) {
  const host = cleanHost(value); if (!host) return '';
  const hasPort = host.includes(':') && !host.startsWith('[');
  return `http://${host}${hasPort || info.port === 80 ? '' : `:${info.port}`}`;
}
function applyStudentHost(value) {
  const host = cleanHost(value);
  if (!host) {
    const automatic = info.serverIps?.[0]?.address || '127.0.0.1';
    info.serverIp = automatic; info.studentUrl = urlForHost(automatic); info.guideUrl = `${info.studentUrl}/anleitung`; send({ type: 'settings', studentHost: '' }); renderTeacher(); toast('Automatische Adresse wieder aktiviert.'); return;
  }
  const base = urlForHost(host); info.serverIp = host; info.studentUrl = base; info.guideUrl = `${base}/anleitung`; send({ type: 'settings', studentHost: host }); renderTeacher(); toast('Schüler-Link aktualisiert.');
}
function bootstrap() {
  api('/api/info').then(data => {
    info = data; areas = data.areas; links = data.links; roleForms = data.roleForms || {}; state = data.session;
    if (data.isTeacherRequest) teacherHome(data); else studentPicker(data);
  }).catch(error => toast(error.message, true));
}
function teacherHome(data) {
  mode = 'teacher';
  show('teacher');
  $('#teacher').innerHTML = `<div class="panel teacher-welcome"><div class="eyebrow">LEHRERANSICHT · AUTOMATISCH ERKANNT</div><h1>Palastnetzwerk<br><span>für deine Klasse</span></h1><p class="sub">Du bist über <b>localhost</b> verbunden. Die Schülergeräte öffnen den zweiten Link über das lokale Netzwerk.</p><div class="share-card"><div><label>Schüler-Link</label><a class="share-url" href="${esc(data.studentUrl)}" target="_blank">${esc(data.studentUrl)}</a></div><button class="button small" data-copy="${esc(data.studentUrl)}">Kopieren</button><div><label>Anleitung für Schüler</label><a class="share-url" href="${esc(data.guideUrl)}" target="_blank">${esc(data.guideUrl)}</a></div><button class="button small" data-copy="${esc(data.guideUrl)}">Kopieren</button></div><div class="form-actions"><button class="button primary" id="open-monitor">Monitor öffnen</button><button class="button" id="new-session">Neue Runde starten</button></div><p class="hint">Die aktuelle Runde bleibt beim Neuladen erhalten. Mit „Neue Runde“ werden alle Rollen und Nachrichten zurückgesetzt.</p></div>`;
  document.querySelectorAll('[data-copy]').forEach(button => button.onclick = () => copyText(button.dataset.copy));
  $('#open-monitor').onclick = () => connectTeacher(data.session.code);
  $('#new-session').onclick = async () => { try { const result = await api('/api/session', { method: 'POST' }); info = result.info; state = info.session; connectTeacher(state.code); } catch (error) { toast(error.message, true); } };
  connectTeacher(data.session.code);
}
function connectTeacher(code) {
  openSocket();
  ws.addEventListener('open', () => send({ type: 'teacher', code }), { once: true });
}
function roleEntries() {
  return Object.entries(areas).flatMap(([router, area]) => [{ router, area, role: area.mediator, mediator: true }, ...area.roles.map(role => ({ router, area, role, mediator: false }))]);
}
function roleLabel(role, gender = 'female') {
  return gender === 'male' ? role : roleForms[role] || role;
}
function mediatorLabel(gender = 'male', stage = state?.settings?.stage) {
  if (stage === 'addressed') return gender === 'female' ? 'Namensvermittlerin' : 'Namensvermittler';
  return gender === 'female' ? 'Meisterin' : 'Meister';
}
function studentPicker(data) {
  mode = 'picker';
  show('setup');
  const taken = new Set(data.session.participants.filter(participant => participant.online !== false).map(participant => participant.roleKey || participant.role));
  $('#setup').innerHTML = `<div class="panel picker-wrap"><div class="eyebrow">SCHÜLERSEITE · ${esc(data.serverIp)}</div><h1>Wähle deine Rolle.</h1><fieldset class="gender-picker"><legend>Rollenbezeichnung</legend><label><input type="radio" name="gender" value="female" ${selectedGender === 'female' ? 'checked' : ''}><span>Weibliche Form</span></label><label><input type="radio" name="gender" value="male" ${selectedGender === 'male' ? 'checked' : ''}><span>Männliche Form</span></label></fieldset><div class="role-picker">${roleEntries().map(entry => `<button class="role-card ${entry.mediator ? 'mediator' : ''}" data-router="${entry.router}" data-role="${esc(entry.role)}" ${taken.has(entry.role) ? 'disabled' : ''}><span class="role-area">Router ${entry.router} · ${esc(entry.area.name)}</span><strong>${esc(roleLabel(entry.role, selectedGender))}</strong><small>${entry.mediator ? mediatorLabel(selectedGender, data.session.settings.stage) : (selectedGender === 'female' ? 'Mitarbeiterin' : 'Mitarbeiter')}${taken.has(entry.role) ? ' · bereits belegt' : ''}</small></button>`).join('')}</div><div class="picker-footer"><span>${taken.size} von ${roleEntries().length} Rollen belegt</span><button class="button small" id="refresh-roles">Liste aktualisieren</button></div></div>`;
  $('#setup .eyebrow').textContent = `SCHÜLERSEITE · ${data.studentUrl || data.serverIp}`;
  document.querySelectorAll('input[name="gender"]').forEach(input => input.onchange = () => { selectedGender = input.value; studentPicker(data); });
  document.querySelectorAll('.role-card:not([disabled])').forEach(button => button.onclick = () => joinStudent(data.session.code, button.dataset.router, button.dataset.role, selectedGender));
  $('#refresh-roles').onclick = () => api('/api/session/current').then(current => studentPicker({ ...data, session: current }));
}
function joinStudent(code, router, role, gender) {
  openSocket();
  ws.addEventListener('open', () => send({ type: 'join', code, router, role, gender }), { once: true });
}
function topology() {
  const positions = { 1: [50, 50], 2: [18, 20], 3: [82, 20], 4: [18, 80], 5: [82, 80] };
  const edges = links.map(([from, to]) => `<line x1="${positions[from][0]}" y1="${positions[from][1]}" x2="${positions[to][0]}" y2="${positions[to][1]}" />`).join('');
  const nodes = Object.entries(areas).map(([id, area]) => `<div class="router-node" style="left:${positions[id][0]}%;top:${positions[id][1]}%" title="${esc(area.name)}"><div><b>${id}</b><span>${esc(area.name)}</span></div></div>`).join('');
  return `<div class="topology"><div class="topology-map"><svg class="topology-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${edges}</svg>${nodes}</div></div>`;
}
function participantList(showRemove = false) {
  if (!state.participants.length) return '<div class="empty">Noch niemand verbunden.</div>';
  return `${showRemove ? '<p class="participant-help">Rolle belegt, obwohl das Gerät getrennt ist? Mit „Rolle freigeben“ beendest du die alte Anmeldung. Danach ist die Rolle wieder wählbar.</p>' : ''}<div class="participants">${state.participants.map(participant => `<div class="participant-row"><div class="avatar">${esc((participant.name || '?')[0].toUpperCase())}</div><div class="participant-main"><b>${esc(participant.name)} ${participant.isMediator ? `<span title="${esc(mediatorLabel(participant.gender))}">◆</span>` : ''}</b><span>Router ${participant.router} · ${esc(participant.role)}</span></div><span class="address">${esc(participant.address)}</span><i class="online-dot ${participant.online ? '' : 'offline'}"></i>${showRemove ? `<button class="button small show-role" data-id="${participant.id}" aria-label="Ansicht zeigen: ${esc(participant.name)}">Ansicht zeigen</button><button class="button small danger remove" data-id="${participant.id}" aria-label="Rolle freigeben: ${esc(participant.name)}">Rolle freigeben</button>` : ''}</div>`).join('')}</div>`;
}
function binaryText(value) {
  return [...new TextEncoder().encode(String(value ?? ''))].map(byte => byte.toString(2).padStart(8, '0')).join(' ');
}
function binaryAddress(value) {
  return String(value ?? '').split('.').map(part => Number(part).toString(2).padStart(4, '0')).join(' ');
}
function messageContent(message, showBinary = false) {
  return `<div class="message-content message-packet"><div class="message-line message-header"><b></b><b>An</b><b>Von</b><b>Nachricht</b></div><div class="message-line"><b>Lesbar</b><span class="packet-to">${esc(message.to)}</span><span class="packet-from">${esc(message.from)}</span><span class="packet-text">${esc(message.text)}</span></div>${showBinary ? `<div class="message-line binary-line"><b>Binär</b><code class="packet-to">${binaryAddress(message.to)}</code><code class="packet-from">${binaryAddress(message.from)}</code><code class="packet-text">${binaryText(message.text)}</code></div>` : ''}</div>`;
}
function messageList(messages = state.messages, showBinary = state?.settings?.showBinary) {
  if (!messages?.length) return '<div class="empty">Noch keine Nachrichten. Die Leitungen warten.</div>';
  return `<div class="messages">${[...messages].reverse().map(message => `<div class="message-card">${messageContent(message, showBinary)}<div class="message-meta"><span class="route">${message.path?.map(router => `R${router}`).join(' · ') || 'lokal'}</span></div></div>`).join('')}</div>`;
}
function studentMessageList(messages, preview = false) {
  if (!messages?.length) return '<div class="empty">Noch keine Nachrichten. Die Leitungen warten.</div>';
  const read = preview ? new Set(messages.map(message => message.id)) : storedMessageIds('read');
  const answered = new Set(messages.filter(message => message.from === me.address && message.replyTo).map(message => message.replyTo));
  const sortedMessages = [...messages].sort((a, b) => {
    const aUnread = a.to === me.address && !read.has(a.id);
    const bUnread = b.to === me.address && !read.has(b.id);
    if (aUnread !== bUnread) return aUnread ? -1 : 1;
    return new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime();
  });
  return `<div class="messages student-messages">${sortedMessages.map(message => { const incoming = message.to === me.address; const unread = incoming && !read.has(message.id); const hasAnswer = incoming && answered.has(message.id); return `<div class="message-card ${incoming ? 'incoming' : 'outgoing'} ${unread ? 'unread' : ''}" data-message-id="${esc(message.id)}">${messageContent(message, state?.settings?.showBinary)}<div class="message-meta"><span class="route">${message.path?.map(router => `R${router}`).join(' · ') || 'lokal'}</span></div><div class="message-footer"><span class="message-badge ${incoming ? 'received-badge' : 'sent-badge'}">${incoming ? 'empfangen' : 'gesendet'}</span>${unread ? '<span class="message-badge unread-badge">ungelesen</span>' : ''}${hasAnswer ? '<span class="message-badge answered-badge">beantwortet</span>' : ''}${incoming ? `<button type="button" class="button small reply-message" data-message-id="${esc(message.id)}" data-address="${esc(message.from)}" data-name="${esc(message.fromName)}">Antworten</button>` : ''}</div></div>`; }).join('')}</div>`;
}
function stageInfo(stage = state?.settings?.stage) {
  return {
    structured: { number: '1', title: 'Netzwerkspiel', short: 'Klasse 6 · Meister leiten weiter' },
    addressed: { number: '2', title: 'Adressen', short: 'Klasse 8 · Namen, Adressen, Routing' }
  }[stage] || { number: '?', title: 'Spielphase', short: '' };
}
function participantById(id) { return state.participants.find(participant => participant.id === id); }
function classicMessages() { return state.messages.filter(message => message.classic); }
function holderMessages(participantId) { return classicMessages().filter(message => message.currentHolderId === participantId && message.status !== 'delivered'); }
function holderText(message) { return `${message.status === 'delivered' ? 'Angekommen bei' : 'Jetzt bei'} ${esc(message.holder?.name || 'unbekannt')}`; }
function classicNote(message, compact = false) {
  if (!message.text) return `<div class="classic-note hidden-note"><span>✉</span><p>Den Inhalt sehen nur die, die den Brief in der Hand hatten.</p></div>`;
  return `<div class="classic-note structured-note ${compact ? 'compact' : ''}"><div><b>Von</b><span>${esc(message.noteFrom || '—')}</span></div><div><b>An</b><span>${esc(message.noteTo || '—')}</span></div><div class="note-text"><b>Text</b><span>${esc(message.text)}</span></div></div>`;
}
function classicRoute(message) {
  return `<div class="letter-route">${message.history.map((step, index) => `<span class="route-step ${index === message.history.length - 1 ? 'current' : ''}">${esc(step.name)}</span>${index < message.history.length - 1 ? '<i>→</i>' : ''}`).join('')}</div>`;
}
function classicOverview() {
  const positions = { 1: [50, 50], 2: [18, 20], 3: [82, 20], 4: [18, 80], 5: [82, 80] };
  const edges = links.map(([from, to]) => `<line x1="${positions[from][0]}" y1="${positions[from][1]}" x2="${positions[to][0]}" y2="${positions[to][1]}" />`).join('');
  const nodes = Object.entries(areas).map(([id, area]) => {
    const mediator = state.participants.find(participant => participant.router === Number(id) && participant.isMediator);
    const waiting = mediator ? holderMessages(mediator.id).length : 0;
    return `<div class="router-node overview-node ${waiting ? 'has-mail' : ''}" style="left:${positions[id][0]}%;top:${positions[id][1]}%"><div><b>${waiting ? '✉' : id}</b><span>${esc(area.name)}</span>${waiting ? `<em>${waiting}</em>` : ''}</div></div>`;
  }).join('');
  const rooms = Object.entries(areas).map(([id, area]) => {
    const members = state.participants.filter(participant => participant.router === Number(id));
    return `<article class="overview-room" style="--room-color:${area.color}"><header><strong>${esc(area.name)}</strong></header><div class="overview-people">${members.map(participant => { const mail = holderMessages(participant.id).length; return `<span class="overview-person ${participant.isMediator ? 'mediator' : ''}">${participant.isMediator ? '◆' : '•'} ${esc(participant.name)}${mail ? `<b title="Briefe bei dieser Person">✉ ${mail}</b>` : ''}</span>`; }).join('') || '<span class="overview-empty">noch leer</span>'}</div></article>`;
  }).join('');
  return `<div class="classic-overview"><div class="topology overview-map"><div class="topology-map"><svg class="topology-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${edges}</svg>${nodes}</div></div><div class="overview-rooms">${rooms}</div></div>`;
}
function forwardingTargets(message) {
  const localPeople = state.participants.filter(participant => participant.router === me.router && !participant.isMediator && participant.id !== me.id && participant.online);
  const linkedRouters = new Set(links.filter(edge => edge.includes(me.router)).flat().filter(router => router !== me.router));
  const linkedMediators = state.participants.filter(participant => participant.isMediator && linkedRouters.has(participant.router) && participant.online);
  const button = (participant, kind) => `<button type="button" class="forward-target ${kind}" data-message-id="${esc(message.id)}" data-target-id="${esc(participant.id)}"><span>${kind === 'master' ? '◆' : '●'}</span><strong>${esc(participant.name)}</strong><small>${kind === 'master' ? areas[participant.router].name : 'dein Raum'}</small></button>`;
  return `<div class="forward-panel"><div><h4>In deinem Raum</h4><div class="forward-buttons">${localPeople.map(person => button(person, 'person')).join('') || '<span class="no-targets">niemand online</span>'}</div></div><div><h4>Nachbarmeister</h4><div class="forward-buttons">${linkedMediators.map(master => button(master, 'master')).join('') || '<span class="no-targets">niemand online</span>'}</div></div></div>`;
}
function classicInbox() {
  const inbox = holderMessages(me.id);
  if (!inbox.length) return `<div class="empty">${me.isMediator ? 'Gerade wartet kein Brief.' : 'Bei dir liegt kein Brief.'}</div>`;
  return `<div class="classic-inbox">${inbox.map(message => `<article class="inbox-letter">${classicNote(message)}${classicRoute(message)}${me.isMediator ? forwardingTargets(message) : classicReplyId === message.id ? `<form id="classic-reply-form" class="play-form reply-form" data-message-id="${esc(message.id)}"><h3>Brief beantworten</h3><p>Antwort an <b>${esc(message.noteFrom)}</b></p><label>Deine Antwort<textarea id="classic-reply-text-${esc(message.id)}" rows="3" maxlength="1200" required></textarea></label><div class="letter-actions"><button type="submit" class="button primary">Antwort an meinen Meister geben</button><button type="button" class="button cancel-classic-reply">Abbrechen</button></div></form>` : `<div class="letter-actions"><button type="button" class="button primary reply-classic" data-message-id="${esc(message.id)}">Antworten</button><button type="button" class="button small deliver-classic" data-message-id="${esc(message.id)}">Ablegen</button><button type="button" class="button small return-master" data-message-id="${esc(message.id)}">Nicht für mich: zurück an Meister</button></div>`}</article>`).join('')}</div>`;
}
function classicActivity() {
  const relevant = classicMessages().filter(message => message.fromId === me.id || message.history.some(step => step.participantId === me.id));
  if (!relevant.length) return '<div class="empty">Noch keine Briefe.</div>';
  return `<div class="classic-activity">${[...relevant].reverse().map(message => `<article><div class="activity-head"><span>${message.currentHolderId === me.id && message.status !== 'delivered' ? 'Bei dir' : holderText(message)}</span><small>${message.history.length - 1} Schritte</small></div>${classicNote(message, true)}${classicRoute(message)}</article>`).join('')}</div>`;
}
function studentHead(extra = '') {
  const phase = stageInfo();
  const rule = state.settings.phase === 'paused' ? '<p class="play-status paused" role="status">⏸ Pause: Senden und Weiterleiten sind gerade gesperrt.</p>' : '';
  const storyHint = me.isMediator ? '' : '<p class="hint play-story-hint">Antworten zur Festgeschichte darfst du erfinden. Ein kurzer Satz pro Nachricht genügt.</p>';
  return `<div class="play-head"><div><span class="eyebrow">Phase ${phase.number} · ${esc(phase.title)}</span><h1>${esc(areas[me.router].name)} <span>/</span> ${esc(me.role)}</h1></div>${extra}</div>${rule}${storyHint}`;
}
function roleTask() {
  if (me.isMediator && state.settings.stage !== 'addressed') return '';
  if (!me.isMediator && state.myTaskCompleted) return '<section class="box play-assignment"><div class="box-head"><h2>Auftrag erledigt</h2></div><div class="play-task"><p>Du darfst jetzt eigene beliebige Nachrichten schreiben oder dir einen neuen Auftrag erzeugen lassen.</p><button type="button" class="button small" id="new-task">Neuen Auftrag erzeugen</button></div><p class="assignment-hint">Zum freien Schreiben nutzt du den Schreibbereich unten. Du kannst weiterhin alle angekommenen Briefe beantworten.</p></section>';
  const task = me.isMediator ? 'Beantworte Adressanfragen. Für andere Räume fragst du dort den Namensvermittler.' : state.myTask;
  return `<section class="box play-assignment"><div class="box-head"><h2>Dein Auftrag</h2></div><div class="play-task"><p>${task ? esc(task) : 'Gerade ist niemand erreichbar. Dein Auftrag kommt, sobald mehr Leute im Netz sind.'}</p>${task && !me.isMediator ? '<button type="button" class="button small" id="complete-task">Auftrag erledigt</button>' : ''}</div><p class="assignment-hint">Du kannst auch eigene Nachrichten senden und Briefe beantworten – unabhängig von deinem Auftrag.</p></section>`;
}
function bindNewTask() {
  clearInterval(taskTimer);
  const complete = $('#complete-task');
  if (complete) complete.onclick = () => send({ type: 'complete-task' });
  const button = $('#new-task'); if (!button) return;
  const update = () => { const left = Math.ceil((taskReadyAt - Date.now()) / 1000); button.disabled = left > 0; button.textContent = left > 0 ? `Neuen Auftrag erzeugen (${left} s)` : 'Neuen Auftrag erzeugen'; button.title = left > 0 ? 'Bis zum nächsten Auftrag kannst du eigene Nachrichten schreiben.' : ''; if (left <= 0) clearInterval(taskTimer); };
  update(); taskTimer = setInterval(update, 1000);
  button.onclick = () => { send({ type: 'new-task' }); };
}
function classicStudentMarkup() {
  const write = me.isMediator ? '' : `<section class="box play-write"><div class="box-head"><h2>Brief schreiben</h2><small>Von: ${esc(me.name)}</small></div><form id="classic-send-form" class="play-form"><p class="compose-hint">Schreibe an eine Person deiner Wahl – zu deinem Auftrag oder zu einem eigenen Thema.</p><label>An<input id="classic-to" maxlength="80" placeholder="z. B. Rechner" autocomplete="off" required></label><label>Text<textarea id="classic-text" rows="3" maxlength="1200" placeholder="Deine Nachricht …" required></textarea></label><button class="button primary" type="submit">An meinen Meister geben</button></form></section>`;
  const inboxCount = holderMessages(me.id).length;
  return `${studentHead()}${roleTask()}<div class="play-grid classic ${inboxCount ? 'mail-first' : ''}">${write}<section class="box play-inbox ${inboxCount ? 'has-mail' : ''}"><div class="box-head"><h2>${me.isMediator ? 'Briefe weiterleiten' : 'Briefe bei dir'}</h2><small>${inboxCount} wartend</small></div>${classicInbox()}</section><section class="box play-net"><div class="box-head"><h2>Das Schlossnetz</h2><small>✉ = Brief wartet</small></div>${classicOverview()}</section><section class="box play-log"><div class="box-head"><h2>Deine Briefwege</h2></div>${classicActivity()}</section></div>`;
}
function renderClassicStudent() {
  const inboxCount = holderMessages(me.id).length;
  if (inboxCount > (renderClassicStudent.lastCount ?? inboxCount)) toast(me.isMediator ? 'Ein Brief wartet auf dich.' : 'Ein Brief ist bei dir angekommen.');
  renderClassicStudent.lastCount = inboxCount;
  $('#student').innerHTML = classicStudentMarkup();
  bindNewTask();
  $('#classic-send-form')?.addEventListener('submit', event => { event.preventDefault(); submitMessage({ type: 'send-classic', noteTo: $('#classic-to').value, text: $('#classic-text').value }); });
  document.querySelectorAll('.forward-target').forEach(button => button.onclick = () => send({ type: 'forward-classic', messageId: button.dataset.messageId, targetId: button.dataset.targetId }));
  document.querySelectorAll('.deliver-classic').forEach(button => button.onclick = () => send({ type: 'deliver-classic', messageId: button.dataset.messageId }));
  document.querySelectorAll('.reply-classic').forEach(button => button.onclick = () => { classicReplyId = button.dataset.messageId; renderStudent(); document.getElementById(`classic-reply-text-${classicReplyId}`)?.focus(); });
  $('.cancel-classic-reply')?.addEventListener('click', () => { classicReplyId = null; renderStudent(); });
  $('#classic-reply-form')?.addEventListener('submit', event => { event.preventDefault(); const original = classicMessages().find(message => message.id === classicReplyId); if (original) submitMessage({ type: 'send-classic', noteTo: original.noteFrom, text: document.getElementById(`classic-reply-text-${original.id}`).value, replyTo: original.id }); });
  document.querySelectorAll('.return-master').forEach(button => { const mediator = state.participants.find(participant => participant.router === me.router && participant.isMediator); button.disabled = !mediator?.online; button.onclick = () => mediator && send({ type: 'forward-classic', messageId: button.dataset.messageId, targetId: mediator.id }); });
}
function roomList() {
  const members = state.participants.filter(participant => participant.router === me.router).sort((a, b) => (b.isMediator - a.isMediator) || a.address.localeCompare(b.address, 'de', { numeric: true }));
  return `<ul class="room-list">${members.map(participant => `<li class="${participant.isMediator ? 'mediator' : ''} ${participant.id === me.id ? 'self' : ''}"><span>${participant.isMediator ? '◆' : '•'} ${esc(participant.name)}${participant.id === me.id ? ' (du)' : ''}</span><code>${esc(participant.address)}</code></li>`).join('')}</ul>`;
}
function mediatorList() {
  return `<section class="box play-masters"><div class="box-head"><h2>Andere Namensvermittler</h2></div><ul class="room-list">${Object.entries(areas).filter(([router]) => Number(router) !== me.router).map(([router, area]) => { const mediator = state.participants.find(participant => participant.router === Number(router) && participant.isMediator); return `<li class="mediator ${mediator?.online ? '' : 'offline'}"><span>◆ ${esc(mediator?.name || area.mediator)} · ${esc(area.name)}</span><code>${mediator?.online ? esc(mediator.address) : 'offline'}</code></li>`; }).join('')}</ul></section>`;
}
function addressedStudentMarkup(preview = false) {
  const mine = state.messages.filter(message => message.to === me.address || message.from === me.address);
  const read = preview ? new Set(mine.map(message => message.id)) : storedMessageIds('read');
  const unread = mine.some(message => message.to === me.address && !read.has(message.id));
  return `${studentHead(`<div class="my-address"><small>Deine Adresse</small><b>${esc(me.address)}</b></div>`)}${roleTask()}<div class="play-grid addressed ${unread ? 'mail-first' : ''}"><section class="box play-write"><div class="box-head"><h2>Nachricht senden</h2><small>Von: ${esc(me.address)}</small></div><form id="send-form" class="play-form"><p class="compose-hint">Sende eine Nachricht zu deinem Auftrag oder zu einem eigenen Thema.</p><label>An (Adresse)<input id="to-address" placeholder="z. B. 3.74" autocomplete="off" required /></label><label>Nachricht<textarea id="message-text" rows="3" maxlength="1200" placeholder="Deine Nachricht …" required></textarea></label><p id="reply-context" class="reply-context ${replyTargetId ? '' : 'hidden'}">Du antwortest auf eine Nachricht.</p><button class="button primary" type="submit">Senden</button></form></section><div class="play-side"><section class="box play-room"><div class="box-head"><h2>Dein Raum</h2><small>Router ${me.router}</small></div>${roomList()}</section>${me.isMediator ? mediatorList() : ''}</div><section class="box play-log"><div class="box-head"><h2>Deine Nachrichten</h2><small>${mine.length}</small></div>${studentMessageList(mine, preview)}</section></div>`;
}
function renderStudentContent() {
  mode = 'student'; show('student');
  if (state.settings.stage !== 'addressed') return renderClassicStudent();
  $('#student').innerHTML = addressedStudentMarkup();
  document.querySelectorAll('.reply-message').forEach(button => button.onclick = () => { markMessageRead(button.dataset.messageId); replyTargetId = button.dataset.messageId; $('#to-address').value = button.dataset.address; $('#reply-context').classList.remove('hidden'); $('#message-text').focus(); });
  document.querySelectorAll('.student-messages .incoming').forEach(card => card.onclick = event => { if (!event.target.closest('button')) markMessageRead(card.dataset.messageId); });
  bindNewTask();
  $('#send-form').onsubmit = event => { event.preventDefault(); submitMessage({ type: 'send', to: $('#to-address').value, text: $('#message-text').value, encoding: state.settings.encoding, replyTo: replyTargetId }); };
}
function closeParticipantView() {
  viewedParticipantId = null;
  $('#participant-screen-modal')?.remove();
  document.body.classList.remove('presenting-role');
  $('#teacher').inert = false;
  $('#presentation-role')?.focus({ preventScroll: true });
}
function teacherStageControl() {
  const current = state.settings.stage;
  return `<section class="stage-control"><div><span class="eyebrow">SPIELABLAUF</span><strong>Zwei Phasen, gleiche Rollen</strong></div><div class="stage-buttons">${['structured', 'addressed'].map(stage => { const phase = stageInfo(stage); return `<button class="stage-button ${current === stage ? 'active' : ''}" data-stage="${stage}" aria-pressed="${current === stage}"><b>${phase.number}</b><span>${esc(phase.title)}</span><small>${esc(phase.short)}</small></button>`; }).join('')}</div></section>`;
}
function bindTeacherStageControl() {
  document.querySelectorAll('.stage-button').forEach(button => button.onclick = () => {
    if (button.dataset.stage === state.settings.stage) return;
    send({ type: 'settings', stage: button.dataset.stage });
    toast(`Phase ${stageInfo(button.dataset.stage).number} wird geöffnet.`);
  });
}
function teacherClassicLog() {
  const messages = classicMessages();
  if (!messages.length) return '<div class="empty">In dieser Phase wurden noch keine Briefe geschrieben.</div>';
  return `<div class="teacher-classic-log">${[...messages].reverse().map(message => `<article><div class="activity-head"><span>${holderText(message)}</span><small>${message.history.length - 1} Schritte</small></div>${classicNote(message, true)}${classicRoute(message)}</article>`).join('')}</div>`;
}
function renderClassicTeacher() {
  const phase = stageInfo();
  const online = state.participants.filter(participant => participant.online).length;
  const waiting = classicMessages().filter(message => participantById(message.currentHolderId)?.isMediator).length;
  $('#teacher').innerHTML = `<div class="workspace-head"><div><div class="eyebrow">LEHRERANSICHT · PHASE ${phase.number}</div><h1>Palastnetzwerk <span style="color:#a5b4b3">/</span> ${esc(phase.title)}</h1><p>Die Schülergeräte öffnen <a href="${esc(info.studentUrl)}" target="_blank">${esc(info.studentUrl)}</a>.</p></div><div class="workspace-head-actions"><a class="button small" href="${esc(info.guideUrl)}" target="_blank">Schüler-Anleitung</a><button class="button small" id="copy-student-link">Link kopieren</button><button class="button small" id="new-round">Neue Runde</button></div></div>${teacherStageControl()}<div class="teacher-link-box"><div><span class="eyebrow">LINK FÜR DIE KLASSE</span><strong>${esc(info.studentUrl)}</strong><small>Alle Geräte treten derselben Unterrichtsrunde bei.</small></div><button class="button primary" id="copy-student-link-2">Link kopieren</button></div><div class="box"><div class="box-head"><h2>Beobachtbare Netzaktivität</h2><small>Keine Route wird vorgegeben</small></div>${classicOverview()}<div class="stat-row"><div class="stat"><b>${online}</b><span>online</span></div><div class="stat"><b>${classicMessages().length}</b><span>Briefe</span></div><div class="stat"><b>${waiting}</b><span>bei Meistern</span></div></div></div><div class="teacher-grid" style="margin-top:20px"><div class="box"><div class="box-head"><h2>Teilnehmende</h2><small>${online} online</small></div>${participantList(true)}</div><div class="box"><div class="box-head"><h2>Briefwege dieser Phase</h2><small>${classicMessages().length} sichtbar</small></div>${teacherClassicLog()}</div></div>`;
  const linkEditor = document.querySelector('.teacher-link-box > div');
  linkEditor.insertAdjacentHTML('afterbegin', `<label>LAN-IP oder Rechnername<select id="student-host">${hostOptions()}</select></label>`);
  linkEditor.insertAdjacentHTML('beforeend', `<small>Automatisch gefunden: ${esc((info.serverIps || []).map(item => `${item.address} (${item.name})`).join(' · ') || 'keine LAN-Adresse')}</small>`);
  $('#copy-student-link-2').insertAdjacentHTML('beforebegin', '<button class="button" id="update-student-link">Aktualisieren</button>');
  bindTeacherStageControl();
  $('#copy-student-link').onclick = () => copyText(info.studentUrl);
  $('#copy-student-link-2').onclick = () => copyText(info.studentUrl);
  $('#update-student-link').onclick = () => applyStudentHost($('#student-host').value);
  $('#new-round').onclick = newRound;
  document.querySelectorAll('.remove').forEach(button => button.onclick = () => send({ type: 'remove', id: button.dataset.id }));
}
function participantOptions(selectedId = '') {
  return Object.entries(areas).map(([router, area]) => {
    const participants = state.participants.filter(participant => participant.router === Number(router));
    return participants.length ? `<optgroup label="${esc(area.name)}">${participants.map(participant => `<option value="${esc(participant.id)}" ${participant.id === selectedId ? 'selected' : ''}>${esc(participant.role)}${participant.isMediator ? ` · ${esc(mediatorLabel(participant.gender))}` : ''}</option>`).join('')}</optgroup>` : '';
  }).join('');
}
function openParticipantView(id) {
  if (!id) return;
  viewedParticipantId = id;
  send({ type: 'participant-view', id });
}
function participantScreenMarkup(participant, viewState) {
  // Dieselben Ansichten wie auf der Schülerseite, nur HTML erzeugen: keine Ereignisse, Timer oder Schreibaktionen.
  const previous = { me, state, replyTargetId, classicReplyId };
  try {
    me = participant; state = viewState; replyTargetId = null; classicReplyId = null;
    return state.settings.stage === 'addressed' ? addressedStudentMarkup(true) : classicStudentMarkup();
  } finally {
    ({ me, state, replyTargetId, classicReplyId } = previous);
  }
}
function renderParticipantView(data) {
  const participant = data.participant;
  const viewState = data.state;
  const current = $('#participant-screen-modal');
  const sameScreen = current?.dataset.participantId === participant.id && current?.dataset.stage === viewState.settings.stage;
  const scrollTop = sameScreen ? current.querySelector('.participant-screen-dialog').scrollTop : 0;
  const focusedId = current?.contains(document.activeElement) ? document.activeElement.id : null;
  const screen = participantScreenMarkup(participant, viewState);
  current?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="participant-screen-modal" id="participant-screen-modal" data-participant-id="${esc(participant.id)}" data-stage="${esc(viewState.settings.stage)}"><div class="participant-screen-backdrop"></div><section class="participant-screen-dialog" role="dialog" aria-modal="true" aria-labelledby="participant-screen-title"><div class="participant-screen-head"><div><div class="eyebrow">BESPRECHUNG · PHASE ${stageInfo(viewState.settings.stage).number} · LIVE · NUR ANSEHEN</div><h2 id="participant-screen-title">Rollenansicht</h2><label>Rolle anzeigen<select id="presented-role">${participantOptions(participant.id)}</select></label></div><button class="button" id="close-participant-screen">Zur Lehreransicht</button></div><p class="presentation-note">Aufträge, Briefe und Netzansicht dieser Rolle. Ungesendete Entwürfe und persönliche Lesemarkierungen werden nicht übertragen.</p><div class="participant-screen-content"><fieldset disabled class="presentation-screen" id="role-presentation-screen">${screen}</fieldset></div></section></div>`);
  document.body.classList.add('presenting-role');
  $('#teacher').inert = true;
  $('#close-participant-screen').onclick = closeParticipantView;
  $('#presented-role').onchange = event => openParticipantView(event.target.value);
  $('.participant-screen-backdrop').onclick = closeParticipantView;
  if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });
  $('#participant-screen-modal .participant-screen-dialog').scrollTop = scrollTop;
  if (!sameScreen) $('#presented-role').focus({ preventScroll: true });
}
function renderTeacherContent() {
  mode = 'teacher'; show('teacher');
  if (state.settings.stage !== 'addressed') return renderClassicTeacher();
  const online = state.participants.filter(participant => participant.online).length;
  $('#teacher').innerHTML = `<div class="workspace-head"><div><div class="eyebrow">LEHRERANSICHT · LIVE-MONITOR</div><h1>Palastnetzwerk <span style="color:#a5b4b3">/</span> Unterrichtsrunde</h1><p>Die Schülergeräte öffnen <a href="${esc(info.studentUrl)}" target="_blank">${esc(info.studentUrl)}</a>.</p></div><div class="workspace-head-actions"><a class="button small" href="${esc(info.guideUrl)}" target="_blank">Schüler-Anleitung</a><button class="button small" id="copy-student-link">Link kopieren</button><button class="button small" id="new-round">Neue Runde</button></div></div><div class="teacher-link-box"><div><span class="eyebrow">LINK FÜR DIE KLASSE</span><strong>${esc(info.studentUrl)}</strong><small>Keine Eingabe eines Raumcodes erforderlich.</small></div><button class="button primary" id="copy-student-link-2">Link kopieren</button></div><div class="teacher-grid"><div><div class="box"><div class="box-head"><h2>Netzwerk-Topologie</h2><small>5 Router · 5 Verbindungen</small></div>${topology()}<div class="stat-row"><div class="stat"><b>${online}</b><span>online</span></div><div class="stat"><b>${state.participants.length}</b><span>rollen</span></div><div class="stat"><b>${state.messages.length}</b><span>nachrichten</span></div></div></div><div class="box" style="margin-top:20px"><div class="box-head"><h2>Nachrichtenanzeige</h2><small>Lehrersteuerung</small></div><div class="control-grid"><label class="binary-toggle"><input type="checkbox" id="show-binary" ${state.settings.showBinary ? 'checked' : ''}> Binärdarstellung anzeigen</label></div></div></div><div><div class="box"><div class="box-head"><h2>Teilnehmende</h2><small>${online} online</small></div>${participantList(true)}</div><div class="box" style="margin-top:20px"><div class="box-head"><h2>Live-Nachrichtenlog</h2><small>Lehreransicht</small></div>${messageList()}</div></div></div>`;
  const linkEditor = document.querySelector('.teacher-link-box > div');
  $('#teacher .workspace-head').insertAdjacentHTML('afterend', teacherStageControl());
  bindTeacherStageControl();
  linkEditor.insertAdjacentHTML('afterbegin', `<label>LAN-IP oder Rechnername<select id="student-host">${hostOptions()}</select></label>`);
  linkEditor.insertAdjacentHTML('beforeend', `<small>Automatisch gefunden: ${esc((info.serverIps || []).map(item => `${item.address} (${item.name})`).join(' · ') || 'keine LAN-Adresse')}</small>`);
  document.querySelector('#copy-student-link-2').insertAdjacentHTML('beforebegin', '<button class="button" id="update-student-link">Aktualisieren</button>');
  $('#copy-student-link').onclick = () => copyText(info.studentUrl); $('#copy-student-link-2').onclick = () => copyText(info.studentUrl); $('#update-student-link').onclick = () => applyStudentHost($('#student-host').value); $('#new-round').onclick = newRound; document.querySelectorAll('.remove').forEach(button => button.onclick = () => send({ type: 'remove', id: button.dataset.id }));
  $('#show-binary').onchange = () => send({ type: 'settings', showBinary: $('#show-binary').checked });
}
async function newRound() { if (!confirm('Neue Runde starten? Alle Rollen und Nachrichten der aktuellen Runde werden zurückgesetzt.')) return; try { closeParticipantView(); const result = await api('/api/session', { method: 'POST' }); info = result.info; state = info.session; connectTeacher(state.code); } catch (error) { toast(error.message, true); } }

function captureView(root) {
  const active = document.activeElement;
  return {
    fields: Object.fromEntries([...root.querySelectorAll('input[id]:not([type="checkbox"]), textarea[id], select[id]')].map(field => [field.id, field.value])),
    opened: [...root.querySelectorAll('details[open][data-learning]')].map(detail => detail.dataset.learning),
    focus: root.contains(active) ? active.id : null,
    start: active?.selectionStart,
    end: active?.selectionEnd
  };
}
function restoreView(root, view) {
  for (const [id, value] of Object.entries(view.fields || {})) {
    const field = document.getElementById(id);
    if (field && root.contains(field)) field.value = value;
  }
  root.querySelectorAll('details[data-learning]').forEach(detail => { detail.open = (view.opened || []).includes(detail.dataset.learning); });
  const field = document.getElementById(view.focus);
  if (field && root.contains(field)) {
    field.focus({ preventScroll: true });
    if (view.start != null && typeof field.setSelectionRange === 'function') {
      try { field.setSelectionRange(view.start, view.end); } catch { /* select inputs have no text selection */ }
    }
  }
}
function submitMessage(data) {
  if (pendingSend) return;
  if (send(data)) {
    pendingSend = { ...data, stage: state.settings.stage };
    document.querySelectorAll('#student form button[type="submit"]').forEach(button => { button.disabled = true; });
  }
}
function finishSend() {
  if (!pendingSend) return;
  const sent = pendingSend;
  pendingSend = null;
  const textId = sent.stage === 'addressed' ? 'message-text' : sent.replyTo ? `classic-reply-text-${sent.replyTo}` : 'classic-text';
  if (drafts[sent.stage]?.fields[textId] === sent.text) drafts[sent.stage].fields[textId] = '';
  const field = document.getElementById(textId);
  if (state.settings.stage === sent.stage && field?.value === sent.text) {
    field.value = '';
    const to = sent.stage === 'structured' && sent.replyTo ? null : document.getElementById(sent.stage === 'addressed' ? 'to-address' : 'classic-to');
    if (to) to.value = '';
    if (drafts[sent.stage]?.fields) drafts[sent.stage].fields[to?.id] = '';
  }
  if (sent.stage === 'addressed') replyTargetId = null;
  if (sent.stage === 'structured' && sent.replyTo === classicReplyId) classicReplyId = null;
  if (mode === 'student') renderStudent();
}
function renderStudent() {
  const root = $('#student');
  const previousStage = root.dataset.stage;
  if (previousStage) drafts[previousStage] = captureView(root);
  renderStudentContent();
  root.dataset.stage = state.settings.stage;
  const phase = state.settings.phase;
  restoreView(root, drafts[state.settings.stage] || {});
  root.querySelectorAll('form button[type="submit"]').forEach(button => { button.disabled = phase === 'paused' || Boolean(pendingSend); });
  if (phase === 'paused') root.querySelectorAll('.forward-target, .return-master').forEach(button => { button.disabled = true; });
}
function readinessNotes() {
  const online = state.participants.filter(participant => participant.online);
  const missingMasters = Object.entries(areas).filter(([router]) => online.some(participant => participant.router === Number(router)) && !online.some(participant => participant.router === Number(router) && participant.isMediator)).map(([, area]) => area.name);
  const waiting = state.workersWithoutTask || 0;
  return `<ul class="readiness"><li>${missingMasters.length ? `Ohne Meister: ${esc(missingMasters.join(', '))}. Mitarbeitende dort sind nicht erreichbar und bekommen keinen Auftrag.` : 'Jeder besetzte Bereich hat einen Meister.'}</li><li>${waiting ? `${waiting} Mitarbeitende warten noch auf einen Auftrag, weil niemand für sie erreichbar ist.` : 'Alle Mitarbeitenden haben einen Auftrag mit erreichbarem Empfänger.'}</li><li>Die Aufträge entstehen automatisch aus den angemeldeten Rollen. Wenn alle angemeldet sind, einmal „Aufträge neu verteilen“ drücken, damit die Empfänger gleichmäßig verteilt sind.</li></ul>`;
}
function renderTeacher() {
  const root = $('#teacher');
  const view = captureView(root);
  renderTeacherContent();
  root.querySelector('.stage-control').insertAdjacentHTML('afterend', `<section class="role-presentation-controls" aria-label="Besprechung"><div><h2>Rollenansicht für die Besprechung</h2><p>Zeige Auftrag, Briefe und Netz aus Sicht einer angemeldeten Rolle.</p></div><label>Rolle auswählen<select id="presentation-role" ${state.participants.length ? '' : 'disabled'}>${state.participants.length ? participantOptions(viewedParticipantId) : '<option>Noch keine Rolle angemeldet</option>'}</select></label><button class="button primary" id="open-role-presentation" ${state.participants.length ? '' : 'disabled'}>Ansicht zeigen</button></section>`);
  $('#open-role-presentation').onclick = () => openParticipantView($('#presentation-role').value);
  root.querySelectorAll('.show-role').forEach(button => { button.onclick = () => openParticipantView(button.dataset.id); });
  const impulse = state.settings.stage === 'addressed' ? 'Wie wurde aus dem Namen eine Adresse (Namensvermittlung)? Wie kam die Nachricht danach ans Ziel (Routing)? Modellgrenze: Adressen wie 2.74 sind keine echten IP-Adressen, Briefe werden nicht in Pakete geteilt.' : 'Welche Angaben braucht ein Meister, um einen Brief weiterzuleiten? Wo entstehen Umwege oder Wartezeiten? Was fehlt noch, damit jeder Brief sicher ankommt?';
  root.querySelector('.stage-control').insertAdjacentHTML('afterend', `<div class="lesson-controls" aria-label="Simulation steuern"><button class="button ${state.settings.phase === 'paused' ? 'active' : ''}" data-phase="${state.settings.phase === 'paused' ? 'open' : 'paused'}" aria-pressed="${state.settings.phase === 'paused'}">${state.settings.phase === 'paused' ? 'Fortsetzen' : 'Pause'}</button><button class="button" id="redistribute-tasks">Aufträge neu verteilen</button></div><details class="teacher-notes" data-learning="teacher"><summary>Unterrichtshilfe</summary><p>Rahmengeschichte zum Vorlesen: Heute Abend feiert der König Geburtstag, alle bereiten das Fest vor. Und irgendwo im Schloss ist sein goldener Löffel verschwunden … Einige Aufträge fragen danach; am Ende kann die Klasse sammeln, wo er überall gesucht wurde.</p><p>Gesprächsimpuls: ${esc(impulse)}</p>${readinessNotes()}</details>`);
  $('#redistribute-tasks').onclick = () => { if (confirm('Alle Aufträge neu verteilen? Angefangene Aufträge werden ersetzt.')) send({ type: 'redistribute-tasks' }); };
  if (state.settings.showBinary) root.insertAdjacentHTML('beforeend', '<p class="encoding-note">Binär-Zusatz: Der Text wird in UTF-8 codiert, nicht allgemein in ASCII. Modelladressen sind keine echten IP-Adressen.</p>');
  root.querySelectorAll('[data-phase]').forEach(button => { button.onclick = () => send({ type: 'settings', phase: button.dataset.phase }); });
  restoreView(root, view);
}

document.addEventListener('keydown', event => { if (event.key === 'Escape' && viewedParticipantId) closeParticipantView(); });
bootstrap();
