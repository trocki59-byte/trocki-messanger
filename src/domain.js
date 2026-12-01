export const THEMES=['gece','sade','mor','sicak'];
export function validateText(text){const value=text.trim();if(!value||value.length>4000)throw new Error('Mesaj 1–4000 karakter olmalı.');return value;}
export function validateFile(file){if(!file.size||file.size>10*1024*1024)throw new Error('Dosya boş olmamalı ve en fazla 10 MB olabilir.');if(['image/jpeg','image/png','image/webp','image/gif'].includes(file.type))return 'image';if(['audio/webm','audio/ogg','audio/mp4','audio/mpeg'].includes(file.type.split(';')[0]))return 'audio';throw new Error('JPG, PNG, WebP, GIF veya ses dosyası seç.');}
export function escapeHtml(value=''){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
export function receiptLabel(message,receipts,memberIds){const others=memberIds.filter(id=>id!==message.sender);if(!others.length)return 'Gönderildi';const after=t=>t&&new Date(t)>=new Date(message.created_at);if(others.every(id=>receipts.some(r=>r.user_id===id&&after(r.read_at))))return 'Okundu';if(others.every(id=>receipts.some(r=>r.user_id===id&&(after(r.delivered_at)||after(r.read_at)))))return 'İletildi';return 'Gönderildi';}
export const initials=(name='')=>name.trim().split(/\s+/).slice(0,2).map(s=>s[0]||'').join('').toLocaleUpperCase('tr')||'M';
export const timeLabel=iso=>new Date(iso).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'});
export const isOnline=iso=>iso&&Date.now()-new Date(iso).getTime()<60000;
