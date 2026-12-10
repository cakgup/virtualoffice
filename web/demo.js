// This preview operates entirely in the browser using fictional profiles.
const demoState = {
  agents: [
    { id: 'nara', name: 'Nara', role: 'Manajer proyek', appearance: 'standard', uniform: 'navy',
      focus: 'Menyusun rencana kerja dan memantau prioritas tim.' },
    { id: 'dimas', name: 'Dimas', role: 'Arsitek perangkat lunak', appearance: 'glasses', uniform: 'navy',
      focus: 'Memetakan alur layanan dan hubungan antarkomponen.' },
    { id: 'suri', name: 'Suri', role: 'Desainer UI/UX', appearance: 'hijab', uniform: 'royal',
      focus: 'Menyederhanakan alur pengguna dan meninjau keterbacaan.' },
    { id: 'kirana', name: 'Kirana', role: 'Pengembang frontend', appearance: 'standard', uniform: 'royal',
      focus: 'Menerapkan antarmuka yang responsif dan dapat diakses.' },
  ],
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
