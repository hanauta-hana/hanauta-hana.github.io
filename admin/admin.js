(function(){
'use strict';
var C = window.HANA, API = window.HanaAPI;
var $ = function(s,r){return (r||document).querySelector(s)};
var DAYS = ['日','月','火','水','木','金','土'];
var pass = '';
var cur = null;        // 現在の設定(初期設定+保存済み)

/* ---------- 小さな部品 ---------- */
function h(tag,attrs){
  var el=document.createElement(tag);
  Object.keys(attrs||{}).forEach(function(k){
    if(k==='class') el.className=attrs[k];
    else if(k==='text') el.textContent=attrs[k];
    else if(k.slice(0,2)==='on') el.addEventListener(k.slice(2),attrs[k]);
    else if(attrs[k]!==false&&attrs[k]!=null) el.setAttribute(k,attrs[k]);
  });
  for(var i=2;i<arguments.length;i++){
    var c=arguments[i]; if(c==null) continue;
    el.appendChild(typeof c==='string'?document.createTextNode(c):c);
  }
  return el;
}
var toastT;
function toast(msg){var t=$('#toast');t.textContent=msg;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove('on')},2200)}
function clone(x){return JSON.parse(JSON.stringify(x))}
function imgUrl(src){return /^data:/.test(src)?src:'../'+src}
function today(){var d=new Date(Date.now()+(new Date().getTimezoneOffset()+540)*60000);
  return d.getFullYear()+'.'+('0'+(d.getMonth()+1)).slice(-2)+'.'+('0'+d.getDate()).slice(-2)}

function save(key,value,btn){
  if(JSON.stringify(value).length>1800000){toast('データが大きすぎます。写真を減らしてください');return Promise.resolve(false)}
  if(btn){btn.disabled=true}
  return API.saveSetting(pass,key,value).then(function(){
    cur[key]=value; toast('保存しました🌸'); return true;
  }).catch(function(e){
    toast(e&&e.message==='quota'?'保存できません(容量がいっぱいです)':'保存できませんでした');
    return false;
  }).then(function(ok){ if(btn) btn.disabled=false; return ok; });
}

/* ---------- 未対応メッセージの件数(この端末に記録) ---------- */
var DONE_KEY='hana_msg_done', inboxRows={m:null,c:null};
function doneSet(){try{return JSON.parse(localStorage.getItem(DONE_KEY)||'{}')||{}}catch(e){return {}}}
function isDone(k){return !!doneSet()[k]}
function setDone(k,v){var d=doneSet(); if(v) d[k]=1; else delete d[k]; try{localStorage.setItem(DONE_KEY,JSON.stringify(d))}catch(e){} refreshBadge()}
function pendingCount(t){return (inboxRows[t]||[]).filter(function(r){return !isDone(t+r.id)}).length}
function refreshBadge(){
  var tile=document.querySelector('.tile[data-panel="inbox"]'); if(!tile) return;
  var n=pendingCount('m')+pendingCount('c'), b=tile.querySelector('.bdg');
  if(!n){ if(b) b.remove(); return; }
  if(!b){ b=document.createElement('span'); b.className='bdg'; tile.appendChild(b); }
  b.textContent=n>99?'99+':String(n);
}
function loadInboxBadge(){
  if(!pass) return;
  API.listMessages(pass).then(function(r){inboxRows.m=r||[];refreshBadge()}).catch(function(){});
  API.listContacts(pass).then(function(r){inboxRows.c=r||[];refreshBadge()}).catch(function(){});
}

/* ---------- 画面の切り替え ---------- */
function show(which){
  ['login','menu','panel'].forEach(function(id){$('#'+id).hidden=(id!==which)});
  window.scrollTo(0,0);
}
function openPanel(name){
  var body=$('#panel-body'); body.innerHTML='';
  PANELS[name](body);
  show('panel');
}
$('#back').addEventListener('click',function(){show('menu');loadInboxBadge()});
document.querySelectorAll('.tile').forEach(function(t){
  t.addEventListener('click',function(){openPanel(t.dataset.panel)});
});

