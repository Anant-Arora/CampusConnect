const assert=require('node:assert/strict');
const {rank}=require('./graph-build/graph.js');
const item=(id,skills,users=[])=>({id,skills,savedBy:users.map(userId=>({userId}))});
const examples=[item('random',[]),item('code',['Python']),item('web',['JS'])];
assert.equal(rank(examples,[' PYTHON '],'u')[0].index,1);
assert.equal(rank(examples,[],'u')[0].index,0);
for(const n of [2,3]){
 const users=['1','2','3'].slice(0,n);
 const rows=rank([item('a',[],[...users,'u']),item('b',[],users)],[],'u');
 assert.equal(rows.length,1);
 assert.equal(rows[0].score>0,n===3);
}
const graph=[item('unrelated',[]),item('seed',['python','sql']),item('neighbor',['sql'])];
const results=rank(graph,['Python'],'viewer');
assert.equal(results[0].index,1);
assert.equal(results[1].index,2);
assert.ok(results[1].score>0);
assert.ok(results.every(r=>Number.isFinite(r.score)));
console.log('Graph propagation, cold start, co-save threshold and exclusions passed');
