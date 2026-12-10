const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

const roleExamples = {
  'Project Manager': 'Susun rencana mingguan dan urutkan prioritas pekerjaan.',
  'Software Architect': 'Buat diagram alur layanan dari deskripsi yang saya berikan.',
  'UI/UX Designer': 'Tinjau langkah pengguna baru dan usulkan perbaikan label tombol.',
  'Frontend Engineer': 'Tinjau potongan HTML ini untuk navigasi keyboard.',
  'Backend Engineer': 'Tinjau rancangan API ini dan jelaskan penanganan kegagalannya.',
  'Security Engineer': 'Tinjau aturan akses ini dan sarankan pembatasan izin.',
  'QA Engineer': 'Buat skenario uji untuk alur dari tugas baru sampai persetujuan.',
  'Database Engineer': 'Tinjau skema ini dan sarankan indeks untuk kueri yang diberikan.',
  'DevOps Engineer': 'Susun daftar pemeriksaan sebelum dan sesudah rilis.',
};

const taskStatuses = {
  queued: 'Dalam antrean',
  running: 'Sedang berjalan',
  review: 'Menunggu persetujuan',
  failed: 'Gagal',
  done: 'Selesai',
};
const runtimeNames = { simulation: 'Simulasi', opencode: 'OpenCode', ollama: 'Ollama lokal' };

let state, selected, agentOptions, boardKey;
let refreshVersion = 0;
let boardActionPending = false;
const housekeepingPending = new Set();

async function refresh() {
  const version = ++refreshVersion;
  const response = await fetch('/api/state');
  if (!response.ok) throw Error('Server Virtual Office tidak merespons.');
  const next = await response.json();
  if (version !== refreshVersion) return;
  state = next;
  if (!state.agents.some(agent => agent.id === selected)) selected = state.agents[0].id;
  render();
}

async function post(path, data) {
  const response = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Office-Token': state.token },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
}

function feedback(id, message, error = false) {
  const target = $(id);
  target.classList.toggle('error-text', error);
  target.textContent = message;
}

async function refreshAfterChange(id, message, error = false) {
  try {
    await refresh();
    feedback(id, message, error);
  } catch {
    feedback(id, message + ' Tampilan belum diperbarui. Gunakan Muat ulang data.', true);
  }
}

function currentAgent() {
  return state.agents.find(agent => agent.id === selected);
}

function isBusy(id) {
  return state.tasks.some(task => task.agent === id && task.status === 'running');
}

function skillSummary(agent) {
  const count = agent.skills.filter(name => state.skillCatalog.includes(name)).length;
  return `${count} dari ${agent.skills.length} skill profil tersedia`;
}

function profileSkills(agent) {
  return agent.skills.map(name => {
    const found = state.skillCatalog.includes(name);
    return `<span class="chip skill-chip" data-installed="${found}">${esc(name)}
      <small>· ${found ? 'Tersedia lokal' : 'Belum ditemukan'}</small></span>`;
  }).join('') || '<small>Belum ada skill yang dipilih.</small>';
}

function renderAgent() {
  const agent = currentAgent();
  const example = roleExamples[agent.role] || 'Sebutkan tujuan tugas dan hasil yang Anda perlukan.';
  const availability = isBusy(agent.id) ? 'Sedang mengerjakan tugas.' : 'Dapat menerima tugas.';
  const summary = skillSummary(agent);
  const options = state.agents.map(entry =>
    `<option value="${esc(entry.id)}">${esc(entry.name)} — ${esc(entry.role)}</option>`
  ).join('');
  if (agentOptions !== options) {
    $('taskAgent').innerHTML = options;
    agentOptions = options;
  }
  $('taskAgent').value = agent.id;
  $('agentHint').textContent = `${availability} ${summary}. Contoh tugas: ${example}`;
  $('startTask').disabled = isBusy(agent.id);
  $('profile').innerHTML = `
    <p class="muted">Profil pegawai</p>
    <h2>${esc(agent.name)}</h2>
    <p>${esc(agent.role)}</p>
    <p class="section">${availability} ${summary}.</p>
    <p class="muted field-hint">Contoh tugas: ${esc(example)}</p>
    <div class="skills">${profileSkills(agent)}</div>
    <div class="row">
      <button id="edit">Edit profil</button>
      <button id="assign">Tulis tugas untuk ${esc(agent.name)}</button>
    </div>`;
  $('edit').onclick = () => agentDialog(agent);
  $('assign').onclick = () => $('taskPrompt').focus();
  officeScene.sync(state, selected);
}

