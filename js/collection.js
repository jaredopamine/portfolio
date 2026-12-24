(()=>{
 const panel=document.querySelector('#cm-blind')
 const shelf=panel.querySelector('.personal-shelf')
 const figures=[...shelf.querySelectorAll('.bb-fig')]
 const names=['Mew','Sylveon','Umbreon & Lunatone','Lapras','Dragonite','Whimsicott & Jumpluff','Pikachu & Zigzagoon','Kirby','Pochacco','Kuromi','Cinnamoroll','Mickey','Stitch & Scrump','Tom & Jerry','TRON Stitch','Dash','Hirono','BMO','Hoppy Hopscotch','Forest dream']
 const colors=['#f6dbdf','#f5e5d4','#dcdff3','#d1e9e9','#f5e3bd','#deeacb','#e4dcf4','#f6d7be']
 const nav=document.createElement('div'),view=document.createElement('div')
 nav.className='toy-nav'
 nav.setAttribute('role','group')
 nav.setAttribute('aria-label','Collection layout')
 view.className='toy-view'
 panel.insertBefore(nav,shelf)
 panel.insertBefore(view,shelf)
 let current=0
 const num=i=>String(i+1).padStart(2,'0')
 const modes=['Carousel','Moving shelf','Album','Gallery','Spotlight','Shelf']
 function image(i){
   const img=figures[i].cloneNode()
   img.className='toy-photo'
   return img
 }
 let dispose=()=>{}
 function moving(wood){
   const reduce=matchMedia('(prefers-reduced-motion: reduce)')
   const total=figures.length
   view.innerHTML='<div class="toy-window"><div class="toy-belt"></div></div><div class="toy-tools"><small>20 figures</small><button aria-label="Previous figure">←</button><button class="toy-play"></button><button aria-label="Next figure">→</button></div><dialog class="toy-detail" aria-label="Figure preview"><button class="toy-dismiss" aria-label="Close preview"><svg class="x-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><div class="toy-stage"><button aria-label="Previous figure">←</button><div aria-live="polite"></div><button aria-label="Next figure">→</button></div></dialog>'
   const frame=view.firstChild,belt=frame.firstChild,dialog=view.lastChild,stage=dialog.lastChild
   const [prev,play,next]=view.querySelectorAll('.toy-tools button')
   let running=!reduce.matches,hover=false,focus=false,active=false,raf=0,last=0,offset=0,drag=null,shift=0,swiped=false
   function preview(i){
     current=(i+total)%total
     const title=document.createElement('strong'),count=document.createElement('small')
     title.textContent=names[current]
     count.textContent='№ '+num(current)+' / '+total
     stage.style.setProperty('--tint',colors[current%colors.length])
     stage.children[1].replaceChildren(image(current),count,title)
     if(!dialog.open)dialog.showModal()
     update()
   }
   dialog.firstChild.onclick=()=>dialog.close()
   dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
   dialog.onclose=()=>{focus=frame.matches(':focus-visible')||!!frame.querySelector(':focus-visible');update()}
   stage.firstChild.onclick=()=>preview(current-1)
   stage.lastChild.onclick=()=>preview(current+1)
   dialog.onkeydown=e=>{
     e.stopPropagation()
     if(e.key==='ArrowLeft'||e.key==='ArrowRight')preview(current+(e.key==='ArrowLeft'?-1:1))
   }
   figures.forEach((_,i)=>{
     const b=document.createElement('button')
     b.className='toy-item'
     b.style.setProperty('--tint',colors[i%colors.length])
     b.innerHTML='<span></span><b></b>'
     const photo=image(i)
     photo.draggable=false
     photo.alt=''
     b.firstChild.append(photo)
     b.lastChild.textContent=names[i]
     b.onclick=e=>{if(!swiped||!e.detail)preview(i)}
     belt.append(b)
   })
   function paint(){
     while(offset>=1){belt.append(belt.firstChild);offset--}
     while(offset<0){belt.prepend(belt.lastChild);offset++}
     belt.style.transform='translate3d('+(-offset*100)+'%,0,0)'
   }
   function tick(now){
     const dt=last?Math.min(50,now-last):0
     last=now
     if(shift){
       const step=shift*(1-Math.exp(-dt/75))
       offset+=step;shift-=step
       if(Math.abs(shift)<.005){offset+=shift;shift=0}
     }else offset+=dt/(wood?7500:5900)
     paint()
     if(!shift&&(!running||focus||hover))return update()
     raf=requestAnimationFrame(tick)
   }
   function update(){
     cancelAnimationFrame(raf);last=0
     play.textContent=running?'Ⅱ  Pause':'▶  Play'
     play.setAttribute('aria-label',running?'Pause scrolling':'Start scrolling')
     if(active&&!dialog.open&&!drag&&(shift||running&&!hover&&!focus))raf=requestAnimationFrame(tick)
   }
   function step(dir){
     if(reduce.matches){offset+=dir;paint()}else shift+=dir
     update()
   }
   play.onclick=()=>{running=!running;update()}
   prev.onclick=()=>step(-1)
   next.onclick=()=>step(1)
   frame.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=true;update()}}
   frame.onpointerleave=()=>{hover=false;update()}
   frame.onfocusin=e=>{
     if(!e.target.matches(':focus-visible'))return
     focus=true;shift=0;update()
     const idx=[...belt.children].indexOf(e.target)
     offset=0
     belt.style.transform='none'
     frame.scrollLeft=Math.max(0,idx*belt.offsetWidth-(frame.clientWidth-belt.offsetWidth)/2)
   }
   frame.onfocusout=e=>{if(frame.contains(e.relatedTarget))return;if(focus){focus=false;offset=frame.scrollLeft/(belt.offsetWidth||1);frame.scrollLeft=0;paint();update()}}
   frame.onpointerdown=e=>{
     if(e.button!==0)return
     swiped=false;shift=0;drag={x:e.clientX,id:e.pointerId};update()
   }
   frame.onpointermove=e=>{
     if(!drag||drag.id!==e.pointerId)return
     const dx=drag.x-e.clientX
     if(!swiped&&Math.abs(dx)<6)return
     swiped=true;frame.setPointerCapture(e.pointerId)
     offset+=dx/(belt.offsetWidth||1);drag.x=e.clientX;paint()
   }
   const release=()=>{if(drag){drag=null;update()}}
   window.addEventListener('pointerup',release)
   window.addEventListener('pointercancel',release)
   const observer=new IntersectionObserver(([entry])=>{active=entry.isIntersecting;update()})
   observer.observe(frame)
   const motion=()=>{running=!reduce.matches;update()}
   reduce.addEventListener('change',motion)
   update()
   dispose=()=>{
     active=false;cancelAnimationFrame(raf);observer.disconnect()
     window.removeEventListener('pointerup',release)
     window.removeEventListener('pointercancel',release)
     reduce.removeEventListener('change',motion)
   }
 }
 function render(mode){
   dispose();dispose=()=>{};view.onkeydown=null
   for(const b of nav.children)b.setAttribute('aria-pressed',String(b.textContent===mode))
   shelf.hidden=mode!=='Shelf'
   view.hidden=!shelf.hidden
   view.dataset.mode=mode
   view.replaceChildren()
   if(view.hidden)return
   if(mode==='Carousel'||mode==='Moving shelf')return moving(mode==='Moving shelf')
   if(mode==='Spotlight'){
     view.innerHTML='<div class="toy-stage"><button aria-label="Previous figure">←</button><div aria-live="polite"></div><button aria-label="Next figure">→</button></div><div class="toy-strip"></div>'
     const stage=view.firstChild,strip=view.lastChild
     function show(i){
       current=(i+figures.length)%figures.length
       const label=document.createElement('strong')
       label.textContent=names[current]
       const count=document.createElement('small')
       count.textContent=num(current)+' / '+figures.length
       stage.style.setProperty('--tint',colors[current%colors.length])
       stage.children[1].replaceChildren(image(current),count,label)
       for(const [j,b] of [...strip.children].entries())b.setAttribute('aria-pressed',String(j===current))
       const b=strip.children[current]
       strip.scrollLeft=b.offsetLeft-(strip.clientWidth-b.offsetWidth)/2
     }
     figures.forEach((_,i)=>{
       const btn=document.createElement('button')
       btn.append(image(i));btn.onclick=()=>show(i);strip.append(btn)
     })
     stage.firstChild.onclick=()=>show(current-1)
     stage.lastChild.onclick=()=>show(current+1)
     view.onkeydown=e=>{
       if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(current+(e.key==='ArrowRight'?1:-1))}
     }
     show(current)
     return
   }
   view.onkeydown=null
   figures.forEach((_,i)=>{
     const btn=document.createElement('button')
     btn.className='toy-card'
     btn.style.cssText='--tint:'+colors[i%colors.length]+';--tilt:'+[-3,2,-1,3,1,-2][i%6]+'deg'
     btn.innerHTML='<small>№ '+num(i)+'</small><span></span><b></b>'
     btn.children[1].append(image(i))
     btn.lastChild.textContent=names[i]
     btn.onclick=()=>{
       current=i;render('Spotlight')
       nav.scrollIntoView({block:'nearest'})
       view.querySelector('.toy-stage button').focus({preventScroll:true})
     }
     view.append(btn)
   })
 }
 modes.forEach(mode=>{
   const b=document.createElement('button')
   b.textContent=mode;b.onclick=()=>render(mode);nav.append(b)
 })
 const linkedMode=()=>modes.find(m=>location.hash==='#boxes-'+m.toLowerCase().replace(' ','-'))
 const initial=linkedMode()
 render(initial||'Carousel')
 window.addEventListener('hashchange',()=>{
   const mode=linkedMode()
   if(!mode)return
   if(panel.hidden)document.querySelector('.cm-tile[data-cm=blind]').click()
   render(mode)
 })
 if(initial)window.addEventListener('load',()=>{
   const tile=document.querySelector('.cm-tile[data-cm=blind]')
   tile.scrollIntoView({block:'center',behavior:'instant'})
   tile.click()
   if(initial==='Spotlight')render(initial)
 },{once:true})
})()
