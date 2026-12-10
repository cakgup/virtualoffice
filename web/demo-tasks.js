// Browser-only task transitions. Real runtime tasks remain in the server store.
const DemoTasks = (() => {
  const statuses = {
    queued: 'Dalam antrean',
    running: 'Sedang berjalan',
    review: 'Menunggu persetujuan',
    done: 'Selesai',
  };
  const transitions = {
    start: ['queued', 'running'],
    review: ['running', 'review'],
    approve: ['review', 'done'],
    revise: ['review', 'queued'],
  };

  const isBusy = (tasks, agent) =>
    tasks.some(task => task.agent === agent && task.status === 'running');

  function transition(tasks, id, action) {
    const task = tasks.find(entry => entry.id === id);
    const states = transitions[action];
    if (!task || !states || task.status !== states[0]) throw Error('Perubahan status tidak tersedia.');
    const status = states[1];
    if (status === 'running' && isBusy(tasks, task.agent)) {
      throw Error('Pegawai masih mengerjakan simulasi lain.');
    }
    return tasks.map(entry => entry === task ? { ...task, status } : entry);
  }

  function create(tasks, id, data, start) {
    const prompt = data.prompt.trim();
    if (!prompt) throw Error('Tulis pertanyaan atau instruksi terlebih dahulu.');
    const title = (data.title.trim() || prompt.split(/\r?\n/)[0]).slice(0, 160);
    const task = { id, agent: data.agent, prompt, title, status: 'queued' };
    const updated = [...tasks, task];
    return start ? transition(updated, id, 'start') : updated;
  }

  return { statuses, isBusy, transition, create };
})();

if (typeof module !== 'undefined') module.exports = DemoTasks;
