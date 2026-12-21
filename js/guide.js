(()=>{
 const topics=[
 ['Who is Jared?|about jared|introduce yourself|what does jared do|tell me about him|background|hello|hi|who are you|quick intro|bio',
 'Jared Martinez studies Design at UC Davis, class of 2027. He’s a UX researcher and product designer who also competes in hip-hop. His biggest project so far started with crocheted dinosaurs hidden around campus.',
 'Meet Jared','about.html'],
 ['Where should I start?|projects|case studies|portfolio highlights|show me work|best project|leadership|results|impact|triceratops|dinosaurs|launched|discord|what did he lead',
 'Start with Triceratops. Over 17 weeks, Jared led six designer-developers in building a site for a campus dinosaur hunt. The site became the club’s top source of Discord invites.',
 'Explore Triceratops','work/triceratops.html'],
 ['How does he use research?|usability testing|ux process|design decisions|tell me about threadit|fashion|wardrobe|style match|what changed|testing|user research|skills|prototyping',
 'On Threadit, four of five testers missed Style Match, the tool for pairing saved looks with clothes they owned. Jared’s team moved it into the main navigation so people could find it.',
 'See the change in Threadit','work/threadit.html'],
 ['What does he do at HackDavis?|hack davis|hackathon|director',
 'Jared co-directs UI/UX for the 2027 HackDavis site. He’s working on how the About Us and Registration pages tell the event’s story. The case study is still under wraps.',
 'See his experience','about.html'],
 ['What’s his experience?|roles|work history|experience|internships|include|design interactive|leadership roles|teams',
 'Jared has led design and development for Davis Triceratops, worked on Threadit with Design Interactive, and researched the Linguistics Club site with #include. He also co-directs UI/UX at HackDavis.',
 'Read his background','about.html'],
 ['What’s he into off the clock?|hobbies|for fun|dance|hip hop|KCON|pokemon|collections|outside work|free time|interests',
 'Jared dances competitively. His archive includes NEWKIDZ, MK Modern, EKHO, K-POP-UP and KCON stages. Off the Clock also has his Pokémon binder and blind boxes.',
 'Browse Off the Clock','about.html#off-clock'],
 ['Why blind boxes?|shelf|collect figures|keepsakes|figurines|miniatures|unlock',
 'Jared collects blind boxes. Here you can find a miniature by finishing a case study or flipping his portrait on About. Open a box and its figure stays on your shelf in this browser.',
 'Visit the shelf','shelf.html'],
 ['How do I reach him?|contact|hire|email|collaborate|available|opportunities|connect|get in touch|work together',
 'Reach Jared at jarmartinez@ucdavis.edu. For availability, tell him a bit about the project and your timeline.',
 'Email Jared','mailto:jarmartinez@ucdavis.edu'],
 ['Resume|cv|résumé|download resume','Jared’s résumé covers his design experience and education.','Open résumé',window.SITE.resume],
 ['LinkedIn|linkedin profile','You can connect with Jared on LinkedIn.','Visit LinkedIn',window.SITE.linkedin],
 ['school|university|when does he graduate|graduation|degree|education|major|where does he study|college','Jared studies Design at the University of California, Davis. He’s in the class of 2027.','More about Jared','about.html'],
 ['why design|how did he start|motivation|what inspires him|design philosophy','Jared got into visual design first. In high school he realized he was most interested in how a design could make someone’s day easier. That led him to UX.','Read his story','about.html']
 ]
 // Nearest-neighbor classifier with character trigrams and inverse document frequency.
 function grams(s){
   const tokens=s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[a-z0-9]+/g)||[]
   return new Set(tokens.filter(t=>!/^(the|what|is|a|his|does|how|about|he|you|me|can|tell|your|do|are|in|of|i|to|and|for|jared|s)$/.test(t)).flatMap(t=>{
     const word=' '+t+' '
     return Array.from({length:t.length},(_,i)=>word.slice(i,i+3))
   }))
 }
 const samples=topics.flatMap(([q],i)=>q.split('|').map(t=>[grams(t),i]))
 const df=new Map()
 for(const [g] of samples) for(const x of g)df.set(x,(df.get(x)||0)+1)
 const weight=x=>Math.log(1+samples.length/(1+(df.get(x)||0)))**2
 const norm=g=>Math.sqrt([...g].reduce((a,x)=>a+weight(x),0))
 function answer(q){
   const g=grams(q), size=norm(g)
   let best=.32,id=-1
   if(!size && /jared|who are you/i.test(q))return 0
   for(const [ex,i] of samples){
     let score=0
     for(const x of ex) if(g.has(x))score+=weight(x)
     score/=size*norm(ex)
     if(score>best){best=score;id=i}
   }
   return id
 }
 const shell=document.createElement('div')
 shell.id='mini-guide'
 shell.innerHTML='<button class="mg-open" aria-haspopup="dialog"><img src="assets/img/guide.webp" alt="">Ask Mini Jared</button><dialog aria-label="Ask Mini Jared"><header><img src="assets/img/guide.webp" alt=""><div><b>Mini Jared</b><small>Portfolio guide · Answers on this device</small></div><button aria-label="Close guide">×</button></header><div class="mg-log" role="log"></div><div class="mg-picks"></div><form><input maxlength="220" aria-label="Ask about Jared" placeholder="Ask about Jared…" required><button aria-label="Send question">↑</button></form></dialog>'
 document.body.append(shell)
 const get=s=>shell.querySelector(s), dialog=get('dialog'),log=get('.mg-log'),input=get('input')
 function bubble(text,user=false){
   const p=document.createElement('p')
   p.textContent=text
   if(user)p.className='mg-you'
   log.append(p)
   return p
 }
 function reply(i){
   if(i<0)bubble('I couldn’t match that to Jared’s portfolio. Try asking about a project, his background or how to reach him.')
   else {
     const [,text,label,url]=topics[i],p=bubble(text),a=document.createElement('a')
     a.href=url;a.textContent=label+' ↗'
     if(url.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer'}
     p.append(a)
   }
   const picks=get('.mg-picks')
   picks.replaceChildren()
   for(const j of [1,2,5,6,7,0].filter(n=>n!==i).slice(i===1||i===2?1:0).slice(0,3)){
     const b=document.createElement('button')
     b.textContent=topics[j][0].split('|')[0]
     b.onclick=()=>{bubble(b.textContent,true);reply(j)}
     picks.append(b)
   }
   log.scrollTop=log.scrollHeight
 }
 get('.mg-open').onclick=()=>{dialog.showModal();if(!log.children.length)reply(0)}
 get('header button').onclick=()=>dialog.close()
 get('form').onsubmit=e=>{
   e.preventDefault()
   const q=input.value.trim()
   if(!q)return
   bubble(q,true);input.value='';reply(answer(q));input.focus()
 }
})()
