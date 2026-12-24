const $=id=>document.getElementById(id)
const names='Cirmos Buksi Pille Mogyoró Rudi Bambu Kóci Leó Pötyi Huba Tigris Tüske Móka Rozsda Brumi Bársony Röfi Boci Hápi Csipi Csillag Füles Gida Cinci Maszat Dumbi Folti Zizi Maki Hippi Tülök Kroki Teki Breki Vidorka Hópihe Bajusz Hógolyó Dér Szellő Misu Borzi Bambi Agancs Hódini Rikó Flóra Tollpihe Kamé Szivárvány'.split(' ')
const icons={
 tune:'M9 17V6L20 3V15M9 9L20 6M9 17a3.5 2.8 0 1 1-7 0a3.5 2.8 0 1 1 7 0M20 15a3.5 2.8 0 1 1-7 0a3.5 2.8 0 1 1 7 0',
 play:'M6 3L21 12L6 21Z',pause:'M5 4H9V20H5Z M15 4H19V20H15Z',
 paw:'M5 17Q12 4 19 17Q22 23 12 20Q2 23 5 17 M4 8a1.7 2.4 0 1 0 .1 0 M10 3a1.7 2.4 0 1 0 .1 0 M16 3a1.7 2.4 0 1 0 .1 0 M21 9a1.5 2 0 1 0 .1 0',
 cup:'M6 3H18V9Q18 15 12 16Q6 15 6 9Z M6 5H2Q2 12 7 12 M18 5H22Q22 12 17 12 M12 16V21M7 21H17',
 mute:'M3 9H7L12 4V20L7 15H3Z M16 9L22 15M16 15L22 9',
 sound:'M3 9H7L12 4V20L7 15H3Z M16 8Q20 12 16 16M19 5Q26 12 19 19',
 heart:'M12 21Q-4 10 4 4Q8 1 12 6Q16 1 20 4Q28 10 12 21',
 star:'M12 2L15 9L22 9L17 14L18 21L12 17L6 21L7 14L2 9L9 9Z',
 hint:'M9 17C9 13 5 13 5 9A7 7 0 1 1 19 9C19 13 15 13 15 17ZM10 21H14',
 clock:'M12 2A10 10 0 1 0 12.01 2M12 6V12L16 14',
 fit:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
 config:'M3 6H21M3 12H21M3 18H21M8 4V8M16 10V14M10 16V20',
 help:'M12 2A10 10 0 1 0 12.01 2M9 9C9 4 17 5 15 10L12 13V14M12 17V17.2'
}
function icon(k,c='currentColor',stroke=c){
 return '<svg aria-hidden="true" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" stroke="'+stroke+'" fill="'+(['clock','help','config','fit'].includes(k)?'none':c)+'" d="'+icons[k]+'"/></svg>'
}
const star=icon('star','#ffcf33','#ee9322')
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),modal=$('modal')
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('dart1.'+key))??fallback}catch{return fallback}}
let warned=false
function write(key,value){
 try{localStorage.setItem('dart1.'+key,JSON.stringify(value))}
 catch{if(!warned){warned=true;alert('A böngésző nem engedi a mentést. Az állás csak a lap bezárásáig marad meg.')}}
}
let state=read('save',null),prefs=read('settings',{music:true,fx:true}),stats=read('stats',{best:0,rescued:0})
// Keep one untouched local restore point from before the difficulty update.
if(state&&!state.layout&&!read('beforeDifficulty',null)){
 write('beforeDifficulty',{save:state,stats,settings:prefs})
}
// Keep a separate restore point for the last pre-diagonal game.
if(state&&state.layout?.version!==3&&!read('beforeDiagonals',null)){
 write('beforeDiagonals',{save:state,stats,settings:prefs})
}
let mode='home',board,removed,motion,hinted,last,returnTo,scale=1,pan=[0,0],side=1,unit=1
const caption=document.createElement('div')
caption.id='caption'
$('board').before(caption)
function layout(){
 const pair=[$('musicToggle'),$('mute')]
 if(mode==='home')$('settings').append(...pair)
 else $('lives').after(...pair)
}
function petStyle(i){
 return 'background-image:url(pets'+(1+Math.floor(i/25))+'.png);background-position:'+i%5*25+'% '+Math.floor(i/5)%5*25+'%'
}
function pet(i,locked=false){return '<i class="pet '+(locked?'locked':'')+'" style="'+petStyle(i)+'"></i>'}
function show(title,html,actions,back){
 modal.innerHTML='<h2>'+title+'</h2>'+html
 for(const [label,action] of actions){
   const b=document.createElement('button')
   b.innerHTML=label
   b.onclick=action

   modal.append(b)
 }
 returnTo=back
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
modal.oncancel=e=>{e.preventDefault();returnTo?.()}
document.addEventListener('pointerdown',unlock)
document.addEventListener('click',e=>{unlock();if(e.target.closest('button'))fx('tap')},true)
// Respect the old global mute when migrating existing saves.
if(prefs.muted)prefs.music=prefs.fx=false
delete prefs.muted
const channels=[['music','Zene','musicToggle'],['fx','Hangeffektek','mute']]
function volume(){
 for(const [key,title,id] of channels){
  const button=$(id)
  button.innerHTML=icon(key==='music'?'tune':prefs.fx?'sound':'mute')
  button.title=title+(prefs[key]?' némítása':' bekapcsolása')
  button.setAttribute('aria-label',button.title)
  button.classList.toggle('silent',!prefs[key])
 }
 write('settings',prefs);music()
}
for(const [key,,id] of channels)$(id).onclick=()=>{prefs[key]=!prefs[key];volume()}
function settings(){
 const back=mode==='paused'?pause:()=>modal.close()
 const buttons=channels.map(([key,title])=>[title+' · '+(prefs[key]?'Be':'Ki'),()=>{prefs[key]=!prefs[key];volume();settings()}])
 show('Beállítások','<p>Rudi keringője<br><small>Johann Strauss • Kék Duna keringő</small></p>',[...buttons,['Vissza',back]],back)
}
function info(title,html){show(title,html,[['Vissza',()=>modal.close()]],()=>modal.close())}
$('config').innerHTML=icon('config')
$('config').onclick=settings
$('pets').insertAdjacentHTML('afterbegin',icon('paw','#ed6294'))
$('records').insertAdjacentHTML('afterbegin',icon('cup','#ffbf26','#de8616'))
$('rules').insertAdjacentHTML('afterbegin',icon('help','#469ed4'))
$('pets').onclick=()=>info('Kisállataim · '+stats.rescued+'/50','<div id="grid">'+names.map((name,i)=>'<div>'+pet(i,i>=stats.rescued)+(i<stats.rescued?name:i+1)+ '</div>').join('')+'</div>')
$('records').onclick=()=>info('Eredményeim',star+' Rekord · '+stats.best+' pont<p>Megmentett kisállatok · '+stats.rescued+'/50</p>'+(state?'Jelenlegi játék · '+points()+' pont':''))
$('rules').onclick=()=>info('Hogyan játssz?',pet(0)+'<p>Koppints egy nyíl bármely részére! Ha a hegye előtt szabad az út a pálya széléig, kisiklik. A 4. szinttől átlósan is indulhatnak a nyilak. Ha az útjuk két pont között keresztez egy másik nyilat, az is akadály. A korona az ötödik szintenként érkező kihívást jelöli.</p><p>Tüntesd el az összes nyilat, és megmented a kisállatot!</p><p>Minden nyílért a szint számának tízszeresét kapod. Ugyanazért a hibás nyílért csak egyszer veszítesz szívet, amíg el nem távolítasz egy nyilat. Ha hiányzik egy szíved, figyeld a pálya közepét! Koppints Makira egy plusz életért. Minden új szintet három szívvel kezdesz. Ha elfogy az időd vagy mindhárom szíved, újra próbálkozhatsz.</p><p>Az izzó szintenként egyszer mutat egy jó lépést. Két ujjal vagy görgővel nagyíthatsz, húzással mozgathatod a pályát.</p>')
function home(){
 mode='home';music();modal.close()
 $('game').hidden=true;$('home').hidden=false
 $('settings').classList.remove('playing');layout()
 const resume=state&&state.status!=='end'
 $('play').innerHTML=icon('play')+(resume?'Folytatás · '+state.level+'. szint':'Játék indítása')
 $('fresh').hidden=!resume
 $('play').onclick=()=>resume?enter():start(1,0)
}
$('fresh').onclick=()=>show('Új játék?','A mostani játékállás elvész. A rekordod és a kisállataid megmaradnak.',[['Új játék',()=>start(1,0)],['Mégsem',home]],home)
function duration(l){return 60*(l<=5?3+(l-1)*.5:l<=10?5+(l-5)*.6:Math.round(l*.8))}
function start(level,base,again=false){
 const seed=again?state.seed:crypto.getRandomValues(new Uint32Array(1))[0]
 // A retry preserves the exact saved board, including pre-update levels.
 const layout=again?state.layout:newLayout(level,seed)
 state={level,base,seed,layout,used:again&&state.used,lives:3,left:duration(level),gone:[],status:'active'}
 enter();save()
}
function save(){write('save',state)}
function points(){return state.base+state.level*10*state.gone.length}
function time(t){return [Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')}
const maki=$('maki')
maki.querySelector('span').innerHTML=icon('heart','#ff244e','#a41036')
function restMaki(){
 state.makiWait=12+Math.random()*14
 state.makiTime=0
}
function showMaki(visible){
 maki.hidden=!visible
 $('animal').style.visibility=visible?'hidden':'visible'
 if(mode==='active')hud()
}
function tickMaki(dt){
 if(state.lives>=3)return
 if(state.makiTime>0){
   state.makiTime-=dt
   if(state.makiTime<=0){
     restMaki()
     showMaki(false)
     save()
   }
 }else{
   state.makiWait-=dt
   if(state.makiWait<=0&&maki.querySelector('img').naturalWidth){
     state.makiTime=7
     showMaki(true)
     save()
   }
 }
}
maki.onclick=()=>{
 if(mode!=='active'||state.makiTime<=0||state.lives>=3)return
 state.lives++
 restMaki()
 save();hud()
 maki.classList.add('claimed')
 $('lives').animate([{scale:1},{scale:1.2},{scale:1}],400)
}
maki.onanimationend=e=>{
 if(e.animationName==='makiLeave'){
   maki.classList.remove('claimed')
   showMaki(false)
 }
}
function enter(){
 // Old saves only have the original fields. Keep their board, time and score.
 state.penalties??=[]
 if(state.makiWait==null)restMaki()
 maki.classList.remove('claimed')
 showMaki(state.makiTime>0&&state.lives<3)
 // Layout-less saves use the original seed. Existing orthogonal layouts
 // keep their original solver, arrow ids, hints and collision distances.
 board=state.layout?.version===3?inspectLayout(state.layout):
   state.layout?analyze(state.layout):makeBoard(state.level,state.seed)
 if(board.version===3&&state.level>=4){
   const dots=new Path2D()
   for(let y=0;y<board.n;y++)for(let x=0;x<board.n;x++){
     dots.moveTo(x+.047,y);dots.arc(x,y,.047,0,Math.PI*2)
   }
   board.dots=dots
 }
 removed=new Set(state.gone);motion=null;hinted=null
 $('home').hidden=true;$('game').hidden=false
 $('settings').classList.add('playing')
 $('animal').style.cssText=petStyle(state.level-1)
 petMotion.pet.select(state.level-1)
 $('animal').querySelector('.affection')?.remove()
 mode='active';layout();resize();hud();resumeGame()
 if(state.status==='lost')lost()
 if(state.status==='won')won()
}
function hud(){
 caption.textContent=state.makiTime>0?'Koppints Makira egy szívért!':hinted!==null?'A zöld nyíl útja szabad!':state.level===1&&!removed.size?'Koppints egy szabad nyílra!':names[state.level-1]+' már várja, hogy kiszabadítsd!'
 $('level').textContent=state.level+'. szint'
 if(board.version===3&&state.level%5===0){
   $('level').insertAdjacentHTML('beforeend','<svg class="crown" role="img" aria-label="Kihíváspálya" viewBox="0 0 28 24"><title>Kihíváspálya</title><path d="M3 6L9 12L14 3L19 12L25 6L22 21H6Z" fill="#ffce39" stroke="#ad591c" stroke-width="1.8" stroke-linejoin="round"/><path d="M7 17H21" stroke="#fff9b0" stroke-width="2"/><circle cx="14" cy="12" r="2" fill="#f35a76"/></svg>')
 }
 $('lives').innerHTML=icon('heart').repeat(state.lives)+icon('heart','#decfd1').repeat(3-state.lives)
 $('clock').innerHTML=icon('clock')+time(Math.ceil(state.left))
 $('clock').classList.toggle('low',state.left<=30)
 $('points').innerHTML=star+points()
 $('remaining').textContent=(board.paths.length-removed.size)+' nyíl'
 $('hint').innerHTML=icon('hint','#ffe048','#d38010')+(state.used?'0':'1')
 $('hint').disabled=state.used
}
function resumeGame(){modal.close();mode='active';last=performance.now();music();draw()}
function pause(){
 if(!['active','paused'].includes(mode))return
 mode='paused';save();music();pointers.clear()
 document.querySelectorAll('.pop').forEach(e=>e.remove())
 show('Szünet','',[['Folytatás',resumeGame],['Újrakezdés',()=>start(state.level,state.base,true)],['Beállítások',settings],['Főmenü',home]],resumeGame)
}
$('pause').innerHTML=icon('pause')
$('pause').onclick=pause
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='active')pause()})
window.addEventListener('pagehide',()=>{if(mode==='active')pause()})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open&&mode==='active'){e.preventDefault();pause()}})
function lost(){
 state.status=mode='lost';save();music()
 show(state.lives?'Lejárt az idő!':'Elfogytak a szívek',pet(state.level-1)+'<p>Próbáld meg újra, '+names[state.level-1]+' vár rád!</p>',[['Újra próbálom',()=>start(state.level,state.base,true)],['Főmenü',home]],home)
}
function won(){
 const l=state.level,total=points()
 state.finishLives??=state.lives
 state.lives=3
 showMaki(false)
 hud()
 mode='won';state.status=l===50?'end':'won'
 stats.best=Math.max(stats.best,total);stats.rescued=Math.max(stats.rescued,l)
 write('stats',stats);save();music();fx('win')
 show(l===50?'Mind az 50 kisállat szabad!':'Sikerült!',pet(l-1)+'<h2>'+names[l-1]+' szabad!</h2>'+star.repeat(state.finishLives)+'<p>'+removed.size+' nyíl · '+time(duration(l)-state.left)+' · '+state.finishLives+' szív maradt<br>+'+(total-state.base)+' pont</p>Összesen '+total+' pont',[[l===50?'Új játék':'Következő szint',()=>l===50?start(1,0):start(l+1,total)],['Főmenü',home]],home)
 modal.querySelector('.pet').animate([{transform:'scale(.3)'},{transform:'scale(1.13) rotate(9deg)'},{transform:'none'}],600)
 for(let i=0;i<42;i++){
  const bit=document.createElement('span')
  bit.className='confetti'
  bit.style.cssText='top:-10px;width:8px;height:13px;background:'+['#ff5379','#42dcc0','#a484ff','#ffd73c'][i%4]+';left:'+Math.random()*100+'%'
  modal.append(bit)
  bit.animate([{transform:'translateY(0)'},{transform:'translateY(100vh) rotate(500deg)'}],{duration:1400+Math.random()*900,delay:Math.random()*350}).onfinish=()=>bit.remove()
 }
}

