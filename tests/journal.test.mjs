import assert from 'node:assert/strict';
import test from 'node:test';
import { freshArchive } from '../src/archive.ts';
import { freshProgress } from '../src/learning.ts';
import { startPractice, answerPractice } from '../src/session.ts';
import { JournalStorage, journalKey, journalKeys as keys, recoveryKey } from '../src/journal.ts';

const record=(entry)=>[JSON.stringify({...freshArchive(),seen:[entry]}),JSON.stringify(freshProgress())];
const empty=[JSON.stringify(freshArchive()),JSON.stringify(freshProgress())];
const unpack=raw=>{
  const data=JSON.parse(raw);
  assert.equal(data.version,2);
  return [JSON.stringify(data.archive),JSON.stringify(data.progress)];
};
function fixture(start=record('arrakis')){
  const records=new Map(start.map((value,i)=>[keys[i],value])),tab=new Map(),writes=[],copies=[];
  let denyRead,denyWrite,denyTab,denyRemove;
  const io={getItem(key){if(key===denyRead)throw Error('read');return records.get(key)??null;},
    setItem(key,value){if(key===denyWrite)throw new DOMException('write','QuotaExceededError');writes.push(key);records.set(key,value);}};
  const session={getItem:key=>tab.get(key)??null,
    setItem(key,value){if(denyTab)throw new DOMException('recovery','QuotaExceededError');copies.push(key);tab.set(key,value);},
    removeItem(key){if(denyRemove)throw Error('cleanup');tab.delete(key);}};
  return {records,tab,writes,copies,open(){return new JournalStorage(()=>io,()=>session);},
    read:key=>{denyRead=key;},write:key=>{denyWrite=key;},blockCopy:()=>{denyTab=true;},blockRemoval:()=>{denyRemove=true;}};
}
test('a failed startup read never permits automatic or retry replacement of an existing record',()=>{
  const f=fixture();f.read(keys[1]);
  const journal=f.open();f.read();
  assert.equal(journal.save(record('sietch')),'unavailable');
  assert.equal(journal.save(record('sietch'),true),'changed');
  assert.deepEqual([...f.records.values()],record('arrakis'));
});
test('simultaneous observations reject changed or deleted progress',()=>{
  const f=fixture();const a=f.open(),b=f.open();
  assert.equal(a.save(record('sietch')),null);
  assert.equal(b.save(record('stillsuit')),'changed');
  f.records.delete(journalKey);
  assert.equal(a.save(record('sietch'),true),'changed');
  assert.equal(f.records.has(journalKey),false);
});
test('a retry recognizes an earlier failed commit and saves the newest memory',()=>{
  const f=fixture(),journal=f.open();
  f.write(journalKey);
  assert.equal(journal.save(record('sietch')),'unavailable');
  assert.equal(f.records.get(keys[0]),record('arrakis')[0]);
  assert.equal(f.records.get(journalKey),undefined);
  assert(f.tab.has(recoveryKey));
  f.write();
  assert.equal(journal.save(record('stillsuit'),true),null);
  assert.deepEqual(unpack(f.records.get(journalKey)),record('stillsuit'));
  assert.equal(f.tab.has(recoveryKey),false);
});
test('unreadable or future records are preserved',()=>{
  for(const foreign of ['broken','{"version":3}']){
    const legacy=fixture([foreign,empty[1]]), authoritative=fixture();
    authoritative.records.set(journalKey,foreign);
    for(const f of [legacy,authoritative]){
      const key=f===legacy?keys[0]:journalKey;
      const journal=f.open();
      assert.equal(journal.startup,'unsupported');
      assert.equal(journal.save(record('sietch'),true),'unsupported');
      assert.equal(f.records.get(key),foreign);
    }
    assert.deepEqual(authoritative.open().initial,[null,null]);
  }
});
test('legacy migration is lazy and commits both V1 projections using one write',()=>{
  const history=JSON.stringify({version:1,reviews:{arrakis:{box:3,attempts:5,correct:4,due:1234567}}});
  const old=[record('arrakis')[0],history],f=fixture(old);
  const journal=f.open();
  assert.deepEqual(journal.initial,old);
  assert.deepEqual(f.writes,[]);
  f.write(keys[1]);
  const next=[record('sietch')[0],history];
  assert.equal(journal.save(next),null);
  assert.deepEqual(f.writes,[journalKey]);
  assert.deepEqual(keys.map(key=>f.records.get(key)),old);
  assert.deepEqual(f.open().initial,next);
});
test('first commit and subsequent correct and incorrect answers recover together after reload',()=>{
  for(const choice of ['arrakis','salusa']){
    const f=fixture([]),start=f.open();
    const progress=freshProgress(),archive=freshArchive(),now=1798761600000;
    archive.attempt=startPractice(archive,progress,now,'lesson','before','recognise-arrakis');
    const before=[JSON.stringify(archive),JSON.stringify(progress)];
    f.write(journalKey);
    assert.equal(start.save(before),'unavailable');
    const migrated=f.open();
    assert.equal(migrated.startup,'recovery');
    assert.deepEqual(migrated.initial,before);
    f.write();
    assert.equal(migrated.save(before,true),null);
    const answered=answerPractice(archive,progress,'before',choice,now);
    const after=[JSON.stringify(answered.archive),JSON.stringify(answered.progress)];
    f.write(journalKey);
    assert.equal(migrated.save(after),'unavailable');
    assert.deepEqual(unpack(f.records.get(journalKey)),before);
    for(let i=0;i<2;i++){
      const loaded=f.open();
      assert.equal(loaded.startup,'recovery');
      assert.deepEqual(loaded.initial,after);
      assert.equal(loaded.save(after,true),'unavailable');
    }
    f.write();
    const loaded=f.open(),firstSuccess=f.writes.length;
    assert.equal(loaded.save(after,true),null);
    assert.equal(loaded.save(after,true),null);
    assert.equal(f.writes.length,firstSuccess+1);
    const active=f.open();
    assert.equal(active.startup,null);
    assert.deepEqual(active.initial,after);
    const [persistedArchive,persistedProgress]=active.initial.map(value=>JSON.parse(value));
    assert.equal(answerPractice(persistedArchive,persistedProgress,'before',choice,now+1),undefined);
    assert.deepEqual(persistedProgress.reviews.arrakis,choice==='arrakis'
      ?{attempts:1,correct:1,box:1,due:1798848000000}
      :{attempts:1,correct:0,box:0,due:1798762200000});
  }
});
test('a retained recovery copy cannot replace an externally modified or deleted journal',()=>{
  for(const deleted of [false,true]){
    const f=fixture(), live=f.open();
    assert.equal(live.save(record('sietch')),null);
    f.write(journalKey);
    assert.equal(live.save(record('stillsuit')),'unavailable');
    f.write();
    if(deleted)f.records.delete(journalKey);
    else {
      const current=fixture();assert.equal(current.open().save(record('fremen')),null);
      f.records.set(journalKey,current.records.get(journalKey));
    }
    const recovered=f.open();
    assert.equal(recovered.startup,'changed');
    assert.equal(recovered.save(record('stillsuit'),true),'changed');
    if(deleted)assert.equal(f.records.has(journalKey),false);
    else {
      assert.deepEqual(recovered.initial,record('fremen'));
      assert.deepEqual(unpack(f.records.get(journalKey)),record('fremen'));
    }
  }
});
test('corrupt or incomplete recovery records neither hide good data nor authorize writes',()=>{
  for(const raw of ['{','{"version":1,"before":[null,null,null]}','{"version":1,"before":[null,null,null],"snapshot":"{}"}']){
    const f=fixture();assert.equal(f.open().save(record('fremen')),null);
    f.tab.set(recoveryKey,raw);
    const journal=f.open();
    assert.equal(journal.startup,'invalid-recovery');
    assert.deepEqual(journal.initial,record('fremen'));
    assert.equal(journal.save(record('stillsuit'),true),'invalid-recovery');
    assert.equal(f.tab.get(recoveryKey),raw);
    assert.equal(journal.discardRecovery(),true);
    assert.deepEqual(f.open().initial,record('fremen'));
  }
});
test('quota in both stores never exposes a partially persisted answer after reload',()=>{
  const f=fixture(),journal=f.open();
  assert.equal(journal.save(record('sietch')),null);
  f.write(journalKey);f.blockCopy();
  assert.equal(journal.save(record('stillsuit')),'unavailable');
  assert.deepEqual(f.open().initial,record('sietch'));
  assert.equal(f.tab.has(recoveryKey),false);
});
test('reload recognizes a committed copy even if removing its recovery record failed',()=>{
  const f=fixture(),journal=f.open();
  f.write(journalKey);assert.equal(journal.save(record('sietch')),'unavailable');
  f.write();f.blockRemoval();assert.equal(journal.save(record('sietch'),true),null);
  assert(f.tab.has(recoveryKey));
  const reopened=f.open();
  assert.equal(reopened.startup,null);
  assert.deepEqual(reopened.initial,record('sietch'));
  assert.equal(reopened.save(record('fremen')),null);
  assert.deepEqual(unpack(f.records.get(journalKey)),record('fremen'));
});
test('a torn authoritative envelope is never replaced with an older legacy record',()=>{
  const f=fixture();
  const torn=JSON.stringify({version:2,archive:freshArchive()});
  f.records.set(journalKey,torn);
  const journal=f.open();
  assert.equal(journal.startup,'unsupported');
  assert.deepEqual(journal.initial,[null,null]);
  assert.equal(journal.save(record('sietch'),true),'unsupported');
  assert.equal(f.records.get(journalKey),torn);
  assert.deepEqual(keys.map(key=>f.records.get(key)),record('arrakis'));
});
test('a failed source read cannot replace an already staged first migration on retry',()=>{
  const f=fixture([]),start=f.open();
  f.write(journalKey);assert.equal(start.save(record('sietch')),'unavailable');
  const staged=f.tab.get(recoveryKey);
  f.read(journalKey);
  const reopened=f.open();
  assert.equal(reopened.startup,'blocked-recovery');
  f.read();f.write();
  assert.equal(reopened.save(record('fremen'),true),'blocked-recovery');
  assert.equal(f.tab.get(recoveryKey),staged);
  assert.equal(f.records.has(journalKey),false);
  assert.deepEqual(f.open().initial,record('sietch'));
});
test('a later unreadable save can refresh the tab copy only against a verified source',()=>{
  const f=fixture(),live=f.open();
  assert.equal(live.save(record('sietch')),null);
  f.write(journalKey);
  assert.equal(live.save(record('stillsuit')),'unavailable');
  f.read(journalKey);
  assert.equal(live.save(record('fremen')),'unavailable');
  f.read();
  const recovered=f.open();
  assert.equal(recovered.startup,'recovery');
  assert.deepEqual(recovered.initial,record('fremen'));
  f.write();
  assert.equal(recovered.save(record('fremen'),true),null);
  assert.deepEqual(f.open().initial,record('fremen'));
});
