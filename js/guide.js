(()=>{
/* Ask Jared: pre-written answers Jared approved. No AI service, nothing leaves the browser.
   Each topic: id, q (the tappable question), a (one bubble per paragraph), keys (phrases that
   point here; every word in a phrase must appear in the question), go (follow-up ids),
   link [label, href], fav (true for "favorite ___" answers). */
const S=window.SITE||{}, mail=(S.email||'jarmartinez@ucdavis.edu').trim()
const T=[
 {id:'intro',g:'work',q:'Who are you?',a:['Hello! I’m Jared, a 4th year at UC Davis majoring in Design with a focus in UX/Product Design :)','I have a background in web and graphic design, but the part I’m most curious about is the research, like figuring out what people actually need and why. Most recently I led a team of six on a website for a club on campus, and after launch it became their top source of new Discord members!'],keys:['who are you','about you','introduce yourself','intro','tell me about yourself','who is jared','what do you do','bio','background'],go:['story','tricera','fun']},
 {id:'start',g:'work',q:'Which project should I look at first?',a:['Triceratops! It was the first client project I led, from hiring the team all the way to launch, so it shows the most of how I work.','If you want to see more of my research and app design after that, check out Threadit next :)'],keys:['look at first','which project look','project should i look','where should i start','start with','which project','projects should i see','recommend a project','best project to see','what should i look at'],go:['tricera','threadit','success'],link:['Explore Triceratops','work/triceratops.html']},
 {id:'why',g:'work',q:'What makes you different?',a:['I’m a competitive dancer while also doing product design, so I’m pretty much the busiest person in the world lol. But I still show up and give my 100% to both of my passions!'],keys:['different','stand out','why you','why hire','why should','unique','special','hire you'],go:['strengths','looking','dance']},
 {id:'story',g:'work',q:'How did you get into design?',a:['I’ve always had an eye for design and loved making visual things, but I also cared a lot about whether people actually enjoyed using what I made. I didn’t find UX until high school, and pretty quickly I knew that’s what I wanted to focus on.','My first real project was in a UI/UX mobile design class at community college in 2023. Going through it from research all the way to the final app is what made it click for me. Design can go way beyond making something look nice, it can actually help improve people’s lives :)'],keys:['get into design','got into design','start design','started design','why design','into ux','find ux','design story','your story','how did you start','motivation','inspired you to design','why ux','when did you start designing'],go:['first','process','why']},
 {id:'first',g:'work',q:'What was your first project?',a:['It was a team project in 2023, in a UI/UX Mobile Design Principles class during my first year of community college! We could tackle any issue we wanted, and I suggested K-12 kids falling behind in reading because of the pandemic.','We interviewed teachers and parents, since they see how kids act around reading every day. What we found was that kids were way more likely to read when they read with other people.','That social side of reading guided everything after. We made Bookaroo, an app for finding social reading events near you, made for students, teachers and parents all in one place ^-^'],keys:['first project','first design','bookaroo','literacy','community college','earliest project','first ever'],go:['story','process','tricera']},
 {id:'process',g:'work',q:'How do you start a project?',a:['The first week is all about asking a bunch of questions! Being curious early on is how I build a solid foundation before we start designing anything.','If something new from research points the opposite way from where my team is headed, I bring up what we found and we talk it through together. We weigh the pros and cons so what we make actually meets the needs of the people we’re designing for, and the work is worth it.'],keys:['design process','your process','start a project','first week','new project','approach a project','research','user research','team disagree','disagree','conflict','research says','how do you work','how you work','methods'],go:['feedback','strengths','threadit']},
 {id:'good',g:'work',q:'What makes a design good to you?',a:['When it’s easy to understand and take in! That’s what I love about Partiful, the UI and IA are so intuitive that you don’t even have to think about it.','I also think every choice should have intention behind it, kind of like in dance. Whether it’s a product or a performance, you’re trying to tell a story or give people a feeling :)'],keys:['good design','makes a design good','design good','great design','design philosophy','design values','principles','philosophy','what do you value'],go:['partiful','dancedesign','process']},
 {id:'strengths',g:'work',q:'What do teammates come to you for?',a:['A lot of the behind-the-scenes stuff! Shipping and maintaining websites, planning what a client timeline looks like, talking with clients, and setting up all the little tasks that keep a project moving. I also guide and teach other designers, and I know my way around MCP connections and using AI to help with coding.','Something I’m still getting better at is using AI in my design process, like finding shortcuts, connections and AI assistants that make me faster. I’m actively working on it though, my curiosity drives me lol'],keys:['strength','strengths','good at','teammates','rely on you','come to you','weakness','weaknesses','improve','getting better','working on','skills'],go:['tricera','ai','why']},
 {id:'lead',g:'work',q:'How do you lead a team?',a:['Before I even put a team together, I make a fun team dynamic a priority! On Triceratops I handpicked everyone for a reason, and I think people do their best work when they actually enjoy working together.','A lot of leading is the behind-the-scenes stuff too, like planning the timeline, talking with the client and guiding the designers on the team. And when roadblocks slowed us down, we worked through them together. I’m really grateful for how resilient my team was on that project.'],keys:['lead a team','led a team','hire team','hire your team','leader','leadership','lead','leading','manage a team','managing','team dynamic','hire','hiring','how do you lead'],go:['tricera','strengths','success']},
 {id:'tricera',g:'work',q:'Tell me about Triceratops',a:['Triceratops was the first client project I ever led! It was a paid project, so I hired and managed the whole team, and we spent 17 weeks building a website for a club that hides crocheted dinos around campus.','We designed for 3 different groups, from people who’d never heard of the club to members checking hunt rules all the time. After it launched, it became the club’s top source of new Discord members :D'],keys:['triceratops','dinosaur','dino','dinos','davis triceratops','client project','hunt','club website','discord','biggest project','best project','proudest','favorite project','paid project'],go:['hard','users','feedback'],link:['Explore Triceratops','work/triceratops.html']},
 {id:'hard',g:'work',q:'What was hardest about Triceratops?',a:['Organizing all of the club’s info! Hunts, getting started, general club info, rules for different drops… we had to fit all of it in without overwhelming first-time users and scaring them off from learning more.','And since we were designing for 3 different user groups, whatever we did had to work for all of them. So we kept the visuals simple and not too crowded, and used a friendly tone so learning about the club felt exciting instead of scary.'],keys:['hardest','roadblock','roadblocks','challenge','challenges','difficult','obstacle','struggle','hard part'],go:['users','feedback','tricera']},
 {id:'users',g:'work',q:'Who was Triceratops for?',a:['We designed for 3 groups!\n• Interested Observers: people who’ve heard of the club and are curious about it\n• Unaware Candidates: people who’ve never heard of it and need convincing to join\n• Active Participants: members who keep coming back to check hunt rules and club info'],keys:['user groups','users','personas','audience','who was it for','target','cohorts','three groups'],go:['hard','feedback','threadit']},
 {id:'feedback',g:'work',q:'Tell me about feedback you acted on',a:['On Triceratops, we got feedback about how the site would hold up on phones while people were outside actively hunting, since the signal can be pretty weak out there. People also needed to find info fast in the middle of a hunt.','A lot of our info was paired with visuals to make it easier to understand, so we couldn’t just cut them. Instead we shrunk the image files while keeping their quality, so pages loaded way faster and still looked good!'],keys:['feedback','criticism','critique','shut down','rejected','mistake','failure','fail','went wrong','performance','speed','load faster'],go:['users','threadit','process']},
 {id:'success',g:'work',q:'How do you know a design worked?',a:['I look at what happens after launch! For Triceratops, a teammate and I compiled data from the club’s Instagram, Discord and site analytics from the first week after launch, and I asked members for testimonials too.','The biggest sign was that the website became the club’s top source of new Discord members :D Reading what members said about it was the best part though.'],keys:['measure success','success','successful','know design worked','design worked','impact','results','metrics','analytics','impact work','work impact','after launch','outcome','outcomes','kpi'],go:['feedback','tricera','process']},
 {id:'threadit',g:'work',q:'What did you do on Threadit?',a:['I led the Discovery page, which was the broadest page in the app! I was in charge of the feed and a bunch of features that came out of our research.','Like Style Match, which matches a look you want with clothes you already own. I also worked on outfits based on your city’s weather and what you’ve worn in that weather before, mood boards for upcoming events like Coachella, graduation or the seasons with every item in the look broken down, and brand looks you can view piece by piece.','In testing, 4 out of 5 testers missed Style Match 😅 so we moved it into the main navigation.'],keys:['threadit','fashion','wardrobe','style match','outfit','outfits','clothes','mood board','mood boards','discover page','design interactive','usability test','testing'],go:['different','process','hackdavis'],link:['See Threadit','work/threadit.html']},
 {id:'different',g:'work',q:'What would you do differently?',a:['Our cohort project had a pretty short timeline, and I spread myself thin making a lot of different features. If I did it again, I’d hone in on one feature and really flesh it out.'],keys:['do differently','differently','change anything','redo','hindsight','lesson','lessons','learned','takeaway'],go:['threadit','feedback','strengths']},
 {id:'hackdavis',g:'work',q:'What do you do at HackDavis?',a:['I co-direct UI/UX for the 2027 HackDavis site! I’ve been making graphics that help tell the story behind this year’s brand, and auditing past HackDavis sites to see what worked and what didn’t.','A big part of it is making all the hackathon info easy to take in and on brand with this year’s story, so the site feels simple to use for everyone coming. The case study is still under wraps for now, so stay tuned!'],keys:['hackdavis','hack davis','hackathon','co-direct','director','hack'],go:['include','experience','tools']},
 {id:'include',g:'work',q:'What did you do with #include?',a:['I did research for the Linguistics Club site with #include! I’m actually planning to make a case study for it, so stay tuned :)'],keys:['include','#include','linguistics','linguistics club'],go:['hackdavis','experience','process']},
 {id:'experience',g:'work',q:'What’s your experience?',a:['So far I’ve led design and development for Davis Triceratops, worked on Threadit with Design Interactive, did research for the Linguistics Club site with #include, and I co-direct UI/UX at HackDavis!'],keys:['experience','work history','internship','internships','resume experience','what have you worked on','projects','case studies','portfolio','your work','show me work'],go:['tricera','threadit','hackdavis']},
 {id:'tools',g:'work',q:'What tools do you use?',a:['In Figma I prototype animations and design wireframes and mockups for the features and UI of whatever I’m making!','For building, I have a good understanding of HTML/CSS, and I use AI and code to develop what I design. I also design a lot in Claude Code and Codex, like interactive tools and motion graphics.'],keys:['tools','figma','software','code','coding','program','programming','html','css','develop','developer','build','motion','animation','prototype','prototyping'],go:['ai','strengths','tricera']},
 {id:'ai',g:'work',q:'How do you use AI?',a:['I use it a lot! I build with Claude Code and Codex, and I use MCP connections and AI to help guide coding.','Using AI in my actual design process is something I’m still getting better at, but I’m always experimenting because my curiosity drives me lol'],keys:['ai','artificial intelligence','claude','chatgpt','codex','mcp','llm','vibe code'],go:['tools','strengths','bot']},
 {id:'looking',g:'work',q:'What are you looking for?',a:['I’m looking for internships for summer 2027, and full-time roles after I graduate!','I don’t have a set team or company in mind yet. My projects keep landing on community and social products though, so I’d love to be somewhere research shapes what gets built and designers work closely with developers.'],keys:['looking for','internship','internships','full time','full-time','job','jobs','opportunities','open to work','available','availability','graduate','graduation','hiring','kind of team','what company','companies','role','roles','after college','after you graduate','after graduation','career','plans','next step'],go:['contact','why','experience']},
 {id:'contact',g:'work',q:'How can I reach you?',a:['Email me at '+mail+'! Tell me a little about the project and your timeline :)'],keys:['contact','reach','email','get in touch','connect','collaborate','work together','message you','talk to you'],go:['looking','resume','linkedin'],link:['Email me','mailto:'+mail]},
 {id:'resume',g:'work',q:'Can I see your résumé?',a:['Here’s my résumé! It has my design experience and education.'],keys:['resume','résumé','cv'],go:['linkedin','contact','experience'],link:['Open my résumé',S.resume]},
 {id:'linkedin',g:'work',q:'Are you on LinkedIn?',a:['Yes! Let’s connect :)'],keys:['linkedin'],go:['resume','contact','looking'],link:['Visit LinkedIn',S.linkedin]},
 {id:'school',g:'work',q:'Where do you go to school?',a:['UC Davis! I’m a 4th year majoring in Design with a focus in UX/Product Design, and I graduate in 2027.'],keys:['school','university','college','uc davis','ucdavis','major','degree','study','studying','education','class of','year are you','graduate'],go:['story','looking','first']},
 {id:'partiful',g:'work',q:'What app do you love?',a:['Partiful! I love the UI and how it fits all the different events you have coming up. Making an event and designing your own invite is so fun too.','But my favorite part is how social it is. When you RSVP you can see everyone else’s RSVPs and comment under them, you can friend people, and they even did their own end-of-year Wrapped with your event stats. The UI and IA are so intuitive and easy to take in ^-^'],keys:['partiful','app you love','apps you love','well designed','best designed','app you like','~app','~apps','~product'],fav:true,go:['lastfm','process','looking']},
 {id:'lastfm',g:'work',q:'What app would you redesign?',a:['Last.fm! It tracks the songs you’ve listened to, but the UI for stats feels kind of outdated.','I’d love to redesign it around the social side. I feel like there’s so much room to make it a more memorable experience between users. I’ve used it for years so I have so many ideas hehehe'],keys:['last.fm','lastfm','last fm','redesign','fix an app','would you fix','bad design','worst designed','app you hate','improve an app'],go:['partiful','music','process']},
 {id:'inspo',g:'work',q:'Who inspires you?',a:['For design, nothing comes to mind yet 😅 ask me again later!','For dance, it’s MONSTA X. They’re the reason I started dancing!'],keys:['inspire','inspires','inspiration','inspired by','look up to','role model','idol','idols','designers you like','favorite designer','favorite studio','favorite brand'],fav:true,go:['dance','partiful','story']},
 {id:'fun',g:'life',q:'What do you do for fun?',img:['assets/img/ab-fix-blind1.webp','Blind-box figurines on a desk'],a:['I dance! Mostly hip-hop, and I’ve danced with the teams NEWKIDZ, MK Modern, EKHO and K-POP-UP. I’ve also been a KCON LA Dream Stage dancer twice :0','Outside of dance, I collect blind boxes, I have a Pokémon binder, and I’ve been playing a lot of Roblox lately lol. There’s more in Off the Clock on my About page!'],keys:['for fun','fun','hobby','hobbies','free time','outside of design','outside work','off the clock','interests','weekend','weekends','pastime'],go:['teams','dance','favs']},
 {id:'dance',g:'life',q:'How did you get into dance?',img:['assets/img/ab-kcon-mx.webp','The full stage at KCON LA 2025 with the dancers posing'],a:['Through K-pop! I saw MONSTA X perform at a concert in 2023, and watching them inspired me to start dancing. Joohoney was kind of my role model for a while, and since then I’ve never looked back. In 2025 I even got to dance with MONSTA X on the KCON LA Dream Stage!','I started training in January 2024, so January 2027 will be my 3 year anniversary :D I’ve trained in hip-hop, modern and jazz, but I’m mostly focused on hip-hop.'],keys:['dance','dancing','dancer','hip hop','hiphop','hip-hop','kpop','k-pop','monsta x','joohoney','perform','performing','choreography','modern','jazz','how long have you danced'],go:['teams','dancedesign','goal']},
 {id:'teams',g:'life',q:'Tell me about your dance teams',a:['I’ve danced with 4 teams!\n• NEWKIDZ, a competitive team in Sacramento. We won 1st place at K-PLAY! Offs and KP International (both 2026), and I headlined at SacAnime 2026.\n• MK Modern, a competitive team at UC Davis. We won 2nd place at Davis Dance Revolution 2026 and competed at Prelude NorCal 2025.\n• EKHO, a K-pop dance team at UC Davis. I’ve performed at the Davis Cherry Blossom Festival, our Winter Showcase and SacAnime 2026.\n• K-POP-UP, a K-pop dance group in San Francisco. I performed at K-PLAY! Fest, the DayBreak Showcase and Groove with Groobeu (all 2025).','I’ve also been a KCON LA Dream Stage dancer twice :0 I danced with MONSTA X in 2025 and TOMORROW X TOGETHER in 2026 at Crypto.com Arena.'],keys:['dance team','dance teams','your teams','what teams','which teams','newkidz','mk modern','ekho','k-pop-up','kpopup','kpop up','kcon','dream stage','dance competition','dance competitions','compete','competitive dance','txt','tomorrow x together','crypto.com arena','sacanime'],go:['dance','dancedesign','goal']},
 {id:'dancedesign',g:'life',q:'Does dance connect to design?',a:['Yes! In both, every choice has intention and meaning behind it. Whether it’s a dance or a product, you’re trying to tell a story or give people a feeling through the end result.'],keys:['dance and design','dance connect','connect to design','dance help','dance relate','relate to design','dance influence'],go:['goal','process','dance']},
 {id:'goal',g:'life',q:'What would surprise people about you?',a:['I want to become a Product Designer while also becoming a competitive professional dancer :D'],keys:['surprise','surprising','fun fact','something about you','dream','goal','goals','future','five years','long term'],go:['dance','why','looking']},
 {id:'from',g:'life',q:'Where are you from?',a:['I’m from the Bay Area! I currently live in Davis for school.'],keys:['where are you from','where you from','hometown','home town','grow up','grew up','where do you live','where you live','where are you based','location','bay area','raised','live in davis'],go:['school','family','fun']},
 {id:'family',g:'life',q:'Do you have siblings?',a:['I’m the youngest of 3!'],keys:['family','siblings','sibling','brother','brothers','sister','sisters','parents','mom','dad','youngest','oldest','only child'],go:['from','fun','favs']},
 {id:'favs',g:'life',q:'What are your favorites?',a:['Light green, enchiladas de queso fresco or tostadas, cinnamon rolls, jasmine milk tea, Elgyem, the DIMOO World x Pixar blind boxes, and Roblox! Ask me about any of them :)'],keys:['list your favorite','favorite things'],fav:true,go:['color','pokemon','fun']},
 {id:'color',g:'life',q:'What’s your favorite color?',a:['Light green! I love how bright it is, it reminds me of fresh grass. It’s so pretty :)'],keys:['~color','~colour','what color do you like','color do you like','colors do you like','light green'],fav:true,go:['food','pokemon','favs']},
 {id:'food',g:'life',q:'What’s your favorite food?',a:['Probably enchiladas de queso fresco or tostadas! And for dessert, cinnamon rolls for sure.'],keys:['~food','~foods','~meal','~dish','~dessert','~snack','like to eat','what do you eat','food do you like','enchiladas','tostadas','cinnamon roll','cinnamon rolls'],fav:true,go:['drink','color','favs']},
 {id:'drink',g:'life',q:'What’s your boba order?',a:['A good ole jasmine milk tea!'],keys:['boba','milk tea','boba order','~drink','~drinks','~tea','what do you drink'],fav:true,go:['food','music','favs']},
 {id:'music',g:'life',q:'What music do you like?',a:['Anything that makes me want to dance! Dance, hip-hop, music that makes you feel really hype lol. But I also love K-pop and pop!'],keys:['~music','~song','~songs','~artist','~artists','~genre','~band','what music','kind of music','music do you like','listen to','music taste','playlist'],fav:true,go:['dance','lastfm','favs']},
 {id:'pokemon',g:'life',q:'What’s your favorite Pokémon?',a:['Elgyem! ^-^'],keys:['pokemon','pokémon','binder','pokemon cards'],fav:true,go:['shelf','game','favs']},
 {id:'shelf',g:'life',q:'Why blind boxes?',a:['I collect them! Right now I’m into the DIMOO World x Pixar series.','There are some hidden in my portfolio too: finish a case study or flip my portrait on About to find one. Once you open a box, the figure stays on your shelf in this browser!'],keys:['blind box','blind boxes','blindbox','blindboxes','shelf','figures','figurine','figurines','dimoo','collect','collection','collectibles','pop mart','miniature'],fav:true,go:['pokemon','fun','game'],link:['Visit the shelf','shelf.html']},
 {id:'game',g:'life',q:'What are you playing right now?',a:['Roblox right now lol'],keys:['~game','~games','video game','video games','roblox','gaming','what are you playing','games do you play'],fav:true,go:['pokemon','shelf','favs']},
 {id:'bot',g:'life',q:'Is this really you?',a:['It’s a version of me built into my portfolio! The answers are pre-written, so if I can’t answer something, feel free to email me at '+mail+' :)'],keys:['are you real','are you ai','is this ai','is this real','bot','robot','chatbot','real person','who made this','how does this work','mini jared','ask jared'],go:['intro','contact','ai']}
]
/* Things Jared asked the bot never to share. Checked before anything else. */
const PRIVATE=[
 [[/\b(gpa|grades?|transcript|test scores?)\b/],'I’d rather not share grades here, but I’d love to tell you about my projects!'],
 [[/\b(address|street|zip code|zipcode|neighbou?rhood|which city|what city|what town|which town|what part of)\b/],'I’m from the Bay Area! I currently live in Davis for school.'],
 [[/\b(girlfriend|boyfriend|dating|relationship|crush|single)\b/],'I’d rather keep that private, but feel free to ask me about dance or my projects!'],
 [[/\b(names?|who)\b/,/\b(teams?|teammates?|friends?|members?|worked with|work with|partners?|classmates?|coworkers?|people)\b/],'I’d rather not share other people’s names, but I’m happy to tell you about what we worked on together!'],
 [[/\b(parents?|mom|dad|mother|father|brothers?|sisters?|siblings?)\b/,/\b(names?|work|jobs?|age|how old|live)\b/],'I’m the youngest of 3! I’d rather keep the rest private.']
]
const STOP=new Set('a an the is are am was were be been do does did i me my you your yours u ur he his him jared jareds what whats which who how why when where can could would will should tell about of to in on for and or with at it its that this there any some so really please just like hey hi ok okay'.split(' '))
const stem=w=>w.length>4?w.replace(/ies$/,'y').replace(/ing$/,'').replace(/([^s])s$/,'$1'):w
function words(s){
  return (s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/favou?rites?|\bfavs?\b|\bfave\b/g,'favorite').replace(/\bur\b/g,'your').replace(/\bu\b/g,'you').replace(/[’']/g,'').match(/[a-z0-9#.]+/g)||[]).map(w=>w.replace(/\.+$/,''))
}
const bag=s=>new Set(words(s).map(stem))
const keyBags=T.map(t=>t.keys.map(k=>{const only=k[0]==='~',w=words(only?k.slice(1):k).map(stem),c=w.filter(x=>!STOP.has(x)).length
  return {w,only,fav:w.includes('favorite'),phrase:c?'':' '+words(k).join(' ')+' ',score:Math.max(c*2,2)+(w.length>1?1:0)}}))
function pick(q){
  const low=' '+words(q).join(' ')+' '
  for(const [res,text] of PRIVATE) if(res.every(re=>re.test(low))) return {text}
  if(/^ ((hi|hey|hello|yo|hiya|sup|howdy|greetings)( there| jared)? ?)+$/.test(low)) return {t:T[0]}
  const b=bag(q), fav=b.has('favorite')||/\b(like best|love most)\b/.test(low)
  let best=null,score=0
  T.forEach((t,i)=>{
    let s=0
    for(const k of keyBags[i]){
      if(k.only&&!fav) continue            // "color" alone means favorite color only when "favorite" was asked
      if(fav&&!t.fav&&!k.fav) continue     // "favorite ___" only reaches other topics through a key that says favorite
      if(k.phrase?low.includes(k.phrase):k.w.every(w=>b.has(w))) s=Math.max(s,k.score)   // keys made only of small words must appear as written
    }
    // A bonus when the question is almost the tappable question itself.
    const need=[...bag(t.q)].filter(w=>!STOP.has(w)&&w!=='favorite'), hit=need.filter(w=>b.has(w)).length
    if(need.length && hit===need.length && (fav?t.fav:!/favorite/i.test(t.q))) s+=2
    if(s>score){score=s;best=t}
  })
  if(fav){
    const rest=words(q).filter(w=>!STOP.has(w)&&w!=='favorite')
    if(!best && rest.length){
      const m=words(q).join(' ').match(/favorite ((?:[a-z0-9#]+ ?){1,4})/), what=m?m[1].replace(/ (is|are|of|that|right|now|yours|you|ever)\b.*$/,'').trim():''
      return {text:'I haven’t added my favorite '+(what||'one of those')+' yet 😅 Here are some favorites I can tell you about though!',miss:true,go:['favs','color','food']}
    }
    if(!best) return {t:T.find(t=>t.id==='favs')}
  }
  return best&&score>=2?{t:best}:null
}
const shell=document.createElement('div')
shell.id='mini-guide'
// The bottom bar opens a side panel that works like AI Summarize on the case studies:
// it slides in from the right and pushes the page over on wide screens, and is a tall sheet on phones.
shell.dataset.btn='bar'
shell.dataset.win='side'
shell.innerHTML='<button class="mg-open" aria-haspopup="dialog"><img src="assets/img/guide.webp" alt=""><span class="mg-open-t">Ask Jared</span><span class="mg-open-h" aria-hidden="true">Ask Jared anything…</span></button><dialog aria-label="Ask Jared"><header><img src="assets/img/guide.webp" alt=""><div class="mg-title"><b>Ask <em>Jared</em></b></div><button type="button" class="mg-new" aria-label="New chat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V13"/><path d="M17.6 3.9a1.9 1.9 0 0 1 2.7 2.7L12.5 14.4l-3.4.7.7-3.4z"/></svg></button><button type="button" class="mg-x" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header><div class="mg-body"><div class="mg-tabs" role="tablist" aria-label="Question topics"><button type="button" role="tab" data-g="work">Career &amp; Design</button><button type="button" role="tab" data-g="life">About Jared</button></div><div class="mg-log" role="log" aria-live="polite"></div><div class="mg-picks"></div><form><input maxlength="220" aria-label="Ask me something" placeholder="Ask me something…" required><button aria-label="Send question">↑</button></form></div></dialog>'
document.body.append(shell)
const get=s=>shell.querySelector(s), dialog=get('dialog'),log=get('.mg-log'),input=get('input'),picks=get('.mg-picks')
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
const asked=new Set()
let busy=0
function bubble(text,cls){
  const p=document.createElement('p')
  p.textContent=text
  if(cls)p.className=cls
  log.append(p)
  log.scrollTop=log.scrollHeight
  return p
}
// Links show as small preview cards instead of plain underlined text.
const CARDS={
  'about.html':['assets/img/ab-portrait.webp','About Me','My story, experience and more'],
  'about.html#off-clock':['assets/img/dance-stage.webp','Off the Clock','Dance, blind boxes and Pokémon'],
  'work/triceratops.html':['assets/img/Triceratops.webp','Triceratops Case Study','Client project · 17 weeks'],
  'work/threadit.html':['assets/img/Threadit.webp','Threadit Case Study','Discovery page and Style Match'],
  'shelf.html':['assets/img/ab-fix-blind1.webp','My Shelf','The figures you’ve collected']
}
function addPic([src,alt]){
  const f=document.createElement('img')
  f.className='mg-pic';f.src=src;f.alt=alt;f.loading='lazy'
  f.onload=()=>{log.scrollTop=log.scrollHeight}
  log.append(f)
}
function addLink([label,url]){
  if(!url)return
  const a=document.createElement('a'), mail=/^mailto:/.test(url)
  a.className='mg-card';a.href=url
  if(/^https:/.test(url)){a.target='_blank';a.rel='noopener noreferrer'}
  const c=CARDS[url]||(mail?[null,'Email Me',url.slice(7)]:/linkedin/.test(url)?['assets/img/logo-linkedin.svg','LinkedIn','Let’s connect']:(url===S.resume||/\.pdf/i.test(url))?[null,'My Résumé','Design experience and education']:[null,label,''])
  const th=document.createElement(c[0]?'img':'span')
  th.className='mg-thumb'
  if(c[0]){th.src=c[0];th.alt='';th.loading='lazy'}else th.textContent=mail?'@':'CV'
  const t=document.createElement('span');t.className='mg-card-t'
  const b=document.createElement('b');b.textContent=c[1]
  const sm=document.createElement('small');sm.textContent=c[2]
  t.append(b,sm)
  const go=document.createElement('span');go.className='mg-go';go.setAttribute('aria-hidden','true');go.textContent=/^https:/.test(url)?'↗':'→'
  a.append(th,t,go)
  log.append(a)
  log.scrollTop=log.scrollHeight
}
let tab='work', page=0
const usable=t=>!asked.has(t.id)&&(!t.link||t.link[1])
function setTab(g){
  tab=g
  shell.querySelectorAll('.mg-tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.g===g))
}
function chip(t){
  const b=document.createElement('button')
  b.type='button';b.textContent=t.q
  b.onclick=()=>ask(t.q,t)
  picks.append(b)
}
// Always 3 questions. After an answer: its follow-ups first, topped up from the open tab.
function choices(ids){
  picks.replaceChildren()
  const pool=T.filter(t=>t.g===tab&&usable(t))
  let shown=ids?ids.map(id=>T.find(t=>t.id===id)).filter(t=>t&&usable(t)):[]
  for(const t of pool){if(shown.length>=3)break;if(!shown.includes(t))shown.push(t)}
  shown=shown.slice(0,3)
  shown.forEach(chip)
  const rest=[]
  if(!shown.length&&!rest.length){
    const done=document.createElement('span')
    done.className='mg-done';done.textContent='You’ve asked everything here! Try another tab.'
    picks.append(done)
  }
  log.scrollTop=log.scrollHeight   // the chips take room, so keep the newest answer in view
}
shell.querySelectorAll('.mg-tabs button').forEach(b=>b.onclick=()=>{if(busy)return;setTab(b.dataset.g);page=0;choices(null)})
setTab(tab)
let skip=false
log.addEventListener('click',()=>{if(busy)skip=true})   // tap the chat to finish the answer right away
function typeOut(p,text,done){
  const sr=document.createElement('span'), vis=document.createElement('span')
  sr.className='mg-sr';sr.textContent=text          // screen readers get the whole sentence at once
  vis.setAttribute('aria-hidden','true')
  p.append(sr,vis)
  if(calm){vis.textContent=text;return done()}
  let i=0
  const tick=()=>{
    i=skip?text.length:Math.min(text.length,i+2+(Math.random()*2|0))
    vis.textContent=text.slice(0,i)
    log.scrollTop=log.scrollHeight
    if(i<text.length) setTimeout(tick,16)
    else setTimeout(done,skip?0:160)
  }
  tick()
}
function say(parts,link,next,img){
  busy++;skip=false
  picks.replaceChildren()
  const who=document.createElement('div')
  who.className='mg-who';who.innerHTML='<img src="assets/img/guide.webp" alt=""><span>Jared</span>'
  log.append(who)
  const dots=document.createElement('div')
  dots.className='mg-think';dots.setAttribute('aria-label','Thinking')
  dots.innerHTML='<span class="mg-grid" aria-hidden="true">'+'<i></i>'.repeat(9)+'</span><span class="mg-think-t" aria-hidden="true">Thinking…</span>'
  log.append(dots);log.scrollTop=log.scrollHeight
  let i=0
  const step=()=>{
    if(i>=parts.length){busy--;skip=false;return choices(next)}
    dots.remove()
    const p=bubble('',i?'mg-cont':'')
    const last=i===parts.length-1
    typeOut(p,parts[i++],()=>{if(last){if(img)addPic(img);if(link)addLink(link)}step()})
  }
  setTimeout(step,calm?0:900)
}
function ask(text,topic){
  if(busy)return
  bubble(text,'mg-you')
  const r=topic?{t:topic}:pick(text)
  if(r&&r.t){asked.add(r.t.id);setTab(r.t.g);say(r.t.a,r.t.link,r.t.go,r.t.img)}
  else if(r&&r.text){if(r.miss)setTab('life');say([r.text],null,r.go||null)}
  else say(['Sorry, I don’t have an answer for that one yet 😅 Feel free to email me, or try one of these!'],['Email me','mailto:'+mail],null)
}
// The chat opens without blocking the page, so the portfolio stays usable while it's open.
const wide=matchMedia('(min-width:1100px)')
const pushPage=on=>document.documentElement.classList.toggle('tcs-push',on&&wide.matches)
let shutT=0
function greet(){say(['Hello! I’m Jared :) Ask me about my work or about me, or tap a question below!'],null,['intro','tricera','fun'])}
function openChat(){
  if(dialog.open&&shell.classList.contains('is-in'))return closeChat()
  clearTimeout(shutT)
  if(!dialog.open)dialog.show()
  shell.classList.add('is-open');void dialog.offsetWidth;shell.classList.add('is-in');pushPage(true)
  if(!log.children.length)greet()
  if(matchMedia('(pointer:fine)').matches)setTimeout(()=>input.focus({preventScroll:true}),calm?0:250)
}
// Slides back out the way it came in.
function closeChat(){
  if(!dialog.open||!shell.classList.contains('is-in'))return
  shell.classList.remove('is-in');pushPage(false)
  shutT=setTimeout(()=>dialog.close(),calm?0:450)
}
// New chat: clears the conversation and starts over with the greeting.
function newChat(){
  if(busy)return
  log.replaceChildren();picks.replaceChildren();asked.clear();input.value='';setTab('work')
  greet()
}
wide.addEventListener&&wide.addEventListener('change',()=>pushPage(shell.classList.contains('is-in')))
dialog.addEventListener('close',()=>{shell.classList.remove('is-open','is-in');pushPage(false);get('.mg-open').focus({preventScroll:true})})
get('.mg-open').onclick=openChat
get('.mg-x').onclick=closeChat
get('.mg-new').onclick=newChat
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dialog.open)closeChat()})
// The bottom bar stays one size and never moves while someone scrolls, so it doesn't pull attention from the work.
get('form').onsubmit=e=>{
  e.preventDefault()
  const q=input.value.trim()
  if(!q||busy)return
  input.value='';ask(q);input.focus()
}
window.__askJared=pick
})()