/* ---------- ログイン ---------- */
if(!API.live){$('#demo-note').hidden=false;$('#demo-pass').textContent=API.demoPass}
function enter(p){
  pass=p;
  return API.getSettings().then(function(s){cur=s;show('menu');loadInboxBadge()});
}
$('#login-form').addEventListener('submit',function(e){
  e.preventDefault();
  var st=$('#login-status'), p=$('#pass').value;
  st.className='status'; st.textContent='確認中…';
  API.verify(p).then(function(ok){
    if(!ok){st.className='status ng';st.textContent='合言葉がちがうみたい';return}
    try{localStorage.setItem('hana_admin_pass',p)}catch(x){}
    return enter(p);
  }).catch(function(){st.className='status ng';st.textContent='つながりませんでした'});
});
$('#logout').addEventListener('click',function(){
  try{localStorage.removeItem('hana_admin_pass');sessionStorage.removeItem('hana_admin_pass')}catch(x){}
  pass='';$('#pass').value='';show('login');
});
(function(){var p='';try{p=localStorage.getItem('hana_admin_pass')||sessionStorage.getItem('hana_admin_pass')||''}catch(x){}
  if(p) API.verify(p).then(function(ok){if(ok) enter(p)}).catch(function(){});})();

/* ---------- 画像の縮小(アップロード用) ---------- */
function resize(file,maxSide){
  return new Promise(function(res,rej){
    if(!/^image\//.test(file.type)) return rej(new Error('image only'));
    var fr=new FileReader();
    fr.onerror=function(){rej(new Error('read'))};
    fr.onload=function(){
      var im=new Image();
      im.onerror=function(){rej(new Error('decode'))};
      im.onload=function(){
        var r=Math.min(1,maxSide/Math.max(im.width,im.height));
        var cv=document.createElement('canvas'); cv.width=Math.round(im.width*r); cv.height=Math.round(im.height*r);
        cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);
        var q=.85, out=cv.toDataURL('image/webp',q);
        if(out.indexOf('data:image/webp')!==0) out=cv.toDataURL('image/png');   // webp非対応の端末
        while(out.length>450000&&q>.45&&out.indexOf('data:image/webp')===0){q-=.1;out=cv.toDataURL('image/webp',q)}
        res(out);
      };
      im.src=fr.result;
    };
    fr.readAsDataURL(file);
  });
}

/* ---------- パネル ---------- */
var PANELS={};

/* 配信予定 */
PANELS.schedule=function(body){
  var d=clone(cur.schedule||{default:[],override:{}}); d.override=d.override||{};
  body.appendChild(h('div',{class:'card'},h('h2',{text:'配信予定'}),
    h('p',{class:'note',text:'毎日の基本の時間と、曜日ごとのお休み・変更を決めます。'})));
  var box=h('div',{class:'card'}); body.appendChild(box);

  function slotEditor(list,rerender){
    var wrap=h('div');
    list.forEach(function(s,i){
      var time=h('input',{type:'time',value:s.time||'',onchange:function(){s.time=this.value}});
      var title=h('input',{type:'text',value:s.title||'',placeholder:'例: 定期雑談配信',maxlength:'40',oninput:function(){s.title=this.value}});
      var memo=h('input',{type:'text',value:s.memo||'',placeholder:'ひとこと(なくてもOK)',maxlength:'40',oninput:function(){s.memo=this.value}});
      wrap.appendChild(h('div',{class:'slot'},
        h('div',{class:'r1'},time,title),
        h('div',{class:'r2'},memo,h('button',{class:'btn small del',type:'button',text:'削除',onclick:function(){list.splice(i,1);rerender()}}))));
    });
    wrap.appendChild(h('button',{class:'btn small mint',type:'button',text:'＋ 時間を追加',onclick:function(){
      if(list.length>=5){toast('1日5つまでです');return}
      list.push({time:'20:00',title:'',memo:''});rerender()}}));
    return wrap;
  }
  function draw(){
    box.innerHTML='';
    box.appendChild(h('h3',{text:'毎日の基本'}));
    box.appendChild(slotEditor(d.default,draw));
    box.appendChild(h('h3',{text:'曜日ごとの変更'}));
    [1,2,3,4,5,6,0].forEach(function(w){
      var mode=(d.override[w]===undefined||d.override[w]===null)?'normal':(d.override[w].length===0?'off':'custom');
      var sel=h('select',{onchange:function(){
        if(this.value==='normal') delete d.override[w];
        else if(this.value==='off') d.override[w]=[];
        else d.override[w]=clone(d.default.length?d.default:[{time:'20:00',title:'',memo:''}]);
        draw();
      }},
        h('option',{value:'normal',text:'いつもどおり',selected:mode==='normal'}),
        h('option',{value:'off',text:'お休み',selected:mode==='off'}),
        h('option',{value:'custom',text:'この曜日だけ変更',selected:mode==='custom'}));
      var day=h('div',{class:'day'},h('b',{text:DAYS[w]}),sel);
      if(mode==='custom') day.appendChild(slotEditor(d.override[w],draw));
      box.appendChild(day);
    });
    var btn=h('button',{class:'btn big',type:'button',text:'保存する',onclick:function(){
      var bad=false;
      function clean(l){return l.filter(function(s){if(!s.time||!(s.title||'').trim()){bad=true;return false}return true})}
      var out={default:clean(d.default),override:{}};
      Object.keys(d.override).forEach(function(k){out.override[k]=clean(d.override[k])});
      if(bad) toast('時間とタイトルが空の行は、保存されません');
      d=out; save('schedule',out,btn).then(draw);
    }});
    box.appendChild(btn);
  }
  draw();
};

