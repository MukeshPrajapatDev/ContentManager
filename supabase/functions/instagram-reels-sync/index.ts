const SUPABASE=Deno.env.get('SUPABASE_URL')||'';
const KEY=JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')||'{}').default||Deno.env.get('SUPABASE_ANON_KEY')||'';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
const json=(status,data)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json'}});
const SERVER_KEY=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||'';
const validCount=n=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=10000000000;
const safeThumbnail=value=>{
 if(typeof value!=='string'||value.length>4096)return null;
 try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||!/(^|\.)(cdninstagram\.com|fbcdn\.net)$/.test(u.hostname)||[...u.searchParams.keys()].some(k=>/access_token|appsecret_proof|client_secret/i.test(k)))return null;return u.href;}catch(_){return null}
};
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
  const codes=new Set(),insightErrors=new Set();
  const graph=async(path,params={},credential=token)=>{
   try{
    const hkey=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
    const proof=hex(await crypto.subtle.sign('HMAC',hkey,enc.encode(credential)));
    const endpoint=new URL('https://graph.facebook.com/'+version+'/'+path);
    endpoint.search=new URLSearchParams({...params,appsecret_proof:proof}).toString();
    const response=await fetch(endpoint,{headers:{Authorization:'Bearer '+credential},signal:AbortSignal.timeout(10000),redirect:'error'});
    const data=await response.json().catch(()=>null);
    if(!response.ok||!data||data.error){const code=Number(data?.error?.code);if(Number.isInteger(code)&&code>0){codes.add(code);if(path.endsWith('/insights'))insightErrors.add(code+(Number.isInteger(data?.error?.error_subcode)?'/'+data.error.error_subcode:''));}return null;}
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

 const credentials=[...new Set([...candidates.filter(c=>c.ig?.id===match.id).map(c=>c.credential),token])];
 return {id:match.id,codes,insightErrors,permissions:()=>graph('me/permissions',{},token),graph:async(path,params)=>{
  for(const credential of credentials){
   const result=await graph(path,params,credential);
   if(result)return result;
  }
  return null;
 }};

}

const WORKSPACE='916278d6-6bd9-454e-aa5c-237fdf341cf3';
const ORIGIN='https://contentmanager-virid.vercel.app';
Deno.serve(async req=>{
 const reply=(status,message)=>json(status,{error:message});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(req.method!=='POST')return reply(405,'POST required.');
 if(req.headers.get('Origin')!==ORIGIN)return reply(403,'Unexpected origin.');
 const auth=req.headers.get('Authorization')||'';
 if(!/^Bearer [^\s]+$/.test(auth))return reply(401,'Sign in first.');
 let releaseSync=null;
 try{
 const body=await req.json().catch(()=>null);
 if(body?.workspace_id!==WORKSPACE)return reply(403,'Workspace not authorized.');
 const headers={apikey:KEY,Authorization:auth};
 const user=await fetch(SUPABASE+'/auth/v1/user',{headers,signal:AbortSignal.timeout(10000)});
 if(!user.ok)return reply(401,'Sign in again.');
 const u=await user.json();
 const admins=await fetch(SUPABASE+'/rest/v1/workspace_admins?select=user_id&workspace_id=eq.'+WORKSPACE+'&user_id=eq.'+encodeURIComponent(u.id),{headers,signal:AbortSignal.timeout(10000)});
 if(!admins.ok||!(await admins.json()).length)return reply(403,'Workspace administrator required.');
 if(!SERVER_KEY)return reply(503,'Server configuration unavailable.');
 const sh={apikey:SERVER_KEY,'Content-Type':'application/json',...(SERVER_KEY.startsWith('eyJ')?{Authorization:'Bearer '+SERVER_KEY}:{})};
 const rest=(path,init={})=>fetch(SUPABASE+'/rest/v1/'+path,{...init,headers:{...sh,...init.headers},signal:AbortSignal.timeout(10000)});
 const filter='workspace_id=eq.'+WORKSPACE;
 const conn=await rest('meta_connections?'+filter+'&select=encrypted_token&limit=1');
 if(!conn.ok)return reply(503,'Could not check Meta connection.');
 const connection=(await conn.json())[0];
 if(!connection)return reply(409,'Connect Instagram first.');
 const init=await rest('instagram_reel_cache?on_conflict=workspace_id',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify({workspace_id:WORKSPACE})});
 if(!init.ok)return reply(503,'Could not initialize reel cache.');
 // Temporary in-flight lease, not a post-sync cooldown.
 const now=new Date(),next=new Date(now.getTime()+300000);
 const lock=await rest('instagram_reel_cache?'+filter+'&next_allowed_at=lte.'+encodeURIComponent(now.toISOString()),{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({next_allowed_at:next.toISOString()})});
 if(!lock.ok)return reply(503,'Could not reserve reel sync.');
 if(!(await lock.json()).length)return reply(409,'A reel sync is already running. Retry after it finishes.');
 releaseSync=async()=>{await rest('instagram_reel_cache?'+filter+'&next_allowed_at=eq.'+encodeURIComponent(next.toISOString()),{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({next_allowed_at:new Date().toISOString()})});};
 const profile=await metaProfile(connection,WORKSPACE,'hemlata_ri_duniya');
 const graph=profile.graph;
 profile.codes.clear();
 const metaCodes=()=>[...profile.codes].join(', ')||'none returned';
 let media=[],after=null;
 for(let page=0;page<3;page++){
  const params={fields:'id,media_product_type,permalink,caption,timestamp,thumbnail_url',limit:'50'};
  if(after)params.after=after;
  let result=await graph(profile.id+'/media',params);
  if(!Array.isArray(result?.data)){params.fields='id,media_product_type,permalink,caption,timestamp';result=await graph(profile.id+'/media',params);}
  if(!Array.isArray(result?.data))return reply(502,'Meta could not list Instagram media. Check Instagram permissions. Meta codes: '+metaCodes());
  media.push(...result.data);
  if(!result.paging?.next||!result.paging?.cursors?.after)break;
  after=result.paging.cursors.after;
 }
 const normalized=media.flatMap(item=>{
  if(!item||typeof item.id!=='string'||!/^\d{1,30}$/.test(item.id))return [];
  try{
   const link=new URL(item.permalink);
   if(link.protocol!=='https:'||!['instagram.com','www.instagram.com'].includes(link.hostname))return [];
   const parts=link.pathname.match(/^\/(reel|reels|p)\/([A-Za-z0-9_-]+)\/?$/);
   if(!parts||(item.media_product_type!=='REELS'&&!['reel','reels'].includes(parts[1])))return [];
   return [{...item,permalink:'https://www.instagram.com/'+(parts[1]==='p'?'p':'reel')+'/'+parts[2]+'/'}];
  }catch(_){return []}
 });
 const entries=Array.from(new Map(normalized.map(x=>[x.id,x])).values()).slice(0,50);
 if(!entries.length)return reply(422,'Meta returned '+media.length+' media items but none matched a reel. Media types: '+[...new Set(media.map(x=>String(x.media_product_type||'unknown').replace(/[^A-Z_]/g,'').slice(0,24)))].slice(0,8).join(', ')+'.');
 profile.codes.clear();
 const previous=await rest('instagram_reel_cache?'+filter+'&select=reels&limit=1');
 if(!previous.ok)return reply(503,'Could not load previous reel counts.');
 const old=new Map(((await previous.json())[0]?.reels||[]).map(x=>[x.permalink,x]));
 const reels=[];let successful=0;
 const deadline=Date.now()+65000;
 for(let i=0;i<entries.length;i+=8){
  const batch=entries.slice(i,i+8);
  const rows=await Promise.all(batch.map(async item=>{
   const [result,cover]=await Promise.all([Date.now()<deadline?graph(item.id+'/insights',{metric:'views'}):null,safeThumbnail(item.thumbnail_url)||Date.now()>=deadline?null:graph(item.id,{fields:'thumbnail_url'})]);
   const metric=result?.data?.find(x=>x.name==='views');
   const raw=metric?.values?.[0]?.value??metric?.total_value?.value;
   const value=typeof raw==='string'&&/^\d+$/.test(raw)?Number(raw):raw;
   const fresh=validCount(value);
   if(fresh)successful++;
   const prev=old.get(item.permalink);
   const caption=String(item.caption||'').trim().slice(0,180);
   return {permalink:item.permalink,caption,thumbnail_url:safeThumbnail(item.thumbnail_url)||safeThumbnail(cover?.thumbnail_url)||safeThumbnail(prev?.thumbnail_url),posted_at:item.timestamp||null,views:fresh?value:validCount(prev?.views)?prev.views:null,views_updated_at:fresh?new Date().toISOString():prev?.views_updated_at||null};
  }));
  reels.push(...rows);
 }
 // The catalogue is useful even when Meta denies insights. Keep any previous verified view counts.
 const synced=new Date().toISOString();
 const save=await rest('instagram_reel_cache?'+filter,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({reels,synced_at:synced})});
 if(!save.ok)return reply(503,'Could not save reel stats.');
 const thumbnails=reels.filter(r=>r.thumbnail_url).length;
 let permissionNote='';
 if(successful<reels.length){
  const scopes=await profile.permissions();
  if(Array.isArray(scopes?.data)){
   const granted=new Set(scopes.data.filter(x=>x.status==='granted').map(x=>x.permission));
   const missing=['instagram_manage_insights','pages_read_engagement'].filter(x=>!granted.has(x));
   permissionNote=missing.length?' Not granted in token permission list: '+missing.join(', ')+'.':' Required scopes appear granted.';
  }else permissionNote=' Token permission list unavailable.';
 }
 return json(200,{reels:reels.length,verified:successful,thumbnails,synced_at:synced,warning:successful===reels.length?null:'View insights unavailable for some reels. Meta insights error codes: '+([...profile.insightErrors].join(', ')||'none returned')+'.'+permissionNote});
 }catch(e){return reply(502,e instanceof Error&&/^(Meta could not verify|Saved Meta authorization|Meta app secret)/.test(e.message)?e.message:'Could not sync reels from Meta.')}
 finally{if(releaseSync){try{await releaseSync()}catch(_){/* Lease expires if cleanup fails. */}}}
});
