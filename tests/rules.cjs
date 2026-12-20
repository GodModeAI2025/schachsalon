// Run the actual inline game rules with node --test tests/rules.cjs.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const test=require('node:test');
const html=fs.readFileSync(path.resolve(__dirname,'..','index.html'),'utf8');
const lib=html.match(/<script id="chess-lib">([\s\S]*?)<\/script>/)?.[1]||'';
const core=html.match(/<script id="rules">([\s\S]*?)<\/script>/)[1];
const R=Function(lib+'\n'+core+'\nreturn Rules;')();

function forbidden(s,i,action){
  const copy=structuredClone(s);
  assert.equal(R.act(s,i,action),false);
  assert.deepEqual(s,copy);
}
test('Unbekannte Anforderung lässt den Spielstand unverändert',()=>{
  forbidden(R.init(2),0,{type:'unknown'});
});

const move=(s,from,to,promotion)=>R.act(s,s.turn,{type:'move',from:R.index(from),to:R.index(to),promotion});
function line(seq){
  const s=R.init();
  for(const [a,b] of seq.split(' ').map(m=>[m.slice(0,2),m.slice(2)]))assert(move(s,a,b),a+b);
  return s;
}
test('Kein Zug für die Gegenseite, keine illegale Bewegung',()=>{
  const s=R.init();
  forbidden(s,1,{type:'move',from:12,to:28});
  forbidden(s,0,{type:'move',from:52,to:28});
  assert.equal(Array.from({length:64},(_,i)=>R.options(s,i).length).reduce((a,b)=>a+b),20);
});
test('Matt wird beendet und korrekt als PGN ausgegeben',()=>{
  const s=line('f2f3 e7e5 g2g4 d8h4');
  assert.equal(s.end.winner,1);
  assert.equal(s.moves.at(-1),'Qh4#');
  assert.match(R.pgn(s,['A','B']),/1\. f3 e5 2\. g4 Qh4# 0-1/);
  forbidden(s,0,{type:'move',from:52,to:36});
});
test('Rochade bewegt König und Turm. Die bedrohte Durchgangslinie sperrt sie.',()=>{
  const s=line('e2e4 e7e5 g1f3 b8c6 f1e2 g8f6 e1g1');
  assert.equal(R.board(s)[62].type,'k');
  assert.equal(R.board(s)[61].type,'r');
  s.fen='4kr2/8/8/8/8/8/8/4K2R w K - 0 1';
  s.turn=0;
  assert.equal(move(s,'e1','g1'),false);
});
test('En passant gilt genau einen Zug lang',()=>{
  const s=line('e2e4 a7a6 e4e5 d7d5 e5d6');
  assert.equal(R.board(s)[R.index('d5')],null);
  assert.deepEqual(s.taken[0],['p']);
  assert.equal(move(line('e2e4 a7a6 e4e5 d7d5 a2a3 a6a5'),'e5','d6'),false);
});
test('Alle vier Umwandlungen, keine implizite Wahl',()=>{
  for(const promotion of ['q','r','b','n']){
    const s=R.init();s.fen='4k3/P7/8/8/8/8/8/4K3 w - - 0 1';
    assert.equal(move(s,'a7','a8'),false);
    assert.ok(move(s,'a7','a8',promotion));
    assert.equal(R.board(s)[0].type,promotion);
  }
});
test('Dritte Stellung, 50-Züge-Grenze und Patt',()=>{
  assert.equal(line('g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8').end.reason,'Dreifache Stellungswiederholung');
  const s=R.init();
  s.fen='4k3/8/8/8/8/8/7R/4K3 w - - 99 53';
  assert(move(s,'h2','h3'));assert.equal(s.end.reason,'50-Züge-Regel');
  const p=R.init();p.fen='k7/2Q5/2K5/8/8/8/8/8 w - - 0 1';
  assert(move(p,'c7','b6'));assert.equal(p.end.reason,'Patt');
});
