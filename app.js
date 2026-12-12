
'use strict';
const root=document.getElementById('app'), modal=document.getElementById('modal');
let metaCallback=null;
if(location.pathname.replace(/\/$/,'')==='/meta-connect'){
 const params=new URLSearchParams(location.search);
 metaCallback={code:params.get('code'),state:params.get('state'),error:params.get('error')};
 history.replaceState(null,'','/'); 
}
const db=window.supabase?.createClient('https://vfyfznyodayjbrfvfwbm.supabase.co',"sb_publishable_xuU55o14Tv97vSw4GeWDcw_P0II6See",{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const S={session:null,workspace:null,reels:[],links:[],categories:[],series:[],platforms:[],snapshots:[],analyticsError:'',refreshingInstagram:false,instagramNotice:'',joins:[],isAdmin:false,requests:[],members:[],adminError:'',tab:'Dashboard',query:'',filter:'all',board:false,month:new Date(),recovery:false,mode:'login',busy:false};
let authReady=false, authRevision=0, authInitPending=null;
function clearWorkspace(){S.rsDraft=null;S.rsGuideDraft=null;S.rsGuideOpen=false;S.researchQuery='';S.researchRequests=[];S.researchGuide=null;S.geminiReady=false;S.geminiConfigError='';S.tavilyMissing=false;S.researchFilter='all';S.researchLoading=false;S.researchError='';if(S.tab==='AI Research')S.tab='Dashboard';S.reelDaily=[];S.reelAnalyticsError='';S.reelRange=0;S.reelSort='views';S.syncingReels=false;S.liveFollower=null;S.liveFollowerBusy=false;S.liveFollowerError=false;S.liveFollowerAttempt=0;S.dmCampaigns=[];S.dmDeliveries=[];S.dmLoading=false;S.dmError='';if(S.tab==='Auto DM')S.tab='Dashboard';S.testMedia='';S.webhookStatus='';S.reelSyncStatus='';S.metaVerification='';S.isAdmin=false;S.requests=[];S.members=[];S.adminError='';S.workspace=null;S.reels=[];S.links=[];S.joins=[];S.categories=[];S.series=[];S.platforms=[];S.snapshots=[];S.analyticsError='';S.refreshingInstagram=false;S.instagramNotice='';if(modal.open)modal.close()}
function storageAvailable(){try{const k='hrd-storage-test';localStorage.setItem(k,'1');localStorage.removeItem(k);return true}catch{return false}}
function showSessionError(error){root.innerHTML='<main class="auth"><div class="authcard">'+brand+'<h1>Could not restore session</h1><p>'+esc(error?.message||'Check your connection and try again.')+'</p>'+btn('Retry','restoreSession','','primary')+'</div></main>'}
const statuses={idea:'Idea',researching:'Researching',script_ready:'Script ready',shooting:'Shooting',editing:'Editing',ready_to_publish:'Ready to publish',published:'Published'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(v)||0);
const dateKey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>dateKey(new Date());
const safeUrl=v=>{try{const u=new URL(v);return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}};
function extractAffiliateUrl(value){
 const text=String(value??'').trim();
 if(/^https?:\/\/[^\s<>"'\x60]+$/i.test(text)&&safeUrl(text))return text;
 const candidates=text.match(/https?:\/\/[^\s<>"'\x60]+/gi)||[];
 const urls=[...new Set(candidates.map(candidate=>{
  let url=candidate;
  let previous;
  do{
   previous=url;
   url=url.replace(/[.,;!?\u0964\u0965]+$/u,'');
   for(const [open,close] of [['(',')'],['[',']'],['{','}']]){
    while(url.endsWith(close)&&url.split(close).length>url.split(open).length)url=url.slice(0,-1);
   }
  }while(url!==previous);
  return safeUrl(url)?url:'';
 }).filter(Boolean))];
 if(!urls.length)throw Error('No valid URL found. Paste a product link or shared product message.');
 if(urls.length>1)throw Error('Multiple URLs found. Please keep only the product affiliate link.');
 return urls[0];
}
const opts=(o,val)=>Object.entries(o).map(([k,v])=>'<option value="'+esc(k)+'" '+(k===val?'selected':'')+'>'+esc(v)+'</option>').join('');
const options=(arr,val)=>'<option value="">None</option>'+arr.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===val?'selected':'')+'>'+esc(x.name)+'</option>').join('');
const brand='<div class="brand"><span class="mark">H</span><div><strong>HRD Studio</strong><small>HEMLATA RI DUNIYA</small></div></div>';
const btn=(label,action,id='',cls='secondary')=>'<button type="button" class="'+cls+'" data-action="'+action+'" data-id="'+esc(id)+'">'+esc(label)+'</button>';
let toastTimer;
function toast(m,error=false){let el=document.getElementById('toast');el.textContent=m;el.className=error?'visible error':'visible';clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.className='',5500)}
function fail(error){toast(error?.message||String(error),true)}
function check(result){if(result.error)throw result.error;return result.data}
function field(label,name,value='',type='text',required=false){return '<label>'+esc(label)+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+(required?'required':'')+'></label>'}
function area(label,name,value='',rows=3){return '<label>'+esc(label)+'<textarea name="'+name+'" rows="'+rows+'">'+esc(value)+'</textarea></label>'}
function sel(label,name,content){return '<label>'+esc(label)+'<select name="'+name+'">'+content+'</select></label>'}
function auth(){
 const m=S.recovery?'recover':S.mode;
 const title={login:'Welcome back',signup:'Create your account',reset:'Reset your password',recover:'Choose a new password'}[m];
 root.innerHTML='<main class="auth"><div class="authcard">'+brand+'<h1>'+title+'</h1><p class="muted">Your creative workspace for reels and affiliate links.</p><form id="authform">'+(m==='recover'?'':field('Email address','email','','email',true))+(m==='reset'?'': '<label>Password<input name="password" type="password" minlength="8" autocomplete="'+(m==='login'?'current-password':'new-password')+'" required></label>')+'<button class="primary wide" type="submit">'+({login:'Sign in',signup:'Create account',reset:'Send reset link',recover:'Update password'}[m])+'</button></form><div class="authlinks">'+(m==='login'?btn('Create an account','authmode','signup')+btn('Forgot password?','authmode','reset'):m==='recover'?btn('Cancel recovery','logout'):btn('Back to sign in','authmode','login'))+'</div><small>Private content · Workspace approval required</small><nav class="legal-nav" aria-label="Legal pages"><a href="/privacy">Privacy Policy</a><a href="/terms">Terms of Service</a><a href="/data-deletion">Data Deletion</a></nav></div></main>';
}
async function load({preserveOnError=false}={}){
 if(!authReady)return;
 if(!S.session||S.recovery){auth();return}
 const uid=S.session.user.id, revision=authRevision;
 try{
 const ws=check(await db.from('workspaces').select('id,name').order('created_at').limit(1));
 if(S.session?.user.id!==uid||authRevision!==revision)return;
 S.workspace=ws[0]||null;
 if(!S.workspace){root.innerHTML='<main class="auth"><div class="authcard">'+brand+'<h1>Access pending</h1><p>Your account is registered as <strong>'+esc(S.session.user.email)+'</strong>. Ask the workspace administrator to grant access.</p><div class="actions">'+btn('Check access','reload','', 'primary')+btn('Change password','changePassword')+btn('Sign out','logout')+'</div></div></main>';return}
 const w=S.workspace.id;
 const tables=['reel_ideas','affiliate_links','categories','series','reel_affiliates','affiliate_platforms'];
 const results=await Promise.all(tables.map(t=>db.from(t).select('*').eq('workspace_id',w)));
 if(S.session?.user.id!==uid||authRevision!==revision)return;
 [S.reels,S.links,S.categories,S.series,S.joins,S.platforms]=results.map(check);S.platforms.sort((a,b)=>a.name.localeCompare(b.name));
 await loadApprovals(w,uid,revision);
 await Promise.all([loadAnalytics(w,uid,revision),loadReelAnalytics(w,uid,revision)]);
 if(S.session?.user.id!==uid||authRevision!==revision)return;
 S.reels.sort((a,b)=>b.updated_at.localeCompare(a.updated_at)); S.links.sort((a,b)=>b.updated_at.localeCompare(a.updated_at));
 S.categories.sort((a,b)=>a.name.localeCompare(b.name));S.series.sort((a,b)=>a.name.localeCompare(b.name));render();if(metaCallback)void finishMeta();else if(liveFollowerVisible())void refreshLiveFollowers();return true;
 }catch(e){if(S.session?.user.id!==uid||authRevision!==revision)return false;if(preserveOnError){fail(e);return false;}root.innerHTML='<main class="auth"><div class="authcard">'+brand+'<h1>Could not load workspace</h1><p>'+esc(e.message)+'</p>'+btn('Retry','reload')+btn('Sign out','logout')+'</div></main>';fail(e)}
}
const pill=(label,kind='')=>'<span class="pill '+esc(kind)+'">'+esc(label)+'</span>';
const cat=r=>S.categories.find(c=>c.id===r.category_id)?.name||'Uncategorized';
const ser=r=>S.series.find(c=>c.id===r.series_id)?.name||'';
const matching=(v,q)=>String(v??'').toLowerCase().includes(q.toLowerCase());
const activeReels=()=>S.reels.filter(r=>!r.archived_at);
function reelCard(r,scheduled=false){return '<article class="item"><div class="itemtop">'+(r.archived_at?pill('Archived',''):pill(statuses[r.status]||r.status,r.status))+pill(r.priority+' priority',r.priority)+'</div><h3>'+esc(r.title)+'</h3><p class="meta">'+esc(cat(r))+(ser(r)?' · '+esc(ser(r)):'')+(r.publish_date?' · '+esc(r.publish_date):'')+'</p>'+(r.hook?'<p class="preview">'+esc(r.hook)+'</p>':'')+'<div class="actions">'+btn('Open','editReel',r.id,'primary')+(r.archived_at?btn('Restore','restoreReel',r.id):scheduled?btn('Remove from schedule','unscheduleReel',r.id,'danger'):btn('Archive','archiveReel',r.id))+(!scheduled?btn('Delete','deleteReel',r.id,'danger'):'')+'</div></article>'}
function linkCard(l){const u=safeUrl(l.affiliate_url);return '<article class="item"><div class="itemtop">'+pill(l.platform||'Unspecified')+'</div><h3>'+esc(l.product_name)+'</h3>'+(u?'<a class="meta" style="overflow-wrap:anywhere" href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(l.affiliate_url)+'</a>':'<p class="meta">No valid link</p>')+'<div class="actions">'+btn('Copy link','copy',l.id,'primary')+(u?'<a class="secondary" href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">Open</a>':'')+btn('Edit','editLink',l.id)+btn('Delete','deleteLink',l.id,'danger')+'</div></article>'}
function empty(msg){return '<div class="empty"><span class="empty-icon">'+uiIcon('empty')+'</span><h3>'+esc(msg)+'</h3><p>Keep everything in one place.</p></div>'}

const LIVE_IG_WORKSPACE='916278d6-6bd9-454e-aa5c-237fdf341cf3';
const liveFollowerSupported=()=>S.workspace?.id===LIVE_IG_WORKSPACE;
const liveFollowerVisible=()=>liveFollowerSupported()&&!!S.session&&!S.recovery&&!document.hidden&&['Dashboard','Analytics'].includes(S.tab);
function followerDisplay(){
 const snapshot=S.snapshots[0],live=liveFollowerSupported()?S.liveFollower:null;
 const st=Date.parse(snapshot?.recorded_at||''),lt=Date.parse(live?.updated_at||'');
 const useLive=!!live&&Number.isFinite(lt)&&(!Number.isFinite(st)||lt>=st);
 const row=useLive?live:snapshot;
 const n=row?.followers==null?null:Number(row.followers);
 const fresh=useLive&&live.live===true&&!S.liveFollowerError&&Date.now()-lt<120000;
 const stamp=useLive?lt:st;
 const date=Number.isFinite(stamp)?new Date(stamp).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'numeric',minute:'2-digit',second:'2-digit'}):'';
 return {n:Number.isSafeInteger(n)&&n>=0?n:null,fresh,note:date?(fresh?'Instagram updated · ':useLive?'Last verified Instagram count · ':'Last recorded · ')+date+' IST'+(!useLive?' · '+sourceLabel(snapshot?.source):''):'No follower count recorded yet'};
}
function liveFollowerBadge(){
 const d=followerDisplay();
 return liveFollowerSupported()?'<span class="hrd-ig-freshness '+(d.fresh?'is-live':'')+'" data-ig-freshness>'+ (d.fresh?'LIVE':'SAVED')+'</span>':'';
}
function followerNumber(fallback='—'){
 const d=followerDisplay();return '<span data-ig-count aria-live="polite">'+(d.n===null?esc(fallback):countFormat(d.n))+'</span>';
}
function followerTimestamp(){
 return '<p class="muted hrd-ig-timestamp" data-ig-note>'+esc(followerDisplay().note)+'</p>';
}
function followerMilestone(n){return n===null?null:n<1000?1000:n<10000?(Math.floor(n/1000)+1)*1000:n<100000?(Math.floor(n/10000)+1)*10000:(Math.floor(n/100000)+1)*100000;}
let liveFollowerFrame=0;
function updateLiveFollowerUI(){
 const d=followerDisplay();
 for(const el of root.querySelectorAll('[data-ig-freshness]')){
  el.classList.toggle('is-live',d.fresh);el.textContent=d.fresh?'LIVE':'SAVED';
 }
 for(const el of root.querySelectorAll('[data-ig-note]'))el.textContent=d.note;
 const targets=[...root.querySelectorAll('[data-ig-count]')];cancelAnimationFrame(liveFollowerFrame);
 for(const el of targets){
  if(d.n===null)continue;
  const old=Number(el.textContent.replace(/,/g,''));
  if(!Number.isSafeInteger(old)||old===d.n||window.matchMedia('(prefers-reduced-motion: reduce)').matches){el.textContent=countFormat(d.n);continue;}
  const start=performance.now();
  const step=t=>{if(!el.isConnected)return;const p=Math.max(0,Math.min(1,(t-start)/500));el.textContent=countFormat(Math.round(old+(d.n-old)*(1-Math.pow(1-p,3))));if(p<1)liveFollowerFrame=requestAnimationFrame(step);};
  liveFollowerFrame=requestAnimationFrame(step);
 }
 const m=followerMilestone(d.n),card=root.querySelector('[data-ig-milestone]');
 if(card&&m!==null){
  card.hidden=false;card.querySelector('[data-ig-target]').textContent=countFormat(m);
  card.querySelector('[data-ig-progress]').style.width=Math.min(100,d.n/m*100).toFixed(1)+'%';
  card.querySelector('[data-ig-remaining]').textContent=countFormat(m-d.n)+' followers to go';
 }
}
async function refreshLiveFollowers(){
 if(!liveFollowerVisible()||S.liveFollowerBusy)return;
 const w=S.workspace.id,uid=S.session.user.id,revision=authRevision;
 const current=()=>S.workspace?.id===w&&S.session?.user.id===uid&&authRevision===revision;
 if(Date.now()-(S.liveFollowerAttempt||0)<25000){updateLiveFollowerUI();return;}
 S.liveFollowerBusy=true;S.liveFollowerAttempt=Date.now();
 try{
  const r=await fetch('https://vfyfznyodayjbrfvfwbm.supabase.co/functions/v1/public-instagram-stats',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(30000)});
  if(!r.ok)throw Error('Live count unavailable');
  const d=await r.json();
  if(d.username!=='hemlata_ri_duniya'||d.source!=='meta'||!Number.isSafeInteger(d.followers)||d.followers<0||!Number.isFinite(Date.parse(d.updated_at)))throw Error('Invalid live count');
  if(!current())return;
  if(!S.liveFollower||Date.parse(d.updated_at)>=Date.parse(S.liveFollower.updated_at))S.liveFollower=d;
  S.liveFollowerError=false;
 }catch{if(current())S.liveFollowerError=true;}
 finally{if(current()){S.liveFollowerBusy=false;if(liveFollowerVisible())updateLiveFollowerUI();}}
}
setInterval(()=>{if(liveFollowerVisible())void refreshLiveFollowers();},30000);
document.addEventListener('visibilitychange',()=>{if(liveFollowerVisible())void refreshLiveFollowers();});

function dashboard(){
 const active=activeReels().filter(r=>!['idea','published'].includes(r.status)).length;
 const metrics=[['Reel ideas',activeReels().filter(r=>r.status==='idea').length],['In production',active],['Published',activeReels().filter(r=>r.status==='published').length],['Affiliate links',S.links.length]];
 const next=activeReels().filter(r=>r.publish_date>=today()&&r.status!=='published').sort((a,b)=>a.publish_date.localeCompare(b.publish_date));
 return '<div class="hero"><small>CREATOR WORKSPACE</small><h1>Make every idea count.</h1><p>Plan, create and publish — all from one place.</p><div class="actions">'+btn('+ New reel','newReel','','primary')+btn('+ Affiliate link','newLink')+'</div></div><div class="metrics">'+metrics.map(([k,v])=>'<div class="metric"><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div><div class="panel analytics-history"><div class="sectionhead" style="margin-top:0"><div><div class="hrd-ig-heading"><small>INSTAGRAM FOLLOWERS</small>'+liveFollowerBadge()+'</div><h2 style="margin-top:4px">'+followerNumber('Not recorded yet')+'</h2>'+followerTimestamp()+'</div>'+btn('View analytics','nav','Analytics')+'</div></div><div class="sectionhead"><h2>Content pipeline</h2><span class="muted">'+activeReels().length+' total</span></div><section class="panel pipeline">'+Object.entries(statuses).map(([k,v])=>{let n=activeReels().filter(r=>r.status===k).length;return '<div><span>'+v+'</span><i><b style="width:'+Math.round(n/Math.max(activeReels().length,1)*100)+'%"></b></i><strong>'+n+'</strong></div>'}).join('')+'</section><div class="sectionhead"><h2>Upcoming reels</h2>'+btn('Calendar','nav','Calendar')+'</div><div class="cards">'+(next.slice(0,3).map(r=>reelCard(r,true)).join('')||empty('No scheduled reels'))+'</div><div class="sectionhead"><h2>Recent ideas</h2>'+btn('View all','nav','Reel ideas')+'</div><div class="cards">'+(activeReels().slice(0,4).map(r=>reelCard(r)).join('')||empty('Add your first reel idea'))+'</div>';
}
function reels(){
 const archived=S.filter==='archived',count=S.reels.filter(r=>r.archived_at).length;
 const list=S.reels.filter(r=>(archived?!!r.archived_at:!r.archived_at&&(S.filter==='all'||r.status===S.filter))&&[r.title,r.hook,r.script,cat(r),ser(r)].some(v=>matching(v,S.query)));
 return '<div class="sectionhead"><div><h1>Reel ideas</h1><p class="muted">From inspiration to publication.</p></div>'+btn('+ Add reel','newReel','','primary')+'</div><div class="actions" style="margin-bottom:12px">'+btn('Active · '+(S.reels.length-count),'reelArchiveView','all',archived?'secondary':'primary')+btn('Archived · '+count,'reelArchiveView','archived',archived?'primary':'secondary')+'</div><div class="toolbar"><input id="search" placeholder="Search ideas, scripts, categories…" value="'+esc(S.query)+'">'+(!archived?'<select id="filter">'+opts({all:'All statuses',...statuses},S.filter)+'</select>'+btn(S.board?'List view':'Board view','toggleBoard'):'')+'</div>'+(archived?'<p class="meta" style="margin-bottom:12px">Archived ideas are hidden from the active pipeline and calendar but retained for reference and duplicate detection.</p>':'')+'<div id="results">'+(!archived&&S.board?'<div class="board">'+Object.entries(statuses).filter(([k])=>S.filter==='all'||S.filter===k).map(([k,v])=>'<section><h3>'+v+' · '+list.filter(r=>r.status===k).length+'</h3>'+list.filter(r=>r.status===k).map(r=>reelCard(r)).join('')+btn('+ Add idea','newReel',k)+'</section>').join('')+'</div>':'<div class="cards">'+(list.map(r=>reelCard(r)).join('')||empty(archived?'No archived ideas':'No matching ideas'))+'</div>')+'</div>';
}
function links(){let list=S.links.filter(l=>(S.filter==='all'||'platform:'+String(l.platform)===S.filter)&&[l.product_name,l.platform,l.affiliate_url].some(v=>matching(v,S.query)));return '<div class="sectionhead"><div><h1>Affiliate links</h1><p class="muted">Your products, organized.</p></div>'+btn('+ Add link','newLink','','primary')+'</div><div class="toolbar"><input id="search" placeholder="Search products or links…" value="'+esc(S.query)+'"><select id="filter" aria-label="Filter by platform">'+platformFilterOptions()+'</select></div><div id="results" class="cards">'+(list.map(linkCard).join('')||empty('No matching links'))+'</div>'}
function calendar(){let m=S.month,y=m.getFullYear(),mo=m.getMonth(),first=new Date(y,mo,1),offset=(first.getDay()+6)%7,count=new Date(y,mo+1,0).getDate();let cells=Array.from({length:Math.ceil((offset+count)/7)*7},(_,i)=>{let d=i-offset+1;if(d<1||d>count)return '<div class="day blank"></div>';let k=dateKey(new Date(y,mo,d)),rs=activeReels().filter(r=>r.publish_date===k);return '<button class="day '+(k===today()?'today':'')+'" data-action="date" data-id="'+k+'"><strong>'+d+'</strong>'+(rs.length?'<span class="dots">'+rs.length+' reel'+(rs.length===1?'':'s')+'</span>':'')+'</button>'}).join('');let list=activeReels().filter(r=>r.publish_date?.startsWith(dateKey(first).slice(0,7))).sort((a,b)=>a.publish_date.localeCompare(b.publish_date));return '<div class="sectionhead"><div><h1>Content calendar</h1><p class="muted">Schedule your publishing dates.</p></div>'+btn('+ Schedule reel','scheduleReel','','primary')+'</div><div class="panel"><div class="sectionhead">'+btn('‹','month','-1')+'<h2>'+esc(m.toLocaleDateString('en-IN',{month:'long',year:'numeric'}))+'</h2>'+btn('›','month','1')+'</div><div class="calendar">'+['M','T','W','T','F','S','S'].map(x=>'<span class="weekday">'+x+'</span>').join('')+cells+'</div></div><div class="sectionhead"><h2>This month</h2></div><div class="cards">'+(list.map(r=>reelCard(r,true)).join('')||empty('No planned reels this month'))+'</div>'}
async function loadApprovals(w,uid,revision){
 const current=()=>S.session?.user.id===uid&&authRevision===revision&&S.workspace?.id===w;
 try{
 const rows=check(await db.from('workspace_admins').select('user_id').eq('workspace_id',w).eq('user_id',uid));
 if(!current())return;
 S.isAdmin=rows.length>0;S.requests=[];S.members=[];S.adminError='';
 if(!S.isAdmin)return;
 const [r,m]=await Promise.all([db.from('workspace_access_requests').select('user_id,email,email_confirmed,registered_at').eq('workspace_id',w).order('registered_at',{ascending:false}),db.from('workspace_members').select('user_id').eq('workspace_id',w)]);
 if(!current())return;
 S.requests=check(r);S.members=check(m).map(x=>x.user_id);
 }catch(e){if(current()){S.adminError=e.message;S.requests=[];S.members=[];}}
}
function approvalsPanel(){
 if(!S.isAdmin&&!S.adminError)return '';
 const pending=S.requests.filter(r=>!S.members.includes(r.user_id)), approved=S.requests.filter(r=>S.members.includes(r.user_id));
 const userRow=(r,granted)=>'<div style="border-top:1px solid var(--line);padding:14px 0;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between"><div style="min-width:0;flex:1 1 190px"><strong style="overflow-wrap:anywhere">'+esc(r.email)+'</strong><p class="meta">'+(granted?(r.user_id===S.session.user.id?'Administrator · Approved':'Approved member'):(r.email_confirmed?'Email verified · Pending approval':'Email verification pending'))+'</p></div>'+(granted?pill('Approved','published'):r.email_confirmed?btn('Approve','approveUser',r.user_id,'primary'):pill('Not verified','researching'))+'</div>';
 return '<div class="panel"><div class="sectionhead"><div><h2>User approvals</h2><p class="muted">Manage who can access your workspace.</p></div>'+btn('Refresh','reload')+'</div>'+(S.adminError?'<p class="muted">'+esc(S.adminError)+'</p>':'<h3>Pending requests ('+pending.length+')</h3>'+(pending.map(r=>userRow(r,false)).join('')||'<p class="muted">No pending requests.</p>')+'<h3 style="margin-top:16px">Approved users ('+approved.length+')</h3>'+approved.map(r=>userRow(r,true)).join(''))+'</div>';
}
const taxonomyInfo={categories:{label:'Category',plural:'Categories',icon:'category',description:'Organize reel topics',items:()=>S.categories},series:{label:'Series',plural:'Series',icon:'series',description:'Manage recurring content collections',items:()=>S.series},affiliate_platforms:{label:'Platform',plural:'Affiliate platforms',icon:'link',description:'Manage the stores available in affiliate links',items:()=>S.platforms}};
function platformOptions(value){return '<option value="">Select platform</option>'+S.platforms.map(p=>'<option value="'+esc(p.name)+'" '+(p.name===value?'selected':'')+'>'+esc(p.name)+'</option>').join('')}
function platformFilterOptions(){return '<option value="all">All platforms</option>'+S.platforms.map(p=>'<option value="'+esc('platform:'+p.name)+'" '+(S.filter==='platform:'+p.name?'selected':'')+'>'+esc(p.name)+'</option>').join('')}
function taxonomyUsage(table,row){return table==='affiliate_platforms'?S.links.filter(l=>l.platform===row.name).length:S.reels.filter(r=>r[table==='series'?'series_id':'category_id']===row.id).length}
function taxonomyPanel(table){const info=taxonomyInfo[table],items=info.items();return '<section class="panel manager"><div class="manager-head"><div class="manager-icon">'+uiIcon(info.icon)+'</div><div class="manager-heading"><h2>'+esc(info.plural)+'</h2><p class="meta">'+esc(info.description)+'</p></div>'+btn('+ Add','taxonomy',table,'secondary')+'</div><div class="manager-list">'+(items.map(r=>{const n=taxonomyUsage(table,r);return '<div class="manager-row"><div class="manager-name"><strong>'+esc(r.name)+'</strong><small>'+n+' '+(table==='affiliate_platforms'?(n===1?'link':'links'):(n===1?'reel':'reels'))+'</small></div><div class="actions">'+btn('Edit','editTaxonomy',table+':'+r.id)+btn('Delete','deleteTaxonomy',table+':'+r.id,'danger')+'</div></div>'}).join('')||'<p class="muted">Nothing added yet.</p>')+'</div></section>'}
function taxonomyForm(table,id=''){const info=taxonomyInfo[table];if(!info)return;const row=info.items().find(r=>r.id===id);if(id&&!row)throw Error('Item no longer exists.');show((id?'Edit ':'Add ')+info.label.toLowerCase(),'<form id="taxonomyform" data-id="'+esc(id)+'"><input type="hidden" name="table" value="'+esc(table)+'">'+field(info.label+' name','name',row?.name||'','text',true)+'<div class="formfooter">'+btn('Cancel','close')+'<button class="primary" type="submit">Save</button></div></form>');modal.querySelector('[name=name]').maxLength=80;}
async function metaRequest(body){
 const session=check(await db.auth.getSession()).session;if(!session)throw Error('Sign in again.');
 const response=await fetch('https://vfyfznyodayjbrfvfwbm.supabase.co/functions/v1/meta-connect',{method:'POST',headers:{apikey:"sb_publishable_xuU55o14Tv97vSw4GeWDcw_P0II6See",Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const data=await response.json().catch(()=>null);if(!response.ok||!data)throw Error(data?.error||data?.message||'Meta authorization failed (HTTP '+response.status+')');return data;
}
async function startMeta(){
 if(!S.isAdmin||S.busy)return;
 S.busy=true;
 try{
 const data=await metaRequest({action:'start',workspace_id:S.workspace.id});
 const target=new URL(data.login_url);
 if(target.protocol!=='https:'||target.hostname!=='www.facebook.com')throw Error('Unexpected Meta login URL.');
 sessionStorage.setItem('hrd-meta-pending',JSON.stringify({workspace:S.workspace.id,state:data.state}));
 window.location.assign(target.href);
 }finally{S.busy=false}
}
async function finishMeta(){
 if(!metaCallback||!S.workspace||!S.session)return;
 const result=metaCallback;metaCallback=null;
 S.tab='Settings';render();
 try{
 if(result.error)throw Error('Meta authorization was cancelled or denied.');
 const saved=JSON.parse(sessionStorage.getItem('hrd-meta-pending')||'null');
 sessionStorage.removeItem('hrd-meta-pending');
 if(!S.isAdmin||!saved||saved.workspace!==S.workspace.id||saved.state!==result.state||!result.code)throw Error('Authorization session expired. Start again from Settings.');
 await metaRequest({action:'exchange',workspace_id:S.workspace.id,state:result.state,code:result.code});
 toast('Meta authorization saved. Verifying Instagram…');
 await verifyMeta();
 }catch(e){sessionStorage.removeItem('hrd-meta-pending');fail(e)}
}
async function verifyMeta(){
 if(!S.isAdmin||!S.workspace||S.busy)return;
 const w=S.workspace.id,uid=S.session?.user.id;
 S.busy=true;S.metaVerification='Verifying Instagram…';render();
 try{
  const data=await metaRequest({action:'verify',workspace_id:w});
  if(!data.verified||!data.instagram)throw Error('Instagram verification did not return a profile.');
  if(S.workspace?.id!==w||S.session?.user.id!==uid)return;
  S.metaVerification='Verified @'+data.instagram.username+' · '+Number(data.instagram.followers_count).toLocaleString('en-IN')+' followers via Meta.';
  toast(S.metaVerification);
 }catch(e){
  if(S.workspace?.id!==w||S.session?.user.id!==uid)return;
  S.metaVerification=e.message;fail(e);
 }finally{S.busy=false;if(S.workspace?.id===w&&S.session?.user.id===uid)render();}
}
async function syncInstagramReels(){
 if(!S.isAdmin||!S.workspace||S.syncingReels)return;
 const w=S.workspace.id,uid=S.session?.user.id;
 S.syncingReels=true;S.reelSyncStatus='Syncing reel views from Meta…';render();
 try{
  const session=check(await db.auth.getSession()).session;
  if(!session)throw Error('Sign in again.');
  const res=await fetch('https://vfyfznyodayjbrfvfwbm.supabase.co/functions/v1/instagram-reels-sync',{method:'POST',headers:{apikey:"sb_publishable_xuU55o14Tv97vSw4GeWDcw_P0II6See",Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({workspace_id:w})});
  const data=await res.json().catch(()=>null);
  if(!res.ok||!data)throw Error(data?.error||'Could not sync reels.');
  if(S.workspace?.id!==w||S.session?.user.id!==uid)return;
  await loadReelAnalytics(w,uid,authRevision);if(S.workspace?.id!==w||S.session?.user.id!==uid)return;
  S.reelSyncStatus=data.reels+' reels synced · '+data.verified+' view counts refreshed.'+(data.warning?' '+data.warning:'');toast(S.reelSyncStatus);
 }catch(e){if(S.workspace?.id===w&&S.session?.user.id===uid){S.reelSyncStatus=e.message;fail(e)}}
 finally{S.syncingReels=false;if(S.workspace?.id===w&&S.session?.user.id===uid)render()}
}
async function subscribeInstagramWebhook(){
 if(!S.isAdmin||!S.workspace||S.subscribingWebhook)return;
 const w=S.workspace.id,uid=S.session?.user.id;
 S.subscribingWebhook=true;S.webhookStatus='Checking Instagram subscription…';render();
 try{
  const data=await metaRequest({action:'subscribe_webhook',workspace_id:w});
  if(!data.subscribed)throw Error('Meta did not confirm the subscription.');
  if(S.workspace?.id!==w||S.session?.user.id!==uid)return;
  S.webhookStatus='Instagram subscription accepted for @'+data.instagram.username+'. '+(data.readback_verified?'Comment subscription read-back verified.':'Comment subscription read-back not verified.')+' Live delivery still needs testing.';toast(S.webhookStatus);
 }catch(e){if(S.workspace?.id===w&&S.session?.user.id===uid){S.webhookStatus=e.message;fail(e)}}
 finally{S.subscribingWebhook=false;if(S.workspace?.id===w&&S.session?.user.id===uid)render()}
}
async function autoDmTest(stage,id=''){
 if(!S.isAdmin||!S.workspace||S.busy)return;
 const w=S.workspace.id,uid=S.session?.user.id;
 const same=()=>S.workspace?.id===w&&S.session?.user.id===uid&&S.isAdmin;
 if(stage==='send'&&!confirm('Send one test private reply to @mukeshpdev for this comment?'))return;
 S.busy=true;
 show('Auto DM API test','<p class="muted">Contacting Instagram…</p>');
 try{
  const body={workspace_id:w,action:stage==='reels'?'test_reels':stage==='comments'?'test_comments':'test_private_reply'};
  if(stage==='comments'){body.media_id=id;S.testMedia=id;}
  if(stage==='send'){body.media_id=S.testMedia;body.comment_id=id;body.confirm=true;}
  const data=await metaRequest(body);if(!same())return;
  if(stage==='reels')show('Auto DM · Select reel','<p>Choose the reel containing your HRDTEST or HRDTEST2026 comment.</p><div class="cards" style="margin-top:16px">'+(data.reels||[]).map(r=>'<article class="item"><h3>'+esc(r.caption||'Untitled reel')+'</h3><small>'+esc(r.timestamp||'')+'</small>'+btn('Find test comments','testDmComments',r.id,'primary')+'</article>').join('')+'</div>');
  else if(stage==='comments')show('Auto DM · Test comments','<p>Only recent test comments from @mukeshpdev are shown. Sending is manual.</p><div class="cards" style="margin-top:16px">'+((data.matches||[]).map(c=>'<article class="item"><h3>'+esc(c.text)+'</h3><small>@'+esc(c.username)+' · '+esc(c.timestamp)+'</small>'+btn('Send test DM','testDmSend',c.id,'primary')+'</article>').join('')||'<p>No eligible comments found. Post a fresh HRDTEST comment from @mukeshpdev on this reel and search again.</p>')+'</div>'+(data.truncated?'<p class="muted">Search limited to 500 comments.</p>':'')+'<div class="actions">'+btn('Choose another reel','testDmReels')+'</div>');
  else show('Auto DM · Reply accepted','<p>Meta returned a message ID. Check the tester inbox and message requests to confirm receipt.</p><p class="meta">'+esc(data.message_id||'')+'</p>'+btn('Close','close'));
 }catch(e){if(same())show('Auto DM · Test result','<p role="alert">'+esc(e.message)+'</p>'+btn('Back to reel selection','testDmReels'))}
 finally{S.busy=false;}
}
function metaPanel(){return S.isAdmin?'<div class="panel"><h2>Instagram connection</h2><p class="muted">Verify your saved Meta connection. Connected accounts use Meta for analytics; Apify is used only when no Meta connection exists.</p><p aria-live="polite" class="meta">'+esc(S.metaVerification||'Use Verify Instagram to check an existing authorization.')+'</p><div class="actions">'+btn('Verify Instagram','verifyMeta','','primary')+btn('Connect Instagram with Meta','connectMeta','','secondary')+'</div><h3>Portfolio reels</h3><p class="meta" aria-live="polite">'+esc(S.reelSyncStatus||'Sync reel views and links to the public portfolio.')+'</p>'+(S.syncingReels?'<button disabled>Syncing…</button>':btn('Sync Instagram reels','syncInstagramReels','','primary'))+'<h3>Auto DM webhook</h3><p class="meta" aria-live="polite">'+esc(S.webhookStatus||'Subscribe the linked account before testing comment delivery.')+'</p>'+(S.subscribingWebhook?'<button disabled>Subscribing…</button>':btn('Subscribe Webhook','subscribeWebhook','','primary'))+'<h3>Auto DM API test</h3><p class="meta">Find your test comment and manually send one private reply. No scheduled polling or campaigns enabled.</p>'+btn('Test Auto DM','testDmReels','','primary')+'</div>':''}
function passwordForm(){
 if(!S.session?.user?.email||S.busy)return;
 show('Change password','<form id="passwordform"><p class="muted">Update the password for '+esc(S.session.user.email)+'. Your current password is required.</p><label>Current password<input name="current_password" type="password" autocomplete="current-password" required></label><label>New password<input name="new_password" type="password" autocomplete="new-password" minlength="8" required></label><label>Confirm new password<input name="confirm_password" type="password" autocomplete="new-password" minlength="8" required></label><small>Use at least 8 characters and choose a password you do not use elsewhere.</small><label class="check"><input type="checkbox" id="show-account-passwords"> Show passwords</label><p id="password-form-error" role="alert" class="muted"></p><div class="formfooter">'+btn('Cancel','close')+'<button class="primary" type="submit">Update password</button></div></form>');
}
async function updateAccountPassword(v){
 const uid=S.session?.user.id,email=S.session?.user.email;
 if(!uid||!email)throw Error('Sign in again to change your password.');
 if(typeof v.new_password!=='string'||v.new_password.length<8)throw Error('Use at least 8 characters for the new password.');
 if(v.new_password!==v.confirm_password)throw Error('New passwords do not match.');
 if(!v.current_password)throw Error('Enter your current password.');
 if(v.current_password===v.new_password)throw Error('Choose a different new password.');
 // Reauthenticate using the signed-in account only. The existing SDK is retained.
 const verified=await db.auth.signInWithPassword({email,password:v.current_password});
 if(verified.error){
  if(verified.error.code==='invalid_credentials')throw Error('Current password is incorrect.');
  throw verified.error;
 }
 if(verified.data?.user?.id!==uid||verified.data?.session?.user?.id!==uid||S.session?.user.id!==uid)throw Error('Account session changed. Sign in again.');
 check(await db.auth.updateUser({password:v.new_password,current_password:v.current_password}));
}
function settings(){return '<div class="sectionhead settings-intro"><div><h1>Settings</h1><p class="muted">Make the workspace work for you.</p></div></div><div class="panel account-panel"><div class="account-avatar">'+esc((S.session.user.email||'H')[0].toUpperCase())+'</div><div><h2>'+esc(S.workspace.name)+'</h2><p class="muted">'+esc(S.session.user.email)+'</p></div><div class="actions">'+btn('Change password','changePassword','','secondary')+btn('Sign out','logout')+'</div></div>'+metaPanel()+taxonomyPanel('series')+taxonomyPanel('categories')+taxonomyPanel('affiliate_platforms')+approvalsPanel()}
const iconPaths={dm:'<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.4 8.4 0 0 1 12.5 3a8.4 8.4 0 0 1 8.5 8.5z"/><path d="M8 12h9"/>',analytics:'<path d="M4 3v17h17M8 15l4-5 4 2 5-7M17 5h4v4"/>',home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',reels:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="m3 7 3-4 15 0-3 4M8 3 5 7m9-4-3 4m3 7-5 3v-6z"/>',link:'<path d="M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2m2 6a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5h2m4 0h2"/>',settings:'<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="8" cy="7" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="17" r="2" fill="currentColor"/>',empty:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 10h8m-8 4h5"/>',series:'<rect x="5" y="6" width="15" height="14" rx="2"/><path d="M3 16V4h14m-6 6 5 3-5 3z"/>',category:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'};
function uiIcon(k){if(k==='research')return '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"/></svg>';return '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(iconPaths[k]||iconPaths.empty)+'</svg>'}

const indiaDay=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day};
const countFormat=n=>new Intl.NumberFormat('en-IN').format(Number(n));
async function loadAnalytics(w,uid,revision){
 try{
  const r=check(await db.from('instagram_snapshots').select('snapshot_date,followers,following,source,recorded_at').eq('workspace_id',w).order('snapshot_date',{ascending:false}).limit(366));
  if(S.session?.user.id===uid&&authRevision===revision){S.snapshots=r;S.analyticsError=''}
 }catch(e){if(S.session?.user.id===uid&&authRevision===revision){S.snapshots=[];S.analyticsError=e.message}}
}
function growthSince(days){
 const current=S.snapshots[0];if(!current)return null;
 const d=new Date(current.snapshot_date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-days);
 const cutoff=d.toISOString().slice(0,10),old=S.snapshots.find(r=>r.snapshot_date<=cutoff);
 return old?{change:Number(current.followers)-Number(old.followers),since:old.snapshot_date}:null;
}
function chartFor(rows){
 if(rows.length<2)return '<p class="muted analytics-empty">Record at least two days to see follower growth.</p>';
 const vals=rows.map(x=>Number(x.followers)),min=Math.min(...vals),max=Math.max(...vals);
 const start=Date.parse(rows[0].snapshot_date),end=Date.parse(rows[rows.length-1].snapshot_date);
 const x=i=>16+(Date.parse(rows[i].snapshot_date)-start)/Math.max(1,end-start)*288;
 const y=v=>12+(max===min?56:(max-v)/(max-min)*112);
 const points=vals.map((v,i)=>x(i).toFixed(2)+','+y(v).toFixed(2)).join(' ');
 return '<div class="growth-chart"><div class="chart-ticks"><span>'+countFormat(max)+'</span><span>'+countFormat(min)+'</span></div><div class="chart-plot"><svg viewBox="0 0 320 140" preserveAspectRatio="none" role="img" aria-label="Follower history line chart"><path d="M16 12H304 M16 68H304 M16 124H304" stroke="#e9dfd4" stroke-dasharray="3 5" fill="none"/><polygon points="16,124 '+points+' 304,124" fill="#843e3210"/><polyline points="'+points+'" fill="none" stroke="#843e32" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/><circle cx="'+x(vals.length-1)+'" cy="'+y(vals[vals.length-1])+'" r="3.5" fill="#843e32"/></svg><div class="chart-dates"><span>'+esc(rows[0].snapshot_date)+'</span><span>'+esc(rows[rows.length-1].snapshot_date)+'</span></div></div></div>';
}
function sourceLabel(source){return source==='meta'?'Meta':source==='apify'?'Apify':source==='manual'?'Manual':'Unknown'}

async function loadReelAnalytics(w,uid,revision){
 try{
  const r=check(await db.from('instagram_reel_daily').select('snapshot_date,synced_at,reels').eq('workspace_id',w).order('snapshot_date',{ascending:false}).limit(91));
  if(S.workspace?.id===w&&S.session?.user.id===uid&&authRevision===revision){S.reelDaily=r;S.reelAnalyticsError='';}
 }catch(e){if(S.workspace?.id===w&&S.session?.user.id===uid&&authRevision===revision)S.reelAnalyticsError=e.message;}
}
const igMetric=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const igNum=v=>igMetric(v)?countFormat(v):'—';
const igLink=r=>/^https:\/\/www\.instagram\.com\/(?:reel|p)\/[A-Za-z0-9_-]+\/?$/.test(r?.permalink||'')?r.permalink:'';
const igCover=v=>{try{const u=new URL(v);return u.protocol==='https:'&&/(^|\.)(cdninstagram\.com|fbcdn\.net)$/.test(u.hostname)?u.href:'';}catch{return '';}};
const igTitle=r=>String(r.caption||'Untitled reel').split('\n')[0].slice(0,110);
const igDate=v=>Number.isFinite(Date.parse(v))?new Date(v).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'}):'Unknown date';
const igSum=(rs,k)=>{const known=rs.filter(r=>igMetric(r[k]));return {value:known.length?known.reduce((n,r)=>n+r[k],0):null,known:known.length};};
function reelSummary(rs){
 const views=rs.filter(r=>igMetric(r.views)).map(r=>r.views).sort((a,b)=>a-b),n=views.length,total=views.reduce((a,b)=>a+b,0);
 return {n,total:n?total:null,avg:n?Math.round(total/n):null,median:n?(views[Math.floor((n-1)/2)]+views[Math.floor(n/2)])/2:null,max:n?views[n-1]:null};
}
const igStatsCard=(label,value,detail='')=>'<div class="metric"><small>'+esc(label)+'</small><strong>'+igNum(value)+'</strong>'+(detail?'<small>'+esc(detail)+'</small>':'')+'</div>';
function reelAnalytics(){
 const daily=S.reelDaily||[],latest=daily[0],all=(latest?.reels||[]).filter(r=>igLink(r)),days=Number(S.reelRange||0),cutoff=Date.now()-days*86400000;
 const rs=all.filter(r=>!days||Date.parse(r.posted_at)>=cutoff),s=reelSummary(rs),full=reelSummary(all);
 const keys=['likes','comments','shares','saves','reach'],labels=['Likes','Comments','Shares','Saves','Sum of reel reach'];
 const sort=S.reelSort||'views',rank=rs.slice().sort((a,b)=>sort==='latest'?Date.parse(b.posted_at)-Date.parse(a.posted_at):(igMetric(b[sort])?b[sort]:-1)-(igMetric(a[sort])?a[sort]:-1));
 const top=rs.filter(r=>igMetric(r.views)).slice().sort((a,b)=>b.views-a.views).slice(0,5);
 const period=days||90,dayLimit=new Date(Date.now()-period*86400000).toISOString().slice(0,10);
 // Historical trend is account-wide and compares the same currently tracked reels;
 // missing counts or newly published reels are not silently treated as zero.
 const points=daily.filter(d=>d.snapshot_date>=dayLimit).slice().reverse().map(d=>{
  const t=reelSummary(d.reels||[]);
  return t.n===(d.reels||[]).length&&t.n>0?{snapshot_date:d.snapshot_date,followers:t.total,coverage:t.n}:null;
 }).filter(Boolean);
 const trend=points.length>=2?chartFor(points).replace('Follower history line chart','Recorded total reel views line chart'):'<p class="muted analytics-empty">View trends need at least two recorded days. Your first snapshot is saved; sync on future days to build the chart.</p>';
 const last=points.at(-1),first=points[0],delta=points.length>=2?last.followers-first.followers:null;
 const options=(o,v)=>Object.entries(o).map(([k,t])=>'<option value="'+esc(k)+'" '+(String(v)===k?'selected':'')+'>'+esc(t)+'</option>').join('');
 const bars=top.map(r=>'<div class="ra-bar"><a href="'+esc(igLink(r))+'" target="_blank" rel="noopener noreferrer">'+esc(igTitle(r))+'</a><strong>'+igNum(r.views)+'</strong><i><b style="width:'+Math.max(1,r.views/Math.max(1,s.max)*100).toFixed(1)+'%"></b></i></div>').join('');
 const rows=rank.map(r=>{
  const cover=igCover(r.thumbnail_url);
  const detail=[['Views','views'],['Likes','likes'],['Comments','comments'],['Shares','shares'],['Saves','saves'],['Reach','reach']].map(([t,k])=>'<div><small>'+t+'</small><strong>'+igNum(r[k])+'</strong></div>').join('');
  const history=daily.slice().reverse().map(d=>{const p=d.reels?.find(x=>x.permalink===r.permalink);return igMetric(p?.views)?{snapshot_date:d.snapshot_date,followers:p.views}:null;}).filter(Boolean);
  return '<details class="ra-reel"><summary><div class="ra-thumb">'+(cover?'<img src="'+esc(cover)+'" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.hidden=true">':'<span>▶</span>')+'</div><div class="ra-reel-title"><strong>'+esc(igTitle(r))+'</strong><small>'+esc(igDate(r.posted_at))+'</small></div><strong class="ra-reel-views">'+igNum(r.views)+'</strong></summary><div class="ra-reel-detail"><div class="ra-reel-grid">'+detail+'</div><small>Views recorded '+esc(igDate(r.views_updated_at))+' · Engagement recorded '+esc(r.engagement_updated_at?igDate(r.engagement_updated_at):'not yet')+'</small><h3>Reel view trend</h3>'+(history.length>=2?chartFor(history).replace('Follower history line chart','Reel views history'):'<p class="muted">Not enough recorded days yet.</p>')+'<a class="secondary" href="'+esc(igLink(r))+'" target="_blank" rel="noopener noreferrer">Open on Instagram ↗</a></div></details>';
 }).join('');
 return '<section class="ra-section"><div class="sectionhead"><div><h2>Reel analytics</h2><p class="muted">Performance across published Instagram reels</p></div>'+(S.isAdmin?(S.syncingReels?'<button class="primary" disabled>Syncing…</button>':btn('Sync reels','syncInstagramReels','','primary')):'')+'</div><p class="meta" aria-live="polite">'+esc(S.reelSyncStatus||(latest?'Saved '+new Date(latest.synced_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST · Up to 50 synced reels':'No reel data yet'))+'</p>'+(S.reelAnalyticsError?'<p class="meta">'+esc(S.reelAnalyticsError)+'</p>':'')+
 '<div class="ra-filters"><label>Published within<select id="ra-range">'+options({0:'All time',7:'7 days',30:'30 days',90:'90 days'},days)+'</select></label><label>Sort reels<select id="ra-sort">'+options({views:'Most viewed',latest:'Latest',likes:'Most liked',comments:'Most commented',shares:'Most shared',saves:'Most saved',reach:'Highest reach'},sort)+'</select></label></div>'+
 '<div class="ra-metrics">'+igStatsCard('Reels',rs.length)+igStatsCard('Lifetime views',s.total,s.n+' of '+rs.length+' reels')+igStatsCard('Average views',s.avg)+igStatsCard('Median views',s.median)+igStatsCard('Highest views',s.max)+igStatsCard('All synced views',full.total,all.length+' reels')+'</div>'+
 '<div class="panel ra-panel"><h2>Recorded views trend</h2><p class="meta">Account-wide total of synced reels · '+period+' days. Changes can include new reels or catalogue changes.</p>'+(delta!==null?'<p class="ra-delta">'+(delta>=0?'+':'')+countFormat(delta)+' views between snapshots</p>':'')+trend+'</div>'+
 '<div class="panel ra-panel"><h2>Engagement</h2><p class="meta">Lifetime totals for selected reels; missing metrics are not counted. Summed reach is not unique account reach.</p><div class="ra-metrics">'+keys.map((k,i)=>{const t=igSum(rs,k);return igStatsCard(labels[i],t.value,t.known+' of '+rs.length+' reels');}).join('')+'</div></div>'+
 '<div class="panel ra-panel"><h2>Top 5 reels by views</h2>'+(bars||'<p class="muted">No verified views in this period.</p>')+'</div>'+
 '<div class="panel ra-panel"><h2>Reel library · '+rank.length+'</h2><p class="meta">Tap a reel to see its individual metrics and trend.</p>'+(rows||'<p class="muted">No reels in this period.</p>')+'</div></section>';
}

function analytics(){
 const latest=S.snapshots[0],g7=growthSince(7),g30=growthSince(30);
 const followerTotal=followerDisplay().n;
 const milestone=followerMilestone(followerTotal);
 const milestoneCard='<div class="panel analytics-history" data-ig-milestone '+(milestone===null?'hidden':'')+'><div class="sectionhead" style="margin-top:0"><h2>Next milestone</h2><strong data-ig-target>'+ (milestone===null?'—':countFormat(milestone))+'</strong></div><div class="pipeline"><div style="display:block"><i style="display:block"><b data-ig-progress style="width:'+(milestone===null?0:Math.min(100,followerTotal/milestone*100).toFixed(1))+'%"></b></i></div></div><p class="meta" data-ig-remaining>'+(milestone===null?'':countFormat(milestone-followerTotal)+' followers to go')+'</p></div>';
 const change=g=>g?'<strong class="'+(g.change>=0?'growth-positive':'growth-negative')+'">'+(g.change>0?'+':'')+countFormat(g.change)+'</strong><small>Since '+esc(g.since)+'</small>':'<strong>—</strong><small>Not enough history</small>';
 const actions='<div class="actions">'+(S.refreshingInstagram?'<button class="primary" disabled>Refreshing…</button>':btn('Save daily snapshot','refreshInstagram','','primary'))+(S.isAdmin?btn('Enter count','manualInstagram','','secondary'):'')+'</div><small aria-live="polite">'+esc(S.instagramNotice||(S.refreshingInstagram?'Fetching the latest follower count…':'Live count refreshes automatically. Daily snapshots are saved when Stats opens or when requested; snapshot refreshes have a 90-second cooldown.'))+'</small>';
 const last30=new Date((latest?.snapshot_date||indiaDay())+'T00:00:00Z');last30.setUTCDate(last30.getUTCDate()-30);
 const recent=S.snapshots.filter(r=>r.snapshot_date>=last30.toISOString().slice(0,10)).slice().reverse();
 const history=S.snapshots.slice(0,30).map(r=>'<div class="analytics-row"><div><strong>'+esc(r.snapshot_date)+'</strong><small>'+esc(sourceLabel(r.source))+'</small></div><strong>'+countFormat(r.followers)+'</strong></div>').join('');
 return '<div class="sectionhead"><div><h1>Instagram Analytics</h1><p class="muted">Track the growth of Hemlata Ri Duniya.</p></div></div>'+
 (S.analyticsError?'<div class="panel"><p>'+esc(S.analyticsError)+'</p>'+btn('Retry','reload')+'</div>':'')+
 '<div class="panel analytics-hero"><div class="hrd-ig-heading"><div class="analytics-eyebrow">INSTAGRAM · FOLLOWERS</div>'+liveFollowerBadge()+'</div><div class="analytics-count">'+followerNumber()+'</div>'+followerTimestamp()+actions+'</div>'+
 '<div class="analytics-metrics"><div class="metric"><small>7-day growth</small>'+change(g7)+'</div><div class="metric"><small>30-day growth</small>'+change(g30)+'</div></div>'+
 '<div class="panel"><h2>Follower trend · 30 days</h2>'+chartFor(recent)+'</div>'+milestoneCard+reelAnalytics()+'<div class="panel analytics-history"><h2>Daily history</h2>'+(history||'<p class="muted">No snapshots yet.</p>')+'</div>';
}
async function refreshInstagram(){
 if(!S.session||!S.workspace||S.refreshingInstagram)return;
 const w=S.workspace.id,uid=S.session.user.id,revision=authRevision;
 const current=()=>S.session?.user.id===uid&&S.workspace?.id===w&&authRevision===revision;
 S.refreshingInstagram=true;S.instagramNotice='Fetching the latest follower count…';if(S.tab==='Analytics')render();
 try{
   const session=check(await db.auth.getSession()).session;
   if(!session||!current())return;
   const response=await fetch('https://vfyfznyodayjbrfvfwbm.supabase.co/functions/v1/instagram-refresh',{method:'POST',headers:{apikey:"sb_publishable_xuU55o14Tv97vSw4GeWDcw_P0II6See",Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({workspace_id:w})});
   const data=await response.json().catch(()=>null);
   if(!response.ok||!data)throw Error((data?.error||data?.message||'Could not refresh Instagram')+' (HTTP '+response.status+')');
   if(!current())return;
   await loadAnalytics(w,uid,revision);
   if(!current())return;
   S.instagramNotice=data.cached?'Showing last saved count. A refresh was attempted recently; try again after 90 seconds.':'Follower count updated via '+sourceLabel(data.snapshot?.source)+'.';
 }catch(e){if(current())S.instagramNotice='Refresh failed: '+e.message+'. Showing the last recorded count if available.'}
 finally{if(current()){S.refreshingInstagram=false;if(S.tab==='Analytics')render()}}
}
function manualInstagramForm(){
 if(!S.isAdmin)return;
 const r=S.snapshots.find(x=>x.snapshot_date===indiaDay());
 show('Record follower count','<form id="instagramform">'+field('Date','snapshot_date',indiaDay(),'date',true)+field('Followers','followers',r?.followers??'','number',true)+field('Following (optional)','following',r?.following??'','number')+'<small>One snapshot per day. Saving again replaces that day’s count.</small><div class="formfooter">'+btn('Cancel','close')+'<button class="primary" type="submit">Save snapshot</button></div></form>');
 modal.querySelector('[name=snapshot_date]').max=indiaDay();modal.querySelectorAll('[type=number]').forEach(e=>{e.min='0';e.max='10000000000';e.step='1'});
}


async function dmRequest(body){
 if(!S.isAdmin||!S.workspace)throw Error('Workspace administrator required.');
 const session=check(await db.auth.getSession()).session;if(!session)throw Error('Sign in again.');
 const response=await fetch('https://vfyfznyodayjbrfvfwbm.supabase.co/functions/v1/auto-dm',{method:'POST',headers:{apikey:"sb_publishable_xuU55o14Tv97vSw4GeWDcw_P0II6See",Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({...body,workspace_id:S.workspace.id})});
 const data=await response.json().catch(()=>null);if(!response.ok||!data)throw Error(data?.error||'Auto DM request failed (HTTP '+response.status+')');return data;
}
const dmDate=d=>d?new Date(d).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}):'Not yet';
async function loadDm(){
 if(!S.isAdmin||!S.workspace||S.dmLoading)return;
 const w=S.workspace.id,uid=S.session?.user.id;S.dmLoading=true;S.dmError='';if(S.tab==='Auto DM')render();
 try{const data=await dmRequest({action:'list'});if(S.workspace?.id!==w||S.session?.user.id!==uid)return;S.dmCampaigns=data.campaigns||[];S.dmDeliveries=data.deliveries||[];}
 catch(e){if(S.workspace?.id===w&&S.session?.user.id===uid)S.dmError=e.message;}
 finally{if(S.workspace?.id===w&&S.session?.user.id===uid){S.dmLoading=false;if(S.tab==='Auto DM')render();}}
}
function dmDashboard(){
 if(!S.isAdmin)return '<div class="panel"><h2>Administrator access required</h2></div>';
 const cs=S.dmCampaigns||[],ds=S.dmDeliveries||[];
 const count=status=>ds.filter(d=>d.status===status).length;
 const metric=(label,n)=>'<div class="metric"><small>'+esc(label)+'</small><strong>'+n+'</strong></div>';
 const history=(list)=>list.length?list.map(d=>'<article class="item"><div class="itemtop">'+pill(d.status,d.status==='sent'?'published':d.status==='failed'?'high':'researching')+'<small>'+esc(dmDate(d.created_at))+'</small></div><h3>'+esc(cs.find(c=>c.id===d.campaign_id)?.name||'Archived campaign')+'</h3><p class="meta">'+(d.test_only?'Tester only':'Live')+(d.public_status?' · Public reply: '+esc(d.public_status):'')+'</p>'+(d.error_code?'<p>'+esc(d.error_code)+'</p>':'')+'</article>').join(''):'<p class="muted">No delivery attempts yet.</p>';
 const cards=cs.map(c=>{const logs=ds.filter(d=>d.campaign_id===c.id);return '<article class="item"><div class="itemtop">'+pill(c.state,c.state==='active'?'published':'researching')+pill(c.test_only?'Tester only':'Live','')+'</div><h3>'+esc(c.name)+'</h3><p class="meta">'+esc(c.reel_title)+'</p><p><strong>Trigger:</strong> '+esc(c.match_type==='any'?'Any comment (test only)':c.match_type+' · '+(c.keywords||[]).join(', '))+'</p><div class="panel" style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(c.dm_text)+'</div>'+(c.public_reply?'<p class="meta">Public reply: '+esc(c.public_reply)+'</p>':'')+'<p class="meta">Last checked: '+esc(dmDate(c.last_checked_at))+' · '+logs.filter(d=>d.status==='sent').length+' accepted (recent)</p>'+(c.last_error?'<p class="meta" role="alert">'+esc(c.last_error)+'</p>':'')+'<div class="actions">'+(c.state==='active'?btn('Pause','dmPause',c.id,'primary'):btn('Activate','dmActivate',c.id,'primary')+btn('Edit','dmEdit',c.id))+btn('History','dmHistory',c.id)+btn('Archive','dmArchive',c.id,'danger')+'</div></article>';}).join('');
 return '<div class="sectionhead"><div><h1>Auto DM</h1><p class="muted">Instagram comment-to-DM · polling pilot</p></div><div class="actions">'+btn('Refresh','dmRefresh')+btn('+ New automation','dmNew','','primary')+'</div></div><div class="metrics">'+metric('Active campaigns',cs.filter(c=>c.state==='active').length)+metric('Accepted · recent',count('sent'))+metric('Failed · recent',count('failed'))+metric('Uncertain / reserved',count('uncertain')+count('reserved'))+'</div><div class="panel"><p>New campaigns are paused. Test mode only replies to @mukeshpdev. Live campaigns require an explicit keyword request and activation. Only comments posted after activation are eligible.</p><p class="meta">Pilot: up to 3 active campaigns; 3 sends per worker run. Delivery history shows the latest 200 attempts, not lifetime totals.</p></div>'+(S.dmLoading?'<p class="muted">Loading campaigns…</p>':'')+(S.dmError?'<p role="alert">'+esc(S.dmError)+'</p>':'')+'<div class="sectionhead"><h2>Campaigns</h2></div><div class="cards">'+(cards||'<div class="empty"><h3>No campaigns yet</h3><p>Create a tester-only automation to get started.</p></div>')+'</div><div class="sectionhead"><h2>Recent delivery history</h2></div><div class="cards">'+history(ds.slice(0,30))+'</div>';
}
async function dmForm(id=''){
 if(!S.isAdmin||!S.workspace||S.busy)return;
 const c=id?(S.dmCampaigns||[]).find(x=>x.id===id):null;if(id&&(!c||c.state!=='paused'))throw Error('Pause this campaign before editing.');
 const w=S.workspace.id,uid=S.session?.user.id;S.busy=true;show('Auto DM','<p>Loading published reels…</p>');
 try{
  const data=await dmRequest({action:'reels'});if(S.workspace?.id!==w||S.session?.user.id!==uid)return;
  const reels=data.reels||[];const options='<option value="">Select a published reel</option>'+reels.map(r=>'<option value="'+esc(r.id)+'" '+(r.id===c?.media_id?'selected':'')+'>'+esc(r.title)+' · '+esc(dmDate(r.timestamp))+'</option>').join('');
  show(c?'Edit automation':'New automation','<form id="dmform" data-id="'+esc(id)+'">'+field('Campaign name','name',c?.name||'','text',true)+sel('Instagram reel','media_id',options)+sel('Keyword matching','match_type',[['exact','Exact match'],['contains','Contains keyword'],['any','Any comment (test only)']].map(([v,label])=>'<option value="'+v+'" '+(v===(c?.match_type||'exact')?'selected':'')+'>'+label+'</option>').join(''))+field('Keywords (comma-separated)','keywords',c?.keywords?.join(', ')||'HRDTEST')+area('Private reply message','dm_text',c?.dm_text||'',5)+area('Optional public reply','public_reply',c?.public_reply||'',2)+'<label class="check"><input type="checkbox" name="test_only" '+(!c||c.test_only?'checked':'')+'> Tester-only mode (@mukeshpdev)</label><p class="meta">For live use, ask followers to comment a specific keyword to request the message. Use exact match for the safest targeting. Saving does not activate the campaign.</p><div class="formfooter">'+btn('Cancel','close')+'<button class="primary" type="submit">Save paused campaign</button></div></form>');
  for(const [name,max] of [['name',100],['dm_text',1000],['public_reply',300]])modal.querySelector('[name='+name+']').maxLength=max;
  modal.querySelector('[name=media_id]').required=true;modal.querySelector('[name=dm_text]').required=true;
 }catch(e){if(S.workspace?.id===w&&S.session?.user.id===uid)show('Auto DM','<p role="alert">'+esc(e.message)+'</p>'+btn('Close','close'));}
 finally{S.busy=false;}
}
async function dmChange(action,id){
 if(!S.isAdmin||S.busy)return;const c=(S.dmCampaigns||[]).find(x=>x.id===id);if(!c)return;
 if(action==='activate'&&!confirm(c.test_only?'Activate tester-only campaign? Post a fresh matching comment after activation.':'Activate LIVE messaging for people who explicitly request this reply using your keyword? Only new matching comments qualify.'))return;
 if(action==='archive'&&!confirm('Archive this campaign? Delivery history is retained.'))return;
 S.busy=true;try{await dmRequest({action,id,confirm:true,confirm_live:!c.test_only});toast('Campaign '+(action==='activate'?'activated':action==='archive'?'archived':'paused'));await loadDm();}finally{S.busy=false;}
}
function dmHistory(id){
 const c=(S.dmCampaigns||[]).find(x=>x.id===id);
 const logs=(S.dmDeliveries||[]).filter(d=>d.campaign_id===id);
 show('Delivery history · '+(c?.name||'Campaign'),'<p class="muted">Recent attempts only. Sent means Meta accepted the private reply; inbox receipt is not guaranteed.</p><div class="cards">'+(logs.map(d=>'<article class="item"><h3>'+esc(d.status)+'</h3><p>'+esc(dmDate(d.created_at))+' · '+(d.test_only?'Test':'Live')+'</p><p class="meta">'+esc(d.error_code||'')+(d.public_status?' · Public reply: '+esc(d.public_status):'')+'</p></article>').join('')||'<p>No attempts yet.</p>')+'</div>'+btn('Close','close'));
}


const researchCategories={auto:'Discover automatically',rituals:'Wedding rituals',folk:'Folk stories',heritage:'Rajasthan heritage',music:'Folk music',jewellery:'Traditional jewellery',language:'Rajasthani language',custom:'Custom topic'};
const researchStatuses={pending:'Queued',researching:'Researching',gemini_running:'Researching now',completed:'Completed',failed:'Needs attention',cancelled:'Cancelled'};
const researchFields='id,category,topic,status,engine,created_at,started_at,finished_at,attempts,result_reel_id,report,phase,phase_detail,last_activity_at,execution_log';
async function researchApi(body){
 if(!S.isAdmin||!S.workspace)throw Error('Administrator access required.');
 const session=check(await db.auth.getSession()).session;
 if(!session)throw Error('Sign in again.');
 const r=await fetch('https://vfyfznyodayjbrfvfwbm.supabase.co/functions/v1/research-manager',{method:'POST',headers:{apikey:"sb_publishable_xuU55o14Tv97vSw4GeWDcw_P0II6See",Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({...body,workspace_id:S.workspace.id}),signal:AbortSignal.timeout(145000)});
 const data=await r.json().catch(()=>null);
 if(!r.ok||!data)throw Error(data?.error||'Research service unavailable (HTTP '+r.status+'). Refresh queue status before retrying.');
 return data;
}
async function loadResearch(){
 if(!S.isAdmin||!S.workspace||S.researchLoading)return;
 const w=S.workspace.id,uid=S.session?.user.id,revision=authRevision;
 const current=()=>S.workspace?.id===w&&S.session?.user.id===uid&&authRevision===revision;
 S.researchLoading=true;
 if(S.tab==='AI Research'){rsCapture();render();}
 try{
  const [requests,guides,config]=await Promise.all([db.from('research_requests').select(researchFields).eq('workspace_id',w).order('created_at',{ascending:false}).limit(100),db.from('research_brand_guidelines').select('guidelines,updated_at').eq('workspace_id',w).maybeSingle(),researchApi({action:'config'}).catch(e=>({error:String(e.message||'Configuration check failed')}))]);
  if(current()){S.researchRequests=check(requests);S.researchGuide=check(guides);S.geminiReady=config?.gemini_configured===true;S.geminiConfigError=config?.error||'';S.tavilyMissing=config?.gemini_key_present===true&&config?.tavily_configured===false;S.researchError='';}
 }catch(e){if(current())S.researchError=e.message;}
 finally{if(current()){S.researchLoading=false;if(S.tab==='AI Research'){rsCapture();render();}}}
}

const researchPhases=[['claimed','Claimed'],['context','Load context'],['discovery','Discover topic'],['web_research','Web research'],['fact_check','Fact-check'],['drafting','Write script'],['saving','Save draft'],['completed','Completed']];
const researchClock=x=>x&&Number.isFinite(Date.parse(x))?new Date(x).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'numeric',minute:'2-digit',second:'2-digit'}):'—';
function researchDuration(ms){if(!Number.isFinite(ms))return '—';const s=Math.max(0,Math.floor(ms/1000));return (s>=3600?Math.floor(s/3600)+'h ':'')+(s>=60?Math.floor(s%3600/60)+'m ':'')+(s%60)+'s'}
function researchTiming(r,rows){
 const now=Date.now(),start=Date.parse(r.started_at),finish=Date.parse(r.finished_at),activity=Date.parse(r.last_activity_at||r.started_at),active=['researching','gemini_running'].includes(r.status),elapsed=Number.isFinite(start)?(Number.isFinite(finish)?finish:now)-start:NaN;
 const stale=active&&(!Number.isFinite(activity)||now-activity>10*60000);
 let eta='Not applicable';
 if(r.status==='pending'){
  if(r.engine==='chatgpt'){
   const ahead=rows.filter(x=>x.engine==='chatgpt'&&x.status==='pending'&&Date.parse(x.created_at)<Date.parse(r.created_at)).length;
   const slot=new Date(now);slot.setUTCMinutes(46,44,0);if(slot.getTime()<=now)slot.setUTCHours(slot.getUTCHours()+1);
   const estimate=new Date(slot.getTime()+ahead*3600000);
   eta=rows.length<100?'Nominal pickup: '+researchClock(estimate.toISOString())+' IST · '+ahead+' queued ahead (not a deadline)':'Hourly pickup; queue length may be incomplete';
  }else eta='Waiting for worker';
 }else if(active){
  const timings=rows.filter(x=>x.engine===r.engine&&x.status==='completed'&&x.attempts===1).map(x=>Date.parse(x.finished_at)-Date.parse(x.started_at)).filter(x=>Number.isFinite(x)&&x>0).sort((a,b)=>a-b);
  if(stale)eta='Unknown — last checkpoint is stale';
  else if(timings.length<3)eta='Collecting duration history (need 3 completed first attempts)';
  else{const median=(timings[Math.floor((timings.length-1)/2)]+timings[Math.floor(timings.length/2)])/2;eta=elapsed>=median?'Past typical duration; ETA unknown':'~'+researchDuration(median-elapsed)+' remaining, based on median of '+timings.length+' completed jobs';}
 }
 const events=Array.isArray(r.execution_log)?r.execution_log:[];
 const phase=researchPhases.find(x=>x[0]===r.phase)?.[1]||(active?'Activity unconfirmed':researchStatuses[r.status]||r.status);
 const currentEvents=events.filter(e=>e.attempt===r.attempts&&e.engine===r.engine);
 const phaseTrack=r.engine==='chatgpt'&&r.status!=='pending'&&(active||r.status==='completed'||currentEvents.some(e=>researchPhases.some(([key])=>key===e.phase)))?'<div class="research-track">'+researchPhases.map(([key,label])=>{const reached=currentEvents.some(e=>e.phase===key),isCurrent=r.phase===key;return '<span class="'+(isCurrent?'current':reached?'visited':'unvisited')+'">'+esc(label)+'</span>'}).join('')+'</div>':'';
 const timeline=events.length?events.slice().reverse().map(e=>'<div class="research-event"><time>'+esc(researchClock(e.at))+' IST</time><div><strong>'+esc(researchPhases.find(x=>x[0]===e.phase)?.[1]||({queued:'Queued',pending:'Queued',failed:'Needs attention',cancelled:'Cancelled'}[e.phase])||String(e.phase||'Activity').replace(/_/g,' '))+(Number(e.attempt||0)>0?' · Attempt '+Number(e.attempt):'')+'</strong><p>'+esc(e.message)+'</p></div></div>').join(''):'<p class="meta">No historical checkpoints were recorded for this attempt.</p>';
 return '<div class="research-progress"><div class="research-progress-heading"><strong>'+esc(phase)+'</strong>'+(stale?'<span class="research-state" data-state="failed">Activity unconfirmed</span>':'')+'</div>'+(r.phase_detail?'<p class="meta">'+esc(r.phase_detail)+'</p>':'')+phaseTrack+'<div class="research-times"><div><small>Elapsed '+(r.status==='pending'?'queue wait':'execution')+'</small><strong>'+esc(researchDuration(r.status==='pending'?now-Date.parse(r.created_at):elapsed))+'</strong></div><div><small>Last recorded activity</small><strong>'+esc(researchClock(r.last_activity_at))+'</strong></div><div class="research-eta"><small>Estimated timing</small><strong>'+esc(eta)+'</strong></div></div>'+(stale?'<p class="meta">No recent checkpoint. This does not prove the worker is running or stopped. Stale retry becomes eligible after 3 hours of no activity.</p>':'')+'<details class="research-log" data-job="'+esc(r.id)+'"><summary>Execution log · '+events.length+' event'+(events.length===1?'':'s')+'</summary>'+timeline+'</details></div>';
}
let researchPollBusy=false;
async function pollResearchQueue(){
 if(researchPollBusy||S.researchLoading||S.busy||S.tab!=='AI Research'||!S.isAdmin||!S.workspace||document.hidden||modal.open)return;
 const w=S.workspace.id,rev=authRevision;
 researchPollBusy=true;
 try{
 const data=check(await db.from('research_requests').select(researchFields).eq('workspace_id',w).order('created_at',{ascending:false}).limit(100));
 if(S.workspace?.id!==w||authRevision!==rev||S.tab!=='AI Research'||S.busy||modal.open)return;
 const list=root.querySelector('#research-queue-items');if(!list||list.contains(document.activeElement)&&document.activeElement.tagName!=='SUMMARY')return;
 const open=[...list.querySelectorAll('details[open]')].map(x=>x.dataset.job);
 S.researchRequests=data;list.innerHTML=researchQueueItems(data);
 list.querySelectorAll('details').forEach(x=>{x.open=open.includes(x.dataset.job)});
 const stats=root.querySelector('#research-kpis');if(stats)stats.innerHTML=researchKpis(data);const filters=root.querySelector('#rs-filters');if(filters&&!filters.contains(document.activeElement))filters.innerHTML=rsFilterButtons(data);
 const stamp=root.querySelector('#research-poll-status');if(stamp)stamp.textContent='Updated '+researchClock(new Date().toISOString())+' IST · auto-refresh 15s';
 }catch(e){const stamp=root.querySelector('#research-poll-status');if(stamp)stamp.textContent='Refresh failed — showing last saved data';}
 finally{researchPollBusy=false;}
}
setInterval(()=>{void pollResearchQueue()},15000);
const rsFilters={all:'All',pending:'Queued',running:'Running',completed:'Completed',failed:'Needs attention',cancelled:'Cancelled'};
function rsMatches(r,key){return key==='all'||(key==='running'?['researching','gemini_running'].includes(r.status):r.status===key)}
function researchKpis(rows){return [['pending','Queued'],['running','Running'],['completed','Completed'],['failed','Needs attention']].map(([key,label])=>'<div data-kpi="'+key+'"><strong>'+rows.filter(r=>rsMatches(r,key)).length+'</strong><small>'+label+'</small></div>').join('')}
function rsFilterButtons(rows){return Object.entries(rsFilters).map(([key,label])=>'<button type="button" data-action="researchFilter" data-id="'+key+'" aria-pressed="'+((S.researchFilter||'all')===key)+'">'+label+' · '+rows.filter(r=>rsMatches(r,key)).length+'</button>').join('')}
function researchQueueItems(rows){
 const query=String(S.researchQuery||'').trim().toLowerCase();
 const visible=rows.filter(r=>rsMatches(r,S.researchFilter||'all')&&(!query||[r.topic,researchCategories[r.category],r.engine,researchStatuses[r.status]].some(x=>String(x||'').toLowerCase().includes(query))));
 return visible.map(r=>{
  const active=['researching','gemini_running'].includes(r.status),retry=['failed','cancelled'].includes(r.status),pending=r.status==='pending',gemini=r.engine==='gemini';
  const action=(label,a,style='secondary')=>btn(label,a,r.id,style);
  const primary=r.result_reel_id?btn('Open reel','researchOpenReel',r.result_reel_id,'primary'):retry?(gemini&&S.geminiReady?action('Retry Gemini','researchRun','primary'):action('Retry ChatGPT','researchRetry','primary')):pending?(S.geminiReady?action('Run with Gemini','researchRun','primary'):action('Edit request','researchEdit','primary')):'';
  const extra=(pending?action('Edit request','researchEdit'):'')+(pending||active?action('Cancel request','researchCancel'):'')+(retry&&gemini&&S.geminiReady?action('Switch to ChatGPT','researchRetry'):'')+(retry&&!gemini&&S.geminiReady?action('Switch to Gemini','researchRun'):'')+(!active?action('Delete request','researchDelete','danger'):'');
  const phase=researchPhases.find(x=>x[0]===r.phase)?.[1]||'Awaiting activity';
  const topic=r.topic||researchCategories[r.category]||r.category;
  return '<article class="research-job"><div class="research-job-head"><div><h3 class="rs-job-title">'+esc(topic)+'</h3><div class="rs-job-meta"><span class="rs-provider" data-engine="'+(gemini?'gemini':'chatgpt')+'">'+(gemini?'Gemini':'ChatGPT')+'</span><span>·</span><span>'+esc(researchCategories[r.category]||r.category)+'</span><span>·</span><time>'+esc(researchClock(r.created_at))+' IST</time></div></div><span class="research-state" data-state="'+esc(r.status)+'">'+esc(researchStatuses[r.status]||r.status)+'</span></div>'+(r.status==='failed'&&r.report?'<p class="research-report">'+esc(r.report)+'</p>':'')+(active?'<div class="rs-job-current"><span class="rs-running-dot"></span><span><strong>'+esc(phase)+'</strong>'+(r.phase_detail?' · '+esc(r.phase_detail):'')+'</span></div>':'')+(pending?'<p class="rs-sub">Waiting for research pickup'+(!gemini?' · hourly ChatGPT queue':'')+'</p>':'')+(primary?'<div class="research-job-actions">'+primary+'</div>':'')+'<details class="rs-details" data-job="'+esc(r.id)+'-detail"><summary>Details &amp; activity'+(extra?' · more actions':'')+'</summary><div class="rs-detail-body"><p class="rs-full-brief">'+esc(topic)+'</p><p class="rs-sub">'+Number(r.attempts||0)+' attempt'+(Number(r.attempts||0)===1?'':'s')+'</p>'+(r.report&&r.report!==r.phase_detail&&r.status!=='pending'&&r.status!=='failed'?'<p class="rs-detail-report">'+esc(r.report)+'</p>':'')+researchTiming(r,rows)+(extra?'<div class="research-job-actions rs-more-actions">'+extra+'</div>':'')+'</div></details></article>';
 }).join('')||'<div class="rs-empty"><strong>'+(S.researchLoading?'Loading requests…':query?'No matching topics':'No requests here')+'</strong><p class="rs-sub">'+(S.researchLoading?'Fetching your research history.':query?'Try a different search term.':'New research requests will appear in this queue.')+'</p></div>';
}
function rsCapture(){
 const f=root.querySelector('#researchform');if(f){S.rsDraft={engine:f.elements.engine.value,category:f.elements.category.value,topic:f.elements.topic.value}}
 const g=root.querySelector('#researchguideform');if(g)S.rsGuideDraft=g.elements.guidelines.value;
 S.rsGuideOpen=!!root.querySelector('.rs-guide[open]');
}
function researchStudio(){
 if(!S.isAdmin)return '<div class="panel">Administrator access required.</div>';
 const rows=S.researchRequests||[],draft=S.rsDraft||{},engine=draft.engine==='gemini'&&S.geminiReady?'gemini':'chatgpt',topic=String(draft.topic||'');
 return '<section class="rs-page"><div class="rs-header"><div><h1>AI Research</h1><p class="muted">Find your next story. Turn research into reel drafts.</p></div>'+btn(S.researchLoading?'Loading…':'Refresh','researchRefresh')+'</div><div class="research-kpis" id="research-kpis">'+researchKpis(rows)+'</div>'+
 (S.researchError?'<p class="rs-error" role="alert">'+esc(S.researchError)+'</p>':'')+
 '<div class="rs-layout"><section class="rs-compose"><h2>New research</h2><p class="rs-sub">Choose a topic and how you want it researched.</p><form id="researchform">'+sel('Category','category',opts(researchCategories,draft.category||'auto'))+'<label><span class="rs-field-row"><span>Topic or brief</span><span id="rs-count" class="rs-count">'+topic.length+'/500</span></span><textarea name="topic" rows="4" maxlength="500" placeholder="e.g. कांकण डोरड़ा की रस्म — meaning and regional variations">'+esc(topic)+'</textarea><small>Leave blank for automatic discovery (except Custom topic).</small></label><div><div class="rs-field-row"><strong style="font-size:.85rem">Research engine</strong></div><div class="research-engines" style="margin-top:8px"><label><input type="radio" name="engine" value="chatgpt" '+(engine==='chatgpt'?'checked':'')+'><span class="rs-engine-text"><strong>ChatGPT</strong><small>Background research · hourly queue</small></span><span class="rs-engine-tag">Queued</span></label><label><input type="radio" name="engine" value="gemini" '+(engine==='gemini'?'checked':'')+' '+(S.geminiReady?'':'disabled')+'><span class="rs-engine-text"><strong>Gemini</strong><small>'+(S.geminiReady?'Immediate web research':S.researchLoading?'Checking availability…':S.geminiConfigError?'Configuration check failed: '+esc(S.geminiConfigError):S.tavilyMissing?'Tavily key not configured':'Gemini key not configured')+'</small></span><span class="rs-engine-tag">On demand</span></label></div></div><button class="primary rs-submit" type="submit">'+(engine==='gemini'?'Research now':'Queue research')+'</button><p class="rs-form-foot">Drafts are saved for your review. Nothing is published automatically. Gemini may use API credits.</p></form></section>'+
 '<section class="rs-queue"><div class="rs-queue-head"><div><h2>Research queue</h2><p class="rs-sub">Latest 100 requests</p></div><span id="research-poll-status" class="rs-live">Auto-refresh · 15s</span></div><input class="rs-search" type="search" id="research-search" aria-label="Search research requests" placeholder="Search topic or engine…" value="'+esc(S.researchQuery||'')+'"><div class="rs-filters" id="rs-filters" aria-label="Filter research requests">'+rsFilterButtons(rows)+'</div><div id="research-queue-items">'+researchQueueItems(rows)+'</div></section></div>'+
 '<details class="rs-guide" '+(S.rsGuideOpen?'open':'')+'><summary><div><h2>Brand knowledge &amp; guidelines</h2><p class="rs-sub">Shared instructions for ChatGPT and Gemini</p></div></summary>'+(S.researchGuide?'<form id="researchguideform"><label>Content and research guidelines<textarea name="guidelines" rows="10" maxlength="12000" required>'+esc(S.rsGuideDraft??S.researchGuide.guidelines)+'</textarea></label><button type="submit" class="secondary">Save guidelines</button></form>':'<p class="muted">Guidelines not available.</p>')+'</details></section>';
}

const navs=[['Dashboard','home'],['Reel ideas','reels'],['Affiliate links','link'],['Calendar','calendar'],['Analytics','analytics'],['Auto DM','dm'],['AI Research','research'],['Settings','settings']];
function render(){if(!S.workspace)return;root.innerHTML='<div class="layout"><aside>'+brand+'<nav>'+navs.filter(([t])=>!['Auto DM','AI Research'].includes(t)||S.isAdmin).map(([t,i])=>'<button class="'+(t===S.tab?'selected':'')+'" data-action="nav" data-id="'+t+'"><span>'+uiIcon(i)+'</span>'+t+'</button>').join('')+'</nav><div class="sidebarfoot"><small>CREATOR WORKSPACE</small><p>'+esc(S.workspace.name)+'</p></div></aside><main class="main"><header><div class="mobilebrand">'+brand+'</div><span class="desktoplabel">ContentManager / '+esc(S.tab)+'</span><button class="avatar" title="Settings" data-action="nav" data-id="Settings">'+esc((S.session.user.email||'H')[0].toUpperCase())+'</button></header><div class="content">'+({Dashboard:dashboard,'Reel ideas':reels,'Affiliate links':links,Calendar:calendar,Analytics:analytics,'Auto DM':dmDashboard,'AI Research':researchStudio,Settings:settings}[S.tab]||dashboard)()+'</div></main><nav class="bottom">'+navs.filter(([t])=>!['Auto DM','AI Research'].includes(t)||S.isAdmin).map(([t,i])=>'<button class="'+(t===S.tab?'selected':'')+'" data-action="nav" data-id="'+t+'"><span>'+uiIcon(i)+'</span><small>'+({Dashboard:'Home','Reel ideas':'Reels','Affiliate links':'Links',Calendar:'Calendar',Analytics:'Stats','Auto DM':'Auto DM','AI Research':'AI',Settings:'Settings'}[t])+'</small></button>').join('')+'</nav></div>'}
function refreshResults(){const temp=document.createElement('div');temp.innerHTML=S.tab==='Reel ideas'?reels():links();document.getElementById('results')?.replaceWith(temp.querySelector('#results'))}
function show(title,body){modal.reelViewportCleanup?.();modal.reelViewportCleanup=null;modal.classList.remove('reel-editor');modal.removeAttribute('aria-labelledby');modal.innerHTML='<div class="modalhead"><h2>'+esc(title)+'</h2>'+btn('✕','close')+'</div>'+body;if(!modal.open)modal.showModal()}
function scheduleReelForm(date=''){
 const eligible=activeReels().filter(r=>r.status!=='published').slice().sort((a,b)=>a.title.localeCompare(b.title));
 const back=btn('Cancel','close');
 if(!eligible.length){show('Schedule reel','<p class="muted">No unpublished reels available. Create a reel in the Reel Ideas section first.</p><div class="actions" style="margin-top:16px">'+back+btn('Go to Reel ideas','goToReels','','primary')+'</div>');return}
 const choices='<option value="">Select an existing reel</option>'+eligible.map(r=>'<option value="'+esc(r.id)+'">'+esc(r.title)+(r.publish_date?' — scheduled '+esc(r.publish_date):'')+'</option>').join('');
 show('Schedule reel','<form id="scheduleform">'+sel('Reel','reel_id',choices)+field('Publishing date','publish_date',date||today(),'date',true)+'<small>Choose a reel from Reel Ideas. If it is already scheduled, its publishing date will be updated.</small><div class="formfooter">'+back+'<button class="primary" type="submit">Save schedule</button></div></form>');
 modal.querySelector('[name=reel_id]').required=true;
}
function reelForm(id='',preset=''){
 const r=S.reels.find(x=>x.id===id)||{status:statuses[preset]?preset:'idea',priority:'medium',publish_date:/^\d{4}-\d{2}-\d{2}$/.test(preset)?preset:''};
 const selected=new Set(S.joins.filter(j=>j.reel_id===id).map(j=>j.affiliate_id));
 const tabs=[['overview','Overview'],['script','Script'],['production','Production'],['publish','Publish'],['affiliate','Links']];
 const panel=(key,title,subtitle,content)=>'<section class="reel-editor-panel" id="reel-panel-'+key+'" role="tabpanel" aria-labelledby="reel-tab-'+key+'" '+(key==='overview'?'':'hidden')+'><div class="reel-editor-intro"><h3>'+title+'</h3><p>'+subtitle+'</p></div>'+content+'</section>';
 const writing=(label,name,value,hint)=>'<div class="reel-writing"><div class="reel-writing-tools"><label for="reel-text-'+name+'">'+label+'</label><button class="reel-copy" type="button" data-reel-copy="'+name+'">Copy</button></div><textarea id="reel-text-'+name+'" name="'+name+'" rows="'+(name==='script'?9:3)+'" placeholder="'+esc(hint)+'" data-reel-grow>'+esc(value??'')+'</textarea><small data-reel-count="'+name+'"></small></div>';
 const affiliates=S.links.map(l=>'<label class="reel-affiliate-row" data-reel-affiliate><input type="checkbox" name="affiliate" value="'+esc(l.id)+'" '+(selected.has(l.id)?'checked':'')+'><span><strong>'+esc(l.product_name)+'</strong><small>'+esc(l.platform||'Affiliate link')+'</small></span></label>').join('');
 const sections=
 panel('overview','Reel details','Set up the idea and track its progress.',field('Reel title','title',r.title,'text',true)+'<div class="formgrid">'+sel('Status','status',opts(statuses,r.status))+sel('Priority','priority',opts({low:'Low',medium:'Medium',high:'High'},r.priority))+sel('Category','category_id',options(S.categories,r.category_id))+sel('Series','series_id',options(S.series,r.series_id))+'</div>')+
 panel('script','Write your reel','Keep the opening hook and complete voiceover together.',writing('Hook','hook',r.hook,'Start with a question or a surprising fact…')+writing('Script','script',r.script,'Write the voiceover here, including your CTA…'))+
 panel('production','Research & production','Store sources, visual prompts and shooting notes.',writing('Research URLs (one per line)','reference_urls',r.reference_urls?.join('\n'),'https://…')+writing('AI / Google Flow prompts','ai_prompts',r.ai_prompts,'Scene-by-scene visual prompts…')+writing('Notes','notes',r.notes,'Shot list, edit notes, cover text…'))+
 panel('publish','Ready to publish','Prepare your caption, schedule and published links.',writing('Caption','caption',r.caption,'Caption and hashtags…')+field('Publishing date','publish_date',r.publish_date,'date')+field('Instagram URL','instagram_url',r.instagram_url,'url')+field('YouTube URL','youtube_url',r.youtube_url,'url'))+
 panel('affiliate','Affiliate links','Select products to associate with this reel.','<div class="reel-affiliate-head"><strong data-reel-selected></strong><small>'+S.links.length+' available</small></div>'+(affiliates?'<input type="search" id="reel-affiliate-search" placeholder="Find a product or platform…" aria-label="Search affiliate links" autocomplete="off"><div class="reel-affiliate-list">'+affiliates+'</div><p class="muted" data-reel-no-matches hidden>No matching products.</p>':'<p class="muted">No affiliate links yet.</p>'));
 modal.classList.add('reel-editor');
 modal.setAttribute('aria-labelledby','reel-editor-heading');
 modal.innerHTML='<form id="reelform" data-id="'+esc(id)+'" novalidate><div class="reel-editor-header"><div class="reel-editor-heading"><div><small>REEL WORKSPACE</small><h2 id="reel-editor-heading">'+(id?'Edit reel':'New reel')+'</h2><p data-reel-title>'+esc(r.title||'Untitled reel')+'</p></div><button type="button" data-action="close" class="reel-editor-close" aria-label="Close reel editor" autofocus>✕</button></div><div class="reel-editor-tabs" role="tablist" aria-label="Reel editor sections">'+tabs.map(([key,label],i)=>'<button type="button" role="tab" id="reel-tab-'+key+'" aria-controls="reel-panel-'+key+'" aria-selected="'+(i===0)+'" tabindex="'+(i===0?0:-1)+'" data-reel-tab="'+key+'">'+label+'</button>').join('')+'</div></div><div class="reel-editor-scroll">'+sections+'</div><div class="reel-editor-footer"><div class="reel-editor-feedback" role="status" aria-live="polite" data-reel-feedback>'+(id?'All changes saved':'New reel · not saved yet')+'</div><div class="reel-editor-actions"><button type="button" class="secondary" data-action="close">Cancel</button><button type="submit" class="primary">Save reel</button></div></div></form>';
 if(!modal.open)modal.showModal();
 const form=modal.querySelector('#reelform'),scroll=form.querySelector('.reel-editor-scroll'),feedback=form.querySelector('[data-reel-feedback]');
 const signature=()=>JSON.stringify(Array.from(new FormData(form).entries()));
 const initial=signature();form.reelDirty=()=>signature()!==initial;
 const message=(value,error=false)=>{feedback.textContent=value;feedback.classList.toggle('is-error',error);};
 form.reelMessage=message;
 function grow(el){
  if(el.hidden||!el.getClientRects().length)return;
  const previous=scroll.scrollTop;
  el.style.height='auto';
  el.style.height=Math.max(el.name==='script'?220:94,el.scrollHeight+3)+'px';
  // Avoid jumping to the top when resizing a caption in a scrolled panel.
  if(el.name==='caption'&&Math.abs(scroll.scrollTop-previous)>1)scroll.scrollTop=previous;
 }
 // On iOS the keyboard can shrink the visual viewport without changing 100dvh.
 const viewport=window.visualViewport;
 const viewportEvents=new AbortController();
 let viewportFrame=0;
 function fitEditorViewport(){
  if(!modal.open||!form.isConnected||!modal.classList.contains('reel-editor'))return;
  const mobile=window.matchMedia('(max-width: 640px), (hover: none) and (pointer: coarse)').matches;
  if(!mobile||!viewport){modal.style.removeProperty('--reel-viewport-height');modal.style.removeProperty('--reel-viewport-top');return;}
  modal.style.setProperty('--reel-viewport-height',Math.floor(viewport.height)+'px');
  modal.style.setProperty('--reel-viewport-top',Math.max(0,Math.round(viewport.offsetTop))+'px');
 }
 function scheduleViewportFit(){
  cancelAnimationFrame(viewportFrame);
  viewportFrame=requestAnimationFrame(fitEditorViewport);
 }
 function stopViewportFit(){
  cancelAnimationFrame(viewportFrame);viewportEvents.abort();
  modal.style.removeProperty('--reel-viewport-height');modal.style.removeProperty('--reel-viewport-top');
 }
 if(typeof modal.reelViewportCleanup==='function')modal.reelViewportCleanup();
 modal.reelViewportCleanup=stopViewportFit;
 viewport?.addEventListener('resize',scheduleViewportFit,{signal:viewportEvents.signal});
 viewport?.addEventListener('scroll',scheduleViewportFit,{signal:viewportEvents.signal});
 window.addEventListener('resize',scheduleViewportFit,{signal:viewportEvents.signal});
 form.addEventListener('focusin',scheduleViewportFit);
 form.addEventListener('focusout',scheduleViewportFit);
 fitEditorViewport();
 function counter(el){const count=form.querySelector('[data-reel-count="'+el.name+'"]');if(count){const words=el.value.trim()?el.value.trim().split(/\s+/).length:0;count.textContent=words+' words · '+el.value.length+' characters';}}
 function setTab(key,focus=false){
  form.querySelectorAll('[data-reel-tab]').forEach(b=>{const active=b.dataset.reelTab===key;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;if(active&&focus)b.focus();});
  form.querySelectorAll('.reel-editor-panel').forEach(p=>p.hidden=p.id!=='reel-panel-'+key);
  form.dataset.reelSection=key;
  scroll.scrollTop=0;form.querySelectorAll('[data-reel-grow]').forEach(grow);scheduleViewportFit();
 }
 form.reelShowField=el=>{const p=el?.closest('.reel-editor-panel');if(p){setTab(p.id.replace('reel-panel-',''));el.focus();el.scrollIntoView({block:'nearest'});}};
 form.reelValidate=()=>{
  const title=form.elements.namedItem('title');
  if(!title.value.trim()){form.reelShowField(title);message('Enter a reel title.',true);return false;}
  for(const name of ['reference_urls','instagram_url','youtube_url']){
   const el=form.elements.namedItem(name),values=name==='reference_urls'?el.value.split(/\r?\n/).map(s=>s.trim()):[el.value.trim()];
   if(values.some(v=>v&&!safeUrl(v))){form.reelShowField(el);message('Enter valid http or https URLs.',true);return false;}
  }return true;
 };
 function selectedCount(){form.querySelector('[data-reel-selected]').textContent=form.querySelectorAll('[name=affiliate]:checked').length+' selected';}
 function updateDirty(){message(form.reelDirty()?'Unsaved changes':id?'All changes saved':'New reel · not saved yet');}
 form.addEventListener('input',e=>{
  const el=e.target;
  if(el.id==='reel-affiliate-search'){
   const q=el.value.trim().toLowerCase();let found=0;form.querySelectorAll('[data-reel-affiliate]').forEach(row=>{row.hidden=!row.textContent.toLowerCase().includes(q);if(!row.hidden)found++;});form.querySelector('[data-reel-no-matches]').hidden=found!==0;return;
  }
  if(el.name==='title')form.querySelector('[data-reel-title]').textContent=el.value.trim()||'Untitled reel';
  if(el.hasAttribute('data-reel-grow')){grow(el);counter(el);}selectedCount();updateDirty();
 });
 form.addEventListener('change',()=>{selectedCount();updateDirty();});
 form.addEventListener('click',async e=>{
  const tab=e.target.closest('[data-reel-tab]');if(tab){setTab(tab.dataset.reelTab);return;}
  const copy=e.target.closest('[data-reel-copy]');if(copy){const value=form.elements.namedItem(copy.dataset.reelCopy)?.value||'';if(!value.trim()){message('Nothing to copy yet.');return;}try{await navigator.clipboard.writeText(value);message('Copied to clipboard');}catch{message('Copy unavailable. Select the text to copy it manually.',true);}}
 });
 form.querySelector('.reel-editor-tabs').addEventListener('keydown',e=>{const i=tabs.findIndex(([key])=>key===e.target.dataset.reelTab);if(i<0)return;let next;if(e.key==='ArrowRight')next=(i+1)%tabs.length;else if(e.key==='ArrowLeft')next=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=tabs.length-1;else return;e.preventDefault();setTab(tabs[next][0],true);});
 form.querySelectorAll('[data-reel-grow]').forEach(counter);selectedCount();
 setTab('overview');form.querySelector('.reel-editor-close').focus({preventScroll:true});
}
function closeEditor(){if(S.busy)return;const form=modal.querySelector('#reelform');if(form?.reelDirty?.()&&!confirm('Discard unsaved reel changes?'))return;modal.close();}

function linkForm(id=''){const l=S.links.find(x=>x.id===id)||{};const platform=l.platform||'';show(id?'Edit affiliate link':'New affiliate link','<form id="linkform" data-id="'+esc(id)+'">'+field('Product Name','product_name',l.product_name,'text',true)+area('Link','affiliate_url',l.affiliate_url,3)+'<small>Paste a URL or the full product sharing message. Only the link will be saved.</small>'+sel('Platform','platform',platformOptions(platform))+'<div class="formfooter">'+btn('Cancel','close')+'<button class="primary" type="submit">Save link</button></div></form>');modal.querySelector('[name=platform]').required=true;const linkInput=modal.querySelector('[name=affiliate_url]');linkInput.required=true;linkInput.placeholder='Paste product link or shared text…'}
async function write(table,id,body){const q=db.from(table);const data=id?await q.update(body).eq('id',id).eq('workspace_id',S.workspace.id).select('id').single():await q.insert({...body,workspace_id:S.workspace.id}).select('id').single();return check(data).id}
function validateUrls(values){if(values.some(x=>x&&!safeUrl(x)))throw Error('Use valid http or https URLs.')}
document.addEventListener('submit',async e=>{e.preventDefault();if(S.busy)return;const form=e.target;if(form.id==='reelform'&&!form.reelValidate?.())return;const fd=new FormData(form),v=Object.fromEntries(fd),id=form.dataset.id||'';S.busy=true;const submit=form.querySelector('[type=submit]');if(submit)submit.disabled=true;if(form.id==='reelform'){form.reelMessage?.('Saving reel…');if(submit)submit.textContent='Saving…';}
try{
 if(form.id==='authform'){const email=v.email?.trim(),password=v.password,redirectTo=location.origin+'/';
 if(S.recovery){check(await db.auth.updateUser({password}));S.recovery=false;toast('Password updated');await load()}
 else if(S.mode==='reset'){check(await db.auth.resetPasswordForEmail(email,{redirectTo}));toast('If the account exists, check your email for a reset link.')}
 else if(S.mode==='signup'){const data=check(await db.auth.signUp({email,password,options:{emailRedirectTo:redirectTo}}));if(!data.session){S.mode='login';auth();toast('Check your email to confirm your account.')}}
 else {const result=check(await db.auth.signInWithPassword({email,password}));if(!result.session)throw Error('Sign-in did not return a session.');if(!S.session){S.session=result.session;authRevision++;authReady=true;await load()}if(!storageAvailable())toast('Browser storage is unavailable. Your login may not survive a refresh.',true);}
 }else if(form.id==='researchform'){
 if(!S.isAdmin)throw Error('Administrator access required.');
 const topic=String(v.topic||'').trim(),category=v.category;
 if(!Object.hasOwn(researchCategories,category)||topic.length>500||(category==='custom'&&!topic))throw Error('Enter a custom topic or select a category.');
 if((S.researchRequests||[]).some(r=>['pending','researching'].includes(r.status)&&r.category===category&&String(r.topic||'').trim().toLowerCase()===topic.toLowerCase()))throw Error('A matching research request is already queued.');
 if(v.engine==='gemini'){
 if(!S.geminiReady)throw Error('Gemini API key is not configured.');
 if(submit)submit.textContent='Researching…';
 await researchApi({action:'run',category,topic});toast('Research draft saved');
 }else{check(await db.from('research_requests').insert({workspace_id:S.workspace.id,category,topic}));toast('Research request queued');}
 form.elements.topic.value='';S.rsDraft=null;await loadResearch();
 }else if(form.id==='researcheditform'){
 await researchApi({action:'edit',id,category:v.category,topic:String(v.topic||'').trim()});modal.close();toast('Request updated');await loadResearch();
 }else if(form.id==='researchguideform'){
 if(!S.isAdmin)throw Error('Administrator access required.');
 const guidelines=String(v.guidelines||'').trim();
 if(!guidelines||guidelines.length>12000)throw Error('Enter valid brand guidelines.');
 check(await db.from('research_brand_guidelines').update({guidelines,updated_at:new Date().toISOString()}).eq('workspace_id',S.workspace.id));toast('Brand guidelines saved');await loadResearch();
 }else if(form.id==='dmform'){
 if(!S.isAdmin)throw Error('Administrator access required.');
 await dmRequest({action:'save',id:id||undefined,name:v.name,media_id:v.media_id,match_type:v.match_type,keywords:String(v.keywords||'').split(',').map(k=>k.trim()).filter(Boolean),dm_text:v.dm_text,public_reply:v.public_reply,test_only:fd.has('test_only')});modal.close();toast('Paused campaign saved');await loadDm();
 }else if(form.id==='passwordform'){
  const errorBox=form.querySelector('#password-form-error');if(errorBox)errorBox.textContent='';
  try{await updateAccountPassword(v);form.reset();modal.close();toast('Password updated successfully.');}
  catch(err){if(errorBox)errorBox.textContent=err?.message||'Could not update password.';form.querySelector('[name=current_password]').value='';fail(err);}
  }else if(form.id==='instagramform'){
 if(!S.isAdmin)throw Error('Administrator access required.');
 const followers=Number(v.followers),following=v.following===''?null:Number(v.following);
 const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=10000000000;
 if(v.followers===''||!valid(followers)||(following!==null&&!valid(following)))throw Error('Enter a valid whole-number count.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(v.snapshot_date)||v.snapshot_date>indiaDay())throw Error('Select today or an earlier date.');
 if(S.snapshots.some(r=>r.snapshot_date===v.snapshot_date)&&!confirm('Replace the recorded count for this date?'))return;
 check(await db.from('instagram_snapshots').upsert({workspace_id:S.workspace.id,snapshot_date:v.snapshot_date,followers,following,source:'manual',recorded_at:new Date().toISOString()},{onConflict:'workspace_id,snapshot_date'}));
 modal.close();await load();toast('Follower snapshot saved');
 }else if(form.id==='scheduleform'){
 const reel=activeReels().find(r=>r.id===v.reel_id&&r.status!=='published');
 if(!reel)throw Error('Select an existing unpublished reel.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(v.publish_date))throw Error('Select a publishing date.');
 const selectedDate=new Date(v.publish_date+'T12:00:00');
 if(Number.isNaN(selectedDate.getTime())||dateKey(selectedDate)!==v.publish_date)throw Error('Select a valid publishing date.');
 const updated=check(await db.from('reel_ideas').update({publish_date:v.publish_date}).eq('id',reel.id).eq('workspace_id',S.workspace.id).is('archived_at',null).neq('status','published').select('id').single());
 S.month=new Date(selectedDate.getFullYear(),selectedDate.getMonth(),1);modal.close();await load();toast(reel.publish_date?'Reel schedule updated':'Reel scheduled');
 }else if(form.id==='reelform'){const ids=fd.getAll('affiliate');delete v.affiliate;v.title=v.title.trim();if(!v.title)throw Error('Enter a title.');v.reference_urls=v.reference_urls.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);validateUrls([...v.reference_urls,v.instagram_url,v.youtube_url]);for(const k of ['category_id','series_id','publish_date','instagram_url','youtube_url'])v[k]=v[k]||null;
 const reelId=await write('reel_ideas',id,v);const prev=S.joins.filter(j=>j.reel_id===reelId).map(j=>j.affiliate_id);const add=ids.filter(x=>!prev.includes(x)),remove=prev.filter(x=>!ids.includes(x));try{if(add.length)check(await db.from('reel_affiliates').insert(add.map(x=>({workspace_id:S.workspace.id,reel_id:reelId,affiliate_id:x}))));if(remove.length)check(await db.from('reel_affiliates').delete().eq('workspace_id',S.workspace.id).eq('reel_id',reelId).in('affiliate_id',remove));}catch(err){modal.close();await load();throw Error('Reel saved, but some affiliate associations could not be updated: '+err.message)}modal.close();await load();toast('Reel saved');
 }else if(form.id==='linkform'){v.product_name=v.product_name.trim();if(!v.product_name)throw Error('Enter a product name.');v.affiliate_url=extractAffiliateUrl(v.affiliate_url);if(!S.platforms.some(p=>p.name===v.platform))throw Error('Select an available affiliate platform.');await write('affiliate_links',id,v);modal.close();await load();toast('Affiliate link saved')}
 else if(form.id==='taxonomyform'){const name=v.name.trim(),table=v.table,info=taxonomyInfo[table];if(!info||!name||name.length>80)throw Error('Enter a valid name (up to 80 characters).');if(info.items().some(r=>r.id!==id&&r.name.toLowerCase()===name.toLowerCase()))throw Error('This name already exists.');await write(table,id,{name});modal.close();await load();toast(id?'Updated':'Added')}
}catch(err){if(form.id==='reelform'&&modal.open&&form.isConnected)form.reelMessage?.(err?.message||'Could not save reel.',true);fail(err)}finally{S.busy=false;if(submit){submit.disabled=false;if(form.id==='reelform')submit.textContent='Save reel';}}});
document.addEventListener('input',e=>{if(e.target.id==='research-search'){S.researchQuery=e.target.value;const list=root.querySelector('#research-queue-items');if(list)list.innerHTML=researchQueueItems(S.researchRequests||[]);return;}if(e.target.name==='topic'&&e.target.closest('#researchform')){const c=root.querySelector('#rs-count');if(c)c.textContent=e.target.value.length+'/500';}if(e.target.id==='search'){S.query=e.target.value;refreshResults()}});
document.addEventListener('change',e=>{if(e.target.id==='research-filter'){S.researchFilter=e.target.value;const list=root.querySelector('#research-queue-items');if(list)list.innerHTML=researchQueueItems(S.researchRequests||[]);return;}if(e.target.name==='engine'&&e.target.closest('#researchform')){e.target.form.querySelector('[type=submit]').textContent=e.target.value==='gemini'?'Research now':'Queue research';return;}if(e.target.id==='ra-range'||e.target.id==='ra-sort'){if(e.target.id==='ra-range')S.reelRange=Number(e.target.value);else S.reelSort=e.target.value;const current=root.querySelector('.ra-section');if(current){const temp=document.createElement('div');temp.innerHTML=reelAnalytics();current.replaceWith(temp.firstElementChild);}return;}if(e.target.id==='filter'){S.filter=e.target.value;refreshResults()}else if(e.target.id==='show-account-passwords'){const form=e.target.closest('#passwordform');form?.querySelectorAll('input[autocomplete$="password"]').forEach(input=>input.type=e.target.checked?'text':'password')}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action,id=b.dataset.id;try{
 if(a==='authmode'){S.mode=id;auth()}else if(a==='logout'){check(await db.auth.signOut());S.recovery=false;S.mode='login';S.workspace=null;S.reels=[];S.links=[];S.joins=[];S.categories=[];S.series=[];if(modal.open)modal.close();auth()}
 else if(a==='reload')await load();
 else if(a==='changePassword')passwordForm();
 else if(a==='manualInstagram')manualInstagramForm();
 else if(a==='connectMeta')await startMeta();
 else if(a==='verifyMeta')await verifyMeta();
 else if(a==='subscribeWebhook')await subscribeInstagramWebhook();
 else if(a==='testDmReels')await autoDmTest('reels');
 else if(a==='testDmComments')await autoDmTest('comments',id);
 else if(a==='testDmSend')await autoDmTest('send',id);
 else if(a==='syncInstagramReels')await syncInstagramReels();
 else if(a==='refreshInstagram')await refreshInstagram();
 else if(a==='approveUser'){
  if(!S.isAdmin||S.busy)return;
  const request=S.requests.find(r=>r.user_id===id&&r.email_confirmed&&!S.members.includes(id));
  if(!request)throw Error('Request is no longer pending or email is not verified.');
  if(!confirm('Grant '+request.email+' access to all workspace content?'))return;
  S.busy=true;b.disabled=true;
  try{check(await db.from('workspace_members').insert({workspace_id:S.workspace.id,user_id:request.user_id}).select('user_id').single());await load();toast('User approved');}
  finally{S.busy=false;b.disabled=false;}
 }
 else if(a==='restoreSession')await restoreSession();
 else if(a==='dmRefresh')await loadDm();
 else if(a==='dmNew')await dmForm();
 else if(a==='dmEdit')await dmForm(id);
 else if(a==='dmActivate')await dmChange('activate',id);
 else if(a==='dmPause')await dmChange('pause',id);
 else if(a==='dmArchive')await dmChange('archive',id);
 else if(a==='dmHistory')dmHistory(id);
 else if(a==='nav'){if(['Auto DM','AI Research'].includes(id)&&!S.isAdmin)return;if(S.tab==='AI Research')rsCapture();S.tab=id;S.query='';S.filter='all';render();window.scrollTo(0,0);if(id==='Analytics')void refreshInstagram();if(id==='Dashboard'||id==='Analytics')void refreshLiveFollowers();if(id==='Auto DM')void loadDm();if(id==='AI Research')void loadResearch()}
 else if(a==='researchFilter'){if(!Object.hasOwn(rsFilters,id))return;S.researchFilter=id;const list=root.querySelector('#research-queue-items');if(list)list.innerHTML=researchQueueItems(S.researchRequests||[]);root.querySelectorAll('#rs-filters button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.id===id)));}
 else if(a==='researchRefresh'){await loadResearch()}
 else if(a==='researchEdit'){const r=S.researchRequests?.find(x=>x.id===id&&x.status==='pending');if(!r)return;show('Edit research request','<form id="researcheditform" data-id="'+esc(id)+'">'+sel('Category','category',opts(researchCategories,r.category))+area('Research topic','topic',r.topic,4)+'<div class="formfooter">'+btn('Cancel','close')+'<button class="primary" type="submit">Save changes</button></div></form>');}
 else if(['researchCancel','researchDelete','researchRetry','researchRun'].includes(a)){if(S.busy)return;const action={researchCancel:'cancel',researchDelete:'delete',researchRetry:'retry',researchRun:'run'}[a];if(action==='delete'&&!confirm('Delete this request history? Any saved reel will be kept.'))return;if(action==='cancel'&&!confirm('Cancel this request? A running agent may still use API quota, but cannot save a draft.'))return;if(action==='run'&&!confirm('Run Gemini research now? This may use API quota.'))return;S.busy=true;b.disabled=true;try{if(action==='run')b.textContent='Researching…';await researchApi({action,id});toast(action==='run'?'Research draft saved':'Queue updated');}finally{S.busy=false;b.disabled=false;await loadResearch();}}
 else if(a==='researchOpenReel'){await load();if(S.reels.some(r=>r.id===id))reelForm(id);else toast('Reel no longer available',true);}
 else if(a==='reelArchiveView'){S.filter=id==='archived'?'archived':'all';render()}
 else if(a==='toggleBoard'){S.board=!S.board;render()}
 else if(a==='scheduleReel')scheduleReelForm(id);
 else if(a==='goToReels'){modal.close();S.tab='Reel ideas';S.query='';S.filter='all';render();}
 else if(a==='newReel')reelForm('',id);else if(a==='editReel')reelForm(id);
 else if(a==='newLink')linkForm();else if(a==='editLink')linkForm(id);
 else if(a==='close'){closeEditor()}
 else if(a==='copy'){const l=S.links.find(x=>x.id===id);await navigator.clipboard.writeText(l.affiliate_url);toast('Affiliate link copied')}
 else if(a==='unscheduleReel'){
  if(S.busy)return;
  const reel=S.reels.find(r=>r.id===id&&r.publish_date);
  if(!reel)throw Error('This reel is no longer scheduled.');
  if(!confirm('Remove this reel from the calendar? The original reel and all its details will be kept.'))return;
  S.busy=true;b.disabled=true;
  try{
   check(await db.from('reel_ideas').update({publish_date:null}).eq('id',reel.id).eq('workspace_id',S.workspace.id).eq('publish_date',reel.publish_date).select('id').single());
   if(modal.open)modal.close();
   await load();toast('Removed from schedule. Reel kept in Reel Ideas.');
  }finally{S.busy=false;b.disabled=false;}
 }
 else if(a==='archiveReel'||a==='restoreReel'){
  if(S.busy)return;
  const r=S.reels.find(x=>x.id===id),archive=a==='archiveReel';
  if(!r||archive===!!r.archived_at)return;
  if(archive&&!confirm('Archive this reel? It will be hidden from the active pipeline and calendar. All content, status, links and dates will be kept.'))return;
  S.busy=true;b.disabled=true;
  try{
   let q=db.from('reel_ideas').update({archived_at:archive?new Date().toISOString():null}).eq('id',id).eq('workspace_id',S.workspace.id);
   q=archive?q.is('archived_at',null):q.eq('archived_at',r.archived_at);
   check(await q.select('id').single());if(modal.open)modal.close();await load();toast(archive?'Reel archived':'Reel restored');
  }finally{S.busy=false;b.disabled=false;}
 }
 else if(a==='deleteReel'||a==='deleteLink'){if(S.busy)return;if(!confirm('Delete this '+(a==='deleteReel'?'reel':'affiliate link')+'? Associated links will also be removed.'))return;const table=a==='deleteReel'?'reel_ideas':'affiliate_links';check(await db.from(table).delete().eq('id',id).eq('workspace_id',S.workspace.id).select('id').single());await load();toast('Deleted')}
 else if(a==='month'){S.month=new Date(S.month.getFullYear(),S.month.getMonth()+Number(id),1);render()}
 else if(a==='date'){const rs=activeReels().filter(r=>r.publish_date===id);show(id,'<div class="cards">'+rs.map(r=>reelCard(r,true)).join('')+'</div>'+btn('+ Schedule reel','scheduleReel',id,'primary'))}
 else if(a==='taxonomy')taxonomyForm(id);
 else if(a==='editTaxonomy'){const [table,rowId]=id.split(':');taxonomyForm(table,rowId)}
 else if(a==='deleteTaxonomy'){
  if(S.busy)return;const [table,rowId]=id.split(':');const info=taxonomyInfo[table];const row=info?.items().find(r=>r.id===rowId);if(!row)throw Error('Item no longer exists.');
  const n=taxonomyUsage(table,row);
  if(table==='affiliate_platforms'&&n)throw Error('This platform is used by '+n+' affiliate link(s). Edit those links before deleting it.');
  if(!confirm('Delete '+row.name+'? '+(n?'This will unassign it from '+n+' reel(s), but will not delete the reels.':'Existing reels and links will be kept.')))return;
  S.busy=true;b.disabled=true;try{check(await db.from(table).delete().eq('workspace_id',S.workspace.id).eq('id',row.id).select('id').single());await load();toast('Deleted')}finally{S.busy=false;b.disabled=false;}
 }
 }catch(err){fail(err)}});

/* Mobile pull-to-refresh. Preserve the selected tab and filters. */
(function installPullToRefresh(){
 const indicator=document.createElement('div');
 indicator.id='pull-refresh-indicator';indicator.className='pull-refresh-indicator';indicator.setAttribute('role','status');indicator.setAttribute('aria-live','polite');indicator.hidden=true;
 indicator.innerHTML='<span class="pull-refresh-icon" aria-hidden="true"></span><span class="pull-refresh-label"></span>';
 document.body.appendChild(indicator);
 const label=indicator.querySelector('.pull-refresh-label'),threshold=76;
 let gesture=null,refreshing=false,suppressClickUntil=0;
 const canRefresh=()=>!!S.session&&!!S.workspace&&!S.recovery&&!modal.open&&!S.busy&&!S.dmLoading&&!S.refreshingInstagram&&!metaCallback&&!!root.querySelector('.layout');
 const atTop=()=>Math.max(window.scrollY||0,document.scrollingElement?.scrollTop||0)<=2;
 const excluded=t=>!!t.closest('input,textarea,select,button,a,[contenteditable],dialog,.bottom,aside,.board,.toolbar,[data-no-pull-refresh]');
 function display(distance,mode){
  indicator.hidden=false;indicator.dataset.mode=mode;
  indicator.style.setProperty('--pull-offset',Math.min(88,distance)+'px');
  const header=root.querySelector('.main > header');
  indicator.style.setProperty('--pull-top',Math.max(0,header?.getBoundingClientRect().bottom||0)+'px');
  const message=mode==='refreshing'?'Refreshing…':mode==='ready'?'Release to refresh':'Pull down to refresh';
  if(label.textContent!==message)label.textContent=message;
 }
 function reset(){gesture=null;indicator.hidden=true;indicator.dataset.mode='';indicator.style.setProperty('--pull-offset','0px');}
 async function runRefresh(){
  if(refreshing||!canRefresh())return;
  refreshing=true;display(76,'refreshing');
  const uid=S.session.user.id,w=S.workspace.id,revision=authRevision;
  const current=()=>S.session?.user.id===uid&&S.workspace?.id===w&&authRevision===revision;
  try{
   const ok=await load({preserveOnError:true});
   if(!ok||!current())return;
   if(S.tab==='Auto DM'&&S.isAdmin){await loadDm();if(S.dmError)throw Error(S.dmError);}
   if(current()){
    if(S.analyticsError)throw Error(S.analyticsError);
    toast('Refreshed');
   }
  }catch(e){if(current())fail(e);}
  finally{refreshing=false;reset();}
 }
 root.addEventListener('touchstart',e=>{
  if(refreshing||e.touches.length!==1||!canRefresh()||!atTop()||!(e.target instanceof Element)||excluded(e.target)||!e.target.closest('.main')){if(!refreshing)reset();return;}
  const t=e.touches[0];gesture={x:t.clientX,y:t.clientY,id:t.identifier,distance:0,claimed:false};
 },{passive:true});
 root.addEventListener('touchmove',e=>{
  if(!gesture||refreshing)return;
  if(e.touches.length!==1||!canRefresh()){reset();return;}
  const t=e.touches[0];if(t.identifier!==gesture.id){reset();return;}
  const dx=t.clientX-gesture.x,dy=t.clientY-gesture.y;
  if(!gesture.claimed){
   if(dy<-8||Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)){reset();return;}
   if(dy<10)return;
   if(!atTop()||!e.cancelable){reset();return;}
   gesture.claimed=true;
  }
  if(e.cancelable)e.preventDefault();
  gesture.distance=Math.max(0,dy*.55);
  display(gesture.distance,gesture.distance>=threshold?'ready':'pulling');
 },{passive:false});
 root.addEventListener('touchend',e=>{
  if(!gesture||!Array.from(e.changedTouches).some(t=>t.identifier===gesture.id))return;
  const claimed=gesture.claimed,ready=claimed&&gesture.distance>=threshold;
  if(claimed)suppressClickUntil=Date.now()+350;
  reset();if(ready)void runRefresh();
 },{passive:true});
 root.addEventListener('touchcancel',()=>{if(!refreshing)reset();},{passive:true});
 root.addEventListener('click',e=>{if(Date.now()<suppressClickUntil){e.preventDefault();e.stopImmediatePropagation();}},{capture:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!refreshing)reset();});
})();

modal.addEventListener('cancel',e=>{if(S.busy){e.preventDefault();return;}if(modal.classList.contains('reel-editor')){e.preventDefault();closeEditor();}});
modal.addEventListener('close',()=>{if(!modal.open){modal.reelViewportCleanup?.();modal.reelViewportCleanup=null;modal.classList.remove('reel-editor');modal.removeAttribute('aria-labelledby');}modal.querySelector('#passwordform')?.reset();});
if(!db){root.innerHTML='<main class="auth"><h1>Unable to start HRD Studio</h1><p>Refresh to reload the Supabase connection.</p></main>'}
else{
 db.auth.onAuthStateChange((event,session)=>{
  const previous=S.session?.user.id;
  if(event==='INITIAL_SESSION'&&!authReady){if(session)S.session=session;return}
  if(event==='PASSWORD_RECOVERY'){authRevision++;S.session=session;S.recovery=true;authReady=true;setTimeout(auth,0);return}
  if(event==='SIGNED_OUT'){authRevision++;S.session=null;clearWorkspace();S.recovery=false;S.mode='login';if(authReady)setTimeout(auth,0);return}
  S.session=session;
  if(previous!==session?.user.id){authRevision++;clearWorkspace();if(authReady)setTimeout(load,0)}
 });
 restoreSession();
}
async function restoreSession(){
 if(authInitPending)return authInitPending;
 authInitPending=(async()=>{
  const revision=authRevision;
  try{
   const result=check(await db.auth.getSession());
   if(authRevision===revision)S.session=result.session;
   authReady=true;
   if(S.recovery)auth();else await load();
   if(!storageAvailable())toast('Browser storage is unavailable. Login may not persist after refresh.',true);
  }catch(e){if(authRevision===revision){showSessionError(e)}}
 })();
 try{await authInitPending}finally{authInitPending=null}
}
