const { spawn } = require('child_process');
const assert = require('assert');

const port = 8091;
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['server.js'], {
  cwd: require('path').join(__dirname, '..'),
  env: { PORT: String(port), TASK_WAIT_MS: '1500' },
  stdio: ['ignore', 'pipe', 'pipe']
});

function delay(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try { const response = await fetch(`${base}/api/info`); if (response.ok) return; } catch { /* retry */ }
    await delay(100);
  }
  throw new Error('Testserver wurde nicht erreichbar.');
}
function socketClient() {
  const socket = new WebSocket(`ws://127.0.0.1:${port}`);
  const queued = [];
  const waiters = [];
  socket.addEventListener('message', event => {
    const data = JSON.parse(event.data);
    const match = waiters.findIndex(waiter => waiter.predicate(data));
    if (match >= 0) waiters.splice(match, 1)[0].resolve(data); else queued.push(data);
  });
  return {
    socket,
    ready: new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); }),
    send(data) { socket.send(JSON.stringify(data)); },
    discard(predicate) {
      for (let index = queued.length - 1; index >= 0; index -= 1) {
        if (predicate(queued[index])) queued.splice(index, 1);
      }
    },
    wait(predicate, timeout = 2500) {
      const match = queued.findIndex(predicate);
      if (match >= 0) return Promise.resolve(queued.splice(match, 1)[0]);
      return new Promise((resolve, reject) => {
        const waiter = { predicate, resolve };
        waiters.push(waiter);
        setTimeout(() => { const index = waiters.indexOf(waiter); if (index >= 0) waiters.splice(index, 1); reject(new Error('WebSocket-Antwort fehlt.')); }, timeout);
      });
    },
    close() { socket.close(); }
  };
}
async function join(code, router, role, gender = 'male') {
  const client = socketClient(); await client.ready;
  client.send({ type: 'join', code, router, role, gender });
  const joined = await client.wait(message => message.type === 'joined');
  client.me = joined.me;
  return client;
}

