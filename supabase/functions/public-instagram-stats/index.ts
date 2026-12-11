// Public follower count for Hemlata Ri Duniya only.
// No user-provided workspace, query, credentials, or Graph API requests.
const WORKSPACE_ID='916278d6-6bd9-454e-aa5c-237fdf341cf3';
const base=Deno.env.get('SUPABASE_URL')||'';
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||'';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Allow-Headers':'content-type','X-Content-Type-Options':'nosniff'};
const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers:{...cors,'Content-Type':'application/json; charset=utf-8','Cache-Control':status===200?'public, max-age=300, s-maxage=300, stale-while-revalidate=60':'no-store'}});
let cached=null,expires=0,inflight=null;
async function latest(){
 if(cached&&Date.now()<expires)return cached;
 if(inflight)return inflight;
 inflight=(async()=>{
  if(!base||!key)throw Error('Unavailable');
  const params=new URLSearchParams({select:'followers,media_count,recorded_at',workspace_id:'eq.'+WORKSPACE_ID,source:'eq.meta',order:'recorded_at.desc',limit:'1'});
  const response=await fetch(base+'/rest/v1/instagram_snapshots?'+params,{headers:{apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{})},signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw Error('Unavailable');
  const rows=await response.json();
  const row=rows?.[0];
  if(!row)return null;
  const n=Number(row.followers),t=Date.parse(row.recorded_at);
  if(row.followers==null||!Number.isSafeInteger(n)||n<0||n>10000000000||!Number.isFinite(t))throw Error('Invalid snapshot');
  const media=row.media_count==null?null:Number(row.media_count);
  cached={username:'hemlata_ri_duniya',followers:n,posts:Number.isSafeInteger(media)&&media>=0&&media<=10000000000?media:null,source:'meta',updated_at:new Date(t).toISOString()};
  expires=Date.now()+300000;
  return cached;
 })();
 try{return await inflight}finally{inflight=null}
}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...cors,'Cache-Control':'no-store'}});
 if(req.method!=='GET')return reply(405,{error:'Method not allowed'});
 try{
  const data=await latest();
  return data?reply(200,data):reply(404,{error:'No verified follower count available'});
 }catch(_){return reply(503,{error:'Instagram statistics temporarily unavailable'});}
});
