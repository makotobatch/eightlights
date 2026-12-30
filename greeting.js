(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const scene = $('#scene'), card = $('#letter'), cinema = $('#cinema'), sky = window.sky;
  const copy = {
    ja: {
      brand:'八つの灯り', greeting:'謹賀新年', withLove:'感謝を込めて',
      pick:'お好きな灯りを一つお選びください', wishFor:'皆様への願い', lights:'八つの願い',
      open:'年賀状を開く', letterTitle:'謹んで新年のお慶びを申し上げます',
      message:[
        '昨年は温かいお言葉と励ましを賜り、心より御礼申し上げます。',
        '日本語の授業で最初に作ったのは、折り紙のかぶとでした。この春からはヘルメットをかぶり、皆様のもとで一つひとつ仕事を学んでまいります。',
        '日本で皆様に「おはようございます」と直接ご挨拶できる朝を、今から心待ちにしております。',
        '皆様とご家族のご健康とご多幸を心よりお祈り申し上げます。本年も何卒よろしくお願い申し上げます。'
      ],
      date:'令和九年　元旦', sign:'内定者一同', celebrate:'新春の花火を打ち上げる',
      thanks:'心より感謝申し上げます', filmLabel:'新春に寄せて',
      intro:'皆様との出会いから今日までの歩みを、短い映像にまとめました。どうぞご覧ください。',
      watch:'私たちの歩みを見る', film:'私たちの歩み', again:'もう一度見る', reset:'初めに戻る',
      ending:'ご覧いただき、誠にありがとうございました。', loading:'映像を読み込んでいます…',
      error:'映像を読み込めませんでした。',retry:'もう一度試す',close:'閉じる',on:'音をオンにする',off:'音をオフにする'
    },
    en: {
      brand:'Eight Lights', greeting:'Happy New Year', withLove:'With gratitude',
      pick:'Choose a lantern to reveal a wish', wishFor:'A wish for you', lights:'Eight wishes',
      open:'Open our card', letterTitle:'Warmest New Year wishes',
      message:[
        'Thank you for the kindness and encouragement you have shown us over the past year.',
        'The first thing we made in Japanese class was a small origami helmet. This spring, we look forward to putting on our hard hats and learning from you.',
        'We can already picture our first morning at work in Japan and the joy of saying “おはようございます” to you in person.',
        'May you and your families enjoy a new year filled with good health and happiness.'
      ],
      date:'1 January 2027', sign:'Your future colleagues', celebrate:'Light up the sky', thanks:'With heartfelt thanks',
      filmLabel:'A New Year’s gift', intro:'We made a short film about our journey, from the day we met you to where we are today.',
      watch:'Watch our journey',film:'Our journey',again:'Watch again',reset:'Start again',
      ending:'Thank you for being part of our journey.',loading:'Loading our film…',
      error:'The film couldn’t load. Please try again.',retry:'Try again',close:'Close',on:'Turn sound on',off:'Turn sound off'
    }
  };
  const wishes=[
    {seal:'笑',ja:['笑顔','何気ない会話に笑みがこぼれ、帰り道にもその温かさが残る一年となりますように。'],en:['Laughter','May a conversation with a friend still bring a smile to your face on the way home.']},
    {seal:'安',ja:['安全','毎朝、現場へ向かわれる皆様が、今日も明日も無事に大切な方のもとへ帰れますように。'],en:['Safety','May everyone who sets out for a site each morning return safely to their loved ones.']},
    {seal:'縁',ja:['ご縁','新しい出会いが、幾年先も大切にしたいご縁へと育ちますように。'],en:['Friendship','May a first greeting grow into a friendship that lasts for years.']},
    {seal:'健',ja:['健康','皆様とご家族が、健やかに、笑顔で食卓を囲む日々を過ごされますように。'],en:['Good health','May you and your family enjoy good health and many more meals together.']},
    {seal:'実',ja:['実り','皆様が一枚の図面に込めた思いが、たくさんの方に愛される場所となりますように。'],en:['Fulfilment','May the care you put into a drawing become a place that people love.']},
    {seal:'心',ja:['思いやり','ふとした時にいただく温かい一言が、皆様の心をそっと支えてくれますように。'],en:['Kindness','May a few kind words find you just when you need them.']},
    {seal:'和',ja:['安らぎ','お忙しい一日の終わりに、温かいお茶をゆっくりと味わえるひとときがありますように。'],en:['Peace','May there be time at the end of a busy day to sit down and enjoy a warm cup of tea.']},
    {seal:'幸',ja:['幸せ','大切な方と過ごす何気ないひとときが、いつまでも心に残る思い出となりますように。'],en:['Happiness','May an ordinary moment with someone you love become a lasting memory.']}
  ];
  let lang=location.hash==='#en'?'en':'ja', selected=-1, enabled=false, timer, watched=false;
  const nodes=wishes.map((note,i)=>{
    const button=document.createElement('button');
    button.className='lantern';button.setAttribute('aria-controls','wish');
    const float=document.createElement('span');float.className='floater';
    const img=document.createElement('img');img.alt='';img.src='media/light.svg';img.draggable=false;
    float.append(img);button.append(float);
    const side=Math.abs(i-3.5)/3.5;
    button.style.setProperty('--tilt',(i-3.5)*1.75+'deg');
    button.style.setProperty('--arc',String(side*side));
    button.style.setProperty('--delay',-i*.695+'s');
    button.style.setProperty('--time',3.1+(i%3)*.53+'s');
    button.style.setProperty('--i',i);
    button.addEventListener('click',()=>showWish(i));
    $('#lanterns').append(button);
    return button;
  });
  function focus(el){el.focus({preventScroll:true})}
  function soundTitle(){
    const button=$('#sound'), label=copy[lang][enabled?'off':'on'];
    button.setAttribute('aria-pressed',String(enabled));button.setAttribute('aria-label',label);button.title=label;
  }
  function renderWish(){
    if(selected<0)return;
    const choice=wishes[selected], [name,note]=choice[lang];
    $('#wish h2').textContent=name;$('#wish p').textContent=note;
    $('.stamp').textContent=choice.seal;
    nodes.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===selected)));
  }
  function localize(){
    const t=copy[lang];
    document.documentElement.lang=lang;
    document.title=t.greeting+' 2027 ｜ '+t.brand;
    all('[data-t]').forEach(el=>el.textContent=t[el.dataset.t]);
    if(lang==='ja'){
      const greeting=$('#letterHeading');
      const phrase=document.createElement('span');
      phrase.className='line';
      phrase.textContent='お慶びを申し上げます';
      greeting.replaceChildren('謹んで新年の',phrase);
    }
    all('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.lang===lang)));
    $('.change-lang').textContent=lang==='ja'?'EN':'日本語';
    $('.change-lang').lang=lang==='ja'?'en':'ja';
    all('.dismiss').forEach(el=>el.setAttribute('aria-label',t.close));
    $('#movie').setAttribute('aria-label',t.film);
    $('#lanterns').setAttribute('aria-label',t.lights);
    nodes.forEach((b,i)=>{
      const name=wishes[i][lang][0];
      b.setAttribute('aria-label',lang==='ja'?name+'の灯り':name+' lantern');
    });
    $('#paragraphs').replaceChildren(...t.message.map(text=>{
      const p=document.createElement('p');
      const pieces=text.split(/(「おはようございます」|“おはようございます”)/);
      for (const piece of pieces){
        if(piece.includes('おはよう')) {
          const phrase=document.createElement('span');phrase.lang='ja';phrase.className='salutation';phrase.textContent=piece;p.append(phrase);
        } else p.append(piece);
      }
      return p;
    }));
    soundTitle();renderWish();
  }
  function useLanguage(value) {lang=value;localize()}
  all('[data-lang]').forEach(b=>b.onclick=()=>useLanguage(b.dataset.lang));
  $('.change-lang').onclick=()=>useLanguage(lang==='ja'?'en':'ja');
  $('#sound').onclick=()=>{enabled=sky.sound(!enabled);soundTitle()};
  function show(stage) {
    clearTimeout(timer);
    scene.dataset.page=stage;
    $('#stages').hidden=!['start','wish','fold'].includes(stage);
    $('#stages').inert=stage==='fold';
    $('#greeting').hidden=stage!=='start';$('#wish').hidden=stage==='start';
    $('#thanks').hidden=stage!=='film';$('#restart').hidden=stage!=='film'||!watched;
    if(stage==='start'){selected=-1;nodes.forEach(el=>el.setAttribute('aria-pressed','false'))}
  }
  function showWish(i){
    if(!['start','wish'].includes(scene.dataset.page)) return;
    const bounds=nodes[i].getBoundingClientRect(),s=scene.getBoundingClientRect();
    selected=i;show('wish');renderWish();
    sky.launch(bounds.left+bounds.width/2-s.left,bounds.top+bounds.height*.43-s.top,i%5,true,0,Math.min(s.width*.066,64),false);
    sky.chime([i,(i+2)%8]);
    if(!sky.still.matches)$('#wish').animate([{opacity:.35,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:520,easing:'ease-out'});
    focus($('#open'));
  }
  $('#choose').onclick=()=>showWish(Math.floor(Math.random()*8));
  function openLetter(){
    if(scene.dataset.page!=='wish')return;
    sky.chime([0,2,3,5]);show('fold');
    timer=setTimeout(()=>{
      const r=scene.getBoundingClientRect();
      sky.launch(.5*r.width,.44*r.height,0,true,0,Math.min(r.width*.28,r.height*.24),false);
      card.showModal();card.scrollTop=0;focus($('#letterHeading'));
    },sky.still.matches?0:850);
  }
  $('#open').onclick=openLetter;
  function dismissCard(){
    if(card.open)card.close();
    show('wish');focus($('#open'));
  }
  function fireworks(){
    card.close();show('celebration');sky.finale();
    timer=setTimeout(()=>{
      show('film');focus($('#film-link'));
    },sky.still.matches?0:2720);
  }
  $('#celebrate').onclick=fireworks;
  $('#film-link').onclick=()=>{
    if(scene.dataset.page!=='film')return;
    sky.pause(true);cinema.showModal();window.journey.start();
  };
  function dismissPlayer(){
    $('#movie').pause();cinema.close();sky.pause(false);
    watched=true;$('#restart').hidden=false;focus($('#film-link'));
  }
  $('#restart').onclick=()=>{show('start');focus($('#choose'))};
  [[card,dismissCard],[cinema,dismissPlayer]].forEach(([dialog,close])=>{
    dialog.querySelector('.dismiss').onclick=close;
    dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
    dialog.addEventListener('click',e=>{if(e.target===dialog)close()});
  });
  scene.addEventListener('click',e=>{
    if(e.target.closest('button')||scene.dataset.page==='fold')return;
    const rect=scene.getBoundingClientRect();
    sky.launch(e.clientX-rect.left,e.clientY-rect.top,-1,Math.random()<.18,0,0,false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||e.defaultPrevented||card.open||cinema.open)return;
    if(scene.dataset.page==='fold')dismissCard();
    else if(scene.dataset.page==='wish'){show('start');focus($('#choose'))}
  });
  localize();show('start');
})();
