import test from 'node:test';
import assert from 'node:assert/strict';
import {coalesceRefresh,incomingWatermark} from '../src/sync.js';
test('every queued refresh waits until a newly created chat is loaded',async()=>{
 let release;let runs=0;let loaded=false;
 const refresh=coalesceRefresh(async()=>{runs++;if(runs===1)await new Promise(r=>release=r);else loaded=true;});
 const first=refresh();await Promise.resolve();const second=refresh();release();await second;assert.equal(loaded,true);await first;assert.equal(runs,2);
});
test('a reply does not hide the last received message watermark',()=>{
 const list=[{sender:'b',created_at:'2026-12-01T10:00:00Z'},{sender:'a',created_at:'2026-12-01T10:01:00Z'}];
 assert.equal(incomingWatermark(list,'a'),'2026-12-01T10:00:00Z');assert.equal(incomingWatermark([{sender:'a',created_at:'later'}],'a'),null);
});
