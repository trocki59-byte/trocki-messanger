import test from 'node:test';
import assert from 'node:assert/strict';
import {createLocalStore} from '../src/local-store.js';
const storage=()=>{const entries=new Map();return {getItem:key=>entries.get(key)||null,setItem:(key,value)=>entries.set(key,value)};};
test('opens without any account or network and restores the same local workspace',()=>{const disk=storage();const first=createLocalStore(disk);const me=first.open();assert.equal(me.display_name,'Sen');assert.equal(me.user_number,null);assert.equal(createLocalStore(disk).open().id,me.id);assert.equal(first.state().chats[0].is_notes,true);});
test('persists notes and themes across reload, with no remote delivery receipts',()=>{const disk=storage();const first=createLocalStore(disk);const me=first.open();const chat=first.state().chats[0];first.send(chat.id,me.id,'text',' Merhaba ');first.saveProfile(me.id,{theme:'mor'});const restored=createLocalStore(disk);assert.equal(restored.open().theme,'mor');assert.equal(restored.state().messages[0].body,'Merhaba');assert.deepEqual(restored.state().receipts,[]);});
test('rejects empty notes and unknown conversations',()=>{const s=createLocalStore(storage());const me=s.open();assert.throws(()=>s.send('unknown',me.id,'text','hello'));assert.throws(()=>s.send(s.state().chats[0].id,me.id,'text',' '));});