/* お知らせ */
PANELS.news=function(body){
  var list=clone(cur.news||[]);
  body.appendChild(h('div',{class:'card'},h('h2',{text:'お知らせ'}),
    h('p',{class:'note',text:'ホームに出る文章です。新しいものが上に出ます。直したいときは、各お知らせの「編集」を押してください。長い文章でも、表示は自動で調整されるので大丈夫です(120文字まで)。'})));
  var add=h('div',{class:'card'});
  var editIdx=-1;
  var date=h('input',{type:'text',value:today(),maxlength:'12'});
  var text=h('textarea',{rows:'3',maxlength:'120',placeholder:'お知らせの文章(120文字まで)'});
  var ttl=h('h3',{text:'新しく追加'});add.appendChild(ttl);
  add.appendChild(h('label',{},'日付',date));
  add.appendChild(h('label',{},'文章',text));
  var box=h('div',{class:'card'});
  var sbtn=h('button',{class:'btn big',type:'button',text:'追加して保存',onclick:function(){
    if(!text.value.trim()){toast('文章を書いてね');return}
    var item={date:date.value.trim()||today(),text:text.value.trim()};
    var next=editIdx>=0?list.map(function(n,k){return k===editIdx?item:n}):[item].concat(list).slice(0,20);
    var btn=this;
    save('news',next,btn).then(function(ok){if(ok){list=next;text.value='';date.value=today();editIdx=-1;ttl.textContent='新しく追加';sbtn.textContent='追加して保存';draw()}});
  }});
  add.appendChild(sbtn);
  body.appendChild(add); body.appendChild(box);
  function draw(){
    box.innerHTML=''; box.appendChild(h('h3',{text:'いま出ているお知らせ'}));
    if(!list.length) box.appendChild(h('p',{class:'note',text:'まだありません'}));
    list.forEach(function(n,i){
      box.appendChild(h('div',{class:'msg'},h('time',{text:n.date}),n.text,
        h('div',{},h('button',{class:'btn small',type:'button',text:'編集',onclick:function(){
          editIdx=i;date.value=n.date;text.value=n.text;ttl.textContent='お知らせを編集中';sbtn.textContent='直して保存';
          add.scrollIntoView({behavior:'smooth',block:'start'});text.focus();
        }}),h('button',{class:'btn small del',type:'button',text:'削除',onclick:function(){
          var next=list.slice(); next.splice(i,1);
          save('news',next).then(function(ok){if(ok){list=next;if(editIdx>=0){editIdx=-1;text.value='';date.value=today();ttl.textContent='新しく追加';sbtn.textContent='追加して保存'}draw()}});
        }}))));
    });
  }
  draw();
};

