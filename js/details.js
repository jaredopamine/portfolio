(()=>{
  const help=document.querySelector('#what')
  if(help){
    const term=help.closest('.box-term')
    const set=v=>help.setAttribute('aria-expanded',String(v))
    let pinned=false
    term.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')set(true)})
    term.addEventListener('pointerleave',()=>{if(!pinned)set(false)})
    help.onfocus=()=>{if(help.matches(':focus-visible'))set(true)}
    help.onblur=()=>{pinned=false;set(false)}
    help.onclick=()=>{pinned=!pinned;set(pinned)}
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){pinned=false;set(false)}})
    document.addEventListener('click',e=>{if(!term.contains(e.target)){pinned=false;set(false)}})
  }
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  function decorate(stage){
    if(stage.querySelector('.paper-burst'))return
    const front=stage.querySelector('.carton')
    if(front){
      const rear=document.createElement('span')
      rear.className='carton rear'
      rear.innerHTML='<span class="parcel"><i class="fold"></i></span>'
      front.before(rear)
      const parcel=document.createElement('span')
      parcel.className='parcel'
      parcel.append(...front.children)
      front.append(parcel)
    }
    let layer=document.createElement('span')
    layer.className='paper-burst'
    layer.setAttribute('aria-hidden','true')
    for(let i=0;i<16;i++){
      let bit=document.createElement('i'),a=i*Math.PI/8
      bit.style.cssText='--angle:'+i*22.5+'deg;--distance:'+(i%2?98:129)+'px;--lag:'+(760+i%4*36)+'ms'
      layer.append(bit)
    }
    stage.append(layer)
  }
  document.querySelectorAll('.bio-toy,.jm-reveal').forEach(decorate)
  const modal=document.querySelector('.jm-dialog')
  if(modal)new MutationObserver(()=>{const stage=modal.querySelector('.jm-reveal');if(stage)decorate(stage)}).observe(modal,{childList:true})
})()
