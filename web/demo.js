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

officeScene.onSelect = id => {
  const profile = demoState.agents.find(agent => agent.id === id);
  document.getElementById('demoProfileName').textContent = profile.name;
  document.getElementById('demoProfileRole').textContent = profile.role;
  document.getElementById('demoProfileFocus').textContent = profile.focus;
  officeScene.sync(demoState, id);
};
officeScene.onSelect(demoState.agents[0].id);
