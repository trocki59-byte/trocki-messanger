import test from 'node:test';
import assert from 'node:assert/strict';
import {validateText,validateFile,escapeHtml,receiptLabel} from '../src/domain.js';
test('text rejects empty and overlong input, preserving legitimate content',()=>{
assert.throws(()=>validateText('  '));assert.throws(()=>validateText('a'.repeat(4001)));assert.equal(validateText(' Merhaba 🌿 '),'Merhaba 🌿');
});
test('uploads reject active content, disguised types and size overflow',()=>{
assert.throws(()=>validateFile({type:'image/svg+xml',size:20}));assert.throws(()=>validateFile({type:'text/html',size:20}));assert.throws(()=>validateFile({type:'image/png',size:11000000}));assert.equal(validateFile({type:'image/jpeg',size:20}),'image');assert.equal(validateFile({type:'audio/webm',size:300}),'audio');
});
test('untrusted text is escaped before HTML rendering',()=>assert.equal(escapeHtml('<img onerror="x">&'), '&lt;img onerror=&quot;x&quot;&gt;&amp;'));
test('group receipt status requires every recipient, ignores sender and does not confuse saved with delivered',()=>{
const m={sender:'a',created_at:'2026-12-01T10:00:00Z'};
assert.equal(receiptLabel(m,[],['a','b','c']),'Gönderildi');
assert.equal(receiptLabel(m,[{user_id:'b',delivered_at:'2026-12-01T11:00:00Z',read_at:'2026-12-01T11:00:00Z'}],['a','b','c']),'Gönderildi');
assert.equal(receiptLabel(m,[{user_id:'b',delivered_at:'2026-12-01T11:00:00Z'},{user_id:'c',delivered_at:'2026-12-01T11:00:00Z'}],['a','b','c']),'İletildi');
assert.equal(receiptLabel(m,[{user_id:'b',read_at:'2026-12-01T11:00:00Z'},{user_id:'c',read_at:'2026-12-01T11:00:00Z'}],['a','b','c']),'Okundu');
});
