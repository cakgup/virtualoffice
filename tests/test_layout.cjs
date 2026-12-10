const assert = require('node:assert/strict');
const layout = require('../web/layout.js');
const { project } = require('../web/isometric.js');
const { route } = require('../web/navigation.js');

assert.equal(layout.defaults().length, 4);
assert(layout.valid(layout.defaults()));
assert(!layout.move(0, 270, 265));
assert(!layout.move(0, 0, 0));
assert(!layout.move(4, 75, 190));
assert(!layout.move(0, 75, 190));
assert(!layout.move(0, 335, 110));
assert(!layout.move(0, 550, 100));
assert(layout.move(0, 75, 245));
assert.equal(layout.desk(0).y, 245);
assert.equal(layout.obstacles()[0].y, 245);
assert(layout.reset());
assert.equal(layout.desk(0).y, 315);

const workSeats = layout.defaults().map(layout.deskSeat);
for (const seats of [workSeats, layout.meetingSeats]) {
  const positions = seats.map(seat => project(seat.x, seat.y).x).sort((a, b) => a - b);
  assert(positions.slice(1).every((x, i) => x - positions[i] >= 72));
}
const obstacles = layout.obstacles();
for (const [index, seat] of workSeats.entries()) {
  const target = layout.meetingSeats[index];
  assert(!obstacles.some(box => target.x >= box.x && target.x <= box.x + box.w
    && target.y >= box.y && target.y <= box.y + box.h));
  const [entrance, approach] = layout.meetingApproach(seat, target);
  assert.deepEqual(route(seat, entrance, obstacles).at(-1), entrance);
  const aisle = route(entrance, approach, obstacles);
  assert.deepEqual(aisle.at(-1), approach);
  assert(aisle.every(point => point.y === approach.y));
  assert.deepEqual(route(approach, target, obstacles).at(-1), target);
  for (const chessSeat of layout.chessSeats) {
    assert(!obstacles.some(box => chessSeat.x >= box.x && chessSeat.x <= box.x + box.w
      && chessSeat.y >= box.y && chessSeat.y <= box.y + box.h));
    let previous = seat;
    for (const point of [...layout.chessApproach(seat, chessSeat), chessSeat]) {
      assert.deepEqual(route(previous, point, obstacles).at(-1), point);
      previous = point;
    }
  }
  for (const target of [...layout.tvSeats, layout.singingSeat, layout.prayerSeat]) {
    assert(!obstacles.some(box => target.x >= box.x && target.x <= box.x + box.w
      && target.y >= box.y && target.y <= box.y + box.h));
    assert.deepEqual(route(seat, target, obstacles).at(-1), target);
  }
}
const [firstChessSeat, secondChessSeat] = layout.chessSeats.map(seat => project(seat.x, seat.y));
assert(Math.abs(firstChessSeat.x - secondChessSeat.x) >= 72);
console.log('Layout tests PASS');