function resize(){
 if(!board||$('game').hidden)return
 side=canvas.getBoundingClientRect().width
 canvas.width=canvas.height=Math.round(side*Math.min(3,devicePixelRatio))
 zoom(1)
}
new ResizeObserver(resize).observe($('board'))
function zoom(value,x=side/2,y=side/2){
 const z=Math.min(6,Math.max(1,value))
 pan=pan.map((v,i)=>{const a=(i?y:x)-side/2;return a+(v-a)*z/scale})
 scale=z
 draw()
}
function draw(){
 if(!board||!side)return
 unit=side*scale/(board.n+1)
 const max=side*(scale-1)/2
 pan=pan.map(a=>Math.min(max,Math.max(-max,a)))
 const center=pan.map(a=>a+side/2),mid=board.n>>1
 for(const item of [$('animal'),maki])Object.assign(item.style,{left:center[0]+'px',top:center[1]+'px',width:unit*(2*board.r+1)+'px'})
 const ratio=canvas.width/side
 ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height)
 ctx.scale(ratio,ratio);ctx.translate(...center);ctx.scale(unit,unit);ctx.translate(-mid,-mid)
 if(board.dots){ctx.fillStyle='#deded9';ctx.fill(board.dots)}
 ctx.lineJoin=ctx.lineCap='round'
 ctx.lineWidth=Math.max(.13,Math.min(.2,2/unit))
 board.paths.forEach((path,i)=>{
   if(removed.has(i))return
   const moving=motion?.i===i
   const shift=moving?motion.offset:0
   const [x,y]=path.at(-1),[u,v]=path.at(-2),step=Math.hypot(x-u,y-v)
   const dx=(x-u)/step,dy=(y-v)/step
   const hx=x+dx*shift,hy=y+dy*shift
   // Advance both ends by the same physical distance, including 45° turns.
   let k=0,remainingLength=shift
   while(k<path.length-2&&remainingLength>0){
     const length=Math.hypot(path[k+1][0]-path[k][0],path[k+1][1]-path[k][1])
     if(remainingLength<length)break
     remainingLength-=length;k++
   }
   const [a,b]=path[k],[c,d]=path[k+1],t=remainingLength/Math.hypot(c-a,d-b)
   ctx.strokeStyle=ctx.fillStyle=moving&&motion.hit?'#f34357':hinted===i?'#10ab63':'#101014'
   ctx.beginPath();ctx.moveTo(a+(c-a)*t,b+(d-b)*t)
   for(let j=k+1;j<path.length-1;j++)ctx.lineTo(...path[j])
   ctx.lineTo(hx-.12*dx,hy-.12*dy);ctx.stroke()
   ctx.beginPath();ctx.moveTo(hx+.33*dx,hy+.33*dy)
   for(const s of [-.32,.32])ctx.lineTo(hx-.26*dx+s*dy,hy-.26*dy-s*dx)
   ctx.fill()
 })
}
function obstacle(i){return board.routes[i].findIndex(j=>j!==-1&&!removed.has(j))}
$('hint').onclick=()=>{
 if(mode!=='active'||motion||state.used)return
 hinted=board.order.find(i=>!removed.has(i)&&obstacle(i)<0)
 state.used=true;zoom(1);hud();save()
}
$('fit').innerHTML=icon('fit')
$('fit').onclick=()=>zoom(1)
$('plus').onclick=()=>zoom(scale*1.5)
$('minus').onclick=()=>zoom(scale/1.5)
function tap(x,y){
 if(mode!=='active'||motion)return
 const [gx,gy]=[x,y].map((v,i)=>(v-side/2-pan[i])/unit+(board.n>>1))
 if(maki.hidden&&Math.hypot(gx-(board.n>>1),gy-(board.n>>1))<board.r+.45){
   petMotion.pet.react('love')
   const host=$('animal')
   if(!host.querySelector('.affection')){
     const heart=document.createElement('span')
     heart.className='affection'
     heart.innerHTML=icon('heart')
     host.append(heart)
     heart.animate([{opacity:0,translate:'0 0'},{opacity:1,offset:.25},{opacity:0,translate:'15% -100%'}],800).onfinish=()=>heart.remove()
   }
   return
 }
 let best=Math.min(.57,Math.max(.34,21/unit)),id=-1
 board.paths.forEach((path,i)=>{
  if(removed.has(i))return
  for(let j=1;j<path.length;j++){
    const [a,b]=path[j-1],[c,d]=path[j]
    const vx=c-a,vy=d-b
    const t=Math.max(0,Math.min(1,((gx-a)*vx+(gy-b)*vy)/(vx*vx+vy*vy)))
    const distance=Math.hypot(gx-a-t*vx,gy-b-t*vy)
    if(distance<best){best=distance;id=i}
  }
 })
 if(id<0)return
 const [hx,hy]=board.paths[id].at(-1)
 const angle=Math.atan2(hy-(board.n>>1),hx-(board.n>>1))
 petMotion.pet.react('watch',Math.cos(angle),Math.sin(angle))
 const block=obstacle(id),hit=block>=0
 const p=board.paths[id],step=Math.hypot(hx-p.at(-2)[0],hy-p.at(-2)[1])
 const body=p.slice(1).reduce((sum,[x,y],j)=>sum+Math.hypot(x-p[j][0],y-p[j][1]),0)
 const distance=hit?Math.max(.15,(board.distances?.[id][block]??block+1)*step-.58):
   body+step*((board.distances?.[id].at(-1)??board.routes[id].length)+2)
 motion={i:id,hit,distance,offset:0,elapsed:0,duration:hit?.46:Math.min(.7,.19+distance*.013),x,y}
 if(!hit)fx('go')
}
function update(dt){
 if(motion){
  const m=motion
  m.elapsed+=dt
  const p=Math.min(1,m.elapsed/m.duration)
  m.offset=m.distance*(m.hit?Math.sin(p*Math.PI):p*p*.55+p*.45)
  if(m.hit&&p>=.48&&!m.bump){fx('oops');m.bump=true}
  if(p===1){
    motion=null
    if(m.hit){
      if(!state.penalties.includes(m.i)){
        state.penalties.push(m.i)
        state.lives--
      }
    }else{
      state.penalties=[]
      removed.add(m.i);state.gone.push(m.i)
      if(hinted===m.i)hinted=null
      const tag=document.createElement('span')
      tag.className='pop';tag.textContent='+'+state.level*10
      const rect=canvas.getBoundingClientRect()
      tag.style.left=Math.max(2,Math.min(innerWidth-65,rect.left+m.x-20))+'px'
      tag.style.top=rect.top+m.y-20+'px'
      document.body.append(tag)
      tag.animate([{transform:'translateY(0)'},{transform:'translateY(-55px)',opacity:0}],750).onfinish=()=>tag.remove()
    }
    petMotion.pet.react(m.hit?'bump':'win')
    hud();save()
    if(!state.lives)lost()
    else if(removed.size===board.paths.length)won()
  }
  draw()
 }
}
function frame(now){
 if(mode==='active'){
   const dt=Math.max(0,(now-last)/1000);last=now
   const prev=Math.ceil(state.left)
   state.left=Math.max(0,state.left-dt)
   if(prev!==Math.ceil(state.left)){hud();save()}
   if(!state.left)lost()
   else {tickMaki(dt);update(dt);petMotion.tick(dt,!maki.hidden)}
 }
 requestAnimationFrame(frame)
}
const pointers=new Map()
let origin,drag=false
function position(e){
 const r=canvas.getBoundingClientRect()
 return [e.clientX-r.left,e.clientY-r.top]
}
canvas.onpointerdown=e=>{
 if(mode!=='active'||e.button!==0)return
 canvas.setPointerCapture(e.pointerId)
 origin=position(e);pointers.set(e.pointerId,origin)
 drag=pointers.size>1
}
function pinch(){
 const [a,b]=pointers.values()
 return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])]
}
canvas.onpointermove=e=>{
 const old=pointers.get(e.pointerId)
 if(!old)return
 const pos=position(e),before=pointers.size===2&&pinch()
 pointers.set(e.pointerId,pos)
 if(before){
   const after=pinch()
   pan=pan.map((v,i)=>v+after[i]-before[i])
   zoom(scale*after[2]/Math.max(1,before[2]),after[0],after[1])
 }else{
   if(Math.hypot(pos[0]-origin[0],pos[1]-origin[1])>7)drag=true
   if(drag&&scale>1){pan=pan.map((v,i)=>v+pos[i]-old[i]);draw()}
 }
}
canvas.onpointerup=e=>{
 if(!pointers.delete(e.pointerId))return
 if(!drag)tap(...position(e))
}
canvas.onpointercancel=e=>{pointers.delete(e.pointerId);drag=true}
canvas.onwheel=e=>{e.preventDefault();zoom(scale*Math.exp(-e.deltaY*.002),...position(e))}
volume();home();requestAnimationFrame(frame)

