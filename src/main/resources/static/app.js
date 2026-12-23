const $=s=>document.querySelector(s), modal=$('dialog'), main=$('section'), icons=()=>lucide.createIcons(), I=n=>'<i data-lucide="'+n+'"></i>',esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const day=(offset=0,base=new Date())=>{let d=new Date(base);d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,0),String(d.getDate()).padStart(2,0)].join('-')},today=day(),date=(s,options={month:'short',day:'numeric'})=>new Date(s+'T12:00').toLocaleDateString('en-US',options),mins=t=>t?Number(t.slice(0,2))*60+Number(t.slice(3)):0,hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'),time=t=>t?(+t.slice(0,2)%12||12)+t.slice(2)+(+t.slice(0,2)<12?' AM':' PM'):'Anytime'
const nav={Dashboard:'layout-dashboard','My Tasks':'list-checks','Smart Planner':'sparkles',Calendar:'calendar-days',Habits:'target',Household:'house',Bills:'wallet',Shopping:'shopping-cart',Errands:'map-pin',Analytics:'chart-no-axes-column',Settings:'settings'},types=['Task','Appointment','Bill','Shopping item','Habit','Errand','Important date'],cats={Personal:['purple','user-round'],Health:['green','dumbbell'],Work:['blue','briefcase-business'],Household:['orange','house'],Education:['purple','book-open'],Finance:['orange','wallet'],Shopping:['pink','shopping-bag'],Family:['pink','users']},priorities=['Low','Medium','High','Urgent']
let page='Dashboard',selected=today,filter='All',state,user,group,shared,toastTimer,revision=0
const server=location.protocol.startsWith('http')&&document.querySelector('meta[name=server]'),uid=()=>crypto.randomUUID(),empty=()=>({name:'Keerthana',start:'07:00',end:'22:00',items:[],members:['Me']})
function seed(){
let s=empty();s.members.push('Arjun','Ananya')
function add(name,cat,t,duration,status='',type='Task',extra={}){s.items.push({id:uid(),name,cat,t,duration,status,type,date:today,priority:'Medium',member:'Me',...extra})}
add('Morning workout','Health','07:00',30,'Done')
add('Review project proposal','Work','09:00',45,'Done')
add('Team stand-up','Work','10:00',30,'Done','Appointment',{icon:'video'})
add('Finish design presentation','Work','11:00',60,'In progress','Task',{priority:'High',icon:'layers'})
add('Lunch with Ananya','Personal','13:00',60,'Done','Appointment',{icon:'utensils'})
add('Study for exam','Education','15:00',45,'Done')
add('Dentist appointment','Health','18:00',30,'','Appointment',{icon:'stethoscope'})
add('Pick up groceries','Shopping','19:00',30)
add('Water the plants','Household','08:00',10,'','Task',{icon:'sprout',member:'Arjun'})
add('Prepare breakfast','Household','08:20',25,'In progress','Task',{icon:'coffee',member:'Ananya'})
add('Read a chapter','Personal','20:00',20,'','Task',{icon:'book-open'})
add('Plan tomorrow','Personal','21:00',10)
;[['Electricity bill',1250,0,'zap'],['Internet bill',799,3,'wifi'],['Water bill',350,7,'droplet']].forEach(([name,amount,d,icon])=>add(name,'Finance','',5,'','Bill',{amount,date:day(d),icon,repeat:'Monthly'}))
;['Rice','Milk','Tomatoes','Cooking oil','Apples','Shampoo','Coffee','Bread'].forEach((n,i)=>add(n,'Shopping','',5,'','Shopping item',{amount:[300,60,45,150,100,250,160,45][i],qty:'1',list:'Groceries'}))
;['Drink water','Read for 20 minutes','Meditate','Walk outside'].forEach((n,i)=>add(n,'Health','',15,'','Habit',{log:i<2?[today]:[]}))
add('Collect prescription','Health','',15,'','Errand',{place:'Market Road'})
add('Drop off parcel','Personal','',10,'','Errand',{place:'Market Road'})
return s}
const btn=(label,act,cls='',title='')=>'<button type="button" class="'+cls+'" onclick="'+act+'" aria-label="'+esc(title||label.replace(/<[^>]*>/g,'').trim())+'">'+label+'</button>',go=(p)=>{modal.close();page=p;selected=today;filter='All';document.body.classList.remove('open');render();scrollTo(0,0)},jump=(p,l=p,c='')=>btn(l,"go('"+p+"')",c),tile=(color,icon)=>'<span class="tile '+color+'">'+I(icon)+'</span>',card=(title,body,action='')=>'<div class="card"><div class="between"><h2>'+title+'</h2>'+action+'</div>'+body+'</div>',link=p=>jump(p,'View all '+I('chevron-right'),'link'),popup=(title,body)=>{modal.innerHTML='<div class="between"><h2>'+title+'</h2>'+btn(I('x'),'modal.close()','icon','Close')+'</div>'+body;modal.showModal();icons()},toast=m=>{clearTimeout(toastTimer);$('#toast').textContent=m;toastTimer=setTimeout(()=>$('#toast').textContent='',3200)}
const all=()=>[...state.items,...(shared?.items||[])],kind=t=>all().filter(x=>x.type===t),pending=x=>x.status!=='Done',agenda=(d=today)=>all().filter(x=>x.date===d&&(['Task','Appointment','Important date'].includes(x.type)||x.type==='Errand'&&x.t)).sort((a,b)=>(a.t||'99').localeCompare(b.t||'99')),due=x=>x.date<today?'Overdue':x.date===today?'Due today':'Due '+date(x.date),money=x=>'₹'+Number(x||0).toLocaleString('en-IN'),find=id=>all().find(x=>x.id===id),owner=x=>shared?.items.includes(x)?shared:state
function row(x,line=false){
let [c,i]=cats[x.cat]||cats.Personal,done=x.type==='Habit'?x.log?.includes(today):!pending(x),bill=x.type==='Bill',shop=x.type==='Shopping item',detail=bill?due(x):shop?[x.list,x.qty,x.place].filter(Boolean).join(' · '):x.type==='Habit'?(x.log?.length||0)+(x.log?.length===1?' day logged':' days logged'):(line?'':date(x.date)+' · '+time(x.t)+' · ')+esc(x.duration)+' min'+(x.member&&x.member!=='Me'?' · '+esc(x.member):'')+(x.place?' · '+esc(x.place):'')
return '<div class="row '+c+(line?' timeline':'')+(done?' completed':'')+'">'+(line?'<span class="time">'+time(x.t)+'</span><i class="dot"></i>':'')+tile(c,x.icon||i)+btn('<span><b>'+esc(x.name)+'</b><small>'+detail+'</small></span>',"edit('"+x.id+"')",'grow')+(bill||shop?'<b>'+money(x.amount)+'</b>':x.type==='Habit'?'':'<span class="tag '+c+'">'+x.cat+'</span>')+btn(done?I('check'):'',"toggle('"+x.id+"')",'check '+(done?'done':''),(done?'Undo ':'Complete ')+x.name)+'</div>'}
const rows=(a,line=false)=>a.map(x=>row(x,line)).join('')||'<p>No items here yet.</p>',bills=()=>kind('Bill').filter(pending).sort((a,b)=>a.date.localeCompare(b.date)),sum=(a,key='amount')=>a.reduce((s,x)=>s+Number(x[key]||0),0)
function chart(a){let n=a.length,d=a.filter(x=>!pending(x)).length,w=a.filter(x=>x.status==='In progress').length,p=d/(n||1)*100,q=(d+w)/(n||1)*100,colors=['#795be5','#5ec7ab','#ffb864']
return '<div class="chart"><div class="ring" style="background:conic-gradient('+colors[0]+' '+p+'%,'+colors[1]+' 0 '+q+'%,'+(n?colors[2]:'#eee')+' 0)"><div><b>'+Math.round(p)+'%</b><small>Completed</small></div></div><div class="legend">'+['Completed','In progress','Pending'].map((l,i)=>'<div class="flex"><i style="background:'+colors[i]+'"></i>'+l+'<b>'+[d,w,n-w-d][i]+'</b></div>').join('')+'</div></div>'}
function dashboard(){
let a=agenda(),hour=new Date().getHours()
return '<div class="hero"><div class="flex">'+I('calendar-days')+date(today,{weekday:'long',month:'long',day:'numeric',year:'numeric'})+'</div><h2>Good '+(hour<12?'morning':hour<17?'afternoon':'evening')+', '+esc(state.name.split(' ')[0])+'!</h2><p>Here’s what your day looks like.</p>'+jump('Smart Planner',I('sparkles')+' Smart plan','primary')+'</div><div class="stats">'+[["Today's tasks",a.length,'purple','list-checks','My Tasks'],['Appointments',a.filter(x=>x.type==='Appointment').length,'green','calendar-days','Calendar'],['Pending bills',bills().length,'orange','wallet','Bills'],['Shopping items',kind('Shopping item').filter(pending).length,'blue','shopping-cart','Shopping']].map(([l,n,c,i,p])=>jump(p,tile(c,i)+'<span><b>'+n+'</b><small>'+l+'</small></span>')).join('')+'</div><div class="grid">'+card("Today’s schedule",rows(a,true),link('Calendar'))+'<div class="stack">'+card("Today’s progress",chart(a),btn(I('chart-no-axes-column'),"go('Analytics')",'icon','Analytics'))+card('Upcoming bills',rows(bills().slice(0,3)),link('Bills'))+card('Daily habits',rows(kind('Habit')),link('Habits'))+'</div></div>'}
function render(){
$('aside').innerHTML='<div class="brand"><svg viewBox="0 0 42 42"><g fill="#7655e3">'+[0,90,180,270].map((a,i)=>'<path transform="rotate('+a+' 21 21)" opacity="'+[1,.76,1,.76][i]+'" d="M19.5 20Q1 20 2 9C3-2 19-2 19.5 20Z"/>').join('')+'</g></svg>LifeSync</div>'+Object.entries(nav).map(([k,i],j)=>(['<small>WORKSPACE</small>','','','','','<small>MANAGE</small>','','','','<small>INSIGHTS</small>','<footer>'][j])+jump(k,I(i)+k,page===k?'active':'')).join('')+'</footer>'
$('header').innerHTML=btn(I('menu'),"document.body.classList.add('open')",'mobile icon','Menu')+'<h1>'+page+'</h1>'+btn(I('search')+' Search... <span>⌘ K</span>','searchBox()','search')+btn(I('plus')+' Add new','addMenu()','primary')+btn(I('bell'),'alerts()','icon '+(alertsList().length?'bell':''),'Notifications')+jump('Settings','<span class="avatar">'+esc(state.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase())+'</span>'+I('chevron-down'),'profile')
main.innerHTML=page==='Dashboard'?dashboard():content();icons()
}
function addMenu(){popup('Add new','<div class="stack">'+types.map((t,i)=>btn(I(['list-plus','calendar-plus','wallet','shopping-cart','target','map-pin','cake'][i])+t,"edit(null,'"+t+"')",'outline')).join('')+'</div>')}
function alertsList(){return all().filter(x=>pending(x)&&!['Habit','Shopping item'].includes(x.type)&&x.date<=day(2)).sort((a,b)=>a.date.localeCompare(b.date))}
function alerts(){popup('Due soon & overdue',rows(alertsList()))}
function searchBox(){popup('Search LifeSync','<input autofocus style="width:100%" placeholder="Search by name or category" oninput="results(this.value)"><div id="results"></div>');results('')}
function results(q){$('#results').innerHTML=rows(all().filter(x=>(x.name+' '+x.cat).toLowerCase().includes(q.toLowerCase())));icons()}
document.onkeydown=e=>{if((e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();searchBox()}}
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
case 'Household':{let members=[...new Set([...state.members,...(group?.members||[])])];return '<div class="stack">'+card('Household workload',members.map(n=>{let b=all().filter(x=>x.member===n&&pending(x)&&['Task','Appointment','Errand'].includes(x.type));return '<h3>'+esc(n)+' · '+sum(b,'duration')+' min</h3>'+rows(b)}).join(''),btn('Add member','newMember()','outline'))+card('Shared workspace',group?'<p>Invite code · '+esc(group.code)+'</p><p>Choose Household when adding an item to share it.</p>'+rows(shared.items):user?btn('Create household',"house('')",'outline')+form(field('code','Invitation code','','text','required',true),'house(this.code.value)','Join'):'<p>Local demo. Sign in through the Java app to share records across accounts.</p>')+'</div>'}
case 'Settings':return card('Profile & planning hours',form(field('name','Your name',state.name,'text','required maxlength="35"',true)+field('start','Start',state.start,'time','required')+field('end','End',state.end,'time','required'),'settings(this)','Save changes')+'<p>'+(user?esc(user.email):'Local demo · Saved in this browser')+'</p>'+(server?user?btn('Sign out','logout()','outline'):btn('Sign in or register','auth()','outline'):'')+' '+(!user?btn('Clear sample workspace','clearDemo()','outline'):''))
}}
function quick(n){$('#quick').innerHTML=rows(agenda().filter(x=>pending(x)&&x.duration<=n&&x.type==='Task'));icons()}
function newMember(){popup('Add member',form(field('name','Name','','text','required',true),'member(this)','Add member'))}
function member(f){let n=f.elements.namedItem('name').value.trim();if(n&&!state.members.includes(n))state.members.push(n);commit()}
function settings(f){let d=data(f);if(!d.name.trim()||d.start>=d.end)return toast('Check your name and hours');Object.assign(state,d);commit();toast('Settings saved')}
function clearDemo(){if(confirm('Remove all local demo data, including your changes?')){state=empty();commit();go('Dashboard')}}
let queue=Promise.resolve()
function commit(){modal.close();render();if(!user){localStorage.setItem('lifesync1',JSON.stringify(state));return}
let payload=JSON.stringify({state,shared,revision:revision++,groupRevision:group?group.revision++:0})
queue=queue.then(()=>api('save',payload)).catch(e=>{toast(e.message);setTimeout(()=>location.reload(),2200)})}
async function api(path,body){let r=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:typeof body==='string'?body:JSON.stringify(body)}:{});if(!r.ok)throw Error(r.status===409?'Workspace changed. Reloading latest changes.':'Unable to save. Check your details or sign in again.');return r.json()}
async function house(code){try{await queue;await api('house',{code});location.reload()}catch(e){toast('Could not create or join household')}}
function auth(reg=false){popup(reg?'Create account':'Sign in',form((reg?field('name','Full name','','text','required',true)+field('phone','Mobile number','','tel','',true):'')+field('email','Email','','email','required',true)+field('password','Password','','password','required minlength="8" maxlength="64"',true),'login(this,'+reg+')',reg?'Register':'Sign in',btn(reg?'Sign in':'Create account','auth('+!reg+')','link'))+'<p id="error"></p>')}
async function login(f,reg){try{await api(reg?'register':'login',data(f));location.reload()}catch(e){$('#error').textContent=reg?'Check your details or use another email.':'Check your email and password.'}}
async function logout(){await queue;await api('logout',{});location.reload()}
async function init(){state=JSON.parse(localStorage.getItem('lifesync1')||'null')||seed();if(server){let r=await api('me');if(r.email){user=r;revision=r.revision;state=r.state||{...empty(),name:r.name};group=r.group;shared=group?.data||null;if(shared)shared.items=shared.items.filter(x=>types.includes(x.type)&&Object.hasOwn(cats,x.cat)&&Array.isArray(x.log||[])&&typeof x.name==='string'&&/^[-0-9a-f]{36}$/.test(x.id)&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&/^([0-9]{2}:[0-9]{2})?$/.test(x.t||'')&&/^[a-z-]*$/.test(x.icon||''))}}render();if(server&&!user)auth()}
init()
