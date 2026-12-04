// ルールのテスト： node dev/test/rules_test.js
// 暗証番号なし版：ログイン（匿名）していれば誰でもオーナー操作ができる。守るのは「ログインしていない人」と「データの形」
globalThis.__RULES=JSON.parse(require('fs').readFileSync(require('path').join(__dirname,'../../database.rules.json'),'utf8'));
globalThis.__USERS={};
require('./rtdb-mock.js');
const mk=globalThis.__mkApp;
let pass=0,fail=0;
const ok=(c,m)=>{if(c){pass++}else{fail++;console.log('FAIL',m)}};
async function as(name,uid){const app=mk(name);if(uid){globalThis.__ANON_UID=uid;await app.auth().signInAnonymously();}
  return {db:app.database(),auth:uid?{uid:uid,token:{}}:null};}
const W=async p=>{try{await p;return true}catch(e){return false}};
const R=(u,p)=>globalThis.__canRead(p,u.auth);
const TS={'.sv':'timestamp'};
(async()=>{
  const O=await as('o','uO'),A=await as('a','uA'),N=await as('n',null);
  const up=(u,o)=>W(u.db.ref().update(o));
  ok(!await up(N,{'staff/s0':{name:'x',ord:0}}),'not signed in cannot write');
  ok(!R(N,'staff')&&!R(N,'periods'),'not signed in cannot read');
  ok(await up(O,{'staff/s1':{name:'あきら',ord:0},'staff/s2':{name:'ぶん',ord:1}}),'owner mode adds staff');
  ok(!await up(O,{'staff/s3':{name:'',ord:2}}),'empty name rejected');
  ok(await up(A,{'joins/uA':{sid:'s1',at:TS,dev:'iPhone'}}),'join request');
  ok(!await up(A,{'joins/uA':{sid:'nope',at:TS}}),'unknown staff rejected');
  ok(await up(O,{'members/uA':'s1','joins/uA':null}),'approve');
  ok(!await up(O,{'members/uB':'nope'}),'approve unknown staff rejected');
  const per={start:'2026-11-01',end:'2026-11-15',phase:'request',open:1320,need:2};
  ok(await up(O,{'periods/p1':per}),'create period');
  ok(!await up(O,{'periods/p2':Object.assign({},per,{phase:'open'})}),'bad phase rejected');
  ok(await up(A,{'wishes/p1/s1':{days:{'2026-11-01':{k:'ok',s:1320,e:9999}},at:TS}}),'wish');
  ok(!await up(A,{'wishes/p1/s1':{days:{'2026-11-01':{k:'ok',s:100,e:9999}},at:TS}}),'bad time rejected');
  ok(await up(O,{'shifts/p1/2026-11-01/s1':{s:1320,e:9999}}),'shift');
  ok(!await up(O,{'shifts/p1/11-01/s1':{s:1320,e:9999}}),'bad date key rejected');
  ok(R(A,'shifts/p1')&&R(A,'wishes/p1'),'signed-in reads');
  ok(await up(A,{'events/e1':{uid:'uA',name:'ハロウィン',start:'2026-10-31',end:'2026-11-01',createdAt:TS,need:4}}),'event');
  ok(await up(O,{'notify/p1/s1/2026-11-03':{b:'休み',a:'22:00〜ラスト'}}),'notify');
  ok(await up(A,{'supplies/q1':{uid:'uA',item:'ライム',status:'new',createdAt:TS}}),'supply');
  ok(await up(O,{'supplies/q1/status':'seen'}),'supply status');
  ok(!await up(O,{'supplies/q1/status':'lost'}),'bad status rejected');
  ok(await up(O,{'periods/p1':null,'wishes/p1':null,'shifts/p1':null,'notify/p1':null}),'delete period');
  console.log(pass+' ok, '+fail+' fail');process.exit(fail?1:0);
})();
