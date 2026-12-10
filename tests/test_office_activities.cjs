const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const OfficeLayout = require('../web/layout.js');

const elements = new Map();
const sprites = new Map();
const context2d = Object.fromEntries(
  ['beginPath', 'ellipse', 'stroke', 'fillRect', 'fillText'].map(name => [name, () => {}])
);
const element = id => {
  if (!elements.has(id)) {
    elements.set(id, {
      getContext: () => context2d,
      textContent: '',
      append() {}, replaceChildren() {}, setAttribute() {},
    });
  }
  return elements.get(id);
};
let animationFrame;
let furthestPly = 0;
const stableMath = Object.create(Math);
stableMath.random = () => .25;
const environment = {
  Math: stableMath,
  document: { getElementById: element, createElement: () => ({ setAttribute() {} }) },
  matchMedia: () => ({ matches: false }),
  requestAnimationFrame: callback => { animationFrame = callback; },
  Iso: require('../web/isometric.js'),
  OfficeLayout,
  OfficeNavigation: require('../web/navigation.js'),
  OfficeTheme: {
    base() {}, night() {},
    objects: (_, __, ply) => { furthestPly = Math.max(furthestPly, ply); return []; },
  },
  OfficeSprites: {
    draw: (_, actor) => sprites.set(actor.id, {
      activity: actor.activity, travelling: actor.path.length > 0,
      x: actor.x, y: actor.y,
    }),
  },
  OfficeEditor: {},
};
const script = fs.readFileSync(path.join(__dirname, '../web/office.js'), 'utf8');
function createScene() {
  const context = vm.createContext({ ...environment });
  vm.runInContext(script + '\nthis.scene = officeScene;', context);
  return context.scene;
}
const scene = createScene();
const agents = ['Fatih', 'Syafiq', 'Alifah', 'Fatiyyah'].map((name, index) => ({ id: String(index), name }));
const tasks = [{ agent: '2', status: 'running' }];
scene.sync({ agents, tasks }, '0');
animationFrame(0);
assert.equal(sprites.get('0').activity, 'reading');
assert.equal(sprites.get('1').activity, 'coffee');
assert.equal(sprites.get('3').activity, 'prayer');
assert.equal(sprites.get('2').activity, 'typing');

element('chessNow').onclick();
let settled = false;
for (let now = 50; now <= 30000; now += 50) {
  animationFrame(now);
  if (['0', '1'].every(id => sprites.get(id).activity === 'chess' && !sprites.get(id).travelling)) {
    settled = true;
  }
  if (furthestPly >= 4) break;
}
assert(settled, 'both chess players should reach their own seats');
assert(furthestPly >= 4, 'the chess pieces should make opening moves');
assert.match(element('socialStatus').textContent, /Fatih dan Syafiq/);

tasks.push({ agent: '0', status: 'queued' });
scene.sync({ agents, tasks }, '0');
animationFrame(30050);
assert.equal(sprites.get('0').activity, 'queued');
assert.notEqual(sprites.get('1').activity, 'chess');

tasks.splice(0);
scene.sync({ agents, tasks }, '0');
const watched = new Set();
for (let now = 30100; now <= 140000; now += 50) {
  animationFrame(now);
  for (const actor of sprites.values()) {
    if (!actor.travelling) watched.add(actor.activity);
  }
  if (['tv', 'singing', 'prayer'].every(activity => watched.has(activity))) break;
}
for (const activity of ['tv', 'singing', 'prayer']) {
  assert(watched.has(activity), activity + ' should be reached during idle rotations');
}

const crossingScene = createScene();
crossingScene.sync({ agents, tasks: [] }, '0');
element('sceneSpeed').onchange({ target: { value: '4' } });
const arrived = new Set();
for (let now = 0; now <= 12000; now += 50) {
  animationFrame(now);
  const current = [...sprites.values()];
  current.forEach((position, i) => {
    assert(environment.OfficeNavigation.canTravel(position, position, current.slice(i + 1), environment.Iso.project),
      'actors should keep their distance even at four times normal speed');
  });
  if (!sprites.get('2').travelling && sprites.get('2').activity === 'singing') arrived.add('singing');
  if (!sprites.get('3').travelling && sprites.get('3').activity === 'prayer') arrived.add('prayer');
}
assert(arrived.has('singing'), 'Alifah should reach the singing area');
assert(arrived.has('prayer'), 'Fatiyyah should reach the prayer area');
