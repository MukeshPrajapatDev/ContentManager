'use strict';
const SUPABASE='https://vfyfznyodayjbrfvfwbm.supabase.co';
const KEY="sb_publishable_xuU55o14Tv97vSw4GeWDcw_P0II6See";
const ACTOR='https://api.apify.com/v2/acts/apify~instagram-profile-scraper/run-sync-get-dataset-items?timeout=45&maxTotalChargeUsd=0.05&limit=1';
const day=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const validCount=n=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=10000000000;
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 const reply=(status,message)=>res.status(status).json({error:message});
 if(req.method!=='POST'){res.setHeader('Allow','POST');return reply(405,'POST required.')}
 const auth=req.headers.authorization;
 if(typeof auth!=='string'||!/^Bearer [^\s]+$/.test(auth))return reply(401,'Sign in first.');
 const w=req.body?.workspace_id;
 if(typeof w!=='string'||!/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(w))return reply(400,'Invalid workspace.');
 const headers={apikey:KEY,Authorization:auth,'Content-Type':'application/json'};
 const rest=(path,init={})=>fetch(SUPABASE+'/rest/v1/'+path,{...init,headers:{...headers,...init.headers},signal:AbortSignal.timeout(10000)});
 try{
  const user=await fetch(SUPABASE+'/auth/v1/user',{headers,signal:AbortSignal.timeout(10000)});
  if(!user.ok)return reply(401,'Your session has expired. Sign in again.');
  const u=await user.json();
  const a=await rest('workspace_admins?select=user_id&workspace_id=eq.'+w+'&user_id=eq.'+encodeURIComponent(u.id));
  if(!a.ok)return reply(503,'Could not verify workspace access.');
  if(!(await a.json()).length)return reply(403,'Only a workspace administrator can fetch counts.');
  const token=process.env.APIFY_TOKEN;
  const username=(process.env.INSTAGRAM_USERNAME||'').trim().replace(/^@/,'');
  if(!token||!/^[-a-zA-Z0-9_.]{1,30}$/.test(username))return reply(503,'Configure APIFY_TOKEN and INSTAGRAM_USERNAME in Vercel first.');
  const today=day();
  const lock=await rest('instagram_fetch_attempts',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({workspace_id:w,attempt_date:today})});
  if(lock.status===409)return reply(429,'The daily fetch has already been attempted. You can still enter the count manually.');
  if(!lock.ok)return reply(503,'Could not reserve a daily fetch.');
  const run=await fetch(ACTOR,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({usernames:[username],includeAboutSection:false}),signal:AbortSignal.timeout(50000)});
  if(!run.ok)return reply(502,'Apify could not retrieve the profile. Enter the count manually today.');
  const rows=await run.json();
  const row=Array.isArray(rows)?rows.find(r=>String(r?.username||'').toLowerCase()===username.toLowerCase()&&validCount(r.followersCount)):null;
  if(!row)return reply(502,'Apify did not return a verified count for the configured profile.');
  const snapshot={workspace_id:w,snapshot_date:today,followers:row.followersCount,following:validCount(row.followsCount)?row.followsCount:null,source:'apify',recorded_at:new Date().toISOString()};
  const saved=await rest('instagram_snapshots?on_conflict=workspace_id,snapshot_date',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify(snapshot)});
  if(!saved.ok)return reply(502,'Count fetched but saving failed. Enter it manually.');
  return res.status(200).json({snapshot:(await saved.json())[0]});
 }catch(e){return reply(502,'Could not complete the fetch. You can still enter the count manually.')}
};
