/* The logo intro, once per visit, about three seconds: the head pops in, the dot drops onto it, bounces across the letters to its place
   on the "i", then the logo flies to the nav as the headline comes in. Any tap, scroll or key skips it. */
(()=>{
const panel=document.getElementById('arrival'),nav=document.querySelector('.nav-logo')
const root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)')
let run=0,timer
function stop(){
 run++;clearTimeout(timer);panel.hidden=true;panel.replaceChildren();root.classList.remove('landing');nav.style.visibility=''
}
function launch(){play().catch(stop)}

async function play(){
 stop()
 if(reduce.matches || root.classList.contains('gate-skip'))return
 const id=run
 root.classList.add('landing');panel.hidden=false;panel.style.background='#fcf8ed'
 timer=setTimeout(stop,5500)
 const group=document.createElement('div')
 group.className='signature'
 group.innerHTML=nav.innerHTML.replaceAll('dropcolor','introAmber')
 const name=group.querySelector('span'),head=group.querySelector('img'),dot=group.querySelector('svg')
 const style=getComputedStyle(nav),type=getComputedStyle(nav.querySelector('span'))
 Object.assign(group.style,{gap:style.columnGap,fontFamily:type.fontFamily,fontWeight:type.fontWeight,fontSize:type.fontSize,lineHeight:type.lineHeight,letterSpacing:type.letterSpacing})
 group.style.visibility='hidden';panel.append(group)
 
 await Promise.race([Promise.all([head.decode(),document.fonts.ready]),new Promise(r=>setTimeout(r,500))])
 if(id!==run)return
 const size=Math.min(3.1,(innerWidth-65)/group.offsetWidth)
 group.style.transform='scale('+size+')'
 const center=e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}
 let [hx,hy]=center(head),[dx,dy]=center(dot)
 const bead=dot.cloneNode(true)
 bead.innerHTML=bead.innerHTML.replaceAll('introAmber','movingAmber');bead.classList.add('bead')
 panel.append(bead)
 const w=dot.getBoundingClientRect().width
 Object.assign(bead.style,{width:w+'px',height:w+'px',left:dx-w/2+'px',top:dy-w/2+'px'})
 dot.style.opacity=0;group.style.visibility='visible'
 const ease='cubic-bezier(.22,.78,.2,1)',anim=(el,frames,duration,delay=0,easing=ease)=>el.animate(frames,{duration,delay,easing,fill:'both'})
 const keys=[]
 function point(time,x,y,s=1,sy=s,opacity=1,rot=0){
 keys.push({time,opacity,transform:'translate('+(x-dx)+'px,'+(y-dy)+'px) rotate('+rot+'deg) scale('+s+','+sy+')'})
 }
 function hop(t,len,x,y,height,scale){
 const a=keys.at(-1).p
 for(let i=1;i<=32;i++){
 const f=i/32
 point(t+len*f,a[0]+(x-a[0])*f,a[1]+(y-a[1])*f-4*height*size*f*(1-f),a[2]+(scale-a[2])*f)
 }
 }
 function origin(t,x,y,s){point(t,x,y,s);keys.at(-1).p=[x,y,s]}
 const glyphs=[]
 for(const node of [...name.childNodes]){
 if(node.nodeType!==3){glyphs.push(node);continue}
 for(const c of node.textContent){const g=document.createElement('span');g.className='glyph';g.textContent=c;node.before(g);glyphs.push(g)}
 node.remove()
 }
 ;[hx,hy]=center(head);[dx,dy]=center(dot);bead.style.left=dx-w/2+"px";bead.style.top=dy-w/2+"px"
 const letters=glyphs.filter(g=>g.textContent==='a')
 // Use the actual cap of the lowercase glyph, measured from its baseline.
 const ctx=document.createElement('canvas').getContext('2d')
 ctx.font=type.fontWeight+' 256px '+type.fontFamily
 const cap=ctx.measureText('a').actualBoundingBoxAscent*parseFloat(type.fontSize)/256
 const targets=letters.map(g=>{
   const marker=document.createElement('span')
   marker.style.cssText='display:inline-block;width:0;height:0;vertical-align:baseline'
   g.append(marker)
   const x=center(g)[0],y=marker.getBoundingClientRect().top-cap*size
   marker.remove()
   return {g,x,y}
 })
 function flash(x,y,time,strength){
   for(const [i,angle] of [-155,-124,-53,-25].entries()){
     const ray=document.createElement('span'),r=angle*Math.PI/180
     const distance=size*strength
     ray.style.cssText='position:fixed;pointer-events:none;z-index:0;color:'+(i%2?'#a54c19':'#e79021')+';width:0;height:0;left:'+x+'px;top:'+y+'px'
     const star=document.createElement('span')
     star.style.cssText='position:absolute;transform:translate(-50%,-50%);background:currentColor;clip-path:polygon(50% 0,64% 36%,100% 50%,64% 64%,50% 100%,36% 64%,0 50%);width:'+distance*(i%2?3:5)+'px;aspect-ratio:1'
     ray.append(star);panel.append(ray)
     const move=(n,k)=>'translate('+Math.cos(r)*n*distance+'px,'+Math.sin(r)*n*distance+'px) scale('+k+') rotate('+n*3+'deg)'
     anim(ray,[{transform:move(4,0),opacity:0},{transform:move(8,1),opacity:1,offset:.32},{transform:move(15,0),opacity:0}],295,time+i*9,'ease-out')
   }
 }
 anim(head,[{opacity:0,transform:'translateY(12px) rotate(-13deg) scale(.55)'},{opacity:1,transform:'translateY(-3px) rotate(5deg) scale(1.07)',offset:.44},{transform:'translateY(2px) scale(1.05,.89)',offset:.61},{transform:'translateY(-1px) rotate(-4deg)',offset:.78},{transform:'none'}],520,0,'ease-in-out')
 glyphs.forEach((g,j)=>anim(g,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(-1.8px)',offset:.69},{opacity:1,transform:'none'}],270,160+j*28))
 // Falls from entirely above the viewport, landing just after the head settles.
 const entry=260, fall=360, startY=-w*1.25, crown=head.getBoundingClientRect().top+2*size
 point(0,hx,startY,2.15)
 for(let j=0;j<=36;j++){
   const f=j/36
   point(entry+fall*f,hx,startY+(crown-w*.45*2.15-startY)*f*f,2.15)
 }
 const contact=entry+fall
 // Keep the bead on the moving crown through compression and lift-off.
 const dip=3.6, lift=1.8
 anim(head,[
   {transform:'none',offset:0,easing:'ease-out'},
   {transform:'translateY(1.5px) scale(1.09,.90)',offset:36/280,easing:'ease-in-out'},
   {transform:'translateY(-.75px) scale(.96,1.05)',offset:76/280,easing:'ease-out'},
   {transform:'scale(.94,1.08)',offset:.35,easing:'ease-in-out'},
   {transform:'scale(1.03,.97)',offset:.62,easing:'ease-in-out'},
   {transform:'none'}
 ],280,contact,'linear').effect.updateTiming({fill:'forwards'})
 point(contact+36,hx,crown+dip*size-w*.45*1.58,2.46,1.58)
 let clock=contact+76
 origin(clock,hx+2*size,crown-lift*size-w*.45*2.15,2.15)
 targets.forEach(({g,x,y},i)=>{
   const k=i?1.54:1.88,r=w*.45*k
   const len=i?375:395
   hop(clock,len,x,y-r,i?30:27,k)
   clock+=len
   g.style.transformOrigin='50% 70%'
   anim(g,[{transform:'none'},{transform:'translateY(1.2px) scale(1.17,.79)',offset:.15},{transform:'translateY(-.7px) scale(.93,1.13)',offset:.35},{transform:'scale(1.04,.96)',offset:.62},{transform:'none'}],280,clock,'ease-in-out').effect.updateTiming({fill:'forwards'})
   point(clock+42,x,y+size*2-r*.65,k*1.3,k*.65)
   point(clock+72,x,y-r*1.16,k*.87,k*1.16)
   clock+=85;origin(clock,x,y-r-2*size,k)
   flash(x,y,clock-70,i?.79:1)
 })
 hop(clock,345,dx,dy,22,1)
 flash(dx,dy,clock+345,.62)
 const hit=keys.at(-1).time
 point(hit+24,dx,dy,1.26,.76);origin(hit+50,dx,dy,1)
 hop(hit+50,150,dx,dy,6,1)
 const len=hit+230
 await anim(bead,keys.map(({time,p,...k})=>({...k,offset:time/len})),len,0,'linear').finished
 if(id!==run)return
 dot.style.opacity=1;bead.remove()
 const [tx,ty]=center(nav.querySelector('img')),actual=center(head)
 const end='translate('+(tx-innerWidth/2-(actual[0]-innerWidth/2)/size)+'px,'+(ty-innerHeight/2)+'px) scale(1)'
 // the page's own appear animations start once the logo is on its way up, clear of the headline
 setTimeout(()=>{if(id===run)root.classList.remove('landing')},190)
 // the nav's own logo waits until the flying one lands on it, so there are never two logos on screen
 nav.style.visibility='hidden'
 anim(panel,[{backgroundColor:'#fcf8ed'},{backgroundColor:'rgba(252,248,237,0)'}],440,70)
 await anim(group,[{transform:'scale('+size+')'},{transform:end}],640,0,"cubic-bezier(.5,0,.2,1)").finished
 if(id===run)stop()
}
for(const e of ['pointerdown','wheel','keydown','touchstart','resize'])window.addEventListener(e,()=>{if(!panel.hidden)stop()},{passive:true})
launch()
})()