function taskActions(task) {
  const button = (action, label, mode = 'simulation', primary = false) =>
    `<button type="button" ${primary ? 'class="primary"' : ''}
      data-id="${esc(task.id)}" data-act="${action}" data-mode="${mode}">${label}</button>`;
  if (task.status === 'queued') {
    if (state.archivedAgentNames?.[task.agent]) return '<small>Pegawai ini diarsipkan.</small>';
    if (isBusy(task.agent)) return '<small>Pegawai sedang mengerjakan tugas lain.</small>';
    return state.realAvailable
      ? button('start', `Jalankan ${runtimeNames[state.realMode]}`, state.realMode, true)
      : button('start', 'Mulai simulasi', 'simulation', true);
  }
  if (task.status === 'running' && task.mode === 'simulation') {
    return button('review', 'Akhiri simulasi', 'simulation', true);
  }
  if (task.status === 'review') {
    const label = task.mode === 'simulation' ? 'Setujui simulasi' : 'Setujui hasil';
    return button('approve', label, 'simulation', true) + button('reject', 'Minta revisi');
  }
  if (task.status === 'failed') {
    if (!state.realAvailable || task.mode === 'simulation') return button('retry', 'Masukkan ke antrean');
    if (state.archivedAgentNames?.[task.agent]) return '<small>Pegawai ini diarsipkan.</small>';
    if (isBusy(task.agent)) return '<small>Pegawai sedang mengerjakan tugas lain.</small>';
    return button('restart', 'Coba jalankan ulang', state.realMode, true);
  }
  return '';
}

function taskResult(task) {
  if (task.mode === 'ollama' && task.status === 'running') {
    return '<div class="task-preview"><small></small><pre hidden></pre></div>';
  }
  if (task.output) {
    const label = task.status === 'failed' ? 'Detail kegagalan' : 'Hasil dan log';
    return `<details data-task="${esc(task.id)}"><summary>${label}</summary>
      <pre>${esc(task.output)}</pre></details>`;
  }
  if (task.mode === 'simulation' && ['running', 'review', 'done'].includes(task.status)) {
    return '<p class="field-hint muted">Simulasi hanya menguji alur tugas. Jawaban tidak dihasilkan.</p>';
  }
  return '';
}