(async () => {
  const clients = [];
  try {
    await waitForServer();
    const created = await fetch(`${base}/api/session`, { method: 'POST' }).then(response => response.json());
    const code = created.code;
    const teacher = socketClient(); clients.push(teacher); await teacher.ready; teacher.send({ type: 'teacher', code }); await teacher.wait(message => message.type === 'teacher-ready');
    const kitchenMaster = await join(code, 1, 'Küchenmeister'); clients.push(kitchenMaster);
    const cook = await join(code, 1, 'Koch'); clients.push(cook);
    const bakeryMaster = await join(code, 2, 'Bäckermeister'); clients.push(bakeryMaster);
    const buyer = await join(code, 2, 'Einkäufer'); clients.push(buyer);

    // Auftragsgenerator: Ziel ist eine erreichbare Person, nie man selbst, nie ein Meister.
    let cookState = await cook.wait(message => message.type === 'state' && message.state.myTask);
    assert.match(cookState.state.myTask, /den Einkäufer/);
    assert.ok(cookState.state.myTaskWait > 0, 'Nach einem neuen Auftrag läuft die Wartezeit.');
    const firstTask = cookState.state.myTask;
    cook.send({ type: 'new-task' });
    await cook.wait(message => message.type === 'error' && /Auftrag erledigt/.test(message.error));
    cook.send({ type: 'complete-task' });
    const completedTask = await cook.wait(message => message.type === 'state' && message.state.myTaskCompleted);
    assert.equal(completedTask.state.myTask, firstTask, 'Erledigen erzeugt keinen neuen Auftrag.');
    cook.send({ type: 'new-task' });
    await cook.wait(message => message.type === 'error' && /erst in/.test(message.error));
    teacher.send({ type: 'settings', phase: 'paused' });
    const completedInPause = await cook.wait(message => message.type === 'state' && message.state.settings.phase === 'paused');
    assert.equal(completedInPause.state.myTaskCompleted, true, 'Der freie Modus bleibt bei Aktualisierungen erhalten.');
    teacher.send({ type: 'settings', phase: 'open' });
    await teacher.wait(message => message.type === 'state' && message.state.settings.phase === 'open');
    await delay(1600);
    cook.discard(() => true);
    cook.send({ type: 'new-task' });
    cookState = await cook.wait(message => message.type === 'state' && message.state.myTask && !message.state.myTaskCompleted);
    assert.match(cookState.state.myTask, /den Einkäufer/, 'Ist nur ein Ziel erreichbar, bleibt es dieses Ziel.');
    assert.notEqual(cookState.state.myTask, firstTask, 'Ein neuer Auftrag verwendet ein anderes Thema.');
    const calculator = await join(code, 3, 'Rechner', 'female'); clients.push(calculator);
    assert.equal((await fetch(`${base}/api/session/${code}`).then(r => r.json())).participants.length, 5);
    calculator.discard(() => true);
    const treasuryMaster = await join(code, 3, 'Kämmereimeister'); clients.push(treasuryMaster);
    const calcState = await calculator.wait(message => message.type === 'state' && message.state.myTask);
    assert.match(calcState.state.myTask, /den (Koch|Einkäufer)/, 'Erst mit eigenem Meister gibt es einen Auftrag.');
    const initialAddresses = new Map(clients.filter(client => client.me).map(client => [client.me.id, client.me.address]));
    assert.equal(new Set(initialAddresses.values()).size, initialAddresses.size, 'Alle vollständigen Adressen sind eindeutig.');
    for (const client of clients.filter(client => client.me)) {
      const [router, slot] = client.me.address.split('.').map(Number);
      assert.equal(router, client.me.router, 'Die erste Zahl bezeichnet weiterhin den Raum.');
      assert.ok(Number.isInteger(slot) && slot >= 0 && slot <= 100, 'Teilnehmer und Meister haben Nummern von 0 bis 100.');
    }
    const buyerState = await buyer.wait(message => message.type === 'state' && message.state.myTask);
    assert.ok(/den Koch|die Rechnerin/.test(buyerState.state.myTask));

    cook.send({ type: 'send-classic', text: 'Ohne Empfänger' });
    await cook.wait(message => message.type === 'error' && /Empfänger/.test(message.error));
    cook.send({ type: 'send-classic', noteTo: 'Einkäufer', text: 'Wie viel Geld ist da?' });
    await cook.wait(message => message.type === 'action-ok');
    let view = await teacher.wait(message => message.type === 'state' && message.state.messages.length === 1);
    let letter = view.state.messages[0];
    assert.equal(letter.stage, 'structured');
    assert.equal(letter.noteFrom, cook.me.name);
    assert.equal(letter.currentHolderId, kitchenMaster.me.id);

    teacher.send({ type: 'participant-view', id: kitchenMaster.me.id });
    const masterPreview = await teacher.wait(message => message.type === 'participant-view' && message.participant.id === kitchenMaster.me.id);
    assert.equal(masterPreview.state.settings.stage, 'structured');
    assert.equal(masterPreview.state.messages[0].text, 'Wie viel Geld ist da?', 'Die Meisteransicht zeigt den Brief, den der Meister in der Hand hat.');
    teacher.send({ type: 'participant-view', id: calculator.me.id });
    const otherPreview = await teacher.wait(message => message.type === 'participant-view' && message.participant.id === calculator.me.id);
    assert.equal(otherPreview.state.messages[0].text, '', 'Auch die Vorschau wahrt die Sichtbarkeit der gewählten Rolle.');
    assert.ok(otherPreview.state.myTask, 'Die Rollenansicht enthält den individuellen Auftrag.');
    assert.equal((await fetch(`${base}/api/session/${code}`).then(response => response.json())).messages[0].currentHolderId, kitchenMaster.me.id, 'Ansehen leitet keinen Brief weiter.');

    teacher.send({ type: 'settings', phase: 'paused', showTasks: false, encoding: 'binary' });
    await teacher.wait(message => message.type === 'state' && message.state.settings.phase === 'paused');
    cook.send({ type: 'send-classic', text: 'Darf in der Pause nicht gesendet werden' });
    await cook.wait(message => message.type === 'error' && /Denkpause/.test(message.error));
    kitchenMaster.send({ type: 'forward-classic', messageId: letter.id, targetId: bakeryMaster.me.id });
    await kitchenMaster.wait(message => message.type === 'error' && /Denkpause/.test(message.error));
    const paused = await fetch(`${base}/api/session/${code}`).then(response => response.json());
    assert.equal(paused.messages.length, 1);
    assert.equal(paused.messages[0].currentHolderId, kitchenMaster.me.id);
    teacher.discard(message => message.type === 'state');
    teacher.send({ type: 'settings', phase: 'open' });
    const resumed = await teacher.wait(message => message.type === 'state' && message.state.settings.phase === 'open');
    assert.equal(resumed.state.settings.showTasks, false, 'Einzelne Einstellungen dürfen andere nicht zurücksetzen.');
    assert.equal(resumed.state.settings.encoding, 'binary');

    kitchenMaster.send({ type: 'forward-classic', messageId: letter.id, targetId: bakeryMaster.me.id });
    await kitchenMaster.wait(message => message.type === 'action-ok');
    view = await teacher.wait(message => message.type === 'state' && message.state.messages[0]?.currentHolderId === bakeryMaster.me.id);
    letter = view.state.messages[0];
    bakeryMaster.send({ type: 'forward-classic', messageId: letter.id, targetId: buyer.me.id });
    await bakeryMaster.wait(message => message.type === 'action-ok');
    view = await teacher.wait(message => message.type === 'state' && message.state.messages[0]?.currentHolderId === buyer.me.id);
    assert.equal(view.state.messages[0].status, 'with-person');
    kitchenMaster.send({ type: 'deliver-classic', messageId: letter.id });
    await kitchenMaster.wait(message => message.type === 'error');
    buyer.send({ type: 'deliver-classic', messageId: letter.id });
    await buyer.wait(message => message.type === 'action-ok');
    view = await teacher.wait(message => message.type === 'state' && message.state.messages[0]?.status === 'delivered');
    buyer.send({ type: 'forward-classic', messageId: letter.id, targetId: bakeryMaster.me.id });
    await buyer.wait(message => message.type === 'error' && /nicht mehr bei dir/.test(message.error));

    // Antworten bleiben bis zum erfolgreichen Senden beim Empfänger.
    cook.send({ type: 'send-classic', noteTo: buyer.me.name, text: 'Eine freie Frage außerhalb des Auftrags' });
    await cook.wait(message => message.type === 'action-ok');
    view = await teacher.wait(message => message.type === 'state' && message.state.messages.some(entry => entry.text === 'Eine freie Frage außerhalb des Auftrags'));
    const question = view.state.messages.find(entry => entry.text === 'Eine freie Frage außerhalb des Auftrags');
    kitchenMaster.send({ type: 'forward-classic', messageId: question.id, targetId: bakeryMaster.me.id });
    await kitchenMaster.wait(message => message.type === 'action-ok');
    bakeryMaster.send({ type: 'forward-classic', messageId: question.id, targetId: buyer.me.id });
    await bakeryMaster.wait(message => message.type === 'action-ok');
    buyer.send({ type: 'send-classic', noteTo: cook.me.name, text: '', replyTo: question.id });
    await buyer.wait(message => message.type === 'error' && /schreibe etwas/.test(message.error));
    teacher.send({ type: 'settings', phase: 'paused' });
    await teacher.wait(message => message.type === 'state' && message.state.settings.phase === 'paused');
    buyer.send({ type: 'send-classic', noteTo: cook.me.name, text: 'Antwort in Pause', replyTo: question.id });
    await buyer.wait(message => message.type === 'error' && /Denkpause/.test(message.error));
    const beforeReply = await fetch(`${base}/api/session/${code}`).then(response => response.json());
    assert.equal(beforeReply.messages.find(entry => entry.id === question.id).status, 'with-person');
    teacher.send({ type: 'settings', phase: 'open' });
    await teacher.wait(message => message.type === 'state' && message.state.settings.phase === 'open');
    buyer.send({ type: 'send-classic', noteTo: 'Ignorierter Empfänger', text: 'Hier ist meine Antwort.', replyTo: question.id });
    await buyer.wait(message => message.type === 'action-ok');
    view = await teacher.wait(message => message.type === 'state' && message.state.messages.some(entry => entry.replyTo === question.id));
    const answer = view.state.messages.find(entry => entry.replyTo === question.id);
    assert.equal(answer.noteTo, cook.me.name, 'Die Antwort geht an den ursprünglichen Absender.');
    assert.equal(answer.currentHolderId, bakeryMaster.me.id);
    assert.equal(view.state.messages.find(entry => entry.id === question.id).status, 'delivered');
    buyer.send({ type: 'send-classic', noteTo: cook.me.name, text: 'Zweite Antwort', replyTo: question.id });
    await buyer.wait(message => message.type === 'error' && /nicht mehr bei dir/.test(message.error));
    bakeryMaster.send({ type: 'forward-classic', messageId: answer.id, targetId: kitchenMaster.me.id });
    await bakeryMaster.wait(message => message.type === 'action-ok');
    kitchenMaster.send({ type: 'forward-classic', messageId: answer.id, targetId: cook.me.id });
    await kitchenMaster.wait(message => message.type === 'action-ok');
    await cook.wait(message => message.type === 'state' && message.state.messages.some(entry => entry.id === answer.id && entry.currentHolderId === cook.me.id && entry.text === 'Hier ist meine Antwort.'));

    teacher.send({ type: 'settings', stage: 'explore' });
    await delay(150);
    const stillStructured = await fetch(`${base}/api/session/${code}`).then(response => response.json());
    assert.equal(stillStructured.settings.stage, 'structured', 'Die alte Phase explore gibt es nicht mehr.');

    teacher.send({ type: 'settings', stage: 'addressed' });
    const addressedState = await teacher.wait(message => message.type === 'state' && message.state.settings.stage === 'addressed');
    for (const participant of addressedState.state.participants) assert.equal(participant.address, initialAddresses.get(participant.id), 'Der Phasenwechsel ändert keine Adresse.');
    cook.send({ type: 'send', to: buyer.me.address, text: 'Adressierte Testnachricht' });
    const delivered = await buyer.wait(message => message.type === 'message' && message.direction === 'received');
    assert.equal(delivered.message.stage, 'addressed');
    assert.deepEqual(delivered.message.path, [1, 2]);

    teacher.send({ type: 'participant-view', id: buyer.me.id });
    const addressedPreview = await teacher.wait(message => message.type === 'participant-view' && message.participant.id === buyer.me.id);
    assert.equal(addressedPreview.state.settings.stage, 'addressed');
    assert.ok(addressedPreview.state.participants.every(participant => participant.router === buyer.me.router));
    assert.equal(addressedPreview.state.messages.length, 1);
    assert.equal(addressedPreview.state.messages[0].text, 'Adressierte Testnachricht');
    teacher.send({ type: 'participant-view', id: treasuryMaster.me.id });
    const mediatorPreview = await teacher.wait(message => message.type === 'participant-view' && message.participant.id === treasuryMaster.me.id);
    assert.ok(mediatorPreview.state.participants.some(participant => participant.router !== treasuryMaster.me.router && participant.isMediator));
    assert.equal(mediatorPreview.state.messages.length, 0, 'Fremde adressierte Nachrichten stehen nicht in der Vorschau eines Namensvermittlers.');

    teacher.send({ type: 'settings', phase: 'paused' });
    await teacher.wait(message => message.type === 'state' && message.state.settings.phase === 'paused');
    cook.send({ type: 'send', to: buyer.me.address, text: 'Gesperrt' });
    await cook.wait(message => message.type === 'error' && /Denkpause/.test(message.error));
    const addressedPause = await fetch(`${base}/api/session/${code}`).then(response => response.json());
    assert.equal(addressedPause.messages.length, 1);
    teacher.send({ type: 'settings', phase: 'open' });
    await teacher.wait(message => message.type === 'state' && message.state.settings.phase === 'open');
    cook.send({ type: 'send', to: buyer.me.address, text: 'Nach Freigabe' });
    await buyer.wait(message => message.type === 'message' && message.message.text === 'Nach Freigabe');

    // Die Lehrkraft kann eine festhängende Rolle freigeben; Schüler dürfen das nicht.
    cook.send({ type: 'remove', id: bakeryMaster.me.id });
    await cook.wait(message => message.type === 'error' && /Nur die Lehrkraft/.test(message.error));
    const duplicate = socketClient(); clients.push(duplicate); await duplicate.ready;
    duplicate.send({ type: 'join', code, router: 2, role: 'Bäckermeister' });
    await duplicate.wait(message => message.type === 'error' && /bereits vergeben/.test(message.error));
    for (const stage of ['addressed', 'structured']) {
      teacher.send({ type: 'settings', stage });
      await teacher.wait(message => message.type === 'state' && message.state.settings.stage === stage);
      const current = await fetch(`${base}/api/session/${code}`).then(response => response.json());
      const master = current.participants.find(participant => participant.roleKey === 'Bäckermeister');
      const masterClient = clients.find(client => client.me?.id === master.id);
      teacher.discard(() => true);
      const closed = new Promise(resolve => masterClient.socket.addEventListener('close', resolve, { once: true }));
      teacher.send({ type: 'remove', id: master.id });
      await masterClient.wait(message => message.type === 'removed');
      const freed = await teacher.wait(message => message.type === 'state' && !message.state.participants.some(participant => participant.id === master.id));
      await teacher.wait(message => message.type === 'action-ok' && /Rolle freigegeben/.test(message.message));
      await closed;
      assert.equal(freed.state.participants.length, current.participants.length - 1);
      assert.equal(freed.state.messages.length, current.messages.length, 'Die Briefe der Runde bleiben erhalten.');
      const picker = await fetch(`${base}/api/session/current`).then(response => response.json());
      assert.ok(!picker.participants.some(participant => participant.role === 'Bäckermeister'), 'Die Rolle ist in der Rollenliste sofort frei.');
      const rejoined = await join(code, 2, 'Bäckermeister'); clients.push(rejoined);
      assert.notEqual(rejoined.me.id, master.id, 'Die neue Anmeldung ist unabhängig von der alten Verbindung.');
      const after = await fetch(`${base}/api/session/${code}`).then(response => response.json());
      assert.equal(after.participants.filter(participant => participant.roleKey === 'Bäckermeister').length, 1);
      for (const participant of current.participants.filter(participant => participant.id !== master.id)) {
        assert.equal(after.participants.find(other => other.id === participant.id)?.address, participant.address, 'Andere Anmeldungen bleiben unverändert.');
      }
      teacher.send({ type: 'remove', id: master.id });
      await teacher.wait(message => message.type === 'error' && /bereits frei/.test(message.error));
      const stillJoined = await fetch(`${base}/api/session/${code}`).then(response => response.json());
      assert.ok(stillJoined.participants.some(participant => participant.id === rejoined.me.id), 'Eine verspätete Freigabe entfernt keine neue Anmeldung.');
    }

    console.log('Smoke-Test erfolgreich: zwei Phasen, Briefwege, Antworten, Pause, Rollenfreigabe und erneutes Anmelden.');
  } finally {
    clients.forEach(client => client.close());
    server.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
