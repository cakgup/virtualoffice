// The public build supplies display names from the application's default roster.
const demoState = {
  agents: [
    { id: 'a0', role: 'Manajer proyek', appearance: 'standard', uniform: 'navy',
      focus: 'Menyusun rencana kerja dan memantau prioritas tim.' },
    { id: 'a1', role: 'Arsitek perangkat lunak', appearance: 'glasses', uniform: 'navy',
      focus: 'Memetakan alur layanan dan hubungan antarkomponen.' },
    { id: 'a2', role: 'Desainer UI/UX', appearance: 'hijab', uniform: 'royal',
      focus: 'Menyederhanakan alur pengguna dan meninjau keterbacaan.' },
    { id: 'a3', role: 'Pengembang frontend', appearance: 'standard', uniform: 'royal',
      focus: 'Menerapkan antarmuka yang responsif dan dapat diakses.' },
  ].map(agent => ({ ...agent, name: demoNames[agent.id] })),
  tasks: [],
};

const demoElement = id => document.getElementById(id);
const demoStorageKey = 'virtualoffice-demo-tasks-v1';
const actionsByStatus = {
  queued: [['start', 'Mulai simulasi']],
  running: [['review', 'Akhiri simulasi']],
  review: [['approve', 'Setujui simulasi'], ['revise', 'Minta revisi']],
  done: [],
};
const form = demoElement('quickTask');
const taskAgent = demoElement('taskAgent');
let selected = demoState.agents[0].id;

try {
  const saved = JSON.parse(sessionStorage.getItem(demoStorageKey));
  if (Array.isArray(saved)) {
    demoState.tasks = saved.filter(task => task && typeof task.id === 'string'
      && typeof task.title === 'string' && typeof task.prompt === 'string'
      && Object.hasOwn(DemoTasks.statuses, task.status)
      && demoState.agents.some(agent => agent.id === task.agent));
  }
} catch {
  // The demo remains usable in browsers that block session storage.
}

function element(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function announce(id, text, isError = false) {
  const status = demoElement(id);
  status.textContent = text;
  status.classList.toggle('error-text', isError);
}

function updateTasks(tasks) {
  demoState.tasks = tasks;
  let stored = true;
  try {
    sessionStorage.setItem(demoStorageKey, JSON.stringify(tasks));
  } catch {
    stored = false;
  }
  renderTasks();
  officeScene.onSelect(selected);
  return stored ? '' : ' Penyimpanan sesi tidak tersedia. Data akan hilang saat halaman dimuat ulang.';
}

function renderTasks() {
  const board = demoElement('demoTaskList');
  board.replaceChildren();
  if (!demoState.tasks.length) {
    board.append(element('p', 'Tugas simulasi yang Anda buat akan muncul di sini.', 'muted empty-tasks'));
    return;
  }
  for (const task of [...demoState.tasks].reverse()) {
    const article = element('article', '', 'task task-card');
    const heading = element('div', '', 'task-heading');
    const assignee = demoState.agents.find(agent => agent.id === task.agent);
    heading.append(element('h3', task.title), element('small', assignee.name + ' · Simulasi'));
    const status = element('span', DemoTasks.statuses[task.status], 'task-state');
    status.dataset.status = task.status;
    const instructions = element('details');
    instructions.append(element('summary', 'Lihat instruksi'), element('pre', task.prompt));
    article.append(heading, status, instructions);
    const actions = element('div', '', 'task-actions');
    for (const [index, [action, label]] of actionsByStatus[task.status].entries()) {
      const button = element('button', label, index ? '' : 'primary');
      button.type = 'button';
      button.disabled = action === 'start' && DemoTasks.isBusy(demoState.tasks, task.agent);
      button.onclick = () => {
        try {
          const tasks = DemoTasks.transition(demoState.tasks, task.id, action);
          const updated = tasks.find(entry => entry.id === task.id);
          const storageNote = updateTasks(tasks);
          announce('boardFeedback', `${updated.title} — ${DemoTasks.statuses[updated.status]}.${storageNote}`);
          demoElement('boardFeedback').focus();
        } catch (error) {
          announce('boardFeedback', error.message, true);
        }
      };
      actions.append(button);
    }
    article.append(actions);
    board.append(article);
  }
}

for (const agent of demoState.agents) {
  const option = element('option', `${agent.name} — ${agent.role}`);
  option.value = agent.id;
  taskAgent.append(option);
}

officeScene.onSelect = id => {
  selected = id;
  const profile = demoState.agents.find(agent => agent.id === id);
  demoElement('demoProfileName').textContent = profile.name;
  demoElement('demoProfileRole').textContent = profile.role;
  demoElement('demoProfileFocus').textContent = profile.focus;
  taskAgent.value = id;
  const busy = DemoTasks.isBusy(demoState.tasks, id);
  demoElement('startTask').disabled = busy;
  demoElement('agentHint').textContent = busy ? 'Sedang mengerjakan simulasi lain.' : profile.focus;
  officeScene.sync(demoState, id);
};
taskAgent.onchange = () => officeScene.onSelect(taskAgent.value);

form.onsubmit = event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  const start = event.submitter?.value === 'start';
  try {
    const tasks = DemoTasks.create(demoState.tasks, crypto.randomUUID(), data, start);
    form.reset();
    const storageNote = updateTasks(tasks);
    announce('taskFeedback', (start ? 'Simulasi dimulai.' : 'Tugas masuk antrean.') + storageNote);
  } catch (error) {
    announce('taskFeedback', error.message, true);
  }
};

renderTasks();
officeScene.onSelect(selected);
demoElement('taskFields').disabled = false;
