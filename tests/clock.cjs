// Verify the shipped rules, time control and compiled mate detector together.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {test,before}=require('node:test');
const html=fs.readFileSync(path.resolve(__dirname,'..','index.html'),'utf8');
const read=id=>html.split('id="'+id+'">')[1].split('</script>')[0].trim();
const {C,R,Chess}=Function([read('chess-lib'),read('clock-core'),read('rules'),
  'return {C:ChessClock,R:Rules,Chess:ChessLib.Chess};'].join('\n'))();
before(async()=>C.prepare(read('mate-wasm')));
function game(base=180,plus=2){
  const s=R.init();
  s.clock=C.start({base,plus},1000);
  return s;
}
function play(s,uci,elapsed,side=s.turn){
  const stamp=s.clock.at+elapsed;
  if(C.flag(s,stamp))return false;
  const ok=R.act(s,side,{type:'move',from:R.index(uci.slice(0,2)),to:R.index(uci.slice(2,4)),promotion:uci[4]});
  if(ok)C.move(s,stamp);
  return ok;
}
const pgn=s=>R.pgn(s,['Weiß','Schwarz']);
test('Grenzen der freien Eingabe, Start und Fischer-Zuschlag ab dem ersten Zug',()=>{
  for(const [base,plus] of [[5,0],[180,2],[10800,60]])assert(C.config({base,plus}));
  for(const [base,plus] of [[0,0],[4,2],[180.2,0],[720,-1],[Infinity,0],[60,61],[10801,0],[60,'3']]){
    assert(!C.config({base,plus}));
  }
  const s=game();
  assert.deepEqual(C.reading(s,1000),[182000,182000]);
  assert.deepEqual(C.reading(s,2043),[180957,182000]);
  assert(play(s,'e2e4',1043));
  assert.deepEqual(s.clock.left,[182957,182000]);
  assert.deepEqual(C.reading(s,5043),[182957,179000]);
  assert(play(s,'e7e5',3000));
  assert.deepEqual(s.clock.left,[182957,181000]);
  assert.deepEqual(s.clock.log,[182957,181000]);
  assert.deepEqual(C.reading(s,5654),[182346,181000]);
});
test('Anzeige rundet bis zur letzten Millisekunde auf',()=>{
  assert.equal(C.format(180000),'03:00');
  assert.equal(C.format(9999),'00:10,0');
  assert.equal(C.format(9001),'00:09,1');
  assert.equal(C.format(1),'00:00,1');
  assert.equal(C.format(0),'00:00');
  assert.equal(C.pgnTime(5430123),'1:30:30.123');
});
test('Nur ein legaler Zug der aktiven Farbe ändert Zeitstand und Zugliste',()=>{
  const s=game(5,0),old=structuredClone(s);
  assert(!play(s,'e7e5',900,1));assert(!play(s,'e2e5',2300));
  assert.deepEqual(s,old);
  assert(play(s,'e2e4',4999));assert.deepEqual(s.clock.left,[1,5000]);
  assert(!play(s,'e2e4',1000,0));assert.equal(s.clock.log.length,1);
  assert(play(s,'e7e5',4999));assert.deepEqual(s.clock.left,[1,1]);
  assert(C.flag(s,s.clock.at+1));assert.equal(s.end.winner,1);
  assert.deepEqual(s.clock.left,[0,1]);
});
test('Ein verspäteter Timer und ein exakt bei null eintreffender Zug ergeben denselben Zeitverlust',()=>{
  for(const delay of [0,1,118000]){
    const s=game(5,1);
    assert(!play(s,'e2e4',6000+delay));
    assert.deepEqual(s.clock.log,[]);assert.equal(s.end.flag,0);assert.equal(s.end.winner,1);
    assert.deepEqual(s.clock.left,[0,6000]);
    assert(!C.flag(s,1e9));assert(!play(s,'e2e4',10));
    assert.match(pgn(s),/\[Termination "time forfeit"\]/);
    assert.match(pgn(s),/0-1\s*$/);
  }
});
test('Schachmatt bei einer Restmillisekunde gilt, bei null entscheidet vorher die Zeit',()=>{
  for(const late of [false,true]){
    const s=game(5,2);
    for(const move of ['f2f3','e7e5','g2g4'])assert(play(s,move,100));
    const remaining=s.clock.left[1];
    assert.equal(play(s,'d8h4',remaining-Number(!late)),!late);
    assert.equal(s.end.winner,late?0:1);
    assert.equal(s.clock.left[1],late?0:1);
    assert.equal(s.moves.length,late?3:4);
    if(!late)assert.equal(s.end.reason,'Schachmatt');
    assert.deepEqual(C.reading(s,999999),s.clock.left);
  }
});
test('Uhr wechselt bei Rochade, en passant und Umwandlung jeweils nur einmal',()=>{
  for(const seq of ['e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 e1g1','e2e4 a7a6 e4e5 d7d5 e5d6']){
    const s=game();
    for(const move of seq.split(' '))assert(play(s,move,1000));
    assert.equal(s.clock.log.length,seq.split(' ').length);
    assert.equal(s.clock.left[0],182000+Math.ceil(s.clock.log.length/2)*1000);
  }
  const s=game();
  s.fen='4k3/P7/8/8/8/8/8/4K3 w - - 0 1';
  assert(!play(s,'a7a8',34000));assert.equal(s.clock.log.length,0);
  assert(play(s,'a7a8q',40000));assert.equal(s.clock.log[0],144000);
});
test('Für den Zeitentscheid zählt die Mattmöglichkeit der verbleibenden Farbe',()=>{
  for(const [pos,winner] of [
    ['4k3/8/8/8/8/8/8/R3K3 w - - 0 1',-1],
    ['4k3/8/8/8/8/8/8/R3K3 b - - 0 1',0],
    ['3bk3/8/8/8/8/8/8/Q3K3 w - - 0 1',-1],
    ['3nk3/8/8/8/8/8/8/Q3K3 w - - 0 1',-1],
    ['3nk3/8/8/8/8/8/8/R3K3 w - - 0 1',1],
    ['2nnk3/8/8/8/8/8/8/4K3 w - - 0 1',1],
    // Asymmetric locked pawn wall from the MIT-licensed CHA-Solver example.
    ['5b2/p7/Pp3k2/1Pp1pBp1/2P1P1P1/5K2/8/8 w - - 0 1',-1],
    ['5b2/p7/Pp3k2/1Pp1pBp1/2P1P1P1/5K2/8/8 b - - 0 1',0]
  ]){
    const s=game();s.fen=pos;s.turn=Number(pos.includes(' b '));
    assert(C.flag(s,C.due(s)));assert.equal(s.end.winner,winner,pos);
  }
});
test('Dauerhaft geschlossene Bauernkette ist eine tote Stellung',()=>{
  const s=game();
  s.fen='2b1k3/8/8/1p1p1p1p/1P1P1P1P/8/8/2B2K2 w - - 0 1';
  assert(play(s,'f1e1',1900));
  assert.equal(s.end.winner,-1);assert.match(s.end.reason,/Tote Stellung/);
  assert.deepEqual(s.clock.left,[180100,182000]);
});
test('Patt und Stellungswiederholung beenden die Uhr, ein offenes Angebot nicht',()=>{
  const s=game();s.draw=0;
  assert(play(s,'g1f3',319));assert.equal(s.draw,0);
  assert(play(s,'g8f6',111));assert.equal(s.draw,undefined);
  for(const m of ['f3g1','f6g8','g1f3','g8f6','f3g1','f6g8'])assert(play(s,m,2000));
  assert.equal(s.end.winner,-1);assert(!C.flag(s,C.due(s)+1));
  assert.equal((pgn(s).match(/\[%clk /g)||[]).length,8);
  const p=game();p.fen='k7/2Q5/2K5/8/8/8/8/8 w - - 0 1';
  assert(play(p,'c7b6',555));assert.equal(p.end.reason,'Patt');
  assert(!C.flag(p,1e9));
});
test('Beide Restzeiten sind aus der Historie ablesbar und die PGN lässt sich wieder einlesen',()=>{
  const s=game(180,2);
  assert(play(s,'e2e4',500));assert(play(s,'e7e5',3000));assert(play(s,'g1f3',3456));
  const recorded=[0,1,2].map(ply=>[0,1].map(side=>C.recorded(s.clock,ply,side)));
  assert.deepEqual(recorded,[[183500,182000],[183500,181000],[182044,181000]]);
  const text=pgn(s);
  assert.match(text,/\[TimeControl "180\+2"\]/);
  assert.match(text,/e4 \{\[%clk 0:03:03\.500\]\}/);
  const c=new Chess();c.loadPgn(text);
  assert.equal(c.fen(),s.fen);assert.equal(c.getComments().length,3);
  assert(!pgn(R.init()).includes('TimeControl'));
});
test('Übergabe lehnt unzulässige Zeit, falsche aktive Seite und fehlende Zugzeiten ab',()=>{
  const t={control:{base:180,plus:2},phase:'play',s:game()};
  assert(C.valid(t));assert(play(t.s,'e2e4',1));assert(C.valid(t));
  for(const patch of [{log:[]},{log:[0]},{log:[184001]},{plus:-1},{at:1.5},{left:[183999,182001]}]){
    const copy=structuredClone(t);Object.assign(copy.s.clock,patch);assert(!C.valid(copy));
  }
  t.s.turn=0;assert(!C.valid(t));
  assert(!C.valid({s:game()}));assert(C.valid({s:R.init()}));
});
