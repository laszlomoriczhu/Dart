// Unit grid edges intersect only at endpoints or at a shared diagonal midpoint.
// A second plane stores the centre of each unit square by its top-left corner.
function crossing(a,b,n){
 return n*n+Math.min(a%n,b%n)+n*Math.floor(Math.min(a,b)/n)
}
function inspectLayout(layout){
 const {n,r,paths}=layout,m=n>>1
 const owner=new Int16Array(2*n*n).fill(-1)
 function occupy(k,i){
   if(owner[k]!==-1)throw Error('Átfedő nyilak')
   owner[k]=i
 }
 for(let y=m-r;y<=m+r;y++)for(let x=m-r;x<=m+r;x++)owner[y*n+x]=-2
 paths.forEach((p,i)=>{
   p.forEach(([x,y],j)=>{
     const k=y*n+x
     occupy(k,i)
     if(j){
       const [a,b]=p[j-1]
       if(a!==x&&b!==y)occupy(crossing(b*n+a,k,n),i)
     }
   })
 })
 const distances=[],order=[]
 const routes=paths.map((p,i)=>{
   const [x,y]=p.at(-1),[a,b]=p.at(-2),dx=x-a,dy=y-b
   const ray=[],lengths=[]
   for(let j=1,u=x+dx,v=y+dy;u>=0&&u<n&&v>=0&&v<n;j++,u+=dx,v+=dy){
     const k=v*n+u
     if(dx&&dy){
       const other=owner[crossing(k,k-dx-dy*n,n)]
       if(other!==-1){ray.push(other);lengths.push(j-.5)}
     }
     ray.push(owner[k]);lengths.push(j)
   }
   distances.push(lengths)
   return ray
 })
 const done=new Set([-1])
 while(order.length<paths.length){
   const id=routes.findIndex((a,i)=>!done.has(i)&&a.every(k=>done.has(k)))
   if(id<0)throw Error('Tiltott útvonal')
   done.add(id);order.push(id)
 }
 return {...layout,routes,distances,order}
}
function diagonalRate(l){
 const curve=[[3,0],[4,.06],[5,.10],[8,.15],[10,.20],[15,.25],[20,.30],[25,.35],[30,.40],[40,.45],[50,.50]]
 for(let j=1;j<curve.length;j++){
  const [a,b]=curve[j-1],[c,d]=curve[j]
  if(l<=c)return l<=3?0:b+(d-b)*(l-a)/(c-a)
 }
}
function openingRange(l){
 if(l===2)return [5,6]
 if(l<=5)return [4,5]
 if(l<=10)return [3,4]
 if(l<=20)return [2,3]
 if(l<=25)return [2,2]
 if(l===30||l===50)return [1,1]
 return [1,2]
}
// Version 3 builds in reverse escape order. An arrow can block earlier
// arrows, but its own ray must avoid every occupied square, including itself.
function octo(level,seed){
 const random=randomFor(seed), count=10+3*(level-1)+Math.floor(Math.min(20,level-1)*.6)
 const [low,high]=openingRange(level)
 const goal=level%5===0?low:high
 const h=Math.min(1,(level-1)/31)
 const quota=Math.round(count*diagonalRate(level))
 const heads=Math.round(quota*(level<6?1:.54))
 const offset=random()
 const m=Math.ceil(Math.sqrt(count*(6+6.6*Math.min(1,h*1.6)+Math.max(0,level-30)*.22)+24)/2),n=2*m+1,r=Math.max(1,Math.round(n*.075))
 const paths=[],used=new Uint8Array(2*n*n),limit=new Int16Array(2*n*n).fill(-1)
 const steps=[1,n,-1,-n,n+1,n-1,-n-1,1-n],x=k=>k%n,y=k=>Math.floor(k/n)
 const adj=(a,b)=>a>=0&&a<n*n&&Math.abs(x(a)-x(b))<=1
 for(let j=m-r;j<=m+r;j++)for(let i=m-r;i<=m+r;i++)used[j*n+i]=1
 // Reserve the four half-grid points at the corners of the animal box.
 for(const a of [m-r-1,m+r])for(const b of [m-r-1,m+r])used[n*n+b*n+a]=1
 const lanes=steps.map(s=>{
   const starts=[]
   for(let k=0;k<n*n;k++)if(!adj(k+s,k))starts.push(k)
   return starts
 })
 // Prefer deeper heads, varied orientations and intersections with
 // currently free rays, especially the previous arrow's ray.
 const aligned=new Int8Array(n*n).fill(-1)
 const rank=new Float64Array(n*n),weight=new Float64Array(n)
 for(let k=0;k<n*n;k++)rank[k]=.5*Math.min(5,x(k),y(k),n-1-x(k),n-1-y(k))
 for(let i=0;i<n;i++)weight[i]=(1+h)*Math.min(1,i/6)+.13*i+Math.min(i,3)*.65
 const frontier=new Map(),value=new Float32Array(n*n)
 for(let i=0;i<count;i++){
   value.fill(0)
   for(const [id,line] of frontier){
     for(let j=0;j<line.length;j++){
       const k=line[j]
       if(!used[k])value[k]+=1+Math.min(1,j/7)*.7+(id===i-1?2.45:0)
     }
   }
   let best=-Infinity,head,dir,length
   const diagonal=Math.floor((i+1)*heads/count+offset)>Math.floor(i*heads/count+offset)
   for(let d=diagonal?4:0;d<(diagonal?8:4);d++){
     const step=steps[d]
     for(const edge of lanes[d]){
       for(let k=edge,depth=0;adj(k-step,k)&&!used[k]&&!used[k-step];k-=step,depth++){
         if(diagonal&&used[crossing(k,k-step,n)])break
         if(!depth)continue
         const hit=Math.max(value[k],value[k-step])
         const straight=aligned[k]===d||aligned[k-step]===d
         const score=random()+(hit>0&&frontier.size>=goal?7:0)-(straight?3.2+h*.6:0)+rank[k]+weight[depth]+hit*(.02+Math.min(h*1.4,1)*1.25)
         if(score>best){best=score;head=k;dir=d;length=depth}
       }
     }
   }
   if(head===undefined)return null
   const line=[]
   for(let j=1;j<=length;j++){
     const k=head+j*steps[dir]
     if(diagonal){
       const mid=crossing(k,k-steps[dir],n)
       limit[mid]=i;line.push(mid)
     }
     limit[k]=i;aligned[k]=dir
     line.push(k)
   }
   const path=[head,head-steps[dir]]
   used[path[0]]=used[path[1]]=1
   if(diagonal)used[crossing(path[0],path[1],n)]=1
   let last=diagonal?-1:(dir+2)%4
   const target=diagonal&&level<6?2:2+Math.floor(random()**1.4*(3-h*2.35))
   for(let j=2;j<target;j++){
     const k=path.at(-1)
     let next,high=-1
     for(let a=0;a<4;a++){
       const v=k+steps[a]
       if(!adj(v,k)||used[v]||limit[v]===i)continue
       const score=random()+Math.min(1,value[v])*.22+.35*Math.min(6,x(v),y(v),n-1-x(v),n-1-y(v))+(a===last ? .57-h*.58 : 0)
       if(score>high){high=score;next=a}
     }
     if(next===undefined)break
     last=next
     path.push(k+steps[next]);used[path.at(-1)]=1
   }
   for(const [id,ray] of frontier)if(ray.some(k=>used[k]))frontier.delete(id)
   // Extend the tail to intercept another exposed exit.
   const budget=Math.floor(10+55*i/count)
   for(let j=0;j<3&&frontier.size>=goal;j++){
     const target=new Set()
     for(const other of frontier.values())for(const k of other)if(!used[k])target.add(k)
     const from=new Int16Array(n*n).fill(-1),q=[path.at(-1)]
     let end
     for(let t=0;t<q.length&&end===undefined;t++){
       for(let dir=0;dir<4;dir++){
         const s=steps[dir]
         const v=q[t]+s
         if(!adj(v,q[t])||from[v]>=0||used[v]||limit[v]===i)continue
         from[v]=q[t];q.push(v)
         if(target.has(v)){end=v;break}
       }
     }
     if(end===undefined)break
     const extra=[]
     for(let k=end;k!==path.at(-1);k=from[k])extra.push(k)
     if(extra.length>budget)break
     for(const k of extra.reverse()){path.push(k);used[k]=1}
     for(const [id,ray] of frontier)if(ray.some(k=>used[k]))frontier.delete(id)
   }
   frontier.set(i,line)
   paths.push(path.reverse())
 }
 // Add recognisable open triangles, staircases and coils in unused pockets.
 // Templates grow outwards from the tail, in any rotation or reflection.
 const special=new Set()
 let total=heads,triangles=0,stairs=0,coils=0
 function extend(i,pattern){
   const p=paths[i],start=Math.floor(random()*8)
   for(let j=0;j<8;j++){
     const t=(start+j)%8,a=steps[t%4],b=steps[(t+(t<4?1:3))%4]
     const extra=[],centres=[]
     let k=p[0]
     for(const [u,v] of pattern){
       const next=k+a*u+b*v
       if(!adj(next,k)||used[next]||limit[next]>=i)break
       if(u&&v){
         const mid=crossing(k,next,n)
         if(used[mid]||limit[mid]>=i)break
         centres.push(mid)
       }
       extra.push(next);k=next
     }
     if(extra.length!==pattern.length)continue
     for(const v of [...extra,...centres])used[v]=1
     p.unshift(...extra.reverse());special.add(i);return true
   }
   return false
 }
 const right=[1,0],down=[0,1],up=[0,-1],left=[-1,0],slant=[-1,-1]
 const coil=[right,right,right,down,down,down,left,left,left,up,up,right,right,down,left]
 const triangle=[right,right,right,down,down,down,slant,slant]
 const staircase=[right,down,right,down,right,down]
 const sloped=p=>Math.abs(p.at(-1)-p.at(-2))!==n&&Math.abs(p.at(-1)-p.at(-2))!==1
 for(let i=count-1;i>=0&&level>=8;i--){
   const diagonal=sloped(paths[i])
   if(level>=18&&coils<Math.floor(level/15)&&extend(i,coil)){coils++;continue}
   if(level>=10&&triangles<Math.ceil(level/9)&&(diagonal||total<quota)&&extend(i,triangle)){
     triangles++;if(!diagonal)total++
     continue
   }
   if(stairs<Math.ceil(level/8)&&extend(i,staircase))stairs++
 }
 // Grow tails and insert U turns only in cells allowed by the reverse order.
 for(let pass=0;pass<Math.min(level,14);pass++){
   let change=false
   paths.forEach((p,i)=>{
     if(special.has(i)||level<6&&sloped(p))return
     const free=k=>!used[k]&&limit[k]<i
     const tail=p[0]
     const a=steps.slice(0,4).map(s=>tail+s).filter(k=>adj(k,tail)&&free(k))
     if(a.length){
       const k=a[Math.floor(random()*a.length)]
       used[k]=1;p.unshift(k);change=true
     }
     if(random()>h*1.15||pass>6)return
     for(let j=1;j<p.length-1;j++){
       const u=p[j-1],v=p[j]
       const off=Math.abs(v-u)===1?n:1
       for(const s of [off,-off]){
         if(adj(u+s,u)&&adj(v+s,v)&&free(u+s)&&free(v+s)){
           used[u+s]=used[v+s]=1;p.splice(j,0,u+s,v+s);change=true;return
         }
       }
     }
   })
   if(!change)break
 }
 // Chamfer corners, favouring long paths, without removing a blocking cell.
 const candidates=paths.map((p,i)=>({i,rank:random()+Math.min(12,p.length)*.07}))
 candidates.sort((a,b)=>b.rank-a.rank)
 for(const {i} of candidates){
   if(special.has(i))continue
   const p=paths[i],hasHead=sloped(p)
   if(!hasHead&&total>=quota)continue
   if(hasHead&&level<8)continue
   let changed=false
   for(let j=p.length-3;j>=1;j--){
     const u=p[j-1],v=p[j+1],k=p[j]
     if(Math.abs(x(u)-x(v))!==1||Math.abs(y(u)-y(v))!==1||limit[k]>=0)continue
     const mid=crossing(u,v,n)
     if(used[mid]||limit[mid]>=i)continue
     used[mid]=1;p.splice(j,1);changed=true
     if(level<12||random()>.25+h*.6)break
   }
   if(changed&&!hasHead)total++
 }
 // Lengthen slanted tails through empty space. Reserved exit rays stay
 // untouched, so this cannot change the blocker graph of a tested board.
 if(level>=12)for(let i=0;i<paths.length;i++){
   const p=paths[i]
   if(special.has(i)||!p.some((k,j)=>j&&x(k)!==x(p[j-1])&&y(k)!==y(p[j-1])))continue
   let longest=[]
   for(const step of steps.slice(4)){
     const run=[]
     let a=p[0]
     if((x(a)-x(p[1]))*(x(a+step)-x(a))+(y(a)-y(p[1]))*(y(a+step)-y(a))<0)continue
     for(let t=0;t<Math.min(6,2+Math.floor(level/10));t++){
       const b=a+step,mid=crossing(a,b,n)
       if(!adj(b,a)||used[b]||used[mid]||limit[b]>=0||limit[mid]>=0)break
       run.push(b);a=b
     }
     if(run.length>longest.length)longest=run
   }
   if(longest.length>=2)for(const k of longest){
     used[k]=used[crossing(p[0],k,n)]=1
     p.unshift(k)
   }
 }
 return inspectLayout({version:3,triangles,coils,stairs,total,n,r,paths:paths.map(p=>p.map(k=>[x(k),y(k)]))})
}

