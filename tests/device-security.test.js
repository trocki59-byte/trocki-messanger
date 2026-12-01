import test from 'node:test';import assert from 'node:assert/strict';
import {validId,readDeviceToken,requireMember,validateMessage,allowedOrigin} from '../supabase/functions/messenger/security.js';
test('device tokens reject missing, malformed and legacy publishable keys',()=>{assert.throws(()=>readDeviceToken(null));assert.throws(()=>readDeviceToken('Bearer sb_publishable_fake'));assert.equal(readDeviceToken('Bearer '+'a'.repeat(64)),'a'.repeat(64));});
test('outsider membership is rejected and valid member accepted',()=>{assert.throws(()=>requireMember([{user_id:'a'}],'b'));assert.doesNotThrow(()=>requireMember([{user_id:'a'}],'a'));});
test('message and UUID validation rejects unsafe requests',()=>{assert.throws(()=>validId('../x'));assert.throws(()=>validateMessage(''));assert.throws(()=>validateMessage('x'.repeat(4001)));assert.equal(validateMessage(' hi '),'hi');});
test('CORS accepts only the app and GitHub Pages origin',()=>{assert.equal(allowedOrigin('https://evil.example'),false);assert.equal(allowedOrigin('https://trocki-messanger.trocki59.chatgpt.site'),true);assert.equal(allowedOrigin('https://trocki59-byte.github.io'),true);});
