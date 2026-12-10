const assert = require('node:assert/strict');
const { create, transition } = require('../web/demo-tasks.js');

const instructions = { agent: 'a0', prompt: '  Susun rencana\nPrioritaskan agenda.  ', title: '' };
let tasks = create([], 'one', instructions, false);
assert.equal(tasks[0].title, 'Susun rencana');
assert.equal(tasks[0].prompt, 'Susun rencana\nPrioritaskan agenda.');
assert.equal(tasks[0].status, 'queued');
assert.throws(() => transition(tasks, 'one', 'approve'));

tasks = transition(tasks, 'one', 'start');
assert.throws(() => create(tasks, 'two', instructions, true), /masih mengerjakan/);
tasks = create(tasks, 'two', { ...instructions, agent: 'a1', title: 'Agenda' }, true);
assert.equal(tasks[1].title, 'Agenda');
assert.equal(tasks[1].status, 'running');

tasks = transition(tasks, 'one', 'review');
assert.equal(tasks[0].status, 'review');
tasks = transition(tasks, 'one', 'revise');
assert.equal(tasks[0].status, 'queued');
for (const action of ['start', 'review', 'approve']) tasks = transition(tasks, 'one', action);
assert.equal(tasks[0].status, 'done');
assert.throws(() => create([], 'three', { ...instructions, prompt: '  ' }, false));