function renderTasks() {
  const tasks = state.tasks.map(task => task.mode === 'ollama' && task.status === 'running'
    ? { ...task, output: '' } : task);
  const key = JSON.stringify([tasks, state.agents.map(agent => [agent.id, agent.name]),
    state.archivedAgentNames, state.realMode]);
  if (key === boardKey) {
    updateTaskPreviews();
    return;
  }
  boardKey = key;
  const focused = $('tasks').contains(document.activeElement) ? document.activeElement : null;
  const focusedTask = focused?.closest('details[data-task]')?.dataset.task;
  const previews = new Map([...$('tasks').querySelectorAll('.task-card pre')]
    .map(item => [item.closest('.task-card').dataset.taskId, item.scrollTop]));
  const open = new Set([...$('tasks').querySelectorAll('details[open]')].map(item => item.dataset.task));
  const newest = [...state.tasks].reverse();
  const archived = newest.filter(task => task.archived);
  const visible = newest.filter(task => !task.archived);
  const pending = visible.filter(task => task.status !== 'done');
  const completed = visible.filter(task => task.status === 'done');
  const agentNames = new Map(Object.entries(state.archivedAgentNames ?? {}));
  state.agents.forEach(agent => agentNames.set(agent.id, agent.name));
  const card = task => `
    <article class="task task-card" data-task-id="${esc(task.id)}">
      <div class="task-heading">
        <h3>${esc(task.title)}</h3>
        <small>${esc(agentNames.get(task.agent))}${task.status !== 'queued' && task.mode ? ` · ${esc(runtimeNames[task.mode])}` : ''}</small>
      </div>
      <span class="task-state" data-status="${esc(task.status)}">${esc(taskStatuses[task.status] ?? task.status)}</span>
      ${taskResult(task)}
      <div class="task-actions">${taskActions(task)}</div>
    </article>`;
  const historyOpen = $('taskHistory')?.open;
  const archiveOpen = $('taskArchive')?.open;
  $('archiveBoard').disabled = housekeepingPending.has('archiveBoard') || !canArchiveTasks();
  $('taskCount').textContent = `${pending.length} aktif`;
  $('tasks').innerHTML = (pending.map(card).join('')
    || '<p class="muted empty-tasks">Tugas yang Anda buat akan muncul di sini.</p>')
    + (completed.length ? `<details id="taskHistory" ${historyOpen ? 'open' : ''}>
      <summary>Tugas selesai (${completed.length})</summary>${completed.map(card).join('')}</details>` : '')
    + (archived.length ? `<details id="taskArchive" ${archiveOpen ? 'open' : ''}>
      <summary>Arsip papan (${archived.length})</summary>
      <button type="button" id="restoreBoard">Pulihkan arsip</button>
      <ul class="archived-tasks">${archived.map(task => `<li>${esc(task.title)}
        <small>· ${esc(taskStatuses[task.status] ?? task.status)}</small></li>`).join('')}</ul></details>` : '');
  if (archived.length) {
    $('restoreBoard').disabled = housekeepingPending.has('restoreBoard');
    $('restoreBoard').onclick = restoreBoard;
  }
  $('tasks').querySelectorAll('details[data-task]').forEach(item => {
    item.open = open.has(item.dataset.task);
  });
  $('tasks').querySelectorAll('.task-card pre').forEach(item => {
    item.scrollTop = previews.get(item.closest('.task-card').dataset.taskId) ?? 0;
  });
  const buttons = [...$('tasks').querySelectorAll('[data-act]')];
  const details = [...$('tasks').querySelectorAll('details[data-task]')];
  const replacement = focused?.dataset.act
    ? buttons.find(button => button.dataset.id === focused.dataset.id && button.dataset.act === focused.dataset.act)
    : focusedTask ? details.find(item => item.dataset.task === focusedTask)?.querySelector('summary')
      : focused?.parentElement?.id === 'taskHistory' ? $('taskHistory')?.querySelector('summary') : null;
  replacement?.focus({ preventScroll: true });
  updateTaskPreviews();
}

function updateTaskPreviews() {
  const previews = $('tasks').querySelectorAll('.task-preview');
  const tasks = new Map(state.tasks.map(task => [task.id, task]));
  for (const preview of previews) {
    const { output } = tasks.get(preview.closest('.task-card').dataset.taskId);
    const text = preview.querySelector('pre');
    const status = preview.querySelector('small');
    const caption = output ? 'Jawaban sementara · masih ditulis' : 'Ollama menyiapkan model dan mulai menulis jawaban.';
    if (text.textContent !== output) text.textContent = output;
    text.hidden = !output;
    if (status.textContent !== caption) status.textContent = caption;
  }
}

function render() {
  const mode = state.realMode;
  $('mode').textContent = mode ? runtimeNames[mode] : 'Mode simulasi';
  $('runtimeHelp').textContent = mode === 'ollama'
    ? `${state.ollamaModel} menghasilkan jawaban teks. Sertakan sumber bila tugas memerlukan data terkini.`
    : mode === 'opencode' ? 'OpenCode menghasilkan jawaban untuk Anda tinjau.'
      : 'Simulasi menguji alur tugas. Jawaban memerlukan runtime aktif.';
  $('startTask').textContent = mode ? 'Jalankan tugas' : 'Mulai simulasi';
  $('taskFields').disabled = false;
  $('hire').disabled = false;
  $('hire').hidden = state.agents.length >= 4;
  renderAgent();
  renderTasks();
  $('clearActivity').disabled = housekeepingPending.has('clearActivity') || state.logs.length === 0;
  $('logs').innerHTML = state.logs.map(log =>
    `<div><small>${esc(new Date(log.time).toLocaleTimeString('id-ID'))}</small> ${esc(log.msg)}</div>`
  ).join('') || '<p class="muted">Belum ada aktivitas.</p>';
}

