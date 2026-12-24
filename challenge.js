// Version 2 builds in reverse escape order. An arrow can block earlier
// arrows, but its own ray must avoid every occupied square, including itself.
function weave(level,seed){
 const random=randomFor(seed), count=10+3*(level-1)+Math.floor(Math.min(20,level-1)*.6)
 const goal=level<=6?6:level<=11?5:level<=18?4:level<25?3:level<39?2:1
 const h=(level-1)/49
 const m=Math.ceil(Math.sqrt(count*(6+6.6*Math.min(1,h*1.6))+24)/2),n=2*m+1,r=Math.max(1,Math.round(n*.075))
 const paths=[],used=new Uint8Array(n*n),limit=new Int16Array(n*n).fill(-1)
 const steps=[1,n,-1,-n],x=k=>k%n,y=k=>Math.floor(k/n)
 const adj=(a,b)=>a>=0&&a<n*n&&Math.abs(x(a)-x(b))<=1
 for(let j=m-r;j<=m+r;j++)for(let i=m-r;i<=m+r;i++)used[j*n+i]=1
 const lanes=steps.map((s,d)=>Array.from({length:n},(_,i)=>[i*n+n-1,n*(n-1)+i,i*n,i][d]))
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
   for(let d=0;d<4;d++){
     const step=steps[d]
     for(const edge of lanes[d]){
       for(let k=edge,depth=0;depth<n-1&&!used[k]&&!used[k-step];k-=step,depth++){
         if(!depth)continue
         const hit=Math.max(value[k],value[k-step])
         const straight=aligned[k]===d||aligned[k-step]===d
         const score=random()+(hit>0&&frontier.size>=goal?5:0)-(straight?3.2+h*.6:0)+rank[k]+weight[depth]+hit*(.02+Math.min(h*1.4,1)*1.25)
         if(score>best){best=score;head=k;dir=d;length=depth}
       }
     }
   }
   if(head===undefined)return null
   const line=[]
   for(let j=1;j<=length;j++){
     const k=head+j*steps[dir]
     limit[k]=i;aligned[k]=dir
     line.push(k)
   }
   const path=[head,head-steps[dir]]
   used[path[0]]=used[path[1]]=1
   let last=(dir+2)%4
   const target=2+Math.floor(random()**1.4*(3-h*2.35))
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
   const budget=Math.floor(6+35*i/count)
   for(let j=0;j<3&&frontier.size>=goal;j++){
     const target=new Set()
     for(const other of frontier.values())for(const k of other)if(!used[k])target.add(k)
     const from=new Int16Array(n*n).fill(-1),q=[path.at(-1)]
     let end
     for(let t=0;t<q.length&&end===undefined;t++){
       for(const s of steps){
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
 // Grow tails and insert U turns only in cells allowed by the reverse order.
 for(let pass=0;pass<Math.min(level,14);pass++){
   let change=false
   paths.forEach((p,i)=>{
     const free=k=>!used[k]&&limit[k]<i
     const tail=p[0]
     const a=steps.map(s=>tail+s).filter(k=>adj(k,tail)&&free(k))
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
 return analyze({n,r,paths:paths.map(p=>p.map(k=>[x(k),y(k)]))})
}

// Simulate first, last and middle choices from the available moves.
function measure(b){
 const {routes,paths,n}=b,N=paths.length
 const dependencies=routes.map(a=>[...new Set(a.filter(k=>k>=0))])
 const unlocks=paths.map(()=>[]),depth=[],opens=[]
 let bends=0,far=0,multi=0,edge=0
 paths.forEach((p,i)=>{
   for(let j=2;j<p.length;j++)if(p[j-2][0]!==p[j][0]&&p[j-2][1]!==p[j][1])bends++
   for(const k of dependencies[i])unlocks[k].push(i)
   if(dependencies[i].length>1)multi++
   if(routes[i].findIndex(x=>x>=0)>=2)far++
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
// The score combines absolute workload with branching, visual search
// and depth. Adjacent levels use disjoint calibrated score intervals.
function difficulty(b,m){
 const N=b.paths.length
 return .21*N+.24*m.depth+.12*m.forced+1.55*m.bends+
  N*(.27*m.far+.052*m.multi+.055*m.travel-.035*m.burst)+
  5/m.choices+2/m.initial-.1*m.peak-.2*m.edge
}
function limits(l){
 if(l<=5)return [5,6]
 if(l<=10)return [4,5]
 if(l<=15)return [3,5]
 if(l<=25)return [l<23?3:2,4]
 if(l<=40)return [l<36?2:1,3]
 return [1,2]
}
function grade(level,b){
 const m=measure(b),[low,high]=limits(level)
 const target=[0,5,9,11.5,13.6,15.7,18.3,20.5,23,24.8,26.6,28.5,31,33,35,37,39.4,41,43.6,46,48.5,51,53,55,57,59,61,63,65,67,69,70.7,72.4,74,75.6,77.2,78.8,80.4,82,84,86.5,88.8,90.4,92,93.6,95.2,96.8,98.4,100,101.6,104]
 const raw=difficulty(b,m)
 const accepted=m.initial>=low&&m.initial<=high&&
   raw>=(target[level-1]+target[level])/2&&
   raw<(level===50?Infinity:(target[level]+target[level+1])/2)&&
   m.depth>=level&&m.choices<=4.6-.042*level&&m.far*b.paths.length>=level*.32
 return {accepted,score:Math.min(100,Math.max(1,Math.round(raw-4))),...m}
}
// Fresh candidates have priority. A pre-screened candidate bounds work on
// phones even for levels where only a few percent of layouts qualify.
function newLayout(level,seed){
 if(level===1)return undefined // Retain the ten-arrow tutorial.
 const rand=randomFor(seed)
 const options=verifiedSeeds[level]
 const backup=options[Math.floor(rand()*options.length)]
 const seeds=[rand()*4294967296,rand()*4294967296,backup]
 let chosen,quality=-Infinity
 for(const candidate of seeds){
   const b=weave(level,candidate)
   if(!b)continue
   const m=grade(level,b)
   if(!m.accepted)continue
   const merit=m.travel+m.far+m.fill*.4-m.burst-m.peak*.015+(candidate===backup?0:1)
   if(merit>quality){chosen=b;quality=merit}
 }
 if(!chosen)throw Error('Nincs ellenőrzött pálya.')
 const {n,r,paths}=chosen,rotation=Math.floor(rand()*4),mirror=rand()<.5
 for(const p of paths)for(const pt of p){
   if(mirror)pt[0]=n-1-pt[0]
   for(let j=0;j<rotation;j++)[pt[0],pt[1]]=[n-1-pt[1],pt[0]]
 }
 // Save the actual geometry. Replays never have to repeat the search.
 return {n,r,paths}
}