/* プロフィール */
PANELS.home=function(body){
  var p=clone(cur.home||{});
  var card=h('div',{class:'card'},h('h2',{text:'ホームの言葉'}));
  var serifs=(p.serifs&&p.serifs.length)?p.serifs.slice():(p.serif?[p.serif]:['']);
  var box=h('div',{class:'serif-list'});
  function sync(){ p.serifs=serifs.filter(function(t){return String(t).trim()}); p.serif=p.serifs[0]||''; }
  function draw(){
    box.innerHTML='';
    serifs.forEach(function(t,i){
      var ta=h('textarea',{rows:'2',maxlength:'40'}); ta.value=t;
      ta.addEventListener('input',function(){serifs[i]=ta.value;sync()});
      var row=h('div',{class:'serif-row'},ta);
      if(serifs.length>1) row.appendChild(h('button',{class:'btn mint',type:'button',text:'消す',onclick:function(){serifs.splice(i,1);sync();draw()}}));
      box.appendChild(row);
    });
    if(serifs.length<8) box.appendChild(h('button',{class:'btn mint',type:'button',text:'＋ セリフを増やす',onclick:function(){serifs.push('');draw()}}));
  }
  card.appendChild(h('label',{},'立ち絵のふきだし(セリフ)',h('small',{text:'立ち絵の近くに出る言葉です。何個でも(最大8個)入れられて、タップすると順番に入れ替わります。Enterで改行した場所で、ふきだしも改行されます'})));
  card.appendChild(box); draw(); sync();
  var a=h('textarea',{rows:'2',maxlength:'40'}); a.value=p.catch||'';
  a.addEventListener('input',function(){p.catch=a.value});
  var b=h('textarea',{rows:'4',maxlength:'120'}); b.value=p.sub||'';
  b.addEventListener('input',function(){p.sub=b.value});
  card.appendChild(h('label',{},'見出し(大きい文字)',h('small',{text:'ホームの一番目立つ言葉です。Enterで改行できます'}),a));
  card.appendChild(h('label',{},'説明',h('small',{text:'Enterで改行した場所で、そのまま改行されます'}),b));
  card.appendChild(h('button',{class:'btn big',type:'button',text:'保存する',onclick:function(){save('home',p,this)}}));
  body.appendChild(card);
};
/* おみくじ */
PANELS.omikuji=function(body){
  var list=clone(cur.omikuji||[]);
  var RANKS=['大吉','中吉','小吉','吉','末吉'];
  var card=h('div',{class:'card'},h('h2',{text:'おみくじ'}),
    h('p',{class:'note',text:'おみくじをひいたときに出る言葉です(最大20個)。ひくたびに、この中からランダムに1つ出ます。'}));
  var box=h('div',{class:'omi-list'});
  function draw(){
    box.innerHTML='';
    list.forEach(function(o,i){
      var sel=h('select',{});
      RANKS.forEach(function(r){var op=h('option',{value:r,text:r}); if(r===o.rank) op.selected=true; sel.appendChild(op)});
      sel.addEventListener('change',function(){o.rank=sel.value});
      var m=h('textarea',{rows:'3',maxlength:'80'}); m.value=o.msg||'';
      m.addEventListener('input',function(){o.msg=m.value});
      var it=h('input',{type:'text',maxlength:'40'}); it.value=o.item||'';
      it.addEventListener('input',function(){o.item=it.value});
      box.appendChild(h('div',{class:'omi-item'},
        h('label',{},(i+1)+'つ目 の運勢',sel),
        h('label',{},'ひとこと',m),
        h('label',{},'ラッキーアイテム',h('small',{text:'「ラッキーアイテム：○○」の形で書きます'}),it),
        h('button',{class:'btn small del',type:'button',text:'この結果を消す',onclick:function(){list.splice(i,1);draw()}})));
    });
    if(list.length<20) box.appendChild(h('button',{class:'btn mint',type:'button',text:'＋ 結果を増やす',onclick:function(){
      list.push({rank:'吉',msg:'',item:'ラッキーアイテム：'});draw();
    }}));
  }
  draw(); card.appendChild(box);
  card.appendChild(h('button',{class:'btn big',type:'button',text:'保存する',onclick:function(){
    var clean=list.filter(function(o){return String(o.msg||'').trim()}).map(function(o){
      return {rank:o.rank,msg:String(o.msg).trim(),item:String(o.item||'').trim()}});
    if(!clean.length){toast('ひとことを1つ以上書いてね');return}
    save('omikuji',clean,this).then(function(ok){if(ok){list=clean;draw()}});
  }}));
  body.appendChild(card);
};

