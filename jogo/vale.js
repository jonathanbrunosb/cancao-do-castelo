// Coordenadas do caminho em porcentagem do palco.
const pathNodes=[[18,92],[23,68],[15,55],[31,86],[48,95],[54,60],[66,56],[61,41],[54,36],[80,36]]
const paths=[[0,1],[1,2],[0,3],[3,4],[4,5],[5,6],[5,7],[7,8],[7,9]]
const destinations=[3,6,5,8,9,2,1]
const quiet=matchMedia('(prefers-reduced-motion: reduce)')
const world='vale.png',actors='turma.png'
let walkFrame=0
// Iniciar a transferência antes da primeira visita ao vale.
for(const src of [world,actors]){const img=new Image();img.src=src}
function route(from,to){
 const q=[[from]],seen=new Set([from])
 for(const path of q){
  let k=path.at(-1)
  if(k===to)return path
  for(const e of paths)if(e.includes(k)){
   const n=e[0]===k?e[1]:e[0]
   if(!seen.has(n)){seen.add(n);q.push([...path,n])}
  }
 }
}
function team(parent){
 return [1,0,2].map((row,i)=>{
  const kid=document.createElement('div')
  kid.className='traveler'
  kid.style.cssText='position:absolute;pointer-events:none;aspect-ratio:3/4;background-size:400% 300%;background-position:100% '+row*50+'%;background-image:url('+actors+');translate:-50% -100%;filter:drop-shadow(0 3px 3px #41230b55)'
  parent.append(kid);return kid
 })
}
function pose(kids,x,y,frame=3,dir=1,scale=1){
 const size=(4.1+y*.052)*scale
 kids.forEach((kid,i)=>{
  kid.style.left=x+(i-1)*size*.61+'%'
  kid.style.top=y+(i===1?0:1)+'%'
  kid.style.width=size*[.84,1,.73][i]+'%'
  kid.style.backgroundPositionX=frame*100/3+'%'
  kid.style.transform='scaleX('+dir+')'
 })
}
function map(){
 setup(-1);art.style.backgroundImage='url('+world+')'
 let next=Math.min(state.done,4),node=state.node??0,busy=false
 if(!pathNodes[node])node=0
 repeat=()=>{say(state.done===5?'Toque no barco ou no balão!':'Vamos '+['ao jardim!','à ponte!','ao lago!','ao bosque!','ao castelo!'][next]);flash($('place'+next))}
 const kids=team(play)
 pose(kids,...pathNodes[node])
 function travel(to,arrive){
  if(busy)return
  busy=true
  let steps=route(node,to).slice(1)
  function segment(){
   if(!steps.length){
    busy=false;state.node=node;save();pose(kids,...pathNodes[node])
    if(arrive){busy=true;later(arrive,180)}return
   }
   const end=steps.shift(),[x,y]=pathNodes[node],[u,v]=pathNodes[end],start=performance.now()
   const ms=quiet.matches?0:Math.min(490,Math.hypot(x-u,(v-y)*.56)*19)
   function move(now){
    let t=ms?Math.min(1,Math.max(0,(now-start)/ms)):1
    pose(kids,x+(u-x)*t,y+(v-y)*t,[0,1,2,1][Math.floor((now-start+10)/110)%4]??1,u<x?-1:1)
    if(t<1)walkFrame=requestAnimationFrame(move)
    else{node=end;segment()}
   }
   walkFrame=requestAnimationFrame(move)
  }
  segment()
 }
 const spots=[[42,73],[69,54],[40,45],[56,26],[83,19],[23,44],[34,13]]
 spots.forEach(([x,y],i)=>{
  let bonus=i>4,done=bonus?state.stars?.[i]:i<state.done
  let b=btn('place'+i,names[i],x,y,bonus?10:14,done?'<span class="mark">✓</span>':bonus?'<span class="mark" style="background:#ad438f">★</span>':'',()=>{
   if(busy)return
   if(!bonus&&i>next){repeat();return}
   note(i);travel(destinations[i],()=>stage(i))
  },'obj '+(i===next&&state.done<5?'ring glow':''))
  b.style.zIndex=1
 })
 play.onclick=e=>{
  if(e.target!==play||busy)return
  let r=play.getBoundingClientRect(),x=(e.clientX-r.left)*100/r.width,y=(e.clientY-r.top)*100/r.height
  const distance=([u,v])=>Math.hypot(x-u,(y-v)*.56)
  travel(pathNodes.map((_,i)=>i).sort((a,b)=>distance(pathNodes[a])-distance(pathNodes[b]))[0])
 }
 if(state.done===5)say('Explore o vale com a turma!')
 else say(names[next]+' • Siga a luz!')
}
function sideQuest(s){
 setup(s)
 const l=state.level
 const p=state.side?.s===s&&state.side.level===l?state.side:{s,level:l,found:[],round:0}
 state.side=p;save()
 art.style.backgroundImage='linear-gradient(#03346655,#02244366),url('+world+')'
 art.style.backgroundSize='100% 100%,210% 210%'
 art.style.backgroundPosition=s===5?'center,0% 43%':'center,90% 0%'
 let kids=team(play);pose(kids,17,90,3,1,1.25)
 function win(){
  locked=true;state.stars??={};state.stars[s]=true;state.side=null;save()
  clearTimeout(hint);repeat=()=>say(s===5?'Todos os amigos encontraram seu par!':'Chegamos às nuvens!');repeat()
  ;[0,2,4,5,7].forEach((n,i)=>later(()=>note(n),i*140))
  btn('next','Voltar ao mapa',50,86,0,'★ Mapa ➜',map,'go')
 }
 function mix(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 if(s===5){
  let n=[2,3,4][l],pool=[0,2,4,8].slice(0,n)
  p.deck??=mix([...pool,...pool]);save()
  let first=-1,waiting=false
  const labels=['Patinho','','Abelha','','Cogumelo','','','','Flor']
  let cards=p.deck.map((value,i)=>{
   let b=btn('card'+i,'Folha '+(i+1),31+(i%n)*64/n+32/n,37+Math.floor(i/n)*31,Math.min(16,60/n),'',()=>flip(i),'obj')
   return b
  })
  function show(i,open){
   const b=cards[i],v=p.deck[i]
   b.innerHTML=pic(open?v:1)+(p.found.includes(i)?'<span class="mark">✓</span>':'')
   b.setAttribute('aria-label',open?labels[v]:'Folha '+(i+1))
  }
  function flip(i){
   if(locked||waiting||i===first||p.found.includes(i))return
   show(i,true);note(p.deck[i]);flash(cards[i])
   if(first<0){first=i;return}
   if(p.deck[first]===p.deck[i]){
    p.found.push(first,i);show(first,true);show(i,true);first=-1;save()
    if(p.found.length===n*2)win()
    else say('Um par de '+['patinhos','','abelhas','','cogumelos','','','','flores'][p.deck[i]]+'!')
   }else{
    waiting=true;later(()=>{show(i,!l);show(first,!l);first=-1;waiting=false},1050)
   }
  }
  cards.forEach((_,i)=>show(i,true))
  repeat=()=>{if(waiting)return;say('Encontre dois amigos iguais!');cards.forEach((b,i)=>{if(!p.found.includes(i)&&i!==first){show(i,true);if(l)later(()=>{if(!waiting&&first!==i&&!p.found.includes(i))show(i,false)},l===1?2800:1800)}})}
  repeat()
 }else{
  const rounds=[2,3,4][l]
  let gondola=document.createElement('div')
  gondola.style.cssText='position:absolute;width:23%;height:39%;left:5%;transition:top .8s ease'
  gondola.innerHTML='<svg viewBox="0 0 160 168" width="100%" height="100%"><path fill="#fc425d" stroke="#fff3ca" stroke-width="3" d="M65 117C-8 55 28 3 80 3S168 55 95 117Z"/><path fill="#ffc346" d="M71 117Q14 14 80 4Q146 14 89 117Z"/><path fill="#00aec9" d="M77 117Q50 17 80 4Q110 17 83 117Z"/><path stroke="#774027" stroke-width="4" d="M65 116L70 138M95 116L90 138"/><path fill="#d38432" stroke="#ffda74" stroke-width="4" d="M58 136H102L96 160H64Z"/></svg>'
  play.append(gondola)
  function round(){
   gondola.style.top=(36-p.round*23/rounds)+'%'
   if(p.round===rounds)return win()
   let biggest=p.round%2===0,order=mix(l?[0,1,2]:[0,2]),target
   const txt=biggest?'Toque no maior balão!':'Toque no menor balão!'
   order.forEach((size,i)=>{
    const correct=size===(biggest?2:0)
    let b=btn('air'+i,['Pequeno','Médio','Grande'][size],l?39+i*23:48+i*30,53,22,gondola.innerHTML,()=>{
     if(locked)return
     note([2,4,6][size]);flash(b)
     if(!correct){target.classList.add('glow');say(txt);return}
     locked=true;p.round++;save();clearTimeout(hint)
     b.animate([{transform:'translateY(0)'},{transform:'translateY(-110%)',opacity:0}],{duration:600})
     later(()=>{play.querySelectorAll('.air').forEach(x=>x.remove());locked=false;round()},650)
    },'obj air')
    b.firstChild.style.width=[44,70,100][size]+'%';b.firstChild.style.overflow='visible'
    if(correct)target=b
   })
   repeat=()=>{say(txt);target.classList.add('glow')};say(txt);hint=setTimeout(()=>target.classList.add('glow'),l?4500:1000)
  }
  round()
 }
}
