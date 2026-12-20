// Read the actual inline code and data. Node, no network, no browser.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const test=require('node:test');
const html=fs.readFileSync(path.resolve(__dirname,'..','index.html'),'utf8');
const read=id=>html.split('id="'+id+'">')[1].split('</script>')[0];
const [C,Chess]=Function(read('chess-lib')+'\n'+read('rules')+'\n'+read('annotations')+'\nreturn [Commentary, ChessLib.Chess];')();
const book=C.catalogue(read('opening-book'));
const last=line=>C.reader(book)(line.split(' ')).at(-1);
function composed(position,san){
  const c=new Chess(position+' w - - 0 1');
  return C.explain(c,c.move(san,{strict:true}),1);
}
test('Every embedded position round-trips with its castling and en passant rights',()=>{
  assert.equal(book.size,3865);
  for(const [key,opening] of book){
    const c=new Chess(key+' 0 1');
    assert.equal(C.key(c.fen()),key);
    assert.match(opening.eco,/^[A-E][0-9]{2}$/);
    assert(opening.name.length>1);
  }
  assert.equal(C.ideas.size,73);
  for(const san of new Chess().moves()){
    assert(last(san)?.opening,san);assert(C.ideas.has(san));
  }
  for(const [line,note] of C.ideas){
    assert(last(line),line);
    assert(note.text.length>=32,line);
    for(const mark of note.marks)assert.match(mark,/^[a-h][1-8]$/);
  }
});
test('Names follow the resulting position, including transpositions',()=>{
  const italian=last('e4 e5 Nf3 Nc6 Bc4');
  assert.equal(italian.title,'Italienische Partie');
  assert.equal(italian.opening.eco,'C50');
  assert.equal(italian.notation,'3. Lc4');assert.equal(italian.san,'Bc4');
  assert.deepEqual(italian.marks,['f7']);
  assert.deepEqual(italian.opening,last('Nf3 Nc6 e4 e5 Bc4').opening);
  assert.equal(last('e4 e5 Nf3 Nc6 Bb5').title,'Spanische Partie');
  assert.equal(last('e4 e5 Nf3 Nc6 Bb5 Nf6').opening.variant,'Berliner Verteidigung');
  assert.equal(last('e4 c5').title,'Sizilianische Verteidigung');
  assert.equal(last('d4 d5 c4').title,'Damengambit');
  assert.equal(last('e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6').opening.variant,'Najdorf-Variante');
  const unknown=last('e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5');
  assert(!unknown.opening);
  assert.equal(unknown.known.at,'4… d5');
});
test('A fork names real targets. A pinned knight is not counted as a fork',()=>{
  const fork=last('e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7');
  assert.equal(fork.title,'Springergabel');
  assert.deepEqual(fork.marks,['d8','h8']);
  assert.equal(fork.notation,'6. Sxf7');
  assert.equal(composed('3r1r1k/8/4P3/8/8/8/8/K7','e7').title,'Bauerngabel');
  assert.notEqual(composed('k3r3/8/3q1r2/8/8/2N5/8/4K3','Ne4').title,'Springergabel');
});
test('Pins, skewers, checks and special moves',()=>{
  assert.equal(last('d4 Nf6 c4 e6 Nc3 Bb4').title,'Fesselung');
  assert.equal(last('d4 d5 c4 e6 Nc3 Nf6 Bg5').title,'Relative Fesselung');
  assert.equal(composed('8/8/8/r2k4/8/8/6R1/7K','Rg5+').title,'Spieß');
  assert.equal(composed('4k3/8/8/8/8/8/4B3/K3R3','Bc4+').title,'Abzugsschach');
  assert.equal(composed('4k3/8/8/8/8/8/4B3/K3R3','Bb5+').title,'Doppelschach');
  assert.equal(last('g3 d5 Bg2').title,'Fianchetto');
  const ep=last('e4 a6 e5 d5 exd6');
  assert.equal(ep.title,'En passant');assert.deepEqual(ep.marks,['d5']);
  assert.equal(last('e4 e5 Nf3 Nc6 Bc4 Nf6 O-O').title,'Kurze Rochade');
  assert.equal(last('d4 d5 Nc3 Nf6 Bf4 c6 Qd2 e6 O-O-O').title,'Lange Rochade');
  assert.equal(composed('k7/5P2/8/8/8/8/8/7K','f8=N').title,'Unterverwandlung');
  assert.equal(composed('k7/5P2/8/8/8/8/8/7K','f8=Q+').title,'Umwandlung');
  assert.equal(C.localSAN('fxg8=N+'),'fxg8=S+');
});
test('King position, actual checkmate and stalemate decide the caption',()=>{
  assert.equal(last('f3 e5 g4 Qh4#').title,'Narrenmatt');
  assert.equal(last('e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#').title,'Schäfermatt');
  assert.equal(composed('6rk/6pp/8/4N3/8/8/8/7K','Nf7#').title,'Ersticktes Matt');
  assert.equal(composed('6k1/5ppp/8/8/8/8/8/R6K','Ra8#').title,'Matt auf der Grundreihe');
  assert.equal(composed('7k/5K2/8/6Q1/8/8/8/8','Qg6').title,'Patt');
});
test('Annotations stay local to the supplied move list and require an exact final position',()=>{
  const line=C.reader(book);
  const old=line(['e4','e5','Nf3']);
  assert.equal(old.length,3);
  assert.equal(line(['e4','e5','Nf3','Nc6'])[1],old[1]);
  assert.equal(line(['d4'])[0].notation,'1. d4');
  assert.deepEqual(line(['e4'],new Chess().fen()),[]);
  assert.deepEqual(line(['e4','Qh4#']),[]);
  assert.deepEqual(line([]),[]);
  assert.equal(line(['e4','e5'])[1].title,'Offenes Spiel');
});
