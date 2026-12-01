import test from 'node:test';
import assert from 'node:assert/strict';
import {persistMediaRecord} from '../src/local-media.js';
test('failed note metadata removes the already-saved blob',async()=>{const files=new Map();await assert.rejects(()=>persistMediaRecord({write:async(k,b)=>files.set(k,b),remove:async k=>files.delete(k),save:()=>{throw new Error('storage full');}},'media',new Blob(['photo']),()=>{}),/storage full/);assert.equal(files.size,0);});
test('successful note keeps its blob and returns the saved message',async()=>{const files=new Map();const result=await persistMediaRecord({write:async(k,b)=>files.set(k,b),remove:async k=>files.delete(k),save:()=>({id:'note'})},'media',new Blob(['photo']));assert.equal(result.id,'note');assert.equal(files.size,1);});
