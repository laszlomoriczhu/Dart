// Paths run tail to head. Each unit grid cell belongs to at most one path.
function randomFor(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
const dirs=[[1,0],[0,1],[-1,0],[0,-1]]
function ray(path,n){
  const [x,y]=path.at(-1),[u,v]=path.at(-2),dx=x-u,dy=y-v, cells=[]
  for(let i=x+dx,j=y+dy;i>=0&&j>=0&&i<n&&j<n;i+=dx,j+=dy) cells.push(j*n+i)
  return cells
}
function analyze(b){
  const {n,paths,r}=b,mid=n>>1,owner=new Int16Array(n*n).fill(-1)
  for(let y=mid-r;y<=mid+r;y++)for(let x=mid-r;x<=mid+r;x++) owner[y*n+x]=-2
  paths.forEach((p,i)=>p.forEach(([x,y])=>{
    if(owner[y*n+x]!==-1)throw Error('Átfedés')
    owner[y*n+x]=i
  }))
  const routes=paths.map(p=>ray(p,n).map(k=>owner[k]))
  const done=new Set([-1])
  const order=[]
  while(order.length<paths.length){
    const i=routes.findIndex((a,i)=>!done.has(i)&&a.every(j=>done.has(j)))
    if(i<0) throw Error('Nincs megoldás')
    done.add(i)
    order.push(i)
  }
  return {...b,routes,order}
}
function makeBoard(level,seed){
  const rand=randomFor(seed),pick=a=>a[Math.floor(rand()*a.length)]
  if(level===1){
    const paths=[
      [[1,2],[1,1],[1,0]],[[3,1],[4,1],[5,1],[6,1]],[[8,2],[8,1],[9,1],[10,1]],
      [[2,3],[2,4],[1,4],[0,4]],[[8,3],[8,4],[8,5],[8,6]],
      [[0,6],[1,6],[2,6],[2,7]],[[4,8],[3,8],[2,8],[1,8],[0,8]],
      [[1,10],[2,10],[3,10],[4,10]],[[6,8],[6,9],[6,10]],
      [[10,7],[10,8],[9,8],[8,8]]
    ]
    // Vary the easy paths while keeping their heads and exits fixed.
    if(rand()<.5)paths[0].unshift([0,2])
    if(rand()<.5)paths[1].unshift([3,0])
    if(rand()<.5)paths[7].shift()
    if(rand()<.5)paths[9].unshift([10,6])
    const rot=Math.floor(rand()*4),flip=rand()<.5
    for(const p of paths){
      for(const pt of p){
        if(flip)pt[0]=10-pt[0]
        for(let i=0;i<rot;i++)[pt[0],pt[1]]=[10-pt[1],pt[0]]
      }
    }
    return analyze({n:11,r:1,paths})
  }
  const count=10+3*(level-1)+Math.floor(Math.min(20,level-1)*.6)
  const size=5.8+Math.min(level,30)*.22
  for(let attempt=0;;attempt++){
    const m=Math.ceil(Math.sqrt(count*size+36)/2)+Math.floor(attempt/4),n=m*2+1
    const r=Math.max(1,Math.round(n*.075)),used=new Uint8Array(n*n),paths=[]
    for(let y=m-r;y<=m+r;y++)for(let x=m-r;x<=m+r;x++)used[y*n+x]=1
    const free=(x,y)=>x>=0&&x<n&&y>=0&&y<n&&!used[y*n+x]
    // Build backwards. A new head has a clear exit past every older path.
    for(let i=0;i<count;i++){
      const options=[]
      for(let d=0;d<4;d++){
        const [dx,dy]=dirs[d]
        for(let lane=0;lane<n;lane++){
          let x=dx?m+dx*m:lane,y=dy?m+dy*m:lane
          for(let depth=0;free(x,y)&&free(x-dx,y-dy);depth++,x-=dx,y-=dy){
            options.push([x,y,d,depth])
          }
        }
      }
      if(!options.length)break
      let start=pick(options)
      // Prefer interior heads so later paths block earlier ones.
      for(let t=0;t<Math.min(5,level/4);t++){
        const a=pick(options)
        if(a[3]>start[3])start=a
      }
      const [hx,hy,d]=start,[dx,dy]=dirs[d]
      const path=[[hx,hy]],target=Math.round(2+rand()**1.5*(size*1.65-2))
      used[hy*n+hx]=1
      let x=hx,y=hy,dir=(d+2)%4
      for(let k=1;k<target;k++){
        const choices=[]
        for(let j=0;j<4;j++){
          const [a,b]=dirs[j],u=x+a,v=y+b
          if(!free(u,v)||(u-hx)*dx+(v-hy)*dy>0&&(u-hx)*dy===(v-hy)*dx)continue
          if(k===1&&dir!==j)continue
          choices.push(j)
        }
        if(!choices.length)break
        if(!choices.includes(dir)||rand()<Math.min(.55,.08+level*.019)) dir=pick(choices)
        x+=dirs[dir][0];y+=dirs[dir][1]
        used[y*n+x]=1
        path.unshift([x,y])
      }
      paths.push(path)
    }
    if(paths.length!==count)continue
    // Fill gaps without obstructing the exit of a path removed earlier.
    const limit=new Int16Array(n*n).fill(-1)
    paths.forEach((p,i)=>{for(const k of ray(p,n))limit[k]=i})
    for(let pass=0;pass<Math.min(level,16);pass++){
      let changed=false
      paths.forEach((p,i)=>{
        const [x,y]=p[0]
        const choices=dirs.map(([a,b])=>[x+a,y+b]).filter(([a,b])=>free(a,b)&&limit[b*n+a]<i)
        if(!choices.length)return
        const [a,b]=pick(choices)
        used[b*n+a]=1
        p.unshift([a,b])
        changed=true
      })
      if(!changed)break
    }
    return analyze({n,r,paths})
  }
}