/* スタンプのごほうび */
PANELS.reward=function(body){
  var p=clone(cur.home||{});
  var card=h('div',{class:'card'},h('h2',{text:'スタンプのごほうび'}),
    h('p',{class:'note',text:'スタンプがたまったときに出る言葉です。Enterで改行した場所で、そのまま改行されます。'}));
  var t=h('textarea',{rows:'4',maxlength:'120'}); t.value=p.reward||'';
  t.addEventListener('input',function(){p.reward=t.value});
  card.appendChild(h('label',{},'10個たまったときの言葉',t));
  var t30=h('textarea',{rows:'4',maxlength:'120'}); t30.value=p.reward30||'30個コンプリート！\nこの画面を配信ではなに見せてね。\nチェキをプレゼントするよ'; p.reward30=t30.value;
  t30.addEventListener('input',function(){p.reward30=t30.value});
  card.appendChild(h('label',{},'30個たまったときの言葉(チェキ)',t30));
  card.appendChild(h('button',{class:'btn big',type:'button',text:'保存する',onclick:function(){
    if(!String(p.reward||'').trim()){toast('言葉を書いてね');return}
    save('home',p,this)}}));
  body.appendChild(card);
};

PANELS.profile=function(body){
  var p=clone(cur.profile||{});
  var card=h('div',{class:'card'},h('h2',{text:'プロフィール'}));
  function field(label,key,opt){
    opt=opt||{};
    var el=opt.area?h('textarea',{rows:String(opt.rows||3),maxlength:String(opt.max||200)}):h('input',{type:'text',maxlength:String(opt.max||60)});
    el.value=(key==='tags')?(p.tags||[]).join(' '):(p[key]||'');
    el.addEventListener('input',function(){ p[key]=(key==='tags')?el.value.split(/[\s,、]+/).filter(Boolean).slice(0,8):el.value });
    card.appendChild(h('label',{},label,opt.hint?h('small',{text:opt.hint}):null,el));
  }
  field('名前','name'); field('よみ(ふりがな)','reading'); field('誕生日','birthday',{max:20});
  field('好きなもの','likes'); field('配信','content'); field('ファンネーム','fanname');
  field('タグ','tags',{hint:'スペースで区切ります(#から書いてね)',max:120});
  field('ひとこと(プロフィールページ)','hitokoto',{area:true,rows:4,max:200});
  card.appendChild(h('button',{class:'btn big',type:'button',text:'保存する',onclick:function(){save('profile',p,this)}}));
  body.appendChild(card);
};

/* 写真リスト(立ち絵・ひとこま共通) */
function imagePanel(title,note,key,opt){
  return function(body){
    var list=clone(cur[key]||[]);
    body.appendChild(h('div',{class:'card'},h('h2',{text:title}),h('p',{class:'note',text:note})));
    var box=h('div',{class:'card'}); body.appendChild(box);
    var file=h('input',{type:'file',accept:'image/*',hidden:'hidden'});
    file.addEventListener('change',function(){
      var f=file.files[0]; file.value=''; if(!f) return;
      if(list.length>=opt.max){toast('最大'+opt.max+'枚までです');return}
      toast('画像を準備しています…');
      resize(f,opt.side).then(function(url){
        var item={src:url}; if(opt.label) item.label='✨ 新しい衣装';
        list.push(item); draw(); toast('追加しました。「保存する」を押してね');
      }).catch(function(){toast('この画像は使えませんでした')});
    });
    function draw(){
      box.innerHTML=''; box.appendChild(file);
      var wrap=h('div',{class:'imgs'});
      list.forEach(function(it,i){
        var c=h('div',{class:'c'});
        if(opt.label) c.appendChild(h('input',{type:'text',value:it.label||'',maxlength:'14',placeholder:'表示する名前(例: 🌸 桜和装)',oninput:function(){it.label=this.value}}));
        c.appendChild(h('button',{class:'btn small del',type:'button',text:'削除',onclick:function(){list.splice(i,1);draw()}}));
        wrap.appendChild(h('div',{class:'img'},h('img',{src:imgUrl(it.src),alt:''}),c));
      });
      if(!list.length) wrap.appendChild(h('p',{class:'note',text:'まだありません'}));
      box.appendChild(wrap);
      box.appendChild(h('button',{class:'btn mint',type:'button',text:'＋ 写真を追加する',onclick:function(){file.click()}}));
      box.appendChild(h('button',{class:'btn big',type:'button',text:'保存する',onclick:function(){
        var out=list.map(function(it){var o={src:it.src};if(opt.label)o.label=(it.label||'').trim()||'衣装';return o});
        save(key,out,this)}}));
    }
    draw();
  };
}
PANELS.outfits=imagePanel('立ち絵・衣装','プロフィールで着せかえできる立ち絵です(最大6枚)。背景が透明の画像がきれいです。','outfits',{max:6,side:1400,label:true});
PANELS.gallery=imagePanel('ひとこま写真','「配信のひとこま」に出る写真です(最大8枚)。','gallery',{max:8,side:1000,label:false});


