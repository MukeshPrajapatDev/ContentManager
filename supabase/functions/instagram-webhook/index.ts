// Meta Instagram webhook: verification and signed-event diagnostics only.
// No messages or comment storage until automation rules are implemented.
const encoder=new TextEncoder();
const text=(status,body)=>new Response(body,{status,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
function equal(a,b){const x=encoder.encode(a),y=encoder.encode(b);if(x.length!==y.length)return false;let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0}
async function verified(raw,signature,secret){
 if(!/^sha256=[a-f0-9]{64}$/i.test(signature))return false;
 const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 const bytes=Uint8Array.from(signature.slice(7).match(/../g),x=>parseInt(x,16));
 return await crypto.subtle.verify('HMAC',key,bytes,raw);
}
Deno.serve(async req=>{
 if(req.method==='GET'){
  const token=Deno.env.get('META_WEBHOOK_VERIFY_TOKEN');
  if(!token||token.length<32)return text(503,'Webhook verification not configured');
  const params=new URL(req.url).searchParams;
  const challenge=params.get('hub.challenge');
  if(params.get('hub.mode')==='subscribe'&&challenge&&challenge.length<=256&&equal(params.get('hub.verify_token')||'',token))return text(200,challenge);
  return text(403,'Verification failed');
 }
 if(req.method!=='POST')return text(405,'Method not allowed');
 const secret=Deno.env.get('META_APP_SECRET');
 if(!secret)return text(503,'Webhook unavailable');
 const signature=req.headers.get('x-hub-signature-256')||'';
 if(!/^sha256=[a-f0-9]{64}$/i.test(signature))return text(401,'Invalid signature');
 if(Number(req.headers.get('content-length'))>1048576)return text(413,'Payload too large');
 try{
  const reader=req.body?.getReader();if(!reader)return text(400,'Missing body');
  const parts=[];let length=0;
  while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>1048576){await reader.cancel();return text(413,'Payload too large')}parts.push(value);}
  const raw=new Uint8Array(length);let offset=0;for(const part of parts){raw.set(part,offset);offset+=part.length}
  if(!await verified(raw,signature,secret))return text(401,'Invalid signature');
  let payload;try{payload=JSON.parse(new TextDecoder().decode(raw))}catch(_){return text(400,'Invalid JSON')}
  if(payload?.object==='instagram'&&Array.isArray(payload.entry)){
   let comments=0;
   for(const entry of payload.entry){if(!Array.isArray(entry?.changes))continue;for(const change of entry.changes){if(change?.field==='comments')comments++;}}
   console.info('Instagram webhook signature verified; comment events: '+comments);
  }
  return text(200,'EVENT_RECEIVED');
 }catch(_){return text(500,'Webhook processing failed')}
});