function canArchiveTasks() {
  return state.tasks.some(task => !task.archived && ['queued', 'failed', 'done'].includes(task.status));
}

async function housekeeping(action, control, feedbackId, message, enabled) {
  const id = control.id;
  if (housekeepingPending.has(id)) return;
  housekeepingPending.add(id);
  control.disabled = true;
  try {
    const result = await post('housekeeping', { action });
    await refreshAfterChange(feedbackId, message(result));
  } catch (error) {
    feedback(feedbackId, error.message, true);
  } finally {
    housekeepingPending.delete(id);
    if ($(id)) $(id).disabled = !enabled();
  }
}

function restoreBoard(event) {
  return housekeeping('restore-tasks', event.currentTarget, 'boardFeedback',
    result => `${result.restored} tugas dipulihkan ke papan.`,
    () => state.tasks.some(task => task.archived));
}

$('archiveBoard').onclick = event => {
  if (!confirm('Arsipkan tugas dalam antrean, gagal, dan selesai? Tugas yang berjalan atau menunggu persetujuan tetap terlihat.')) return;
  return housekeeping('archive-tasks', event.currentTarget, 'boardFeedback',
    result => `${result.archived} tugas masuk arsip. ${result.remaining} tugas tetap di papan.`,
    canArchiveTasks);
};

$('clearActivity').onclick = event => {
  if (!confirm('Hapus seluruh riwayat aktivitas? Catatan yang dihapus tidak dapat dipulihkan.')) return;
  return housekeeping('clear-activity', event.currentTarget, 'activityFeedback',
    result => `${result.cleared} catatan aktivitas dibersihkan.`,
    () => state.logs.length > 0);
};

function selectAgent(id) {
  selected = id;
  renderAgent();
}

$('taskAgent').onchange = event => selectAgent(event.target.value);
officeScene.onSelect = selectAgent;

$('quickTask').onsubmit = async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form));
  data.prompt = data.prompt.trim();
  if (!data.prompt) {
    feedback('taskFeedback', 'Tulis pertanyaan atau instruksi terlebih dahulu.', true);
    $('taskPrompt').focus();
    return;
  }
  data.title = data.title.trim() || data.prompt.split(/\r?\n/)[0].slice(0, 160);
  const start = event.submitter?.value === 'start';
  const mode = state.realMode || 'simulation';
  if (start && !confirmRuntime(mode)) return;
  $('taskFields').disabled = true;
  feedback('taskFeedback', 'Menyimpan tugas…');
  let task;
  try {
    task = await post('tasks', data);
    if (start) await post('action', { id: task.id, action: 'start', mode });
    form.reset();
    await refreshAfterChange('taskFeedback', start ? 'Tugas dimulai. Lihat progres di Papan tugas.' : 'Tugas masuk antrean.');
  } catch (error) {
    if (task) {
      form.reset();
      await refreshAfterChange('taskFeedback', `Tugas tersimpan di antrean. Eksekusi belum dimulai: ${error.message}`, true);
    } else {
      feedback('taskFeedback', error.message, true);
    }
  } finally {
    $('taskFields').disabled = false;
  }
};

function confirmRuntime(mode) {
  return mode !== 'opencode' || confirm(
    'Jalankan OpenCode? Prompt dan instruksi skill lokal dapat dikirim ke provider. Biaya provider dan izin lokal CLI dapat berlaku.'
  );
}

