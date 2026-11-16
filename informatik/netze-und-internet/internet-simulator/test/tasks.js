const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Den echten Generator mit verschiedenen Klassengrößen prüfen, ohne einen Server zu starten.
const source = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8').replace(/^startServer\(REQUESTED_PORT\);\s*$/m, '');
const context = vm.createContext({ require, process, __dirname: path.join(__dirname, '..'), console });
vm.runInContext(`${source}\nthis.generator = { areas, roleForms, clients, assignTask, refreshTasks, templatesFor };`, context);
const { areas, roleForms, clients, assignTask, refreshTasks, templatesFor } = context.generator;
let assignments = 0;

for (const stage of ['structured', 'addressed']) {
  for (let round = 0; round < 10; round++) {
    clients.clear();
    const session = { participants: new Map(), settings: { stage } };
    for (const [router, area] of Object.entries(areas)) {
      for (const role of [area.mediator, ...area.roles]) {
        const gender = round % 2 ? 'male' : 'female';
        const participant = { id: `${router}:${role}`, router: Number(router), role, gender, name: gender === 'male' ? role : roleForms[role], isMediator: role === area.mediator };
        session.participants.set(participant.id, participant);
        clients.set(participant.id, {});
      }
    }
    const workers = [...session.participants.values()].filter(p => !p.isMediator);
    for (const worker of workers) {
      const possible = new Set(workers.filter(p => p !== worker).flatMap(p => templatesFor(p).map(template => template.id)));
      const seen = new Set();
      for (let index = 0; index < possible.size; index++) {
        assignTask(session, worker, worker.task?.targetId);
        const task = worker.task;
        assert.ok(task && !seen.has(task.templateId), 'Vor Erschöpfung des Themenvorrats darf sich kein Thema bei einer Person wiederholen.');
        seen.add(task.templateId);
        const target = session.participants.get(task.targetId);
        assert.ok(target && target !== worker && !target.isMediator);
        assert.ok(task.text.includes(target.name) && !task.text.includes('{ziel}'));
        if (task.text.includes('Zuckerschrift')) assert.equal(target.role, 'Tortenverzierer');
        if (task.text.includes('Mehlklumpen')) assert.ok(['Teigmischer', 'Teigkneter'].includes(target.role));
        assert.equal(worker.taskCompleted, false);
        assignments++;
      }
      assert.equal(seen.size, possible.size);
      const lastId = worker.task.templateId;
      assignTask(session, worker, worker.task.targetId);
      assert.notEqual(worker.task.templateId, lastId, 'Auch am Übergang zum nächsten Durchlauf keine direkte Wiederholung.');
    }
    const worker = workers[0];
    worker.taskCompleted = true;
    const completed = worker.task;
    clients.delete(completed.targetId);
    refreshTasks(session);
    assert.equal(worker.task, completed, 'Ein Verbindungsabbruch ersetzt keinen erledigten Auftrag.');
    assert.equal(worker.taskCompleted, true);
  }
}
console.log(`Auftragstest erfolgreich: ${assignments} Vergaben in beiden Phasen, ohne vorzeitige Themenwiederholung und mit passenden Rollen.`);
