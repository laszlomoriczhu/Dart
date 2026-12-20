// Rudi keringője • Johann Strauss II, op. 314 (1867), játékzenei átirat
const waltz=new Audio('Zenek/04.wav')
waltz.loop=true
waltz.volume=.32
let ac,effects
function unlock(){
  if(!window.AudioContext)return
  if(!ac){
    ac=new AudioContext()
    effects=ac.createGain()
    effects.connect(ac.destination)
    effects.gain.value=prefs.fx?1:0
  }
  if(ac.state==='suspended')ac.resume().catch(()=>{})
  if(waltz.paused&&mode==='active')music()
}
function music(){
  if(effects)effects.gain.value=prefs.fx?1:0
  if(!prefs.music||mode!=='active'||document.hidden)waltz.pause()
  else if(waltz.paused)waltz.play().catch(()=>{})
}
function chirp(from,to,duration,volume,delay=0,bus=effects,type='sine'){
  const t=ac.currentTime+delay,voice=ac.createOscillator(),gain=ac.createGain()
  voice.type=type
  voice.frequency.setValueAtTime(from,t)
  voice.frequency.exponentialRampToValueAtTime(to,t+duration)
  gain.gain.setValueAtTime(.0001,t)
  gain.gain.linearRampToValueAtTime(volume,t+.012)
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
  voice.connect(gain).connect(bus)
  voice.start(t);voice.stop(t+duration+.01)
}
function fx(kind){
  if(!ac||!prefs.fx)return
  if(kind==='oops')chirp(265,79,.24,.14,0,effects,'triangle')
  else if(kind==='win'){
    for(let i=0;i<18;i++)chirp(350+Math.random()*800,90,.085,.044,Math.random()*.65)
    const f=[740,430,900,570,630][state.level%5]
    chirp(f*.65,f,.14,.07,.63)
    chirp(f,f*.51,.32,.76e-1,.76)
  }else if(kind==='go'){
    chirp(460,1200,.145,.05)
    chirp(710,1500,.1,.027,.05)
  }else chirp(680,330,.09,.07)
}