/* お返事画像(匿名メッセージ+はなの返事をカードにして、保存・共有) */
var NG_HEAD='、。，．！？!?）」』”’…ー〜～ぁぃぅぇぉっゃゅょゎ';
function wrapJp(x,text,maxW){
  var out=[];
  String(text||'').split('\n').forEach(function(para){
    var line='';
    for(var i=0;i<para.length;i++){
      var ch=para[i];
      if(line&&x.measureText(line+ch).width>maxW&&NG_HEAD.indexOf(ch)<0){
        var cut=-1,k;
        for(k=line.length-1;k>=Math.max(0,line.length-9);k--){ if('、。，．！？!? 　…'.indexOf(line[k])>=0){cut=k+1;break} }
        if(cut>0&&cut<line.length){out.push(line.slice(0,cut));line=line.slice(cut)}
        else{out.push(line);line=''}
      }
      line+=ch;
    }
    out.push(line);
  });
  /* 最後の行が1〜2文字だけにならないよう、前の行から少し持ってくる */
  var n=out.length;
  if(n>1&&out[n-1].length<=2&&out[n-2].length>5){
    var prev=out[n-2],take=3,t=prev.slice(-take);
    while(take<6&&NG_HEAD.indexOf(t[0])>=0){take++;t=prev.slice(-take)}
    out[n-2]=prev.slice(0,-take);out[n-1]=t+out[n-1];
  }
  return out;
}
function rrect(x,px,py,w,hh,r){x.beginPath();x.moveTo(px+r,py);x.arcTo(px+w,py,px+w,py+hh,r);x.arcTo(px+w,py+hh,px,py+hh,r);x.arcTo(px,py+hh,px,py,r);x.arcTo(px,py,px+w,py,r);x.closePath()}
var ICON=null;
function loadIcon(){return new Promise(function(ok){if(ICON)return ok(ICON);var i=new Image();i.onload=function(){ICON=i;ok(i)};i.onerror=function(){ok(null)};i.src='../img/icon-192.png'})}
function makeCard(body,reply){
  var F="'Zen Maru Gothic','Hiragino Maru Gothic ProN','Yu Gothic',sans-serif";
  return Promise.all([loadIcon(),document.fonts&&document.fonts.load?document.fonts.load('700 46px "Zen Maru Gothic"'):0,document.fonts&&document.fonts.load?document.fonts.load('700 28px "Mochiy Pop One"'):0]).then(function(res){
    var icon=res[0],W=1200,P=70,cv=document.createElement('canvas'),x=cv.getContext('2d');
    x.font='700 46px '+F; var qL=wrapJp(x,body,W-P*2-100);
    x.font='700 44px '+F; var rL=reply?wrapJp(x,reply,W-P*2-260):[];
    var qh=qL.length*74+56, rh=reply?Math.max(160,rL.length*70+80):0;
    var H=140+qh+(reply?rh+50:0)+120;
    cv.width=W; cv.height=H;
    var g=x.createLinearGradient(0,0,0,H); g.addColorStop(0,'#FFE9F2'); g.addColorStop(1,'#F6B3CF'); x.fillStyle=g; x.fillRect(0,0,W,H);
    x.fillStyle='rgba(255,255,255,.55)'; for(var yy=16;yy<H;yy+=32) for(var xx=16+(yy/32%2)*16;xx<W;xx+=32){x.beginPath();x.arc(xx,yy,2.4,0,7);x.fill()}
    /* ラベル */
    x.font='700 34px '+F; var lab='匿名メッセージ', lw=x.measureText(lab).width+64;
    rrect(x,P,50,lw,64,32); x.fillStyle='#E486AE'; x.fill();
    x.fillStyle='#fff'; x.textBaseline='middle'; x.fillText(lab,P+32,83);
    /* 質問の吹き出し */
    var qy=140; rrect(x,P,qy+6,W-P*2,qh,40); x.fillStyle='rgba(228,134,174,.35)'; x.fill();
    rrect(x,P,qy,W-P*2,qh,40); x.fillStyle='#fff'; x.fill();
    x.font='700 46px '+F; x.fillStyle='#6b4a5a'; x.textBaseline='alphabetic';
    qL.forEach(function(l,i){x.fillText(l,P+50,qy+75+i*74)});
    var y=qy+qh;
    if(reply){
      y+=50;
      var ax=P+80, ay=y+rh/2-10;
      x.save(); x.beginPath(); x.arc(ax,ay,64,0,7); x.closePath(); x.fillStyle='#fff'; x.fill(); x.clip();
      if(icon) x.drawImage(icon,ax-64,ay-64,128,128);
      x.restore(); x.lineWidth=6; x.strokeStyle='#fff'; x.beginPath(); x.arc(ax,ay,64,0,7); x.stroke();
      x.font='700 30px '+F; x.fillStyle='#b05580'; x.textAlign='center'; x.fillText('はな',ax,ay+104); x.textAlign='left';
      var bx=P+180, bw=W-P-bx;
      rrect(x,bx,y,bw,rh,40); x.fillStyle='#EE93B8'; x.fill();
      x.beginPath(); x.moveTo(bx+2,y+rh/2-16); x.lineTo(bx-26,y+rh/2-4); x.lineTo(bx+2,y+rh/2+14); x.closePath(); x.fill();
      x.font='700 44px '+F; x.fillStyle='#fff';
      var off=Math.max(0,(rh-rL.length*70)/2)+50; rL.forEach(function(l,i){x.fillText(l,bx+50,y+off-8+i*70)});
      y+=rh;
    }
    x.font='700 30px '+F; x.textAlign='right'; x.fillStyle='rgba(107,74,90,.7)';
    x.fillText('花詩 はな ♡ hanauta-hana.github.io',W-P,H-44); x.textAlign='left';
    return new Promise(function(ok){cv.toBlob(function(b){ok(b)},'image/png')});
  });
}
function replyBox(body,onUsed){
  var wrap=h('div',{class:'rbox'});
  var ta=h('textarea',{rows:'2',maxlength:'120',placeholder:'はなのお返事(空でもOK・120字まで)'});
  var out=h('div'); var blob=null, url=null;
  var gen=function(){
    make.disabled=true;
    makeCard(String(body||'').trim(),ta.value.trim()).then(function(b){
      blob=b; make.textContent='画像を更新する'; if(url) URL.revokeObjectURL(url); url=URL.createObjectURL(b);
      out.innerHTML=''; var img=h('img',{src:url,alt:'お返事の画像',class:'rimg'}); out.appendChild(img);
      var bar=h('div',{class:'rbar'});
      bar.appendChild(h('button',{type:'button',class:'btn small mint',text:'保存する',onclick:function(){
        var a=document.createElement('a'); a.href=url; a.download='hana-reply.png'; document.body.appendChild(a); a.click(); a.remove();
        if(onUsed) onUsed();
      }}));
      bar.appendChild(h('button',{type:'button',class:'btn small',text:'𝕏 で共有する',onclick:function(){
        if(onUsed) onUsed();
        var file=new File([blob],'hana-reply.png',{type:'image/png'});
        var txt='匿名メッセージありがとう！\n'+(location.origin+'/');
        function viaX(){
          var d=document.createElement('a'); d.href=url; d.download='hana-reply.png'; document.body.appendChild(d); d.click(); d.remove();
          var a=document.createElement('a'); a.href='https://x.com/intent/post?text='+encodeURIComponent(txt); a.target='_blank'; a.rel='noopener'; document.body.appendChild(a); a.click(); a.remove();
          toast('画像を保存しました。Xの投稿に添付してください');
        }
        if(navigator.canShare&&navigator.canShare({files:[file]})){
          navigator.share({files:[file],text:txt}).catch(function(e){ if(!e||e.name!=='AbortError') viaX(); });
          return;
        }
        viaX();
      }}));
      out.appendChild(bar);
    }).catch(function(){toast('画像をつくれませんでした')}).then(function(){make.disabled=false});
  };
  var make=h('button',{type:'button',class:'btn small',text:'お返事画像をつくる',onclick:gen});
  var tm=null;
  ta.addEventListener('input',function(){ if(!blob) return; clearTimeout(tm); tm=setTimeout(gen,500); });
  wrap.appendChild(ta); wrap.appendChild(make); wrap.appendChild(out);
  return wrap;
}

