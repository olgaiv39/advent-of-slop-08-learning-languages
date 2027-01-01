import assert from 'node:assert/strict';
import test from 'node:test';
import { JournalStorage, journalKeys as keys } from '../src/journal.ts';

const record=value=>JSON.stringify({version:1,value});
function fixture(start=[record('original'),record('reviews')]){
  const records=new Map(start.map((value,i)=>[keys[i],value]));
  let denyRead,denyWrite;
  const io={getItem(key){if(key===denyRead)throw Error('read');return records.get(key)??null;},
    setItem(key,value){if(key===denyWrite)throw Error('write');records.set(key,value);}};
  return {records,io,read:key=>{denyRead=key;},write:key=>{denyWrite=key;}};
}
test('a failed startup read never permits automatic or retry replacement of an existing record',()=>{
  const f=fixture();f.read(keys[1]);
  const journal=new JournalStorage(()=>f.io);f.read();
  assert.equal(journal.save([record('different'),record('local')]),'unavailable');
  assert.equal(journal.save([record('different'),record('local')],true),'changed');
  assert.deepEqual([...f.records.values()],[record('original'),record('reviews')]);
});
test('simultaneous observations reject changed or deleted progress',()=>{
  const f=fixture();const a=new JournalStorage(()=>f.io),b=new JournalStorage(()=>f.io);
  assert.equal(a.save([record('new'),record('reviews')]),null);
  assert.equal(b.save([record('stale'),record('reviews')]),'changed');
  f.records.delete(keys[0]);
  assert.equal(a.save([record('resurrect'),record('reviews')]),'changed');
  assert.equal(f.records.has(keys[0]),false);
});
test('a retry recognizes an earlier successful half-write and saves the newest memory',()=>{
  const f=fixture();const journal=new JournalStorage(()=>f.io);
  f.write(keys[1]);
  assert.equal(journal.save([record('first'),record('stale review')]),'unavailable');
  assert.equal(f.records.get(keys[0]),record('first'));
  f.write();
  assert.equal(journal.save([record('latest'),record('latest review')],true),null);
  assert.deepEqual([...f.records.values()],[record('latest'),record('latest review')]);
});
test('unreadable or future records are preserved',()=>{
  for(const foreign of ['broken','{"version":2}']){
    const f=fixture([foreign,record('reviews')]);const journal=new JournalStorage(()=>f.io);
    assert.equal(journal.save([record('local'),record('reviews')]),'unsupported');
    assert.equal(f.records.get(keys[0]),foreign);
  }
});
