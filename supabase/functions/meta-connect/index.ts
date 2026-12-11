const origin='https://contentmanager-virid.vercel.app';
const redirect=origin+'/meta-connect';
const appId='1700235241729885',configId='1156837890259037',version='v26.0';
const url=Deno.env.get('SUPABASE_URL')||'';
const pub=JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')||'{}').default||Deno.env.get('SUPABASE_ANON_KEY')||'';
const server=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||'';
const cors={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
const json=(status,data)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json'}});
const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const hash=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const b64=b=>btoa(Array.from(new Uint8Array(b),x=>String.fromCharCode(x)).join(''));
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(req.method!=='POST')return json(405,{error:'POST required'});
 if(req.headers.get('Origin')!==origin)return json(403,{error:'Unexpected origin'});
 const auth=req.headers.get('Authorization')||'';
 if(!/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/i.test(auth))return json(401,{error:'Missing or malformed HRD Studio session token. Sign in again.'});
 try{
 const body=await req.json();const w=body.workspace_id;
 if(typeof w!=='string'||!uuid.test(w))return json(400,{error:'Invalid workspace'});
 const userHeaders={apikey:pub,Authorization:auth};
 const userRes=await fetch(url+'/auth/v1/user',{headers:userHeaders,signal:AbortSignal.timeout(10000)});
 if(!userRes.ok)return json(401,{error:'Sign in again'});
 const user=await userRes.json();
 if(!uuid.test(user.id))return json(401,{error:'Invalid session'});
 const admin=await fetch(url+'/rest/v1/workspace_admins?select=user_id&workspace_id=eq.'+w+'&user_id=eq.'+user.id,{headers:userHeaders,signal:AbortSignal.timeout(10000)});
 if(!admin.ok||!(await admin.json()).length)return json(403,{error:'Workspace administrator required'});
 const secret=Deno.env.get('META_APP_SECRET');
 if(!secret||!server)return json(503,{error:'Add META_APP_SECRET to Supabase Edge Function Secrets first.'});
 const headers={apikey:server,...(server.startsWith('eyJ')?{Authorization:'Bearer '+server}:{}),'Content-Type':'application/json'};
 const rest=(path,init={})=>fetch(url+'/rest/v1/'+path,{...init,headers:{...headers,...init.headers},signal:AbortSignal.timeout(10000)});

 // Verify the existing encrypted connection without changing the active analytics provider.
 if(['verify','subscribe_webhook','test_reels','test_comments','test_private_reply'].includes(body.action)){
  const expected=(Deno.env.get('INSTAGRAM_USERNAME')||'').trim().replace(/^@/,'').toLowerCase();
  if(!/^[a-z0-9_.]{1,30}$/.test(expected))return json(503,{error:'Configure INSTAGRAM_USERNAME in Edge Function Secrets first.'});
  const stored=await rest('meta_connections?select=encrypted_token&workspace_id=eq.'+w+'&limit=1');
  if(!stored.ok)return json(503,{error:'Could not read the saved Meta connection.'});
  const row=(await stored.json())[0];
  if(!row)return json(404,{error:'No Meta authorization saved. Connect Instagram first.'});
  let token;
  try{
   const [format,iv,cipher]=String(row.encrypted_token).split(':');
   if(format!=='v1'||!iv||!cipher)throw Error('Invalid token format');
   const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
   const key=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode('hrd-meta-token-v1:'+secret)),'AES-GCM',false,['decrypt']);
   token=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv),additionalData:enc.encode(w)},key,bytes(cipher)));
  }catch(_){return json(409,{error:'Saved Meta authorization cannot be decrypted. Reconnect Instagram.'});}
  const codes=new Set();
  const graph=async(path,params={},credential=token,method='GET',payload=null)=>{
   try{
    const hkey=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
    const proof=hex(await crypto.subtle.sign('HMAC',hkey,enc.encode(credential)));
    const endpoint=new URL('https://graph.facebook.com/'+version+'/'+path);
    endpoint.search=new URLSearchParams({...params,appsecret_proof:proof}).toString();
    const response=await fetch(endpoint,{method,headers:{Authorization:'Bearer '+credential,...(payload?{'Content-Type':'application/json'}:{})},...(payload?{body:JSON.stringify(payload)}:{}),signal:AbortSignal.timeout(10000),redirect:'error'});
    const data=await response.json().catch(()=>null);
    if(!response.ok||!data||data.error){const code=Number(data?.error?.code);if(Number.isInteger(code)&&code>0)codes.add(code);return null;}
    return data;
   }catch(_){return null;}
  };
  const fields='id,username,followers_count';
  const [assigned,pages]=await Promise.all([
   graph('me/assigned_instagram_accounts',{fields,limit:'100'}),
   graph('me/accounts',{fields:'id,access_token,instagram_business_account{'+fields+'}',limit:'100'})
  ]);
  const candidates=[];
  for(const ig of assigned?.data||[])candidates.push({ig,credential:token});
  for(const page of pages?.data||[])if(page.instagram_business_account)candidates.push({ig:page.instagram_business_account,credential:page.access_token||token});
  const validId=id=>typeof id==='string'&&/^\d{1,30}$/.test(id);
  // Some Meta configurations return only an ID; fetch the profile directly in that case.
  const found=await Promise.all(candidates.slice(0,100).filter(({ig})=>validId(ig?.id)&&(!ig.username||String(ig.username).toLowerCase()===expected)).map(async({ig,credential})=>{
   if(String(ig.username||'').toLowerCase()===expected&&Number.isSafeInteger(ig.followers_count)&&ig.followers_count>=0)return ig;
   return await graph(ig.id,{fields},credential);
  }));
  const match=found.find(ig=>ig&&validId(ig.id)&&String(ig.username||'').toLowerCase()===expected&&Number.isSafeInteger(ig.followers_count)&&ig.followers_count>=0);
  if(!match){
   const detail=codes.has(190)?'The Meta token may be expired or invalid. Reconnect if needed.':'Confirm the Instagram account is assigned to the integration and the required Instagram/Page permissions are granted.';
   return json(422,{error:'Meta could not verify @'+expected+' or read its follower count. '+detail,meta_codes:[...codes]});
  }
  if(['test_reels','test_comments','test_private_reply'].includes(body.action)){
   // Controlled diagnostic: only the connected creator's reels and the named tester.
   const tester='mukeshpdev',keywords=new Set(['HRDTEST','HRDTEST2026']);
   codes.clear();
   const media=await graph(match.id+'/media',{fields:'id,media_product_type,permalink,caption,timestamp',limit:'100'},token);
   if(!Array.isArray(media?.data))return json(422,{error:'Meta could not list Instagram media. API codes: '+([...codes].join(', ')||'unavailable')});
   const reels=media.data.filter(m=>validId(m.id)&&m.media_product_type==='REELS');
   if(body.action==='test_reels')return json(200,{reels:reels.map(m=>({id:m.id,caption:String(m.caption||'').slice(0,100),timestamp:m.timestamp}))});
   if(!validId(body.media_id)||!reels.some(m=>m.id===body.media_id))return json(400,{error:'Choose a reel from the connected account.'});
   const eligible=c=>validId(c?.id)&&String(c.from?.username||c.username||'').toLowerCase()===tester&&keywords.has(String(c.text||'').trim().toUpperCase())&&Number.isFinite(Date.parse(c.timestamp))&&Date.now()-Date.parse(c.timestamp)>=0&&Date.now()-Date.parse(c.timestamp)<7*86400000;
   const matches=[];let cursor='',more=false;
   for(let i=0;i<5;i++){
    const page=await graph(body.media_id+'/comments',{fields:'id,text,from,timestamp',limit:'100',...(cursor?{after:cursor}:{})},token);
    if(!Array.isArray(page?.data))return json(422,{error:'Meta could not read reel comments. API codes: '+([...codes].join(', ')||'unavailable')});
    matches.push(...page.data.filter(eligible));
    more=!!page.paging?.next;const next=page.paging?.cursors?.after;
    if(!more||typeof next!=='string'||!next||next===cursor)break;cursor=next;
   }
   if(body.action==='test_comments')return json(200,{matches:[...new Map(matches.map(c=>[c.id,c])).values()].sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp)).map(c=>({id:c.id,text:c.text,username:tester,timestamp:c.timestamp})),truncated:more});
   if(body.confirm!==true||!validId(body.comment_id)||!matches.some(c=>c.id===body.comment_id))return json(400,{error:'Choose and confirm an eligible test comment from @'+tester+' first.'});
   codes.clear();
   const sent=await graph(match.id+'/messages',{},token,'POST',{recipient:{comment_id:body.comment_id},message:{text:'HRD Studio test successful! This is a private reply to your test comment.'}});
   if(typeof sent?.message_id!=='string'||!sent.message_id)return json(422,{error:'Meta did not confirm delivery. API codes: '+([...codes].join(', ')||'unavailable')+'. Check the tester inbox before retrying; do not repeatedly send the same comment.'});
   return json(200,{sent:true,message_id:sent.message_id});
  }
  if(body.action==='subscribe_webhook'){
   // Unified Login: subscribe the verified Instagram account directly with the existing SUAT.
   const direct=await graph(match.id,{fields:'id,username'},token);
   if(direct?.id!==match.id||String(direct?.username||'').toLowerCase()!==expected)return json(422,{error:'The saved Unified Login token could not verify the Instagram account directly.',meta_codes:[...codes]});
   codes.clear();
   const edge=match.id+'/subscribed_apps';
   const current=await graph(edge,{},token);
   const isOurs=a=>String(a?.id||a?.instagram_business_account?.id||a?.app?.id||'')===appId;
   const fieldsOf=a=>Array.isArray(a?.subscribed_fields)?a.subscribed_fields.filter(f=>typeof f==='string'):[];
   const existing=Array.isArray(current?.data)?current.data.find(isOurs):null;
   if(existing&&fieldsOf(existing).includes('comments'))return json(200,{subscribed:true,readback_verified:true,already_subscribed:true,instagram:{id:match.id,username:match.username}});
   // Preserve previously requested messaging fields when enabling comments.
   const fields=[...new Set([...fieldsOf(existing),'comments','messages','messaging_postbacks'])];
   const added=await graph(edge,{subscribed_fields:fields.join(',')},token,'POST');
   if(added?.success!==true)return json(422,{error:'Meta rejected the direct Instagram webhook subscription (Unified Login). Check Instagram webhook fields and account permissions.',meta_codes:[...codes]});
   const confirmed=await graph(edge,{},token);
   const row=Array.isArray(confirmed?.data)?confirmed.data.find(isOurs):null;
   return json(200,{subscribed:true,readback_verified:!!row&&fieldsOf(row).includes('comments'),already_subscribed:false,instagram:{id:match.id,username:match.username}});
  }
  return json(200,{connected:true,verified:true,instagram:{id:match.id,username:match.username,followers_count:match.followers_count}});
 }
 if(body.action==='start'){
  const state=hex(crypto.getRandomValues(new Uint8Array(32)));
  const saved=await rest('meta_oauth_pending?on_conflict=workspace_id,user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({workspace_id:w,user_id:user.id,state_hash:await hash(state),expires_at:new Date(Date.now()+600000).toISOString()})});
  if(!saved.ok)return json(503,{error:'Could not start authorization'});
  const u=new URL('https://www.facebook.com/'+version+'/dialog/oauth');
  u.search=new URLSearchParams({client_id:appId,config_id:configId,redirect_uri:redirect,response_type:'code',override_default_response_type:'true',state}).toString();
  return json(200,{login_url:u.toString(),state});
 }
 if(body.action!=='exchange'||typeof body.state!=='string'||!/^[0-9a-f]{64}$/.test(body.state)||typeof body.code!=='string'||!body.code||body.code.length>8192)return json(400,{error:'Invalid authorization response'});
 const used=await rest('meta_oauth_pending?workspace_id=eq.'+w+'&user_id=eq.'+user.id+'&state_hash=eq.'+await hash(body.state)+'&expires_at=gt.'+encodeURIComponent(new Date().toISOString()),{method:'DELETE',headers:{Prefer:'return=representation'}});
 if(!used.ok||!(await used.json()).length)return json(400,{error:'Authorization expired or already used. Start again.'});
 const exchange=new URL('https://graph.facebook.com/'+version+'/oauth/access_token');
 exchange.search=new URLSearchParams({client_id:appId,client_secret:secret,redirect_uri:redirect,code:body.code}).toString();
 const tokenRes=await fetch(exchange,{signal:AbortSignal.timeout(15000),redirect:'error'});
 const result=await tokenRes.json().catch(()=>null);
 if(!tokenRes.ok||typeof result?.access_token!=='string')return json(400,{error:'Meta rejected the authorization code. Check the registered redirect URL and app configuration.',meta_code:Number(result?.error?.code)||null});
 const token=result.access_token;
 const key=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode('hrd-meta-token-v1:'+secret)),'AES-GCM',false,['encrypt']);
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(w)},key,enc.encode(token));
 const saved=await rest('meta_connections?on_conflict=workspace_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({workspace_id:w,encrypted_token:'v1:'+b64(iv)+':'+b64(cipher),connected_at:new Date().toISOString()})});
 if(!saved.ok)return json(503,{error:'Authorization succeeded but secure storage failed. Start again.'});
 return json(200,{connected:true});
 }catch(_){return json(502,{error:'Could not complete Meta authorization. Try again.'})}
});