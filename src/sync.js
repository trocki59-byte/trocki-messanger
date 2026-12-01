// Every caller waits for requests made while the current load was in flight.
export function coalesceRefresh(run){let running=null;let queued=false;return function refresh(){queued=true;if(!running){running=(async()=>{while(queued){queued=false;await run();}})().finally(()=>{running=null;});}return running;};}
export function incomingWatermark(messages,me){return messages.filter(m=>m.sender!==me).reduce((latest,m)=>!latest||new Date(m.created_at)>new Date(latest)?m.created_at:latest,null);}
