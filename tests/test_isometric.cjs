const assert=require('node:assert/strict');const I=require('../web/isometric.js');
assert(I.project(100,0).x>I.project(0,0).x);assert(I.project(0,100).x<I.project(0,0).x);assert(I.project(0,0,20).y<I.project(0,0).y);assert(I.depth(100,200)>I.depth(100,100));console.log('Isometric projection tests passed');