/* 届いたメッセージ */
PANELS.inbox=function(body){
  var mode='msg';
  var card=h('div',{class:'card'},h('h2',{text:'届いたメッセージ'}));
  var tabs=h('div',{class:'tabs'});
  var list=h('div');
  card.appendChild(tabs); card.appendChild(list); body.appendChild(card);
  function fmt(t){try{var d=new Date(t);return d.toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})}catch(e){return ''}}
  function drawTabs(){
    tabs.innerHTML='';
    [['msg','匿名メッセージ','m'],['contact','お問い合わせ','c']].forEach(function(x){
      var n=pendingCount(x[2]);
      var bt=h('button',{type:'button',class:mode===x[0]?'on':'',onclick:function(){mode=x[0];draw()}},x[1]);
      if(n) bt.appendChild(h('span',{class:'n',text:String(n)}));
      tabs.appendChild(bt);
    });
  }
  function doneBtn(key,row){
    var bt=h('button',{type:'button',class:'btn small ghost'});
    function paint(){var d=isDone(key); bt.textContent=d?'未対応にもどす':'対応済みにする✓'; row.classList.toggle('done',d); row.classList.toggle('todo',!d); var st=row.querySelector('.st'); if(st) st.textContent=d?'対応済み':'未対応';}
    bt.addEventListener('click',function(){setDone(key,!isDone(key)); paint(); drawTabs();});
    paint(); return {bt:bt,paint:paint};
  }
  function draw(){
    drawTabs();
    list.innerHTML='読み込み中…';
    var t=mode==='msg'?'m':'c';
    (mode==='msg'?API.listMessages(pass):API.listContacts(pass)).then(function(rows){
      inboxRows[t]=rows||[]; refreshBadge(); drawTabs();
      list.innerHTML='';
      if(!rows||!rows.length){list.appendChild(h('p',{class:'note',text:'まだ届いていません'}));return}
      rows.forEach(function(r){
        var key=t+r.id, row, d;
        if(mode==='msg'){
          row=h('div',{class:'msg'},h('time',{text:fmt(r.created_at)}),h('span',{class:'st'}),r.body,
            h('div',{class:'m',text:r.read_ok?'紹介してもOK':'紹介しないでほしい'}));
          d=doneBtn(key,row);
          if(r.read_ok){ row.appendChild(replyBox(r.body,function(){ if(!isDone(key)){setDone(key,true); d.paint(); drawTabs();} })); }
        } else {
          row=h('div',{class:'msg'},h('time',{text:fmt(r.created_at)}),h('span',{class:'st'}),
            h('div',{class:'m',text:r.kind+' ／ '+r.name+' ／ 返信先: '+r.reply_to}),r.body);
          d=doneBtn(key,row);
        }
        row.appendChild(h('div',{class:'rbar'},d.bt));
        d.paint();
        list.appendChild(row);
      });
    }).catch(function(){list.innerHTML='';list.appendChild(h('p',{class:'note',text:'読み込めませんでした'}))});
  }
  draw();
};
})();
