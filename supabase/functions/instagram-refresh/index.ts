const SUPABASE=Deno.env.get('SUPABASE_URL')||'';
const KEY=JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')||'{}').default||Deno.env.get('SUPABASE_ANON_KEY')||'';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
const json=(status,data)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json'}});
const SERVER_KEY=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||'';
const ACTOR='https://api.apify.com/v2/acts/apify~instagram-profile-scraper/run-sync-get-dataset-items?timeout=45&maxTotalChargeUsd=0.05&limit=1';
const day=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day};
const validCount=n=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=10000000000;
async function metaProfile(row,w,expected){
 const secret=Deno.env.get('META_APP_SECRET');
 if(!secret)throw Error('Meta app secret is not configured.');
 const enc=new TextEncoder(),version='v26.0';
 const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
  let token;
  try{
   const [format,iv,cipher]=String(row.encrypted_token).split(':');
   if(format!=='v1'||!iv||!cipher)throw Error('Invalid token format');
   const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
   const key=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode('hrd-meta-token-v1:'+secret)),'AES-GCM',false,['decrypt']);
   token=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv),additionalData:enc.encode(w)},key,bytes(cipher)));
  }catch(_){throw Error('Saved Meta authorization cannot be decrypted. Reconnect Instagram.');}
  const codes=new Set();
  const graph=async(path,params={},credential=token)=>{
   try{
    const hkey=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
    const proof=hex(await crypto.subtle.sign('HMAC',hkey,enc.encode(credential)));
    const endpoint=new URL('https://graph.facebook.com/'+version+'/'+path);
    endpoint.search=new URLSearchParams({...params,appsecret_proof:proof}).toString();
    const response=await fetch(endpoint,{headers:{Authorization:'Bearer '+credential},signal:AbortSignal.timeout(10000),redirect:'error'});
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
   throw Error('Meta could not verify @'+expected+' or read its follower count. '+detail);
  }

 // Following count is optional; do not let missing access to it block follower analytics.
 const selected=candidates.find(c=>c.ig?.id===match.id);
 const [extra,media]=await Promise.all([graph(match.id,{fields:'follows_count'},selected?.credential||token),graph(match.id,{fields:'media_count'},selected?.credential||token)]);
 const mediaCount=validCount(media?.media_count)?media.media_count:null;
 return {followers:match.followers_count,following:validCount(extra?.follows_count)?extra.follows_count:null,media_count:mediaCount};
}
Deno.serve(async(req)=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 const reply=(status,message)=>json(status,{error:message});
 if(req.method!=='POST')return reply(405,'POST required.');
 const auth=req.headers.get('Authorization');
 if(typeof auth!=='string'||!/^Bearer [^\s]+$/.test(auth))return reply(401,'Sign in first.');
 const body=await req.json().catch(()=>null);
 const w=body?.workspace_id;
 if(typeof w!=='string'||!/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(w))return reply(400,'Invalid workspace.');
 const headers={apikey:KEY,Authorization:auth,'Content-Type':'application/json'};
 const rest=(path,init={})=>fetch(SUPABASE+'/rest/v1/'+path,{...init,headers:{...headers,...init.headers},signal:AbortSignal.timeout(10000)});
 try{
  const user=await fetch(SUPABASE+'/auth/v1/user',{headers,signal:AbortSignal.timeout(10000)});
  if(!user.ok)return reply(401,'Your session has expired. Sign in again.');
  const u=await user.json();
  const a=await rest('workspace_members?select=user_id&workspace_id=eq.'+w+'&user_id=eq.'+encodeURIComponent(u.id));
  if(!a.ok)return reply(503,'Could not verify workspace access.');
  if(!(await a.json()).length)return reply(403,'Only approved workspace members can fetch counts.');
  const token=Deno.env.get('APIFY_TOKEN');
  const username=(Deno.env.get('INSTAGRAM_USERNAME')||'').trim().replace(/^@/,'');
  if(!/^[-a-zA-Z0-9_.]{1,30}$/.test(username))return reply(503,'Configure INSTAGRAM_USERNAME in Supabase Edge Function Secrets first.');
  if(!SERVER_KEY)return reply(503,'Server refresh configuration unavailable.');
  const serverHeaders={apikey:SERVER_KEY,'Content-Type':'application/json',...(SERVER_KEY.startsWith('eyJ')?{Authorization:'Bearer '+SERVER_KEY}:{})};
  const serverRest=(path,init={})=>fetch(SUPABASE+'/rest/v1/'+path,{...init,headers:{...serverHeaders,...init.headers},signal:AbortSignal.timeout(10000)});
  const connected=await serverRest('meta_connections?workspace_id=eq.'+w+'&select=encrypted_token&limit=1');
  if(!connected.ok)return reply(503,'Could not check Meta connection.');
  const connection=(await connected.json())[0];
  if(!connection&&!token)return reply(503,'Connect Instagram or configure APIFY_TOKEN.');
  const today=day(),now=new Date(),next=new Date(now.getTime()+90000).toISOString();
  const lock=await serverRest('instagram_refresh_gate?workspace_id=eq.'+w+'&next_allowed_at=lte.'+encodeURIComponent(now.toISOString()),{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({next_allowed_at:next})});
  if(!lock.ok)return reply(503,'Could not reserve a refresh.');
  if(!(await lock.json()).length){
   const previous=await rest('instagram_snapshots?workspace_id=eq.'+w+'&select=snapshot_date,followers,following,media_count,source,recorded_at&order=snapshot_date.desc&limit=1');
   if(!previous.ok)return reply(503,'Could not load last recorded count.');
   return json(200,{snapshot:(await previous.json())[0]||null,cached:true,message:'A recent refresh was attempted. Try again shortly.'});
  }
  let snapshot;
  if(connection){
   let profile;
   try{profile=await metaProfile(connection,w,username.toLowerCase());}catch(e){return reply(502,e instanceof Error?e.message:'Meta profile refresh failed.');}
   if(!validCount(profile.followers))return reply(502,'Meta did not return a valid follower count.');
   snapshot={workspace_id:w,snapshot_date:today,followers:profile.followers,following:profile.following,media_count:profile.media_count,source:'meta',recorded_at:new Date().toISOString()};
  }else{
  const run=await fetch(ACTOR,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({usernames:[username],includeAboutSection:false}),signal:AbortSignal.timeout(50000)});
  if(!run.ok)return reply(502,'Apify could not retrieve the profile. Enter the count manually today.');
  const rows=await run.json();
  const row=Array.isArray(rows)?rows.find(r=>String(r?.username||'').toLowerCase()===username.toLowerCase()&&validCount(r.followersCount)):null;
  if(!row)return reply(502,'Apify did not return a verified count for the configured profile.');
  snapshot={workspace_id:w,snapshot_date:today,followers:row.followersCount,following:validCount(row.followsCount)?row.followsCount:null,source:'apify',recorded_at:new Date().toISOString()};

  }
  const saved=await serverRest('instagram_snapshots?on_conflict=workspace_id,snapshot_date',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify(snapshot)});
  if(!saved.ok)return reply(502,'Count fetched but saving failed. Enter it manually.');
  return json(200,{snapshot:(await saved.json())[0],cached:false});
 }catch(e){return reply(502,'Could not complete the fetch. You can still enter the count manually.')}
});
