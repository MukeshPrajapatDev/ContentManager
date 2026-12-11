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