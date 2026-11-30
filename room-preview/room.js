/* お部屋ページ(素材サイトの素材+はなさん本人のミニキャラだけで構成) */
(function(){
var scene=document.getElementById('rm-scene'); if(!scene) return;
var tag=document.getElementById('rm-tag'),tm;
function say(el,text,ms){
  var s=scene.getBoundingClientRect(),r=el.getBoundingClientRect();
  tag.textContent=text;
  var cx=r.left-s.left+r.width/2,half=tag.offsetWidth/2+8;
  cx=Math.max(half,Math.min(s.width-half,cx));
  tag.style.left=cx+'px';
  var ty=r.top-s.top+r.height*0.12;
  var lg=document.querySelector('header.top .logo');
  if(lg){
    var L=lg.getBoundingClientRect(),tw=tag.offsetWidth,th=tag.offsetHeight;
    if(s.left+cx-tw/2<L.right+8){var mt=L.bottom-s.top+th+16;if(ty<mt)ty=mt}
  }
  var th2=tag.offsetHeight+14;if(ty<th2)ty=th2;
  tag.style.top=ty+'px';
  tag.classList.remove('show');void tag.offsetWidth;tag.classList.add('show');
  clearTimeout(tm);tm=setTimeout(function(){tag.classList.remove('show')},ms||1800);
  el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');
}
/* ---- カレンダー(見た日の月に合わせて日付を描く) ---- */
(function(){
  var d=new Date(),y=d.getFullYear(),m=d.getMonth(),td=d.getDate();
  var N='http://www.w3.org/2000/svg',g=document.getElementById('rm-calbody');
  function T(x,yy,s,size,fill,w){var t=document.createElementNS(N,'text');t.setAttribute('x',x);t.setAttribute('y',yy);t.setAttribute('font-size',size);t.setAttribute('fill',fill);if(w)t.setAttribute('font-weight',w);t.textContent=s;g.appendChild(t);return t}
  var en=['January','February','March','April','May','June','July','August','September','October','November','December'];
  T(48,36,m+1,13,'#E5638A',700);T(80,35.5,en[m]+' '+y,5.2,'#8a5a6a',700);
  var first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate(),rows=Math.ceil((first+days)/7);
  var x0=24,cw=13.08,y0=45.6,rh=70.7/rows,i,r,c;
  for(i=0;i<=rows;i++){var l=document.createElementNS(N,'line');l.setAttribute('x1',x0);l.setAttribute('x2',x0+cw*7);l.setAttribute('y1',y0+rh*i);l.setAttribute('y2',y0+rh*i);l.setAttribute('stroke','#E9D3DB');l.setAttribute('stroke-width',.4);g.appendChild(l)}
  for(i=1;i<=days;i++){
    r=Math.floor((first+i-1)/7);c=(first+i-1)%7;
    var cx=x0+cw*c+cw/2,cy=y0+rh*r+rh/2+1.6;
    if(i===td){var o=document.createElementNS(N,'circle');o.setAttribute('cx',cx);o.setAttribute('cy',cy-1.7);o.setAttribute('r',4.6);o.setAttribute('fill','#E87BA0');g.appendChild(o)}
    T(cx,cy,i,5.4,i===td?'#fff':(c===0?'#E5638A':c===6?'#5B9BD5':'#444'),i===td?700:500);
  }
})();
/* ---- 家具をタップ → 既存のページへ ---- */
var PL={contact:1,omikuji:1,stamp:1,msg:1};
function go(act){
  if(act==='sns'){document.getElementById('rm-sns').classList.add('on');return}
  var map={top:['top',null],week:['top','#week-card'],gallery:['profile','#gallery-card'],profile:['profile',null],contact:['play','[data-seg=contact]'],omikuji:['play','[data-seg=omikuji]'],stamp:['play','[data-seg=stamp]'],msg:['play','[data-seg=msg]'],news:['top','#news-card']};
  var t=map[act]; if(!t) return;
  showPage(t[0]);
  if(PL[act]){var b=document.querySelector(t[1]);if(b)b.click()}
  if(t[1]&&!PL[act]){setTimeout(function(){var e=document.querySelector(t[1]);if(e)e.scrollIntoView({behavior:'smooth',block:'start'})},120)}
}
var dest={top:'はなのページ',sns:'外部リンク',week:'今週の配信予定',gallery:'ギャラリー',profile:'プロフィール',contact:'お問い合わせ',omikuji:'おみくじ',stamp:'スタンプ',msg:'メッセージ',news:'お知らせ'};
var armed=null,armTm;
function disarm(){if(armed){armed.classList.remove('armed');armed=null}clearTimeout(armTm)}
document.querySelectorAll('#page-room .rm-item[data-act]').forEach(function(b){
  b.addEventListener('click',function(){
    var a=b.dataset.act;
    if(armed===b){disarm();tag.classList.remove('show');go(a);return}
    disarm();armed=b;b.classList.add('armed');
    say(b,dest[a]+'へ行く？ もう1回タップ',3200);
    armTm=setTimeout(disarm,3200);
  });
});
document.getElementById('rm-sns').addEventListener('click',function(e){if(e.target===this||e.target.classList.contains('x'))this.classList.remove('on')});
/* ---- 電気のオンオフ ---- */
document.getElementById('rm-light').addEventListener('click',function(){
  disarm();
  var n=scene.classList.toggle('night');
  say(document.getElementById('rm-chibi'),n?'おやすみにゃ…':'ぱっ！まぶしいにゃ');
});
/* ---- 猫のはなちゃん: タップでおしゃべり、つまんで好きな場所へ ---- */
var lines=['にゃっ！','いらっしゃいにゃ♡','ゆっくりしていってね','なでなでして〜','ごはんまだ〜？'];
var places=['ここがいいにゃ♡','ここ落ち着くにゃ〜','ふかふかにゃ♡','おひっこしにゃ！','いい眺めにゃ','ここでお昼寝するにゃ','あったかいにゃ〜','とうちゃくにゃ！','ここ、ひみつ基地にゃ','見つけたにゃ♪','たかいたかいにゃ〜','ここでまってるにゃ','ごろごろにゃ♡','特等席にゃ！'];
var spot={
 bed:['ふかふかにゃ♡','ベッドでごろごろにゃ〜','おふとん、あったかいにゃ','ここで寝るにゃ…zzz'],
 window:['いい眺めにゃ','おそと見てるにゃ','おひさま気持ちいいにゃ〜','なにか来ないかにゃ？'],
 tansu:['タンスの上、たかいにゃ！','たかいたかいにゃ〜','ここは特等席にゃ！','見はらし最高にゃ'],
 table:['テーブルの上にゃ！','おやつはどこにゃ？','ここでお茶するにゃ♪','おぎょうぎ悪いにゃ？'],
 frame:['はなさんの絵、すてきにゃ','おえかき見てるにゃ','かざってあるにゃ♪'],
 calendar:['今日は何日にゃ？','予定みてるにゃ','カレンダーとにらめっこにゃ'],
 board:['おしらせ、はってあるにゃ','なにか新しいお知らせあるかにゃ？'],
 omikuji:['大吉がいいにゃ！','ひいてみるにゃ？'],stamp:['スタンプ集めるにゃ！','ぜんぶ集まるかにゃ？'],phone:['もしもしにゃ？','じりりりーんにゃ！'],letter:['おてがみ書くにゃ？','なんて書こうかにゃ〜'],
 light:['まぶしいにゃ〜','おほしさまみたいにゃ','ぶらぶらするにゃ！']
};
var li=0,cb=document.getElementById('rm-chibi');
try{var sp=JSON.parse(localStorage.getItem('hanaPos')||'null');if(sp){cb.style.left=sp.l+'%';cb.style.top=sp.t+'%'}}catch(e){}
function placeLine(){
  var c=cb.getBoundingClientRect(),px=c.left+c.width/2,py=c.top+c.height*0.7,hit=null;
  ['light','calendar','window','frame','board','omikuji','stamp','phone','letter','tansu','bed','table','table2'].forEach(function(id){
    var r=document.getElementById('rm-'+id).getBoundingClientRect();
    if(px>r.left&&px<r.right&&py>r.top&&py<r.bottom)hit=id;
  });
  var a=hit?spot[hit]:places;
  return a[Math.floor(Math.random()*a.length)];
}
var dr=null,moved=false;
cb.addEventListener('pointerdown',function(e){
  disarm();
  var s=scene.getBoundingClientRect(),r=cb.getBoundingClientRect();
  dr={ox:e.clientX-r.left,oy:e.clientY-r.top,sx:e.clientX,sy:e.clientY,sw:s.width,sh:s.height,sl:s.left,st:s.top,w:r.width,h:r.height};
  moved=false;cb.setPointerCapture(e.pointerId);
});
cb.addEventListener('pointermove',function(e){
  if(!dr)return;
  if(!moved&&Math.hypot(e.clientX-dr.sx,e.clientY-dr.sy)<6)return;
  if(!moved){moved=true;cb.classList.add('drag');tag.classList.remove('show')}
  var l=(e.clientX-dr.ox-dr.sl)/dr.sw*100,t=(e.clientY-dr.oy-dr.st)/dr.sh*100;
  var mw=dr.w/dr.sw*100,mh=dr.h/dr.sh*100;
  l=Math.max(-mw*0.2,Math.min(100-mw*0.8,l));t=Math.max(0,Math.min(100-mh*0.7,t));
  cb.style.left=l+'%';cb.style.top=t+'%';
});
cb.addEventListener('pointerup',function(){
  if(!dr)return;
  var was=moved;dr=null;cb.classList.remove('drag');
  if(was){
    try{localStorage.setItem('hanaPos',JSON.stringify({l:parseFloat(cb.style.left),t:parseFloat(cb.style.top)}))}catch(x){}
    say(cb,placeLine());
  }else{say(cb,lines[li++%lines.length])}
});
cb.addEventListener('pointercancel',function(){dr=null;cb.classList.remove('drag')});
/* 説明は、はじめの1回だけ(チュートリアル) */
var hint=document.getElementById('rm-hint');
if(hint){
  var seen=false;try{seen=localStorage.getItem('hanaRoomHint')==='1'}catch(e){}
  if(/[?&]hint=1/.test(location.search))seen=false;
  if(seen){hint.remove()}
  else{
    var closed=false;
    var closeH=function(){if(closed)return;closed=true;hint.classList.add('gone');try{localStorage.setItem('hanaRoomHint','1')}catch(e){}setTimeout(function(){hint.remove()},600)};
    hint.addEventListener('click',closeH);
    scene.addEventListener('pointerdown',closeH,{once:true});
    setTimeout(closeH,12000);
  }
}
})();
