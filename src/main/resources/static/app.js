const $=s=>document.querySelector(s), modal=$('dialog'), main=$('section'), icons=()=>lucide.createIcons(), I=n=>'<i data-lucide="'+n+'"></i>',esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const day=(offset=0,base=new Date())=>{let d=new Date(base);d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,0),String(d.getDate()).padStart(2,0)].join('-')},today=day(),date=(s,options={month:'short',day:'numeric'})=>new Date(s+'T12:00').toLocaleDateString('en-US',options),mins=t=>t?Number(t.slice(0,2))*60+Number(t.slice(3)):0,hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'),time=t=>t?(+t.slice(0,2)%12||12)+t.slice(2)+(+t.slice(0,2)<12?' AM':' PM'):'Anytime'
const nav={Dashboard:'layout-dashboard','My Tasks':'list-checks','Smart Planner':'sparkles',Calendar:'calendar-days',Habits:'target',Household:'house',Bills:'wallet',Shopping:'shopping-cart',Errands:'map-pin',Analytics:'chart-no-axes-column',Settings:'settings'},types=['Task','Appointment','Bill','Shopping item','Habit','Errand','Important date'],cats={Personal:['purple','user-round'],Health:['green','dumbbell'],Work:['blue','briefcase-business'],Household:['orange','house'],Education:['purple','book-open'],Finance:['orange','wallet'],Shopping:['pink','shopping-bag'],Family:['pink','users']},priorities=['Low','Medium','High','Urgent']
let page='Dashboard',selected=today,filter='All',state,user,group,shared,toastTimer,revision=0
const server=!location.hostname.endsWith('.github.io')&&location.protocol.startsWith('http')&&document.querySelector('meta[name=server]'),uid=()=>crypto.randomUUID(),empty=()=>({name:'',start:'07:00',end:'22:00',items:[],members:['Me']})
const brand='<div class="brand"><svg viewBox="0 0 42 42"><g fill="#7655e3">'+[0,90,180,270].map((a,i)=>'<path transform="rotate('+a+' 21 21)" opacity="'+[1,.76,1,.76][i]+'" d="M19.5 20Q1 20 2 9C3-2 19-2 19.5 20Z"/>').join('')+'</g></svg>LifeSync</div>'
const btn=(label,act,cls='',title='')=>'<button type="button" class="'+cls+'" onclick="'+act+'" aria-label="'+esc(title||label.replace(/<[^>]*>/g,'').trim())+'">'+label+'</button>',go=(p)=>{modal.close();page=p;selected=today;filter='All';document.body.classList.remove('open');render();scrollTo(0,0)},jump=(p,l=p,c='')=>btn(l,"go('"+p+"')",c),tile=(color,icon)=>'<span class="tile '+color+'">'+I(icon)+'</span>',card=(title,body,action='')=>'<div class="card"><div class="between"><h2>'+title+'</h2>'+action+'</div>'+body+'</div>',link=p=>jump(p,'View all '+I('chevron-right'),'link'),popup=(title,body)=>{modal.innerHTML='<div class="between"><h2>'+title+'</h2>'+btn(I('x'),'modal.close()','icon','Close')+'</div>'+body;modal.showModal();icons()},toast=m=>{clearTimeout(toastTimer);$('#toast').textContent=m;toastTimer=setTimeout(()=>$('#toast').textContent='',3200)}
const all=()=>[...state.items,...(shared?.items||[])],kind=t=>all().filter(x=>x.type===t),pending=x=>x.status!=='Done',agenda=(d=today)=>all().filter(x=>x.date===d&&(['Task','Appointment','Important date'].includes(x.type)||x.type==='Errand'&&x.t)).sort((a,b)=>(a.t||'99').localeCompare(b.t||'99')),due=x=>x.date<today?'Overdue':x.date===today?'Due today':'Due '+date(x.date),money=x=>'₹'+Number(x||0).toLocaleString('en-IN'),find=id=>all().find(x=>x.id===id),owner=x=>shared?.items.includes(x)?shared:state
function row(x,line=false){
let [c,i]=cats[x.cat]||cats.Personal,done=x.type==='Habit'?x.log?.includes(today):!pending(x),bill=x.type==='Bill',shop=x.type==='Shopping item',detail=bill?due(x):shop?[x.list,x.qty,x.place].filter(Boolean).map(esc).join(' · '):x.type==='Habit'?(x.log?.length||0)+(x.log?.length===1?' day logged':' days logged'):(line?'':date(x.date)+' · '+time(x.t)+' · ')+esc(x.duration)+' min'+(x.member&&x.member!=='Me'?' · '+esc(x.member):'')+(x.place?' · '+esc(x.place):'')
return '<div class="row '+c+(line?' timeline':'')+(done?' completed':'')+'">'+(line?'<span class="time">'+time(x.t)+'</span><i class="dot"></i>':'')+tile(c,x.icon||i)+btn('<span><b>'+esc(x.name)+'</b><small>'+detail+'</small></span>',"edit('"+x.id+"')",'grow')+(bill||shop?'<b>'+money(x.amount)+'</b>':x.type==='Habit'?'':'<span class="tag '+c+'">'+x.cat+'</span>')+btn(done?I('check'):'',"toggle('"+x.id+"')",'check '+(done?'done':''),(done?'Undo ':'Complete ')+x.name)+'</div>'}
const rows=(a,line=false)=>a.map(x=>row(x,line)).join('')||'<p>No items here yet.</p>',bills=()=>kind('Bill').filter(pending).sort((a,b)=>a.date.localeCompare(b.date)),sum=(a,key='amount')=>a.reduce((s,x)=>s+Number(x[key]||0),0)
function chart(a){let n=a.length,d=a.filter(x=>!pending(x)).length,w=a.filter(x=>x.status==='In progress').length,p=d/(n||1)*100,q=(d+w)/(n||1)*100,colors=['#795be5','#5ec7ab','#ffb864']
return '<div class="chart"><div class="ring" style="background:conic-gradient('+colors[0]+' '+p+'%,'+colors[1]+' 0 '+q+'%,'+(n?colors[2]:'#eee')+' 0)"><div><b>'+Math.round(p)+'%</b><small>Completed</small></div></div><div class="legend">'+['Completed','In progress','Pending'].map((l,i)=>'<div class="flex"><i style="background:'+colors[i]+'"></i>'+l+'<b>'+[d,w,n-w-d][i]+'</b></div>').join('')+'</div></div>'}
function dashboard(){
let a=agenda(),hour=new Date().getHours()
return '<div class="hero"><div class="flex">'+I('calendar-days')+date(today,{weekday:'long',month:'long',day:'numeric',year:'numeric'})+'</div><h2>Good '+(hour<12?'morning':hour<17?'afternoon':'evening')+', '+esc(state.name.split(' ')[0])+'!</h2><p>Here’s what your day looks like.</p>'+jump('Smart Planner',I('sparkles')+' Smart plan','primary')+'</div><div class="stats">'+[["Today's tasks",a.length,'purple','list-checks','My Tasks'],['Appointments',a.filter(x=>x.type==='Appointment').length,'green','calendar-days','Calendar'],['Pending bills',bills().length,'orange','wallet','Bills'],['Shopping items',kind('Shopping item').filter(pending).length,'blue','shopping-cart','Shopping']].map(([l,n,c,i,p])=>jump(p,tile(c,i)+'<span><b>'+n+'</b><small>'+l+'</small></span>')).join('')+'</div><div class="grid">'+card("Today’s schedule",rows(a,true),link('Calendar'))+'<div class="stack">'+card("Today’s progress",chart(a),btn(I('chart-no-axes-column'),"go('Analytics')",'icon','Analytics'))+card('Upcoming bills',rows(bills().slice(0,3)),link('Bills'))+card('Daily habits',rows(kind('Habit')),link('Habits'))+'</div></div>'}
function render(){
if(!state)return;
$('aside').innerHTML=brand+Object.entries(nav).map(([k,i],j)=>(['<small>WORKSPACE</small>','','','','','<small>MANAGE</small>','','','','<small>INSIGHTS</small>','<footer>'][j])+jump(k,I(i)+k,page===k?'active':'')).join('')+btn(I('log-out')+' Log out','logout()')+'</footer>'
$('header').innerHTML=btn(I('menu'),"document.body.classList.add('open')",'mobile icon','Menu')+'<h1>'+page+'</h1>'+btn(I('search')+' Search... <span>⌘ K</span>','searchBox()','search')+btn(I('plus')+' Add new','addMenu()','primary')+btn(I('bell'),'alerts()','icon '+(alertsList().length?'bell':''),'Notifications')+jump('Settings','<span class="avatar">'+esc(state.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase())+'</span>'+I('chevron-down'),'profile')
main.innerHTML=page==='Dashboard'?dashboard():content();icons()
}
function addMenu(){popup('Add new','<div class="stack">'+types.map((t,i)=>btn(I(['list-plus','calendar-plus','wallet','shopping-cart','target','map-pin','cake'][i])+t,"edit(null,'"+t+"')",'outline')).join('')+'</div>')}
function alertsList(){return all().filter(x=>pending(x)&&!['Habit','Shopping item'].includes(x.type)&&x.date<=day(2)).sort((a,b)=>a.date.localeCompare(b.date))}
function alerts(){popup('Due soon & overdue',rows(alertsList()))}
function searchBox(){popup('Search LifeSync','<input autofocus style="width:100%" placeholder="Search by name or category" oninput="results(this.value)"><div id="results"></div>');results('')}
function results(q){$('#results').innerHTML=rows(all().filter(x=>(x.name+' '+x.cat).toLowerCase().includes(q.toLowerCase())));icons()}
document.onkeydown=e=>{if(state&&(e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();searchBox()}}
const field=(k,label,v='',type='text',attrs='',wide=false)=>'<label class="'+(wide?'wide':'')+'">'+label+(Array.isArray(type)?'<select name="'+k+'" '+attrs+'>'+type.map(t=>'<option '+(t===v?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>':'<input type="'+type+'" name="'+k+'" value="'+esc(v)+'" '+attrs+'>')+'</label>',submit=l=>'<button class="primary">'+l+'</button>',form=(fields,handler,label,extra='')=>'<form class="form" onsubmit="event.preventDefault();'+handler+'"><input hidden name="_" value="">'+fields+'<div class="wide actions">'+extra+submit(label)+'</div></form>',data=f=>{let a=Object.fromEntries(new FormData(f));delete a._;return a}
function edit(id,type='Task'){
let x=find(id)||{type,date:selected,cat:({'Shopping item':'Shopping',Bill:'Finance',Habit:'Health'})[type]||'Personal',duration:30,priority:'Medium'},t=x.type,shop=t==='Shopping item',bill=t==='Bill',habit=t==='Habit',appt=t==='Appointment',f=field('name',t+' name',x.name,'text','required maxlength="90" pattern=".*\\S.*"',true)
if(!habit&&!shop)f+=field('date',bill?'Due date':'Date',x.date,'date','required')+(bill?'':field('t',appt?'Start time':'Preferred time',x.t,'time',appt?'required':''))
if(!shop&&!bill&&!habit)f+=field('duration','Minutes',x.duration,'number','min="1" max="1440" required')+field('priority','Priority',x.priority,priorities)+field('cat','Category',x.cat,Object.keys(cats))+field('fixed','Schedule',appt||x.fixed==='Fixed'?'Fixed':'Flexible',appt?['Fixed']:['Flexible','Fixed'])
if(shop||bill)f+=field('amount','Amount (₹)',x.amount,'number','min="0" step="0.01" required')
if(shop)f+=field('qty','Quantity',x.qty||1)+field('list','List',x.list||'Groceries')
if(!habit&&!bill)f+=field('place',shop?'Store':'Location or area',x.place)
if(!habit&&!shop)f+=field('repeat','Repeat',x.repeat,['Never','Daily','Weekly','Monthly','Yearly'])
if(!habit)f+=field('member','Assigned to',x.member,[...new Set([...state.members,...(group?.members||[]),x.member].filter(Boolean))])+field('status','Status',x.status||'Pending',['Pending','In progress','Postponed','Done'])
if(group&&!id)f+=field('scope','Visibility','Personal',['Personal','Household'])
f+=field('notes','Notes',x.notes,'text','',true)
popup((id?'Edit ':'New ')+t.toLowerCase(),form(f,"saveItem(this,'"+(id||'')+"','"+t+"')",'Save '+t.toLowerCase(),id?btn('Delete',"removeItem('"+id+"')",'danger'):'')+'<p id="error"></p>')}
function removeItem(id){if(confirm('Delete this item?')){let a=owner(find(id));a.items=a.items.filter(x=>x.id!==id);commit()}}
const overlap=(start,duration,blocks)=>blocks.find(b=>b.t&&start<mins(b.t)+Number(b.duration)&&start+Number(duration)>mins(b.t)),slot=(start,duration,blocks,end)=>{for(let m=start;m+Number(duration)<=end;m++){let b=overlap(m,duration,blocks);if(!b)return hm(m);m=mins(b.t)+Number(b.duration)-1}return ''}
function saveItem(f,id,type){let old=find(id),x={id:id||uid(),type,date:today,cat:({Bill:'Finance','Shopping item':'Shopping',Habit:'Health'})[type]||'Personal',duration:10,log:[],...old,...data(f)};x.name=x.name.trim();if(!x.name)return
if(x.t){let blocks=agenda(x.date).filter(b=>b.id!==id&&b.t),m=mins(x.t),b=overlap(m,x.duration,blocks)
if(b||m+Number(x.duration)>1440){let next=slot(m,x.duration,blocks,1440);$('#error').textContent=(b?'Overlaps with '+b.name:'Runs past midnight')+(next?'. Try '+time(next)+'.':'. Choose another time.');return}}
if(x.status==='Postponed'&&type!=='Appointment'&&x.fixed!=='Fixed'){x.delays=(x.delays||0)+1;x.t=''}
if(x.scope==='Household'&&x.member==='Me')x.member=user.name;let a=old?owner(old):x.scope==='Household'?shared:state
if(old)a.items=a.items.filter(b=>b!==old);a.items.push(x)
if(!pending(x)&&(!old||pending(old)))repeat(x);commit()}
function repeat(x){if(!x.repeat||x.repeat==='Never'||x.next)return
let d=new Date(x.date+'T12:00'),n=d.getDate()
if(['Daily','Weekly'].includes(x.repeat))d.setDate(n+(x.repeat==='Daily'?1:7));else{d.setDate(1);d.setMonth(d.getMonth()+(x.repeat==='Monthly'?1:12));d.setDate(Math.min(n,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))}
let y={...x,id:uid(),date:day(0,d),status:'Pending'};x.next=y.id;owner(x).items.push(y)}
function toggle(id){let x=find(id),a=owner(x)
if(x.type==='Habit'){x.log=x.log||[];x.log=x.log.includes(today)?x.log.filter(d=>d!==today):[...x.log,today]}else{x.status=pending(x)?'Done':'Pending';if(!pending(x))repeat(x);else if(x.next&&find(x.next)&&pending(find(x.next))){a.items=a.items.filter(b=>b.id!==x.next);delete x.next}}
commit()}
function score(x){return (x.date<today?35:x.date===today?30:15)+10*Math.max(0,priorities.indexOf(x.priority))+(x.priority==='Urgent'?20:5)+Math.min(15,5*(x.delays||0))}
async function plan(f){let {start,end}=data(f),a=agenda(),blocks=a.filter(x=>x.t&&(!pending(x)||x.fixed==='Fixed'||x.type==='Appointment')),tasks=a.filter(x=>pending(x)&&!blocks.includes(x)).sort((x,y)=>score(y)-score(x))
if(start>=end){toast('Choose a later end time');return}
if(user){
try{blocks.push(...await api('plan',{start,end,blocks,tasks}))}catch(e){toast('Could not generate plan');return}
}else for(let x of tasks){let t=slot(Math.max(mins(start),mins(x.t)),x.duration,blocks,mins(end))||slot(mins(start),x.duration,blocks,mins(end));blocks.push({...x,t})}
let draft=blocks.filter(b=>tasks.some(x=>x.id===b.id))
window.acceptPlan=()=>{for(let b of draft)find(b.id).t=b.t;state.start=start;state.end=end;commit();go('Calendar')}
popup('Review today’s plan','<div class="stack">'+(draft.length?draft.sort((a,b)=>(a.t||'99').localeCompare(b.t||'99')).map(b=>'<div class="between">'+esc(b.name)+'<b>'+(b.t?time(b.t):'Unscheduled')+'</b></div>').join('')+btn('Apply plan','acceptPlan()','primary'):'No flexible tasks remaining today.')+'</div>')}
function content(){
let add=t=>btn(I('plus')+' Add '+t.toLowerCase(),"edit(null,'"+t+"')",'outline'),a=agenda(selected),week=Array.from({length:7},(_,i)=>day(i-3,new Date(selected+'T12:00'))),list=(title,items,t)=>card(title,rows(items),add(t))
switch(page){
case 'My Tasks':return card('Tasks & commitments','<div class="actions">'+['All','Pending','Done','Today'].map(k=>btn(k,"filter='"+k+"';render()",filter===k?'primary':'outline')).join('')+'</div>'+rows(all().filter(x=>['Task','Appointment','Important date'].includes(x.type)&&(filter==='All'||(filter==='Today'?x.date===today:filter==='Pending'?pending(x):!pending(x)))).sort((x,y)=>score(y)-score(x))),add('Task'))
case 'Calendar':return card(date(selected,{weekday:'long',day:'numeric',month:'long'}),'<div class="week">'+week.map(d=>btn('<small>'+date(d,{weekday:'short'})+'</small>'+d.slice(-2),"selected='"+d+"';render()",d===selected?'active':'outline')).join('')+'</div>'+rows(a,true),'<input type="date" value="'+selected+'" onchange="if(this.value){selected=this.value;render()}">'+add('Appointment'))
case 'Smart Planner':return '<div class="grid">'+card('Today’s schedule',rows(a,true),add('Task'))+'<div class="stack">'+card('Plan my day','<p>Choose your available hours. Appointments, fixed blocks and completed tasks stay in place. Higher priorities get first choice of open slots.</p>'+form(field('start','From',state.start,'time','required')+field('end','Until',state.end,'time','required'),'plan(this)',I('sparkles')+' Generate plan'))+card('Find a quick task',field('minutes','Free minutes',20,'number','min="1" oninput="quick(this.value)"')+'<div id="quick">'+rows(a.filter(x=>pending(x)&&x.duration<=20&&x.type==='Task'))+'</div>')+'</div></div>'
case 'Bills':return '<div class="stack">'+list('To pay · '+money(sum(bills())),bills(),'Bill')+card('Payment history',rows(kind('Bill').filter(x=>!pending(x))))+'</div>'
case 'Shopping':{let b=kind('Shopping item');return '<div class="stack">'+card('Remaining · '+money(sum(b.filter(pending))),'<p>Purchased · '+money(sum(b.filter(x=>!pending(x))))+'</p>',add('Shopping item'))+[...new Set(b.map(x=>x.list))].map(n=>card(esc(n),rows(b.filter(x=>x.list===n)))).join('')+'</div>'}
case 'Habits':return list('Daily habits',kind('Habit'),'Habit')
case 'Errands':{let b=kind('Errand');return card('Trips by area',[...new Set(b.map(x=>x.place))].map(n=>'<h3>'+esc(n||'No location')+'</h3>'+rows(b.filter(x=>x.place===n))).join(''),add('Errand'))}
case 'Analytics':return '<div class="grid">'+card('Past seven days',Array.from({length:7},(_,i)=>{let d=day(i-6),r=agenda(d),v=r.filter(x=>!pending(x)).length;return '<div class="between row">'+date(d)+'<progress value="'+v+'" max="'+(r.length||1)+'"></progress>'+v+' of '+r.length+'</div>'}).join(''))+card('Today',chart(a))+'</div>'
case 'Household':{let members=[...new Set([...state.members,...(group?.members||[])])];return '<div class="stack">'+card('Household workload',members.map(n=>{let b=all().filter(x=>x.member===n&&pending(x)&&['Task','Appointment','Errand'].includes(x.type));return '<h3>'+esc(n)+' · '+sum(b,'duration')+' min</h3>'+rows(b)}).join(''),btn('Add member','newMember()','outline'))+card('Shared workspace',group?'<p>Invite code · '+esc(group.code)+'</p><p>Choose Household when adding an item to share it.</p>'+rows(shared.items):user?btn('Create household',"house('')",'outline')+form(field('code','Invitation code','','text','required',true),'house(this.code.value)','Join'):'<p>Shared records are available in the Spring Boot version.</p>')+'</div>'}
case 'Settings':return card('Profile & planning hours',form(field('name','Your name',state.name,'text','required maxlength="35"',true)+field('start','Start',state.start,'time','required')+field('end','End',state.end,'time','required'),'settings(this)','Save changes')+'<p>'+esc(user?.email||vault.email)+'</p>'+btn('Log out','logout()','outline'))
}}
function quick(n){$('#quick').innerHTML=rows(agenda().filter(x=>pending(x)&&x.duration<=n&&x.type==='Task'));icons()}
function newMember(){popup('Add member',form(field('name','Name','','text','required',true),'member(this)','Add member'))}
function member(f){let n=f.elements.namedItem('name').value.trim();if(n&&!state.members.includes(n))state.members.push(n);commit()}
function settings(f){let d=data(f);if(!d.name.trim()||d.start>=d.end)return toast('Check your name and hours');Object.assign(state,d);commit();toast('Settings saved')}
let queue=Promise.resolve()
function commit(){modal.close();render();if(!user){const snapshot=JSON.stringify(state),account=vault
queue=queue.then(()=>saveLocal(account,snapshot)).catch(()=>toast('Changes could not be saved. Check browser storage.'));return}
let payload=JSON.stringify({state,shared,revision:revision++,groupRevision:group?group.revision++:0})
queue=queue.then(()=>api('save',payload)).catch(e=>{toast(e.message);setTimeout(()=>location.reload(),2200)})}
async function api(path,body){let r=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:typeof body==='string'?body:JSON.stringify(body)}:{});if(!r.ok)throw Error(r.status===409?'Workspace changed. Reloading latest changes.':'Unable to save. Check your details or sign in again.');return r.json()}
async function house(code){try{await queue;await api('house',{code});location.reload()}catch(e){toast('Could not create or join household')}}
// Browser-only accounts use an in-memory key. Reloading requires a fresh login.
let vault=null
const bytes=new TextEncoder()
const randomBytes=size=>crypto.getRandomValues(new Uint8Array(size))
const toBase64=buffer=>{
  const data=new Uint8Array(buffer)
  let binary=''
  for(let i=0;i<data.length;i+=8192)binary+=String.fromCharCode(...data.subarray(i,i+8192))
  return btoa(binary)
}
const fromBase64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
async function saveLocal(account,json){
  const iv=randomBytes(12)
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},account.key,bytes.encode(json))
  localStorage.setItem(account.id,JSON.stringify({salt:toBase64(account.salt),iv:toBase64(iv),cipher:toBase64(cipher)}))
}
async function openLocal({email,password,name},register){
  if(!globalThis.crypto?.subtle)throw Error('Open LifeSync over HTTPS to use this planner.')
  const id='lifesync:v2:'+toBase64(await crypto.subtle.digest('SHA-256',bytes.encode(email)))
  const record=JSON.parse(localStorage.getItem(id))
  if(register&&record)throw Error('An account already exists in this browser. Log in instead.')
  if(!register&&!record)throw Error('Check your email and password or sign up on this browser.')
  const salt=register?randomBytes(16):fromBase64(record.salt)
  const secret=await crypto.subtle.importKey('raw',bytes.encode(password),'PBKDF2',false,['deriveKey'])
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},secret,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  const account={id,salt,key,email}
  let planner
  if(register){
    planner={...empty(),name}
    await saveLocal(account,JSON.stringify(planner))
  }else{
    try{
      const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:fromBase64(record.iv)},key,fromBase64(record.cipher))
      planner=JSON.parse(new TextDecoder().decode(plain))
    }catch{throw Error('Check your email and password and try again.')}
  }
  vault=account
  state=planner
}
function auth(register=false){
  const box=$('#access')
  box.innerHTML='<div class="welcome"><div class="scenery">'+brand+'<h1>Organize your life.<br>Simplify your day.</h1></div><div class="entry">'+
    '<div class="switcher">'+['Log in','Sign up'].map((t,i)=>'<button type="button" aria-pressed="'+(!!i===register)+'" onclick="auth('+!!i+')">'+t+'</button>').join('')+'</div>'+
    '<h2>'+(register?'Create your account':'Welcome back')+'</h2><p>'+(register?'Start with an empty planner of your own.':'Log in to open your planner.')+'</p>'+
    '<form id="credentials">'+(register?field('name','Full name','','text','autocomplete="name" required maxlength="35" placeholder="Your name"'):'')+
    field('email','Email address','','email','autocomplete="username" required maxlength="254" placeholder="you@example.com"')+
    '<label>Password<div class="pass"><input type="password" name="password" minlength="8" maxlength="64" required autocomplete="'+(register?'new-password':'current-password')+'" placeholder="'+(register?'At least 8 characters':'Your password')+'">'+btn(I('eye'),'showPassword(this)','icon','Show password')+'</div></label>'+
    '<p role="alert" id="error"></p>'+submit(register?'Sign up':'Log in')+'</form>'+
    (server?'':'<p class="notice">'+I('lock-keyhole')+'<span>This planner is saved only in this browser. Use a unique password. Clearing site data removes your planner.</span></p>')+'</div></div>'
  $('#credentials').onsubmit=e=>{e.preventDefault();login(e.currentTarget,register)}
  icons()
}
function showPassword(b){
  const input=b.previousElementSibling,show=input.type==='password'
  input.type=show?'text':'password'
  b.setAttribute('aria-label',show?'Hide password':'Show password')
  b.innerHTML=I(show?'eye-off':'eye');icons()
}
function unlock(){
  render()
  $('#access').replaceChildren()
  document.body.classList.remove('locked')
  scrollTo(0,0)
}
async function login(f,register){
  const details=data(f),error=$('#error')
  details.email=details.email.trim().toLowerCase()
  if(register&&!(details.name=details.name.trim())){error.textContent='Enter your name.';return}
  const buttons=$('#access').querySelectorAll('button')
  buttons.forEach(b=>b.disabled=true)
  error.textContent=''
  try{
    if(server){
      await api(register?'register':'login',details)
      await init()
    }else{
      await openLocal(details,register)
      unlock()
    }
  }catch(e){
    error.textContent=server?(register?'Check your details or log in if you already have an account.':'Check your email and password.'):
      e.name==='Error'?e.message:'Unable to open this planner. Check browser storage permissions.'
  }finally{buttons.forEach(b=>b.disabled=false)}
}
async function logout(){
  document.body.className='locked'
  modal.close()
  modal.replaceChildren()
  $('aside').replaceChildren()
  $('header').replaceChildren()
  main.replaceChildren()
  state=vault=shared=group=user=null
  $('#access').textContent='Logging out…'
  await queue
  if(server){
    try{await api('logout',{})}catch{
      $('#access').innerHTML='<p>Could not close your server session. '+btn('Retry logout','logout()','primary')+'</p>'
      return
    }
  }
  page='Dashboard';selected=today;filter='All'
  auth()
}
async function init(){
  if(server){
    try{
      const r=await api('me')
      if(r.email){user=r;revision=r.revision;state=r.state||{...empty(),name:r.name};group=r.group;shared=group?.data||null;if(shared)shared.items=shared.items.filter(x=>types.includes(x.type)&&Object.hasOwn(cats,x.cat)&&Array.isArray(x.log||[])&&typeof x.name==='string'&&/^[-0-9a-f]{36}$/.test(x.id)&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&/^([0-9]{2}:[0-9]{2})?$/.test(x.t||'')&&/^[a-z-]*$/.test(x.icon||''));unlock();return}
    }catch{
      $('#access').innerHTML='<p>Unable to reach LifeSync. '+btn('Try again','init()','primary')+'</p>'
      return
    }
  }
  auth()
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
init()
