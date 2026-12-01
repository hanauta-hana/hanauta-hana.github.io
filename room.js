/* お部屋ページ(素材サイトの素材+はなさん本人のミニキャラだけで構成) */
(function(){
var scene=document.getElementById('rm-scene'); if(!scene) return;
var tag=document.getElementById('rm-tag'),tm;
function setVh(){var h=(window.visualViewport&&window.visualViewport.height)||window.innerHeight;document.documentElement.style.setProperty('--rmvh',Math.round(h)+'px')}
setVh();window.addEventListener('resize',setVh);window.addEventListener('orientationchange',setVh);if(window.visualViewport)window.visualViewport.addEventListener('resize',setVh);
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
/* ---- ページをお部屋の上に重ねて開く ---- */
var shX=innerWidth/2,shY=innerHeight/2,shOn=null,shBack=null;
document.addEventListener('pointerdown',function(e){shX=e.clientX;shY=e.clientY},true);
function sheetScene(on){
  var sc=document.getElementById('rm-scene');if(!sc)return;
  sc.style.transformOrigin=shX+'px '+shY+'px';
  sc.style.transition='transform .55s cubic-bezier(.2,.8,.2,1),filter .55s';
  sc.style.transform=on?'scale(1.28)':'';
  sc.style.filter=on?'blur(1.5px) brightness(.92)':'';
}
function closeSheet(quick){
  if(!shOn)return;var p=shOn;shOn=null;
  document.body.classList.remove('sheet-open');
  if(shBack)shBack.classList.remove('on');
  sheetScene(false);
  if(quick){p.classList.remove('sheet-on','sheet-out');return}
  p.classList.add('sheet-out');
  setTimeout(function(){p.classList.remove('sheet-on','sheet-out')},320);
}
function openSheet(name){
  var p=document.getElementById('page-'+name);if(!p)return;
  if(!document.body.classList.contains('on-room')){showPage(name);return}
  if(shOn)closeSheet(true);
  if(!shBack){shBack=document.createElement('div');shBack.className='sheet-back';shBack.addEventListener('click',function(){closeSheet()});(document.querySelector('main')||document.body).appendChild(shBack)}
  if(!p.querySelector('.sheet-bar')){
    var bar=document.createElement('div');bar.className='sheet-bar';
    bar.innerHTML='<i></i><button type="button">\u2715 \u3068\u3058\u308b</button>';
    bar.querySelector('button').addEventListener('click',function(){closeSheet()});
    var y0=null;
    bar.addEventListener('touchstart',function(e){y0=e.touches[0].clientY},{passive:true});
    bar.addEventListener('touchend',function(e){if(y0!==null&&e.changedTouches[0].clientY-y0>60)closeSheet();y0=null});
    p.insertBefore(bar,p.firstChild);
  }
  p.scrollTop=0;shOn=p;
  p.classList.add('sheet-on');document.body.classList.add('sheet-open');
  shBack.classList.add('on');sheetScene(true);
}
window.openSheet=openSheet;window.closeSheet=closeSheet;
var _sp=window.showPage;window.showPage=function(n,p){closeSheet(true);return _sp(n,p)};
/* ---- 家具をタップ → 既存のページへ ---- */
var PL={contact:1,omikuji:1,stamp:1,msg:1};
function go(act){
  if(act==='sns'){document.getElementById('rm-sns').classList.add('on');return}
  if(act==='sleep'){var sc=document.getElementById('rm-scene');if(sc)sc.classList.toggle('night');return}
  if(act==='play'){document.getElementById('rm-play').classList.add('on');return}
  var map={top:['top',null],week:['top','#week-card'],gallery:['profile','#gallery-card'],profile:['profile',null],contact:['play','[data-seg=contact]'],omikuji:['play','[data-seg=omikuji]'],stamp:['play','[data-seg=stamp]'],msg:['play','[data-seg=msg]'],news:['top','#news-card']};
  var t=map[act]; if(!t) return;
  openSheet(t[0]);
  if(PL[act]){var b=document.querySelector(t[1]);if(b)b.click()}
  if(t[1]&&!PL[act]){setTimeout(function(){var e=document.querySelector(t[1]);if(e)e.scrollIntoView({behavior:'smooth',block:'start'})},120)}
}
var fname={post:'郵便受け',window:'窓',calendar:'カレンダー',frame:'ポスター',light:'ランプ',tansu:'本棚',bed:'ベッド',phone:'パソコン',board:'掲示板',yarn:'毛糸玉'};
var dest={sleep:'おやすみ',post:'メッセージ',top:'立ち絵',sns:'外部リンク',play:'あそぶ',week:'今週の配信予定',gallery:'ギャラリー',profile:'プロフィール',contact:'お問い合わせ',omikuji:'おみくじ',stamp:'スタンプ',msg:'メッセージ',news:'お知らせ'};
var desc={sleep:'お部屋を夜にしたり、昼にもどしたりできるよ',post:'メッセージとお問い合わせを送れるよ',top:'はなの立ち絵をじっくり見られるよ',sns:'配信やSNSなど、外のリンクがまとまっているよ',play:'おみくじ・スタンプ・メッセージで遊べるよ',week:'今週の配信予定をチェックできるよ',gallery:'イラストやギャラリーを見られるよ',profile:'はなのプロフィールだよ',contact:'お仕事やご連絡はこちらから',news:'最新のお知らせを見られるよ'};
var infoT=document.getElementById('rm-info-t'),infoD=document.getElementById('rm-info-d'),infoEl=document.getElementById('rm-info'),infoTm;
function info(t,d){infoT.textContent=t;infoD.textContent=d;infoEl.classList.add('on')}
function infoOff(){infoEl.classList.remove('on');infoT.textContent='お部屋をさんぽしてね';infoD.textContent='家具をタップすると、名前と行き先が出るよ'}
var goM=document.getElementById('rm-go'),goB=document.getElementById('rm-go-b'),goT=document.getElementById('rm-go-t'),goAct=null;
var goLab={sleep:['おやすみ','おやすみする／おきる'],post:['メッセージ・お問い合わせ','メッセージを送る'],top:['立ち絵','立ち絵を見る'],news:['お知らせ','お知らせを見る'],week:['今週の配信予定','配信予定を見る'],gallery:['ギャラリー','ギャラリーを見る'],profile:['プロフィール','プロフィールを見る'],contact:['お問い合わせ','お問い合わせをひらく']};
var goFn='';
var goB2=document.getElementById('rm-go-b2');
function openGo(a){if(!goLab[a]){go(a);return}goAct=(a==='post')?'msg':a;goB2.style.display=(a==='post')?'':'none';goT.textContent=(goFn?goFn+'｜':'')+goLab[a][0];goB.textContent=goLab[a][1];goM.classList.add('on')}
goM.addEventListener('click',function(e){if(e.target===goM||e.target.classList.contains('x')){goM.classList.remove('on');return}if(e.target===goB){goM.classList.remove('on');go(goAct)}if(e.target===goB2){goM.classList.remove('on');go('contact')}});
var armed=null,armTm;
function disarm(){if(armed){armed.classList.remove('armed');armed=null;infoOff()}clearTimeout(armTm)}
document.querySelectorAll('#page-room .rm-item[data-act]').forEach(function(b){
  b.addEventListener('click',function(){
    var a=b.dataset.act;
    if(armed===b){var zk=b.id.replace('rm-','');goFn=fname[zk]||'';disarm();tag.classList.remove('show');if(window.RM3D&&RM3D.zoomTo)RM3D.zoomTo(zk);setTimeout(function(){openGo(a)},380);return}
    disarm();armed=b;b.classList.add('armed');
    info((fname[b.id.replace('rm-','')]||'')+'：'+(a==='sleep'?'おやすみする？':a==='play'?'あそぶ？':dest[a]+'へ行く？'),(desc[a]||'')+(a==='sleep'?'\nもう1回タップで切りかえるよ':'\nもう1回タップでメニューがひらくよ'));
    armTm=setTimeout(disarm,3200);
  });
});
var pm=document.getElementById('rm-play');pm.querySelector('h3').textContent='毛糸玉｜あそぶ';document.querySelector('#rm-sns h3').textContent='窓｜外部リンク';
pm.addEventListener('click',function(e){if(e.target===pm||e.target.classList.contains('x')){pm.classList.remove('on');return}var g=e.target.closest('[data-go]');if(g){pm.classList.remove('on');go(g.dataset.go)}});
document.getElementById('rm-sns').addEventListener('click',function(e){if(e.target===this||e.target.classList.contains('x'))this.classList.remove('on')});
/* ---- 案内ラベル: 最初だけ表示、背景タップでまた表示 ---- */
var labTm;function showLabels(ms){scene.classList.add('showlab');clearTimeout(labTm);labTm=setTimeout(function(){scene.classList.remove('showlab')},ms||5000)}
var cvs=document.getElementById('rm-canvas');

/* ---- メニュー(右上)と情報の帯 ---- */
var mn=document.getElementById('rm-menu');
/* クレジット(フッターのものを複製してメニューの一番下に入れる) */
var cr0=document.querySelector('footer.foot .credit');if(cr0){var cr1=cr0.cloneNode(true);cr1.classList.add('menu-credit');mn.querySelector('.rm-box').appendChild(cr1);cr1.addEventListener('toggle',function(){if(cr1.open)setTimeout(function(){cr1.scrollIntoView({behavior:'smooth',block:'end'})},60)})}
document.getElementById('rm-menubtn').addEventListener('click',function(){disarm();mn.classList.add('on')});
document.getElementById('rm-menubtn2').addEventListener('click',function(){mn.classList.add('on')});
mn.addEventListener('click',function(e){if(e.target===mn||e.target.classList.contains('x')){mn.classList.remove('on');return}var g=e.target.closest('[data-go]');if(g){mn.classList.remove('on');go(g.dataset.go)}});
var band=document.getElementById('rm-band'),bandT=document.getElementById('rm-band-t'),bandI=0,bandAct='news';
function bandItems(){
  var a=[];document.querySelectorAll('#news li').forEach(function(n){
    if(!n.textContent.trim()||/いまはお知らせはありません/.test(n.textContent))return;
    var tm=n.querySelector('time'),d=tm?tm.textContent:'';
    a.push({k:'news',l:'お知らせ',t:(d?d+' ':'')+n.textContent.replace(d,'').trim()})});
  return a.slice(0,5);
}
function bandShow(){var a=bandItems();if(!a.length){band.style.visibility='hidden';return}band.style.visibility='';var it=a[bandI++%a.length];if(a.length<2&&bandT.textContent===it.t&&!bandT.classList.contains('mq'))return;band.classList.add('swap');setTimeout(function(){band.querySelector('em').textContent=it.l;bandT.textContent='';var ii=document.createElement('i');ii.textContent=it.t;bandT.appendChild(ii);bandT.classList.remove('mq');bandT.style.removeProperty('--mq');var ov=ii.scrollWidth-bandT.clientWidth;if(ov>4){bandT.style.setProperty('--mq',-(ov+8)+'px');void bandT.offsetWidth;bandT.classList.add('mq')}bandAct=it.k;band.classList.remove('swap')},180)}
band.addEventListener('click',function(){disarm();go(bandAct)});
setTimeout(bandShow,600);setInterval(bandShow,4500);
/* ---- 拡大から戻る: 選択画面が全部閉じたら部屋全体に戻す ---- */
var zms=['rm-go','rm-play','rm-sns'].map(function(i){return document.getElementById(i)});
var zmo=new MutationObserver(function(){if(!zms.some(function(m){return m.classList.contains('on')})&&window.RM3D&&RM3D.zoomOut)RM3D.zoomOut()});
zms.forEach(function(m){zmo.observe(m,{attributes:true,attributeFilter:['class']})});
/* ---- 時間で昼夜を自動で切り替え(18時〜6時は夜) ---- */
(function(){var h=new Date().getHours();if(h>=18||h<6)scene.classList.add('night')})();
/* ---- 電気のオンオフ ---- */
document.getElementById('rm-light').addEventListener('click',function(){
  disarm();
  var n=scene.classList.toggle('night');
  say(document.getElementById('rm-chibi'),n?'おやすみにゃ…':'ぱっ！まぶしいにゃ');
});
/* ---- 猫のはな: タップでおしゃべり、つまんで好きな場所へ ---- */
var lines=['にゃっ！','いらっしゃいにゃ♡','ゆっくりしていってね','なでなでして〜','ごはんまだ〜？'];
var places=['ここがいいにゃ♡','ここ落ち着くにゃ〜','ふかふかにゃ♡','おひっこしにゃ！','いい眺めにゃ','ここでお昼寝するにゃ','あったかいにゃ〜','とうちゃくにゃ！','ここ、ひみつ基地にゃ','見つけたにゃ♪','たかいたかいにゃ〜','ここでまってるにゃ','ごろごろにゃ♡','特等席にゃ！'];
var spot={
 bed:['ふかふかにゃ♡','ベッドでごろごろにゃ〜','おふとん、あったかいにゃ','ここで寝るにゃ…zzz'],
 window:['いい眺めにゃ','おそと見てるにゃ','おひさま気持ちいいにゃ〜','なにか来ないかにゃ？'],
 tansu:['本棚の上、たかいにゃ！','たかいたかいにゃ〜','ここは特等席にゃ！','見はらし最高にゃ'],
 table:['テーブルの上にゃ！','おやつはどこにゃ？','ここでお茶するにゃ♪','おぎょうぎ悪いにゃ？'],
 frame:['はなさんの絵、すてきにゃ','おえかき見てるにゃ','かざってあるにゃ♪'],
 calendar:['今日は何日にゃ？','予定みてるにゃ','カレンダーとにらめっこにゃ'],
 board:['おしらせ、はってあるにゃ','なにか新しいお知らせあるかにゃ？'],
 yarn:['にゃんにゃん、あそぶにゃ！','くるくるころころにゃ〜'],phone:['パソコン、かたかたにゃ','なにか調べものにゃ？','ネットサーフィンにゃ♪'],
 light:['まぶしいにゃ〜','おほしさまみたいにゃ','ぶらぶらするにゃ！']
};
var li=0,cb=document.getElementById('rm-chibi');
function placeLine(){
  var c=cb.getBoundingClientRect(),px=c.left+c.width/2,py=c.top+c.height*0.85,hit=null;
  ['light','calendar','window','frame','board','yarn','phone','tansu','bed'].forEach(function(id){
    var r=document.getElementById('rm-'+id).getBoundingClientRect();
    if(px>r.left&&px<r.right&&py>r.top&&py<r.bottom)hit=id;
  });
  var a=hit&&spot[hit]?spot[hit]:places;
  return a[Math.floor(Math.random()*a.length)];
}
var dr=null,moved=false;
cb.addEventListener('pointerdown',function(e){
  disarm();
  var r=cb.getBoundingClientRect();
  dr={sx:e.clientX,sy:e.clientY,off:r.height*0.42};
  moved=false;cb.setPointerCapture(e.pointerId);
});
cb.addEventListener('pointermove',function(e){
  if(!dr)return;
  if(!moved&&Math.hypot(e.clientX-dr.sx,e.clientY-dr.sy)<6)return;
  if(!moved){moved=true;cb.classList.add('drag');tag.classList.remove('show')}
  if(window.RM3D)window.RM3D.dragTo(e.clientX,e.clientY,dr.off);
});
cb.addEventListener('pointerup',function(){
  if(!dr)return;
  var was=moved;dr=null;cb.classList.remove('drag');
  if(was){
    if(window.RM3D)window.RM3D.save();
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

/* 画面の一番上（ステータスバー側）の色を、お部屋の空に合わせる */
(function(){
  var sc=document.getElementById('rm-scene');if(!sc)return;
  var meta=document.querySelector('meta[name="theme-color"]');
  function sync(){
    var night=sc.classList.contains('night'),on=document.body.classList.contains('on-room');
    var c=on?(night?'#6d4a97':'#9fd8f6'):'#f6a8c8';
    if(meta)meta.setAttribute('content',c);
    document.documentElement.style.backgroundColor=on?c:'';
  }
  new MutationObserver(sync).observe(sc,{attributes:true,attributeFilter:['class']});
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
  sync();
})();
})();
