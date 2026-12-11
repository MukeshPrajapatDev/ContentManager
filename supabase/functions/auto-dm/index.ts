const origin='https://contentmanager-virid.vercel.app';
const url=Deno.env.get('SUPABASE_URL')||'';
const pub=JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')||'{}').default||Deno.env.get('SUPABASE_ANON_KEY')||'';
const server=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||'';
const secret=Deno.env.get('META_APP_SECRET')||'';
const expected=(Deno.env.get('INSTAGRAM_USERNAME')||'').trim().replace(/^@/,'').toLowerCase();
const enc=new TextEncoder(),hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
const hash=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const igid=v=>typeof v==='string'&&/^\d{1,30}$/.test(v);
const now=()=>new Date().toISOString();
const cors={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
const json=(status,data)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json'}});
const norm=s=>String(s??'').normalize('NFKC').trim().toLowerCase();
const matches=(text,c)=>c.match_type==='any'?c.test_only===true:c.keywords.some(k=>{let a=norm(text),b=norm(k);return !!b&&(c.match_type==='exact'?a===b:a.includes(b))});
const headers={apikey:server,...(server.startsWith('eyJ')?{Authorization:'Bearer '+server}:{}),'Content-Type':'application/json'};
const rest=(path,init={})=>fetch(url+'/rest/v1/'+path,{...init,headers:{...headers,...init.headers},signal:AbortSignal.timeout(8000)});
async function rows(path,init={}){const r=await rest(path,init);if(!r.ok)throw Error('Database request failed ('+r.status+')');return r.status===204?[]:await r.json();}
const patch=(path,body)=>rows(path,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(body)});
const campaignFields='id,media_id,reel_title,name,keywords,match_type,dm_text,public_reply,test_only,state,activated_at,last_checked_at,last_error,created_at,updated_at';
async function tokenFor(w){
 const r=(await rows('meta_connections?select=encrypted_token&workspace_id=eq.'+w+'&limit=1'))[0];
 if(!r)throw Error('Connect Instagram first.');
 const [format,iv,cipher]=String(r.encrypted_token).split(':');if(format!=='v1')throw Error('Reconnect Instagram.');
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const key=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode('hrd-meta-token-v1:'+secret)),'AES-GCM',false,['decrypt']);
 return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv),additionalData:enc.encode(w)},key,bytes(cipher)));
}
async function graph(token,path,params={},payload=null){
 try{
  const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const proof=hex(await crypto.subtle.sign('HMAC',key,enc.encode(token)));
  const endpoint=new URL('https://graph.facebook.com/v26.0/'+path);
  endpoint.search=new URLSearchParams({...params,appsecret_proof:proof}).toString();
  const r=await fetch(endpoint,{method:payload?'POST':'GET',headers:{Authorization:'Bearer '+token,...(payload?{'Content-Type':'application/json'}:{})},...(payload?{body:JSON.stringify(payload)}:{}),signal:AbortSignal.timeout(7000),redirect:'error'});
  const data=await r.json().catch(()=>null);
  if(r.ok&&data&&!data.error)return {ok:true,data};
  const code=Number(data?.error?.code),sub=Number(data?.error?.error_subcode);
  return {ok:false,uncertain:r.status>=500||!data,code:Number.isSafeInteger(code)&&code>0?'Meta '+code+(Number.isSafeInteger(sub)&&sub>0?'/'+sub:''):'HTTP '+r.status};
 }catch{return {ok:false,uncertain:true,code:'Network or timeout'};}
}
async function profile(token){
 const r=await graph(token,'me/assigned_instagram_accounts',{fields:'id,username',limit:'100'});
 for(const ig of r.data?.data||[]){if(!igid(ig.id)||ig.username&&norm(ig.username)!==expected)continue;if(norm(ig.username)===expected)return ig;
 const direct=await graph(token,ig.id,{fields:'id,username'});if(direct.ok&&direct.data.id===ig.id&&norm(direct.data.username)===expected)return direct.data;}
 throw Error('Could not verify connected Instagram account: '+(r.code||'account not assigned'));
}
async function reelList(token,ig){
 const r=await graph(token,ig.id+'/media',{fields:'id,media_product_type,caption,timestamp,permalink',limit:'100'});
 if(!r.ok||!Array.isArray(r.data?.data))throw Error('Could not load reels: '+(r.code||'invalid response'));
 return r.data.data.filter(m=>igid(m.id)&&m.media_product_type==='REELS').map(m=>({id:m.id,title:String(m.caption||'Untitled reel').slice(0,140),timestamp:m.timestamp,permalink:m.permalink}));
}
async function runWorker(){
 const start=Date.now();let sent=0,processed=0,attempted=0;
 // No API call for idle workspaces; process oldest checked campaign first.
 const cs=await rows('auto_dm_campaigns?state=eq.active&or=(lease_until.is.null,lease_until.lt.'+encodeURIComponent(now())+')&order=last_checked_at.asc.nullsfirst&limit=3');
 for(const c of cs){
  if(Date.now()-start>30000||attempted>=3)break;
  const lease=crypto.randomUUID(),filter='auto_dm_campaigns?id=eq.'+c.id+'&workspace_id=eq.'+c.workspace_id;
  const claimed=await patch(filter+'&state=eq.active&updated_at=eq.'+encodeURIComponent(c.updated_at)+'&or=(lease_until.is.null,lease_until.lt.'+encodeURIComponent(now())+')',{lease_id:lease,lease_until:new Date(Date.now()+90000).toISOString()});
  if(!claimed.length)continue;
  const owned=filter+'&lease_id=eq.'+lease;
  let error=null;
  try{
   const token=await tokenFor(c.workspace_id);
   if(!igid(c.instagram_id)||!igid(c.media_id))throw Error('Invalid campaign account');
   const ig=await graph(token,c.instagram_id,{fields:'id,username'});
   if(!ig.ok||ig.data.id!==c.instagram_id||norm(ig.data.username)!==expected)throw Error('Instagram identity verification failed');
   let cursor='',comments=[],more=false;
   for(let i=0;i<3;i++){
    if(Date.now()-start>25000){more=true;break;}
    const r=await graph(token,c.media_id+'/comments',{fields:'id,text,from,timestamp',limit:'100',...(cursor?{after:cursor}:{})});
    if(!r.ok||!Array.isArray(r.data?.data))throw Error('Comment fetch: '+(r.code||'invalid response'));
    comments.push(...r.data.data);
    more=!!r.data.paging?.next;const next=r.data.paging?.cursors?.after;
    if(!more||typeof next!=='string'||!next||next===cursor)break;cursor=next;
   }
   if(more)error='Scan capped at 300 comments; older comments may be missed.';
   const activated=Date.parse(c.activated_at);
   if(!Number.isFinite(activated))throw Error('Invalid activation timestamp');
   for(const comment of comments.sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp))){
    if(Date.now()-start>40000||attempted>=3)break;
    const sender=norm(comment.from?.username),senderId=comment.from?.id,t=Date.parse(comment.timestamp);
    if(!igid(comment.id)||!Number.isFinite(t)||t<=activated||t>Date.now()||Date.now()-t>=7*86400000||!sender||sender===expected||senderId===c.instagram_id||!matches(comment.text,c)||c.test_only&&sender!=='mukeshpdev')continue;
    // Recheck the current state immediately before claiming a send.
    const live=(await rows(owned+'&state=eq.active&select=updated_at&limit=1'))[0];
    if(!live||live.updated_at!==c.updated_at)break;
    const senderKey=await hash(c.workspace_id+':'+sender);
    const reserve=await rest('auto_dm_deliveries',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=representation'},body:JSON.stringify({workspace_id:c.workspace_id,campaign_id:c.id,comment_id:comment.id,sender_key:senderKey,test_only:c.test_only})});
    if(reserve.status===409)continue;
    if(!reserve.ok)throw Error('Could not reserve delivery');
    const entry=(await reserve.json())[0];if(!entry)continue;
    attempted++;
    const confirmLive=(await rows(owned+'&state=eq.active&select=updated_at&limit=1'))[0];
    if(!confirmLive||confirmLive.updated_at!==c.updated_at){await patch('auto_dm_deliveries?id=eq.'+entry.id,{status:'failed',error_code:'Paused before send',completed_at:now()});break;}
    const r=await graph(token,c.instagram_id+'/messages',{}, {recipient:{comment_id:comment.id},message:{text:c.dm_text}});
    const ok=r.ok&&typeof r.data?.message_id==='string'&&!!r.data.message_id;
    let publicStatus=null;
    if(ok&&c.public_reply){
     const still=(await rows(owned+'&state=eq.active&select=updated_at&limit=1'))[0];
     if(still?.updated_at===c.updated_at){const reply=await graph(token,comment.id+'/replies',{}, {message:c.public_reply});publicStatus=reply.ok&&reply.data?.id?'sent':'failed';}
    }
    await patch('auto_dm_deliveries?id=eq.'+entry.id,{status:ok?'sent':r.uncertain||r.ok?'uncertain':'failed',message_id:ok?r.data.message_id:null,error_code:ok?null:r.code||'Missing message ID',public_status:publicStatus,completed_at:now()});
    if(ok)sent++;else{error=r.code||'Delivery uncertain';break;}
   }
  }catch(e){error=String(e.message||'Worker failure').slice(0,180);}
  finally{await patch(owned,{lease_id:null,lease_until:null,last_checked_at:now(),last_error:error});processed++;}
 }
 console.info('Auto DM worker: campaigns='+processed+' attempts='+attempted+' accepted='+sent);
 return {processed,attempted,sent};
}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(req.method!=='POST')return json(405,{error:'POST required'});
 try{
  if(!server||!secret||!expected)return json(503,{error:'Instagram integration unavailable'});
  const worker=req.headers.get('x-auto-dm-worker');
  if(worker!==null){
   if(!/^[0-9a-f]{64}$/.test(worker))return json(401,{error:'Unauthorized'});
   const row=(await rows('auto_dm_worker_auth?id=eq.true&select=secret_hash&limit=1'))[0];
   if(!row||await hash(worker)!==row.secret_hash)return json(401,{error:'Unauthorized'});
   return json(200,await runWorker());
  }
  if(req.headers.get('Origin')!==origin)return json(403,{error:'Unexpected origin'});
  const auth=req.headers.get('Authorization')||'';
  if(!/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(auth))return json(401,{error:'Sign in again.'});
  const body=await req.json(),w=body.workspace_id;
  if(!uuid(w))return json(400,{error:'Invalid workspace'});
  const u=await fetch(url+'/auth/v1/user',{headers:{apikey:pub,Authorization:auth},signal:AbortSignal.timeout(8000)});
  if(!u.ok)return json(401,{error:'Sign in again.'});
  const user=await u.json();
  if(!uuid(user.id))return json(401,{error:'Invalid session'});
  const a=await fetch(url+'/rest/v1/workspace_admins?select=user_id&workspace_id=eq.'+w+'&user_id=eq.'+user.id,{headers:{apikey:pub,Authorization:auth},signal:AbortSignal.timeout(8000)});
  if(!a.ok||!(await a.json()).length)return json(403,{error:'Workspace administrator required'});
  const base='auto_dm_campaigns?workspace_id=eq.'+w;
  if(body.action==='list'){
   const campaigns=await rows(base+'&state=neq.archived&select='+campaignFields+'&order=created_at.desc');
   const deliveries=await rows('auto_dm_deliveries?workspace_id=eq.'+w+'&select=campaign_id,status,error_code,public_status,test_only,created_at,completed_at&order=created_at.desc&limit=200');
   return json(200,{campaigns,deliveries});
  }
  if(body.action==='reels'){const token=await tokenFor(w),ig=await profile(token);return json(200,{reels:await reelList(token,ig)});}
  if(body.action==='save'){
   const name=String(body.name||'').trim(),dm=String(body.dm_text||'').trim(),reply=String(body.public_reply||'').trim(),type=body.match_type,test=body.test_only!==false;
   const keywords=Array.isArray(body.keywords)?[...new Set(body.keywords.map(norm).filter(Boolean))]:[];
   if(!name||name.length>100||!dm||dm.length>1000||reply.length>300||!['exact','contains','any'].includes(type)||type==='any'&&!test||type!=='any'&&(!keywords.length||keywords.length>20||keywords.some(k=>k.length>80)))return json(400,{error:'Check campaign fields. Any-comment matching is test-only.'});
   if(!igid(body.media_id))return json(400,{error:'Select a reel'});
   const token=await tokenFor(w),ig=await profile(token),reel=(await reelList(token,ig)).find(r=>r.id===body.media_id);
   if(!reel)return json(400,{error:'Reel is not on your connected account'});
   const values={instagram_id:ig.id,media_id:reel.id,reel_title:reel.title,name,dm_text:dm,public_reply:reply,match_type:type,keywords,test_only:test,state:'paused',activated_at:null,updated_at:now(),last_error:null};
   if(body.id){
    if(!uuid(body.id))return json(400,{error:'Invalid campaign'});
    const saved=await patch(base+'&id=eq.'+body.id+'&state=eq.paused&or=(lease_until.is.null,lease_until.lt.'+encodeURIComponent(now())+')',values);
    if(!saved.length)return json(409,{error:'Pause campaign and wait for in-flight work to finish before editing.'});
   }else{
    const r=await rest('auto_dm_campaigns',{method:'POST',body:JSON.stringify({...values,workspace_id:w})});
    if(r.status===409)return json(409,{error:'This reel already has a campaign.'});if(!r.ok)throw Error('Could not save campaign');
   }
   return json(200,{saved:true});
  }
  if(!uuid(body.id)||!['activate','pause','archive'].includes(body.action))return json(400,{error:'Invalid campaign action'});
  const path=base+'&id=eq.'+body.id;
  const c=(await rows(path+'&select=*&limit=1'))[0];
  if(!c||c.state==='archived')return json(404,{error:'Campaign not found'});
  if(body.action==='activate'){
   if(c.state!=='paused'||body.confirm!==true)return json(409,{error:'Confirm activation of a paused campaign'});
   if(!c.test_only&&body.confirm_live!==true)return json(400,{error:'Confirm live delivery to people requesting a reply'});
   if(c.match_type==='any'&&!c.test_only)return json(400,{error:'Any-comment is test-only'});
   if((await rows(base+'&state=eq.active&select=id&limit=3')).length>=3)return json(409,{error:'Pilot limit: three active campaigns'});
   const updated=await patch(path+'&state=eq.paused&updated_at=eq.'+encodeURIComponent(c.updated_at)+'&or=(lease_until.is.null,lease_until.lt.'+encodeURIComponent(now())+')',{state:'active',activated_at:now(),updated_at:now(),last_checked_at:null,last_error:null});
   if(!updated.length)return json(409,{error:'Campaign changed or still processing; refresh and retry'});
  }else{
   const updated=await patch(path+'&state=neq.archived&updated_at=eq.'+encodeURIComponent(c.updated_at),{state:body.action==='archive'?'archived':'paused',updated_at:now()});
   if(!updated.length)return json(409,{error:'Campaign changed; refresh and retry'});
  }
  return json(200,{saved:true});
 }catch(e){console.warn('Auto DM request failed');return json(502,{error:String(e.message||'Auto DM failed').slice(0,200)});}
});