function measure(b){
 const {routes,paths,n}=b,N=paths.length
 const dependencies=routes.map(a=>[...new Set(a.filter(k=>k>=0))])
 const unlocks=paths.map(()=>[]),depth=[],opens=[]
 let bends=0,far=0,multi=0,edge=0
 paths.forEach((p,i)=>{
   for(let j=2;j<p.length;j++)if(2*p[j-1][0]!==p[j-2][0]+p[j][0]||2*p[j-1][1]!==p[j-2][1]+p[j][1])bends++
   for(const k of dependencies[i])unlocks[k].push(i)
   if(dependencies[i].length>1)multi++
   if(b.distances[i][routes[i].findIndex(x=>x>=0)]>=3)far++
   if(!routes[i].length)edge++
 })
 for(const i of b.order)depth[i]=1+Math.max(0,...dependencies[i].map(k=>depth[k]))
 let choices=0,forced=0,travel=0,peak=0
 for(let run=0;run<3;run++){
   const remaining=dependencies.map(a=>a.length),free=[]
   remaining.forEach((a,i)=>{if(!a)free.push(i)})
   let last
   for(let j=0;j<N;j++){
     choices+=free.length
     if(free.length===1)forced++
     peak=Math.max(peak,free.length)
     const idx=run===0?0:run===1?free.length-1:Math.floor(free.length/2)
     const i=free.splice(idx,1)[0],head=paths[i].at(-1)
     if(last)travel+=Math.hypot(head[0]-last[0],head[1]-last[1])/n
     last=head
     let opened=0
     for(const k of unlocks[i])if(!--remaining[k]){free.push(k);opened++}
     opens.push(opened)
   }
 }
 return {initial:dependencies.filter(a=>!a.length).length,choices:choices/(3*N),forced:forced/3,depth:Math.max(...depth),bends:bends/N,far:far/N,multi:multi/N,travel:travel/(3*N),edge,peak,burst:opens.filter(v=>v>1).length/(3*N),fill:paths.flat().length/n**2}
}
// More constrained first moves, deeper chains and more forced moves
// earn preference. Every fifth stage also favours its featured shape.
function rateStage(l,b){
 const m=measure(b),[lo,hi]=openingRange(l),n=b.paths.length
 const challenge=l%5===0
 const crosses=b.distances.filter(line=>line.some(t=>!Number.isInteger(t))).length
 const accepted=m.initial>=lo&&m.initial<=hi&&b.total===Math.round(n*diagonalRate(l))&&
   m.depth>=n*(l<5 ? .22 : l<10 ? .35 : l<15 ? .49 : l<25 ? .58 : .65)&&
   m.choices<=(l<5?4.5:l<10?3.7:l<15?2.95:challenge?1.95:2.4)&&
   (l<8||b.stairs>0)&&(l<10||b.triangles>0)&&(l<18||b.coils>0)&&
   (l<20||crosses>0)
 const raw=m.depth*.32+m.forced*.13+n*(.15+m.far*.23+m.multi*.06+m.travel*.05-m.burst*.05)
   +m.bends*1.6+4/m.choices+2/m.initial-.14*m.peak+b.total*.32+crosses*.12
 const feature=({5:m.far,10:b.triangles+b.stairs,15:m.bends,20:crosses,25:m.depth/n,
   30:m.forced/n,35:b.coils,40:m.multi,45:m.bends,50:m.depth/n})[l]||0
 return {...m,score:Math.min(100,Math.max(1,Math.round(raw/1.6))),accepted,crosses,rank:raw+feature*.8}
}

function newLayout(level,seed){
 if(level===1)return undefined
 const rand=randomFor(seed),bank=verifiedSeeds[level]
 const backup=bank[Math.floor(rand()*bank.length)]
 let winner,best=-Infinity
 // Compare a new candidate with a qualified one. Limit search on phones.
 for(const s of [rand()*4294967296,backup]){
   const b=octo(level,s)
   if(!b)continue
   const m=rateStage(level,b)
   if(m.accepted&&m.rank>best){winner=b;best=m.rank}
 }
 if(!winner)throw Error('Nincs megfelelő pálya.')
 const {version,n,r,paths,triangles,coils,stairs,total}=winner
 const rotation=Math.floor(rand()*4),mirror=rand()<.5
 for(const p of paths)for(const pt of p){
   if(mirror)pt[0]=n-1-pt[0]
   for(let j=0;j<rotation;j++)[pt[0],pt[1]]=[n-1-pt[1],pt[0]]
 }
 return {version,n,r,paths,triangles,coils,stairs,total}
}

