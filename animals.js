// Eye centres in sheet pixels, eye radius, neck height in tile, eyelid colour.
// The last entry is the heart helper in 250-unit coordinates.
const petMotion=(()=>{
 const poses=[
 [104,95,165,104,17,154,'f6bd82'],[356,81,419,68,14,146,'f0b575'],
 [599,122,660,117,15,175,'fceae3'],[845,93,909,85,15,155,'f9c697'],
 [1093,104,1154,100,16,155,'dc702b'],[101,341,165,332,15,148,'493533'],
 [350,359,420,345,15,154,'b6a098'],[604,355,669,343,15,161,'eda759'],
 [853,362,919,353,14,153,'fff4e8'],[1097,354,1166,343,19,151,'db9d58'],
 [104,603,171,595,17,155,'efa555'],[360,612,429,597,13,163,'ffdbbf'],
 [626,600,695,591,15,149,'e89959'],[859,605,922,594,15,150,'a44224'],
 [1099,608,1171,597,15,159,'b97852'],[103,860,174,845,16,162,'ffe2cd'],
 [358,852,433,832,14,164,'ffada7'],[596,836,668,826,16,149,'b08e83'],
 [834,838,909,846,14,148,'ffda67'],[1100,853,1175,837,15,147,'ffda63'],
 [111,1103,179,1087,15,151,'d8955b'],[366,1114,439,1097,13,160,'b59e93'],
 [599,1094,669,1081,15,148,'ffeade'],[857,1105,923,1093,15,156,'c3b4b8'],
 [1096,1087,1173,1082,13,157,'df9858'],
 [107,97,176,104,16,160,'aaa2b4'],[366,94,427,82,16,146,'ffcc61'],
 [605,110,672,105,17,158,'eddbd0'],[847,97,904,88,17,151,'f8bd90'],
 [1093,76,1151,86,16,171,'bb8ecb'],[118,344,191,331,17,159,'b3a5a8'],
 [351,302,415,288,17,142,'95c941'],[606,343,677,326,16,146,'b6d84f'],
 [827,329,914,317,18,151,'a9d743'],[1089,340,1162,324,15,152,'d99a68'],
 [104,573,179,557,15,132,'efddd2'],[343,585,411,572,12,168,'ac6c48'],
 [596,586,666,574,13,146,'fff0ea'],[845,609,910,596,17,155,'e5d7ed'],
 [1100,598,1166,593,16,159,'e1d7d2'],[105,847,171,837,16,145,'51403c'],
 [360,843,425,828,13,139,'68544e'],[603,854,675,844,17,151,'d59151'],
 [858,858,929,847,14,164,'ad6845'],[1099,840,1168,829,13,152,'c17845'],
 [105,1086,174,1069,16,135,'ffe9cc'],[361,1079,421,1052,16,123,'fb8b99'],
 [600,1097,660,1091,17,140,'448fc8'],[869,1097,948,1070,18,142,'69bf6b'],
 [1109,1101,1175,1087,16,149,'f8e9eb'],[87,91,157,91,20,145,'efa677']
 ]
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const sheets=['pets1.png','pets2.png','maki.png'].map(src=>{
   const image=new Image()
   image.src=src
   return image
 })
 const size=250
 const between=(a,b)=>a+(b-a)*Math.random()
 function rig(host){
   const layer=document.createElement('canvas'),g=layer.getContext('2d')
   layer.width=layer.height=300
   layer.setAttribute('aria-hidden','true')
   layer.className='portrait'
   host.prepend(layer)
   let index=-1,face,source,clock,blink,look,targetX,targetY,dx,dy,delay,action,elapsed,ready
   function select(id){
     if(id===index)return
     index=id
     const [a,b,c,d,r,jaw,color]=poses[id]
     source=sheets[Math.floor(id/25)]
     const tile=id===50?250:1254/5
     const x=id%5*tile,y=Math.floor(id/5)%5*tile
     face={x,y,tile,eyes:[[a-x,b-y],[c-x,d-y]],r,jaw,color:'#'+color}
     host.classList.remove('alive')
     ready=false
     clock=dx=dy=delay=elapsed=0
     blink=between(1,2.7);look=between(.6,1.9)
     targetX=targetY=0
     action=''
   }
   function react(kind,x=0,y=0){
     if(reduced.matches)return
     action=kind
     elapsed=0
     targetX=x;targetY=y
     look=clock+.68
     delay=0
   }
   function paintEyes(closed){
     const {eyes,r,color}=face
     for(const [x,y] of eyes){
       g.save()
       g.translate(x,y)
       // Move the eye inside its socket. Leave the outline and lashes fixed.
       g.beginPath()
       g.ellipse(0,0,r*.79,r*.78,0,0,Math.PI*2)
       g.clip()
       const k=(index===50?source.width:face.tile)/size
       g.drawImage(source,face.x+(x-r)*k,face.y+(y-r)*k,2*r*k,2*r*k,-r+dx*2.2,-r+dy*1.6,2*r,2*r)
       g.restore()
       if(!closed)continue
       g.save()
       g.translate(x,y)
       g.rotate(Math.atan2(eyes[1][1]-eyes[0][1],eyes[1][0]-eyes[0][0]))
       g.scale(r,r)
       g.beginPath()
       g.ellipse(0,0,1.14,1.1,0,0,Math.PI*2)
       g.clip()
       const edge=-1.1+closed*1.24
       g.fillStyle=color
       g.fillRect(-1.2,-1.2,2.4,edge+1.2)
       g.fillRect(-1.2,1.1-.96*closed,2.4,1.2)
       g.beginPath()
       g.moveTo(-.87,edge-.09)
       g.quadraticCurveTo(0,edge+.43,.87,edge-.09)
       g.lineCap='round';g.lineWidth=.2;g.strokeStyle='#422528';g.stroke()
       g.restore()
     }
   }
   function tick(dt){
     if(!source?.naturalWidth)return
     if(reduced.matches){
       host.classList.remove('alive')
       ready=false
       return
     }
     clock+=dt;elapsed+=dt;delay-=dt
     if(delay>0)return
     if(clock>look){
       const rest=Math.abs(targetX)+Math.abs(targetY)>.2
       targetX=rest?0:between(.5,1)*(Math.random()<.5?1:-1)
       targetY=rest?0:between(-.75,.65)
       look=clock+(rest?between(1.7,4):between(.85,1.9))
     }
     if(clock>blink+.21)blink=clock+between(2.6,5.9)
     const shut=Math.max(0,Math.min(1,(clock-blink)*15,(blink+.21-clock)*10))
     const happy=action==='love'||action==='win'
     const pulse=elapsed<.48?Math.sin(elapsed/.48*Math.PI):0
     const hop=happy?pulse*(action==='love'?7:4):0
     const startled=action==='bump'?pulse:0
     delay=(shut||pulse||blink-clock<.09)?1/45:1/24
     dx+=(targetX-dx)*.21;dy+=(targetY-dy)*.21
     const breath=Math.sin(clock*(1.65+index%7*.105)+index)
     const {x,y,tile,jaw}=face
     const extent=index===50?source.width:tile
     // Neighbouring ears and tail feathers overlap two tile margins.
     const render=()=>{
       const right=index===46?15:index===43?9:0
       const left=index===47||index===26?10:0
       const width=size-left-right
       g.drawImage(source,x+left*extent/size,y,width*extent/size,extent,left,0,width,size)
     }
     g.clearRect(0,0,300,300)
     g.save()
     g.translate(25,25-hop)
     // Separate the seated body and head along the curved collar line.
     const collar=(offset)=>{
       g.moveTo(0,jaw-10+offset)
       g.quadraticCurveTo(125,jaw+14+offset,250,jaw-10+offset)
     }
     g.save()
     g.beginPath();collar(-8);g.lineTo(250,250);g.lineTo(0,250);g.clip()
     render()
     g.restore()
     g.translate(125,jaw+breath*2.15+dy*2-2*startled)
     g.rotate(dx*.054+breath*.009+startled*.055+hop*.007)
     g.translate(-125,-jaw)
     g.beginPath();collar(1);g.lineTo(250,0);g.lineTo(0,0);g.clip()
     render()
     paintEyes(Math.max(shut,action==='love'&&elapsed<.32?1:0))
     g.restore()
     if(!ready){host.classList.add('alive');ready=true}
   }
   return {select,react,tick}
 }
 const pet=rig(document.getElementById('animal')),bonus=rig(document.getElementById('maki'))
 bonus.select(50)
 function tick(dt,helper){
   const active=helper?bonus:pet
   active.tick(Math.min(dt,.1))
 }
 return {pet,tick}
})()
