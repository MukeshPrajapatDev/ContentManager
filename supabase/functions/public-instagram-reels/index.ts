// Public read-only, fixed workspace, no Meta calls.
const base=Deno.env.get('SUPABASE_URL')||'';
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||'';
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, OPTIONS','Content-Type':'application/json','X-Content-Type-Options':'nosniff'};
const json=(status,data)=>new Response(JSON.stringify(data),{status,headers:{...headers,'Cache-Control':status===200?'public, max-age=300, s-maxage=300':'no-store'}});
let cached=null,expires=0,inflight=null;
async function latest(){
 if(cached&&Date.now()<expires)return cached;
 if(inflight)return inflight;
 inflight=(async()=>{
 if(!base||!key)throw Error('Unavailable');
 const res=await fetch(base+'/rest/v1/instagram_reel_cache?workspace_id=eq.916278d6-6bd9-454e-aa5c-237fdf341cf3&select=reels,synced_at&limit=1',{headers:{apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{})},signal:AbortSignal.timeout(8000)});
 if(!res.ok)throw Error('Unavailable');
 const row=(await res.json())[0];
 if(!row?.synced_at)return {reels:[],synced_at:null};
 const reels=(Array.isArray(row.reels)?row.reels:[]).filter(r=>typeof r.permalink==='string'&&/^https:\/\/(?:www\.)?instagram\.com\/(?:reel|reels|p)\/[A-Za-z0-9_-]+\/?$/.test(r.permalink)).slice(0,50).map(r=>({permalink:r.permalink,caption:String(r.caption||'').slice(0,180),posted_at:r.posted_at||null,views:Number.isSafeInteger(r.views)&&r.views>=0?r.views:null,views_updated_at:r.views_updated_at||null}));
 cached={reels,synced_at:row.synced_at};expires=Date.now()+300000;return cached;
 })();
 try{return await inflight}finally{inflight=null}
}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='GET')return json(405,{error:'Method not allowed'});
 try{return json(200,await latest())}catch(_){return json(503,{error:'Reel statistics unavailable'});}
});