$('tasks').onclick = async event => {
  const button = event.target.closest('[data-act]');
  if (!button) return;
  const { id, act, mode } = button.dataset;
  if (!confirmRuntime(mode)) return;
  button.disabled = true;
  boardActionPending = true;
  try {
    const task = await post('action', { id, action: act, mode });
    await refreshAfterChange('boardFeedback', `${task.title} — ${taskStatuses[task.status]}.`);
    const next = [...$('tasks').querySelectorAll('[data-act]')].find(action => action.dataset.id === id);
    if (next) next.focus();
    else {
      $('boardFeedback').tabIndex = -1;
      $('boardFeedback').focus();
    }
  } catch (error) {
    feedback('boardFeedback', error.message, true);
  } finally {
    boardActionPending = false;
    button.disabled = false;
  }
};

function skillFields(agent) {
  const options = state.skillCatalog.map(name => `<option value="${esc(name)}">${esc(name)}</option>`).join('');
  const unavailable = state.inaccessibleSkillRoots
    ? '<p class="notice" role="status">Sebagian folder skill yang dikonfigurasi belum dapat dibaca.</p>' : '';
  return `<label>Tambahkan skill lokal<select id="localSkill" ${options ? '' : 'disabled'}>
    <option value="">${options ? 'Pilih dari katalog' : 'Katalog lokal kosong'}</option>${options}
  </select></label>${unavailable}
  <label>Skill pegawai (pisahkan dengan koma)<textarea name="skills">${esc(agent?.skills.join(', '))}</textarea></label>`;
}

function selectedSkills(value) {
  return [...new Set(value.split(',').map(name => name.trim()).filter(Boolean))];
}

function agentDialog(agent) {
  $('modalTitle').textContent = agent ? 'Edit pegawai' : 'Rekrut pegawai';
  feedback('modalFeedback', '');
  $('fields').innerHTML = `
    <label>Nama<input name="name" required value="${esc(agent?.name)}"></label>
    <label>Jabatan<input name="role" required value="${esc(agent?.role)}"></label>
    ${skillFields(agent)}
    <label>Penampilan<select name="appearance">
      ${[['standard', 'Standar'], ['glasses', 'Kacamata'], ['hijab', 'Hijab biru']].map(([value, label]) =>
        `<option value="${value}" ${agent?.appearance === value ? 'selected' : ''}>${label}</option>`).join('')}
    </select></label>
    <label>Seragam<select name="uniform">
      <option value="navy">Biru dongker</option>
      <option value="royal" ${agent?.uniform === 'royal' ? 'selected' : ''}>Biru royal</option>
    </select></label>
    <label>Model OpenCode (provider/model, kosong = default)<input name="model" value="${esc(agent?.model)}"></label>`;
  $('localSkill').onchange = event => {
    const picker = event.target;
    if (!picker.value) return;
    const field = $('form').elements.skills;
    field.value = selectedSkills(`${field.value},${picker.value}`).join(', ');
    picker.value = '';
  };
  $('form').onsubmit = async event => {
    event.preventDefault();
    const button = event.submitter;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    data.skills = selectedSkills(data.skills);
    button.disabled = true;
    try {
      const saved = await post('agents', { ...data, id: agent?.id });
      selected = saved.id;
      $('modal').close();
      await refreshAfterChange('taskFeedback', `Profil ${saved.name} disimpan.`);
    } catch (error) {
      feedback('modalFeedback', error.message, true);
    } finally {
      button.disabled = false;
    }
  };
  $('modal').showModal();
}

$('hire').onclick = () => agentDialog();
$('hire').disabled = true;
$('cancel').onclick = () => $('modal').close();
$('refresh').onclick = () => refresh().catch(error => feedback('taskFeedback', error.message, true));
$('export').onclick = () => {
  if (!state) return;
  const { token, realAvailable, realMode, ollamaModel, skillCatalog, inaccessibleSkillRoots, ...data } = state;
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'agentworks-workspace.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
refresh().catch(error => feedback('taskFeedback', error.message, true));
setInterval(() => {
  if (!boardActionPending && !$('taskFields').disabled && !$('modal').open && !document.activeElement?.closest('#profile')) {
    refresh().catch(() => {});
  }
}, 2500);
