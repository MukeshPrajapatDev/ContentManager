const SUPABASE=Deno.env.get('SUPABASE_URL')||'';
const KEY=JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')||'{}').default||Deno.env.get('SUPABASE_ANON_KEY')||'';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
const json=(status,data)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json'}});
const SERVER_KEY=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||'';
const ACTOR='https://api.apify.com/v2/acts/apify~instagram-profile-scraper/run-sync-get-dataset-items?timeout=45&maxTotalChargeUsd=0.05&limit=1';
const day=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day};
const validCount=n=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=10000000000;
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
  if(!token||!/^[-a-zA-Z0-9_.]{1,30}$/.test(username))return reply(503,'Configure APIFY_TOKEN and INSTAGRAM_USERNAME in Supabase Edge Function Secrets first.');
  if(!SERVER_KEY)return reply(503,'Server refresh configuration unavailable.');
  const serverHeaders={apikey:SERVER_KEY,'Content-Type':'application/json',...(SERVER_KEY.startsWith('eyJ')?{Authorization:'Bearer '+SERVER_KEY}:{})};
  const serverRest=(path,init={})=>fetch(SUPABASE+'/rest/v1/'+path,{...init,headers:{...serverHeaders,...init.headers},signal:AbortSignal.timeout(10000)});
  const today=day(),now=new Date(),next=new Date(now.getTime()+90000).toISOString();
  const lock=await serverRest('instagram_refresh_gate?workspace_id=eq.'+w+'&next_allowed_at=lte.'+encodeURIComponent(now.toISOString()),{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({next_allowed_at:next})});
  if(!lock.ok)return reply(503,'Could not reserve a refresh.');
  if(!(await lock.json()).length){
   const previous=await rest('instagram_snapshots?workspace_id=eq.'+w+'&select=snapshot_date,followers,following,source,recorded_at&order=snapshot_date.desc&limit=1');
   if(!previous.ok)return reply(503,'Could not load last recorded count.');
   return json(200,{snapshot:(await previous.json())[0]||null,cached:true,message:'A recent refresh was attempted. Try again shortly.'});
  }
  const run=await fetch(ACTOR,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({usernames:[username],includeAboutSection:false}),signal:AbortSignal.timeout(50000)});
  if(!run.ok)return reply(502,'Apify could not retrieve the profile. Enter the count manually today.');
  const rows=await run.json();
  const row=Array.isArray(rows)?rows.find(r=>String(r?.username||'').toLowerCase()===username.toLowerCase()&&validCount(r.followersCount)):null;
  if(!row)return reply(502,'Apify did not return a verified count for the configured profile.');
  const snapshot={workspace_id:w,snapshot_date:today,followers:row.followersCount,following:validCount(row.followsCount)?row.followsCount:null,source:'apify',recorded_at:new Date().toISOString()};
  const saved=await serverRest('instagram_snapshots?on_conflict=workspace_id,snapshot_date',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify(snapshot)});
  if(!saved.ok)return reply(502,'Count fetched but saving failed. Enter it manually.');
  return json(200,{snapshot:(await saved.json())[0],cached:false});
 }catch(e){return reply(502,'Could not complete the fetch. You can still enter the count manually.')}
});
