(() => {
  const card = document.querySelector(".bio-flip");
  if (!card) return;
  const reset = () => card.style.removeProperty("transform");
  const action=card.querySelector('.bio-action')
  const key='jm-edition-Jared'
  let back=false, collected=false
  function sync(){
    try{collected=collected||!!localStorage.getItem(key)}catch{}
    card.classList.toggle('opened',collected)
    card.setAttribute('aria-pressed',String(back))
    action.textContent=collected?'':'Open blind box'
    card.setAttribute('aria-label',back?(collected?'Jared collected. Return to portrait':'Open Jared’s blind box'):(collected?'Flip portrait to see Jared':'Flip portrait to find a blind box'))
  }
  sync()
  window.addEventListener('pageshow',sync)
  window.addEventListener('storage',sync)
  card.onclick=()=>{
    if(back&&!collected){
      collected=true
      try{localStorage.setItem(key,Date.now())}catch{}
      card.classList.add('jm-unseal')
    }else{
      back=!back
      card.classList.remove('jm-unseal')
    }
    sync()
  }
  const tilt = matchMedia(
    "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
  );
  let box;
  card.onpointerenter = () => (box = card.getBoundingClientRect());
  card.onpointermove = (e) => {
    if (!box || !tilt.matches || e.pointerType !== "mouse")
      return;
    const x = (e.clientX - box.left) / box.width - 0.5,
      y = (e.clientY - box.top) / box.height - 0.5;
    card.style.transform =
      "perspective(950px) rotateX(" +
      -y * 15 +
      "deg) rotateY(" +
      x * 18 +
      "deg) scale(1.025)";
  };
  card.onpointerleave = card.onpointercancel = reset;
})();
