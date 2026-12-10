/* Living office: visual-only activity state, never modifies task records. */
const officeScene=(()=>{
 const canvas=document.getElementById('officeCanvas'), ctx=canvas.getContext('2d');
 const W=Iso.W,H=Iso.H;canvas.width=W;canvas.height=H;ctx.imageSmoothingEnabled=false;
 const actors=new Map();let selected, paused=matchMedia('(prefers-reduced-motion: reduce)').matches,speed=1,last=0,clock=0,rosterKey='';
 const scene={onSelect:()=>{}};const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
 const text=(s,x,y,c='#263d3b',size=12,align='left')=>{ctx.font=`${size}px monospace`;ctx.fillStyle=c;ctx.textAlign=align;ctx.fillText(s,x,y)};
 const desk=OfficeLayout.desk;
 const {loungeSeats,meetingSeats,deskSeat,chessSeats,tvSeats,prayerSeat,singingSeat}=OfficeLayout;
 const soloActivities=['reading','coffee','singing','prayer'];
 const groupActivities=['tv','chess','chat'];
 const activityLabels={typing:'Bekerja',reading:'Membaca',review:'Menunggu review',
   queued:'Ada tugas antre',coffee:'Istirahat',meeting:'Rapat',chat:'Mengobrol',chess:'Main catur',
   tv:'Menonton TV',singing:'Bernyanyi',prayer:'Salat'};
 const destinations={typing:'Ke meja kerja',reading:'Ke meja baca',review:'Ke meja rapat',
   queued:'Ke meja kerja',coffee:'Ke lounge',meeting:'Ke meja rapat',chat:'Ke meja rapat',
   chess:'Ke meja catur',tv:'Ke area TV',singing:'Ke panggung',prayer:'Ke ruang salat'};
 const random=(min,max)=>min+Math.random()*(max-min);
 let obstacles=OfficeLayout.obstacles();
 let social=null, socialWait=5, dayNight=true, nextGroup=0, groupTurn=0;
 function route(a,target){a.path=a.x===target.x&&a.y===target.y?[]:OfficeNavigation.route(a,target,obstacles);a.target=target;a.blocked=0;a.yielding=false;}
 function routeVia(a,target,waypoints){
   if(a.x===target.x&&a.y===target.y){route(a,target);return}
   const path=[];
   let from=a;
   for(const point of [...waypoints,target]){
     const leg=OfficeNavigation.route(from,point,obstacles);
     if(!leg.length){route(a,target);return}
     path.push(...leg);
     from=point;
   }
   a.path=path;
   a.target=target;
   a.blocked=0;
   a.yielding=false;
 }
 function routeToMeeting(a){
   const seat=meetingSeats[a.index];
   routeVia(a,seat,OfficeLayout.meetingApproach(a,seat));
 }
 function endSocial(){
   if(!social)return;
   const ids=social.ids;
   social=null;
   socialWait=random(7,12);
   for(const id of ids){
     const actor=actors.get(id);
     if(actor?.status==='idle')choose(actor);
   }
 }
 const availableForGroup=(a,manual)=>a.status==='idle'&&a.activity!=='prayer'&&(manual||a.activity!=='singing');
 function startSocial(kind,manual=false){
   if(social&&(!manual||social.kind===kind))return;
   const capacity=OfficeLayout.capacity;
   const turn=actor=>(actor.index-groupTurn+capacity)%capacity;
   const pool=[...actors.values()].filter(a=>availableForGroup(a,manual)).sort((a,b)=>turn(a)-turn(b));
   if(pool.length<2)return;
   if(social)endSocial();
   const group=kind==='meeting'?pool:pool.slice(0,2);
   groupTurn=(group.at(-1).index+1)%capacity;
   social={ids:group.map(a=>a.id),time:0,seatedTime:0,kind};
   for(const [index,a] of group.entries()){
     a.activity=kind;
     a.activityTime=0;
     if(kind==='chess'){
       const seat=chessSeats[index];
       routeVia(a,seat,OfficeLayout.chessApproach(a,seat));
     }else if(kind==='tv')route(a,tvSeats[index]);else routeToMeeting(a);
   }
 }
 function tickSocial(dt){
   if(social){
     const group=social.ids.map(id=>actors.get(id));
     if(group.some(a=>!a||a.status!=='idle')){endSocial();return}
     social.time+=dt;
     if(group.every(a=>!a.path.length))social.seatedTime+=dt;
     if(social.seatedTime>=16||social.time>=36)endSocial();
     return;
   }
   socialWait-=dt;
   if(socialWait>0)return;
   startSocial(groupActivities[nextGroup]);
   if(social)nextGroup=(nextGroup+1)%groupActivities.length;
   socialWait=random(7,12);
 }
 function nextSoloActivity(a){
   for(let i=0;i<soloActivities.length;i++){
     const activity=soloActivities[a.breakStep++%soloActivities.length];
     if((activity==='singing'||activity==='prayer')&&
       [...actors.values()].some(other=>other!==a&&other.activity===activity))continue;
     return activity;
   }
 }
 function choose(a){let target=deskSeat(desk(a.index));let activity;
   if(a.status==='running')activity='typing';
   else if(a.status==='review')activity='review';
   else if(a.status==='queued')activity='queued';
   else {
     activity=nextSoloActivity(a);
     target={coffee:loungeSeats[a.index],singing:singingSeat,prayer:prayerSeat}[activity]??target;
   }
   a.activity=activity;
   a.activityTime=0;
   a.wait=activity==='prayer'?15:random(12,19);
   if(activity==='review')routeToMeeting(a);else route(a,target);
 }
 scene.relayout=()=>{obstacles=OfficeLayout.obstacles();endSocial();for(const a of actors.values())choose(a)};
 scene.sync=(state,id)=>{selected=id;const alive=new Set();state.agents.forEach((agent,i)=>{alive.add(agent.id);const tasks=state.tasks.filter(t=>t.agent===agent.id&&!t.archived);const status=['running','queued','review'].find(s=>tasks.some(t=>t.status===s))||'idle';let a=actors.get(agent.id);if(!a){const seat=status==='review'?meetingSeats[i]:deskSeat(desk(i));a={id:agent.id,index:i,...seat,phase:random(0,6),path:[],status,agent,breakStep:i};actors.set(agent.id,a);choose(a)}else{const changed=a.status!==status||a.index!==i;a.agent=agent;a.index=i;a.status=status;if(changed)choose(a)}});for(const id of actors.keys())if(!alive.has(id))actors.delete(id);
 if(social?.ids.some(member=>actors.get(member)?.status!=='idle'))endSocial();
 const key=JSON.stringify([id,state.agents.map(a=>[a.id,a.name])]);if(key!==rosterKey){rosterKey=key;const root=document.getElementById('officeRoster');root.replaceChildren();for(const a of actors.values()){const b=document.createElement('button');b.textContent=a.agent.name;b.setAttribute('aria-pressed',String(a.id===selected));b.onclick=()=>scene.onSelect(a.id);root.append(b)}}};
 function character(a){
   const moving=a.path.length>0;
   const p=Iso.project(a.x,a.y,a.activity==='singing'&&!moving?7:0);
   OfficeSprites.draw(ctx,a,p);
   if(a.id===selected){
     ctx.strokeStyle='#d8ac45';ctx.lineWidth=2;ctx.beginPath();
     ctx.ellipse(p.x,p.y,30,10,0,0,Math.PI*2);ctx.stroke();
   }
   const label=a.yielding?'Memberi jalan':(moving?destinations:activityLabels)[a.activity];
   const name=a.agent.name.slice(0,18);
   const width=Math.max(name.length*8+14,label.length*7+14);
   rect(p.x-width/2,p.y+7,width,33,'#142b51e8');
   text(name,p.x,p.y+20,'#fff',13,'center');
   text(label,p.x,p.y+34,a.status==='running'?'#a4e9ba':'#e1e7ee',12,'center');
   if(a.activity==='singing'&&!moving){
     text('♪',p.x+22,p.y-64-(Math.floor(a.activityTime*4)%6)*2,'#63416d',22,'center');
   }
   if(!moving&&['meeting','chat'].includes(a.activity)){
     const phrases=a.activity==='chat'?['Lagi baca apa?','Buku baru, nih','Istirahat dulu','Ngopi nanti?']
       :['Ide baru?','Setuju!','Cek desain','Mari review'];
     const phrase=phrases[(Math.floor(a.phase/3)+a.index)%phrases.length];
     rect(p.x-54,p.y-114,108,20,'#fff4d9');
     text(phrase,p.x,p.y-100,'#33433a',11,'center');
   }
 }
 function update(a,dt){
   a.phase+=dt;
   const waypoint=a.path[0];
   if(!waypoint){
     a.yielding=false;
     a.activityTime+=dt;
     if(a.status==='idle'&&!social?.ids.includes(a.id)){a.wait-=dt;if(a.wait<=0)choose(a)}
     return;
   }
   const dx=waypoint.x-a.x,dy=waypoint.y-a.y,distance=Math.hypot(dx,dy);
   if(distance<.01){a.path.shift();return}
   const move=Math.min(distance,95*dt);
   const next={x:a.x+dx/distance*move,y:a.y+dy/distance*move};
   const nearby=[...actors.values()].filter(other=>other!==a);
   if(!OfficeNavigation.canTravel(a,next,nearby,Iso.project)){
     a.yielding=true;
     a.blocked+=dt;
     if(a.blocked>=.45+a.index*.1){
       const detour=OfficeNavigation.route(a,a.target,obstacles,nearby,Iso.project);
       if(detour.length)a.path=detour;
       a.blocked=0;
     }
     return;
   }
   a.blocked=0;
   a.yielding=false;
   a.direction=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?0:2);
   a.x=next.x;
   a.y=next.y;
   if(distance<=move)a.path.shift();
 }
 function frame(now){
   const dt=Math.min(.05,(now-last)/1000||0)*speed;
   last=now;
   if(!paused&&dt>0){
     clock+=dt;
     const steps=Math.ceil(dt/.05);
     for(let step=0;step<steps;step++){
       tickSocial(dt/steps);
       for(const a of actors.values())update(a,dt/steps);
     }
   }
   OfficeTheme.base(ctx);
   const ply=social?.kind==='chess'?Math.floor(social.seatedTime/2.5):0;
   OfficeTheme.objects(ctx,desk,ply,social?.kind==='tv',clock).sort((a,b)=>a.d-b.d).forEach(object=>object.draw());
   // Keep avatars and their nameplates legible above the low furniture.
   [...actors.values()].sort((a,b)=>Iso.depth(a.x,a.y)-Iso.depth(b.x,b.y)).forEach(character);
   const minutes=510+Math.floor(clock*2),hour=Math.floor(minutes/60)%24;
   if(dayNight&&(hour>=18||hour<6)){rect(0,66,W,H-66,'#17294b58');OfficeTheme.night(ctx,desk)}
   const status=document.getElementById('socialStatus');
   const groupLabel={meeting:'Simulasi rapat',chat:'Simulasi obrolan',chess:'Simulasi catur',tv:'Simulasi menonton TV'};
   const leisure=[...actors.values()].filter(a=>a.status==='idle');
   const individual=leisure.map(a=>`${a.agent.name} ${activityLabels[a.activity].toLowerCase()}`).join(' · ');
   const message=social?`${groupLabel[social.kind]} · ${social.ids.map(member=>actors.get(member)?.agent.name).filter(Boolean).join(' dan ')}`:individual||'Aktivitas kantor';
   if(status.textContent!==message)status.textContent=message;
   const available=leisure.filter(a=>availableForGroup(a,true)).length>=2;
   document.getElementById('chessNow').disabled=!available;
   document.getElementById('meetingNow').disabled=!available;
   document.getElementById('sceneClock').textContent=`${String(hour).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
   requestAnimationFrame(frame);
 }
 canvas.onclick=e=>{if(OfficeEditor.enabled()){OfficeEditor.pick(e,canvas);return;}const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;const a=[...actors.values()].sort((a,b)=>Math.hypot(Iso.project(a.x,a.y).x-x,Iso.project(a.x,a.y).y-OfficeSprites.height/2-y)-Math.hypot(Iso.project(b.x,b.y).x-x,Iso.project(b.x,b.y).y-OfficeSprites.height/2-y))[0];if(a&&Math.hypot(Iso.project(a.x,a.y).x-x,Iso.project(a.x,a.y).y-OfficeSprites.height/2-y)<54)scene.onSelect(a.id)};
 const pause=document.getElementById('pauseScene');pause.textContent=paused?'Lanjut animasi':'Jeda animasi';pause.onclick=()=>{paused=!paused;pause.textContent=paused?'Lanjut animasi':'Jeda animasi'};document.getElementById('sceneSpeed').onchange=e=>speed=Number(e.target.value);document.getElementById('meetingNow').onclick=()=>startSocial('meeting',true);document.getElementById('chessNow').onclick=()=>startSocial('chess',true);document.getElementById('lighting').onchange=e=>dayNight=e.target.checked;requestAnimationFrame(frame);return scene;
})();
