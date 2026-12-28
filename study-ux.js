/* TOEIC VOCA study navigation. No vocabulary, answers, password or user data in this file. */
(() => {
  'use strict';
  if (window.__tvStudyUX || !document.getElementById('app')) return;
  window.__tvStudyUX = '2026.12.28.1';
  const key = 'tv_study_ux_v2';
  const read = () => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const data = read();
  data.positions = data.positions && typeof data.positions === 'object' ? data.positions : {};
  data.hide = !!data.hide;
  data.auto = data.auto !== false;
  const validDay = d => Number.isInteger(+d) && +d >= 1 && +d <= 30;
  const validRound = r => Number.isInteger(+r) && +r >= 1 && +r <= 10;
  const tabs = {study:'암기',test:'시험',wrong:'오답',print:'인쇄용 시험지'};
  const initial = data.view;
  let view = {type:'home',r:ST.round};
  let transientQuiz=false;
  let restoring = false, restoreToken = 0, persistTimer, scrollFrame = 0, fullTools = false;
  const original = {day:dayView,home,allWrong,run:runQuiz,show:showQ,answer,next,finish,search:$('#search').oninput};
  const dock = document.createElement('aside');
  dock.id = 'tv-study-dock';
  dock.setAttribute('aria-label','학습 빠른 도구');
  dock.hidden = true;
  document.querySelector('.wrap').appendChild(dock);
  const style = document.createElement('style');
  style.textContent = `
    #tv-study-dock[hidden] {display:none!important}
    #tv-study-dock {position:fixed;z-index:42;box-sizing:border-box;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:18px;box-shadow:0 8px 32px rgba(20,22,31,.13);font-size:13px;padding:14px;line-height:1.45}
    #tv-study-dock button {white-space:nowrap;min-height:38px;font-size:13px;padding:7px 10px;font-weight:650}
    #tv-study-dock button[aria-pressed=true] {background:var(--acc);border-color:var(--acc);color:#fff}
    html[data-theme=dark] #tv-study-dock button[aria-pressed=true] {color:#10121a}
    #tv-study-dock .tv-title {font-size:15px;font-weight:750;letter-spacing:-.02em;margin-bottom:3px}
    #tv-study-dock .tv-caption {font-size:11px;color:var(--sub)}
    #tv-study-dock .tv-progress {height:5px;border-radius:999px;background:var(--line);overflow:hidden;margin:7px 0 12px}
    #tv-study-dock .tv-progress i {display:block;height:100%;background:var(--acc);border-radius:999px}
    #tv-study-dock .tv-actions,#tv-study-dock .tv-extra {display:grid;grid-template-columns:1fr 1fr;gap:7px}
    #tv-study-dock .tv-actions .full {grid-column:1/-1}
    #tv-study-dock .tv-extra {margin-top:10px;padding-top:10px;border-top:1px solid var(--line)}
    #tv-study-dock .tv-jump {grid-column:1/-1;display:flex;align-items:center;gap:6px}
    #tv-study-dock .tv-jump input {width:100%;min-width:0;min-height:36px;padding:4px 9px;font-size:13px}
    #tv-study-dock .tv-mobile-toggle {display:none}
    #tv-study-dock .tv-status {margin-top:9px;font-size:11px;color:var(--sub)}
    #tv-study-dock .tv-status::before {content:'✓ ';color:var(--ok)}
    .tv-list-position {display:inline-flex;align-items:center;gap:6px;color:var(--sub);font-size:13px}
    .tv-resume-card {display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;background:var(--acc2);border-color:var(--acc)}
    .tv-resume-card b {display:block;font-size:16px}.tv-resume-card .sub {margin-top:3px}
    #tb tr[data-tv-card] {scroll-margin-top:90px}
    #tb.hide tr:focus-visible {outline:2px solid var(--acc);outline-offset:3px}
    @media(min-width:1100px) {
      body.tv-dock-active .wrap {max-width:1120px;padding-right:244px}
      body.tv-dock-active header {margin-right:-244px;padding-right:244px}
      #tv-study-dock {right:max(14px,calc((100vw - 1120px)/2 + 14px));width:214px;top:92px;max-height:calc(100dvh - 110px);overflow:auto}
      #tv-study-dock .tv-extra[hidden] {display:grid}
    }
    @media(max-width:1099px) {
      body.tv-dock-active .wrap {padding-bottom:calc(150px + env(safe-area-inset-bottom))}
      #tv-study-dock {bottom:calc(10px + env(safe-area-inset-bottom));left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));padding:10px 12px;border-radius:16px;max-height:70dvh;overflow:auto}
      #tv-study-dock .tv-topline {display:flex;justify-content:space-between;align-items:center;gap:12px}
      #tv-study-dock .tv-title {font-size:13px;margin:0}
      #tv-study-dock .tv-progress {margin:5px 0 8px}
      #tv-study-dock .tv-actions {display:flex;gap:6px;align-items:stretch}
      #tv-study-dock .tv-actions button {flex:1;min-width:0;font-size:12px;padding:7px 3px;min-height:42px}
      #tv-study-dock .tv-actions .full {flex:1.3}
      #tv-study-dock .tv-mobile-toggle {display:block}
      #tv-study-dock .tv-extra[hidden] {display:none}
      #tv-study-dock .tv-extra {grid-template-columns:repeat(3,1fr)}
      #tv-study-dock .tv-status {display:none}
      body.tv-dock-active #toast {bottom:calc(126px + env(safe-area-inset-bottom))}
      .tv-resume-card {align-items:flex-start;flex-direction:column}
    }
    @media(max-width:600px) {
      #tv-study-dock {bottom:calc(6px + env(safe-area-inset-bottom));left:7px;right:7px;padding:9px;max-height:62dvh}
      #tv-study-dock .tv-actions button {font-size:12px;min-height:42px}
      #tb tr[data-tv-card] {scroll-margin-top:110px}
      .tv-resume-card .pri {width:100%}
    }
    @media print {#tv-study-dock,.tv-resume-card {display:none!important}}
  `;
  document.head.appendChild(style);
  try { history.scrollRestoration='manual'; } catch {}
  function cleanView(v) {
    if (!v || typeof v!=='object') return {type:'home',r:ST.round};
    if (v.type==='day' && validDay(v.d) && validRound(v.r) && tabs[v.tab]) return {type:'day',r:+v.r,d:+v.d,tab:v.tab};
    if (v.type==='quiz' && validDay(v.d) && validRound(v.r)) return {type:'quiz',r:+v.r,d:+v.d};
    if (v.type==='search' && typeof v.query==='string' && v.query.trim().length>=2) return {type:'search',r:ST.round,query:v.query.slice(0,100)};
    if (v.type==='wrong') return {type:'wrong',r:ST.round};
    if (v.type==='game') return {type:'game',r:ST.round};
    return {type:'home',r:ST.round};
  }
  function locationKey(v=view) {
    if (v.type==='day') return [v.r,v.d,v.tab].join(':');
    if(v.type==='quiz') return [v.r,v.d,'quiz'].join(':');
    if(v.type==='search') return 'search:'+v.query.toLowerCase();
    return v.type+':'+(v.r||ST.round);
  }
  function rowAnchor() {
    const rows = Array.from(document.querySelectorAll('#tb tr[data-tv-card]'));
    // Find the first card extending beyond the actual sticky header.
    const top = (document.querySelector('header')?.getBoundingClientRect().bottom||0)+8;
    let lo=0,hi=rows.length;
    while(lo<hi){const m=(lo+hi)>>1;if(rows[m].getBoundingClientRect().bottom<=top)lo=m+1;else hi=m;}
    const el=rows[Math.min(lo,rows.length-1)];
    return el ? {el,num:+el.dataset.tvCard,offset:el.getBoundingClientRect().top-top} : null;
  }
  function capture() {
    if(restoring||transientQuiz) return;
    const pos = {y:Math.max(0,window.scrollY),at:Date.now()};
    if(view.type==='day'&&view.tab==='study') {
      const anchor=rowAnchor();
      if(anchor) {pos.card=anchor.num;pos.offset=anchor.offset;}
    }
    data.positions[locationKey()]=pos;
    data.view=cleanView(view);
    if(view.type==='day' && view.tab==='study') data.lastStudy=cleanView(view);
    if (view.type==='quiz' && QZ && QZ.record) data.quizScroll={d:QZ.d,r:ST.round,k:QZ.k,y:pos.y};
  }
  function write() {
    clearTimeout(persistTimer);persistTimer=null;
    try {
      const entries=Object.entries(data.positions).sort((a,b)=>(b[1]?.at||0)-(a[1]?.at||0));
      if(entries.length>180) data.positions=Object.fromEntries(entries.slice(0,180));
      localStorage.setItem(key,JSON.stringify(data));
    } catch {}
  }
  function persist(now=false) {
    if(now) write();
    else {clearTimeout(persistTimer);persistTimer=setTimeout(write,180);}
  }
  function saveView() { if(!restoring){capture();persist(true);} }
  function setView(v) {view=cleanView(v);data.view=view;}
  function hideDock() {fullTools=false;dock.hidden=true;document.body.classList.remove('tv-dock-active');}
  function scrollToPos(target, v=view) {
    const token=++restoreToken;
    restoring=true;
    const expected=locationKey(v);
    const apply=()=>{
      if(token!==restoreToken || expected!==locationKey())return;
      const header=(document.querySelector('header')?.getBoundingClientRect().bottom||0)+8;
      if(target?.card && v.type==='day'&&v.tab==='study') {
        const row=document.querySelector('#tb tr[data-tv-card="'+target.card+'"]');
        if(row) {window.scrollTo(0,Math.max(0,window.scrollY+row.getBoundingClientRect().top-header-(target.offset||0)));return;}
      }
      window.scrollTo(0,Math.max(0,target?.y||0));
    };
    apply();
    requestAnimationFrame(()=>{apply();requestAnimationFrame(()=>{
      if(token!==restoreToken)return;
      apply();restoring=false;refreshProgress();capture();persist();
    })});
  }
  function restorePosition(useSaved=true) {
    const target=useSaved?data.positions[locationKey()]:null;
    scrollToPos(target);
  }
  function changeTab(tab) {if(view.type==='day') dayView(view.d,tab);}
  function hideMeaning(nextValue) {
    const tb=$('#tb');if(!tb)return;
    data.hide=typeof nextValue==='boolean'?nextValue:!data.hide;
    tb.classList.toggle('hide',data.hide);
    const b=$('#hd'); if(b){b.classList.toggle('on',data.hide);b.setAttribute('aria-pressed',String(data.hide));b.textContent=data.hide?'뜻 보이기':'뜻 가리기';}
    tb.querySelectorAll('.rv').forEach(row=>row.classList.remove('rv'));
    tb.querySelectorAll('tr[data-tv-card]').forEach(row=>{
      if(data.hide) row.setAttribute('tabindex','0');else row.removeAttribute('tabindex');
    });
    const d=dock.querySelector('[data-tv-action=hide]');
    if(d){d.textContent=data.hide?'뜻 보이기':'뜻 가리기';d.setAttribute('aria-pressed',String(data.hide));}
    persist(true);
  }
  function refreshProgress() {
    if(dock.hidden||view.type!=='day')return;
    const caption=dock.querySelector('.tv-caption'), bar=dock.querySelector('.tv-progress i');
    let n=0,total=0;
    if(view.tab==='study') {total=byDay[view.d].length;n=rowAnchor()?.num||1;}
    if(caption)caption.textContent=view.tab==='study'?(n+' / '+total+' 단어 · '+Math.round(n/Math.max(1,total)*100)+'% 위치'):tabs[view.tab];
    if(bar)bar.style.width=(view.tab==='study'?Math.round(n/Math.max(1,total)*100):0)+'%';
  }
  function jumpTo(n) {
    if(view.type!=='day'||view.tab!=='study')return;
    const total=byDay[view.d].length;
    const i=Math.max(1,Math.min(total,Number(n)||1));
    const row=document.querySelector('#tb tr[data-tv-card="'+i+'"]');
    if(row){
      const top=(document.querySelector('header')?.getBoundingClientRect().bottom||0)+6;
      window.scrollTo(0,window.scrollY+row.getBoundingClientRect().top-top);
      hideMobileExtra();
    }
  }
  function hideMobileExtra(){if(matchMedia('(max-width:1099px)').matches){fullTools=false;const x=dock.querySelector('.tv-extra'),b=dock.querySelector('[data-tv-action=more]');if(x)x.hidden=true;if(b){b.setAttribute('aria-expanded','false');b.textContent='더보기';}}}
  function makeDock() {
    if(view.type!=='day'&&view.type!=='search'&&view.type!=='wrong') {hideDock();return;}
    dock.hidden=false;document.body.classList.add('tv-dock-active');
    const v=view,isDay=v.type==='day',study=isDay&&v.tab==='study';
    if(isDay){
      dock.innerHTML=`<div class="tv-topline"><div class="tv-title">DAY ${String(v.d).padStart(2,'0')} · ${v.r}회독</div><div class="tv-caption" aria-live="off"></div></div>
      <div class="tv-progress" aria-hidden="true"><i></i></div>
      <div class="tv-actions">
      <button type="button" data-tv-action="${study?'hide':'study'}" class="full" ${study?'aria-pressed="'+data.hide+'"':''}>${study?(data.hide?'뜻 보이기':'뜻 가리기'):'암기 돌아가기'}</button>
      <button type="button" data-tv-action="test" ${v.tab==='test'?'aria-pressed="true"':''}>시험 보기</button>
      <button type="button" data-tv-action="wrong" ${v.tab==='wrong'?'aria-pressed="true"':''}>오답</button>
      <button type="button" class="tv-mobile-toggle" data-tv-action="more" aria-expanded="${fullTools}">${fullTools?'닫기':'더보기'}</button>
      </div>
      <div class="tv-extra" ${fullTools?'':'hidden'}>
      ${study?'<div class="tv-jump"><input id="tv-jump" type="number" min="1" max="'+byDay[v.d].length+'" placeholder="단어 번호" aria-label="이동할 단어 번호"><button type="button" data-tv-action="jump">이동</button></div><button type="button" data-tv-action="top">첫 단어</button><button type="button" data-tv-action="bottom">마지막</button>':''}
      <button type="button" data-tv-action="prev" ${v.d===1?'disabled':''}>이전 DAY</button>
      <button type="button" data-tv-action="next" ${v.d===30?'disabled':''}>다음 DAY</button>
      <button type="button" data-tv-action="print" ${v.tab==='print'?'aria-pressed="true"':''}>시험지</button>
      <button type="button" data-tv-action="home">전체 일정</button>
      </div><div class="tv-status">공부 위치 이 기기에 자동 저장</div>`;
      refreshProgress();
    } else {
      dock.innerHTML=`<div class="tv-topline"><div class="tv-title">${v.type==='search'?'단어 검색':'전체 오답 모음'}</div></div><div class="tv-actions"><button type="button" data-tv-action="return" class="full">이전 학습으로</button><button type="button" data-tv-action="home">전체 일정</button></div>`;
    }
  }
  function goLast(){
    const l=cleanView(data.lastStudy);
    $('#search').value='';
    if(l.type==='day'){if(ST.round!==l.r){ST.round=l.r;save();}dayView(l.d,l.tab);}
    else home();
  }
  dock.addEventListener('click',e=>{
    const b=e.target.closest('[data-tv-action]');if(!b)return;
    const a=b.dataset.tvAction;
    if(a==='hide')hideMeaning();
    else if(tabs[a]){if(view.tab!==a)changeTab(a);}
    else if(a==='prev'&&view.d>1)dayView(view.d-1,view.tab);
    else if(a==='next'&&view.d<30)dayView(view.d+1,view.tab);
    else if(a==='home'){$('#search').value='';QZ=null;home();}
    else if(a==='return')goLast();
    else if(a==='top')jumpTo(1);
    else if(a==='bottom')jumpTo(byDay[view.d].length);
    else if(a==='jump')jumpTo(dock.querySelector('#tv-jump')?.value);
    else if(a==='more'){
      fullTools=!fullTools; const x=dock.querySelector('.tv-extra');x.hidden=!fullTools;
      b.setAttribute('aria-expanded',String(fullTools));b.textContent=fullTools?'닫기':'더보기';
    }
  });
  dock.addEventListener('keydown',e=>{if(e.target.id==='tv-jump'&&e.key==='Enter'){e.preventDefault();jumpTo(e.target.value);}});
  dayView=function(d,tab='study'){
    if(!validDay(d)||!tabs[tab])return;
    saveView();transientQuiz=false;fullTools=false;QZ=null;$('#search').value='';
    setView({type:'day',d:+d,tab,r:ST.round});
    original.day(d,tab);
    if(tab==='study'){
      $('#tb').querySelectorAll('tbody tr').forEach((row,i)=>{row.dataset.tvCard=i+1;row.addEventListener('keydown',e=>{if(e.target===row&&(e.key==='Enter'||e.key===' ')){e.preventDefault();row.classList.toggle('rv');}});});
      $('#hd').onclick=()=>hideMeaning();
      hideMeaning(data.hide);
      $('#hd').parentElement.insertAdjacentHTML('beforeend','<span class="tv-list-position">· 위치 자동 저장</span>');
    }
    if(tab==='test'){
      if(data.types&&typeof data.types==='object'){
        Object.keys(TY).forEach(k=>{if(typeof data.types[k]==='number')TY[k]=data.types[k]?1:0;});
        app.querySelectorAll('[data-ty]').forEach(c=>{c.checked=!!TY[c.dataset.ty];});
        const c=app.querySelector('[data-ty]');if(c)c.dispatchEvent(new Event('change'));
      }
      app.querySelectorAll('[data-ty]').forEach(c=>c.addEventListener('change',()=>{data.types={...TY};persist(true);}));
      const go=$('#go');if(go){const fn=go.onclick;go.onclick=()=>{if(ST.cur&&ST.cur.d===+d&&ST.cur.r===ST.round&&!confirm('진행 중인 시험이 있어요. 새 시험으로 시작할까요?'))return;delete data.quizAnswer;data.quizScroll=null;fn();};}
    }
    if(tab==='print'){
      for(const id of ['pA','pB','pC','pE','pK']){
        const b=$('#'+id);if(!b)continue;if(data.print&&typeof data.print[id]==='boolean')b.checked=data.print[id];
        b.addEventListener('change',()=>{data.print=data.print||{};data.print[id]=b.checked;persist(true);});
      }
    }
    makeDock();restorePosition();
  };
  home=function(){
    saveView();transientQuiz=false;fullTools=false;QZ=null;setView({type:'home',r:ST.round});
    hideDock();original.home();
    const l=cleanView(data.lastStudy);
    if(l.type==='day'){
      const p=data.positions[locationKey(l)]||{},word=p.card?' · '+p.card+'번째 단어':'';
      const el=document.createElement('div');el.className='card tv-resume-card';
      el.innerHTML=`<div><b>마지막 학습 이어가기</b><span class="sub">${l.r}회독 · DAY ${String(l.d).padStart(2,'0')}${word}</span></div><button class="pri">이어서 공부</button>`;
      el.querySelector('button').onclick=goLast;app.insertAdjacentElement('afterbegin',el);
    }
    restorePosition();
  };
  allWrong=function(){
    saveView();transientQuiz=false;fullTools=false;QZ=null;setView({type:'wrong',r:ST.round});original.allWrong();makeDock();restorePosition();
  };
  $('#home').onclick=()=>{saveView();$('#search').value='';QZ=null;home();};
  $('#search').oninput=function(e){
    const query=e.target.value.trim();
    if(query.length<2){if(view.type==='search'){saveView();goLast();$('#search').value=query;}return;}
    saveView();transientQuiz=false;fullTools=false;setView({type:'search',r:ST.round,query});original.search(e);makeDock();restorePosition();
  };
  // Persist regular recorded tests while keeping the original grading/export format.
  // An answered question is saved separately so reloading its explanation never double-counts it.
  let replaying=false;
  runQuiz=function(d,qs,record,resume){
    if(!qs.length){toast('선택한 유형의 문항이 없습니다. 다른 유형을 선택해 주세요.');return;}
    saveView();hideDock();transientQuiz=!record;
    const prevScroll=data.quizScroll;
    setView(record?{type:'quiz',d:+d,r:ST.round}:{type:'day',d:validDay(d)?+d:1,tab:'wrong',r:ST.round});
    original.run(d,qs,record,resume);
    if(record&&QZ){
      saveCur();
      const q=data.quizAnswer;
      if(resume&&q&&q.d===+d&&q.r===ST.round&&q.k===QZ.k&&Number.isInteger(q.j)&&q.j>=0&&q.j<qs[QZ.k].o.length){
        replaying=true;answer(q.j);replaying=false;
      } else {delete data.quizAnswer;persist(true);}
      const p=prevScroll;scrollToPos(p&&p.d===+d&&p.r===ST.round&&p.k===QZ.k?{y:p.y}:{y:0});
    }else{window.scrollTo(0,0);}
  };
  showQ=function(){
    original.show();
    const z=QZ;if(!z)return;
    const box=app.querySelector('.q > .row');
    if(box){
      const lab=document.createElement('label');lab.className='ck';
      lab.innerHTML='<input type="checkbox" '+(data.auto?'checked':'')+'> 정답 자동 다음';
      lab.querySelector('input').onchange=e=>{data.auto=e.target.checked;if(!data.auto&&QZ)clearTimeout(QZ.t);persist(true);};box.insertBefore(lab,box.lastElementChild);
    }
    window.scrollTo(0,0);
    if(z.record){saveCur();data.view=cleanView(view);persist(true);}
  };
  answer=function(j){
    const z=QZ;if(!z||z.ans)return;
    original.answer(j);
    if(!data.auto||replaying)clearTimeout(z.t);
    if(z.record){data.quizAnswer={d:z.d,r:ST.round,k:z.k,j};if(!replaying)capture();persist(true);}
  };
  next=function(){
    if(QZ&&QZ.record&&QZ.ans){delete data.quizAnswer;delete data.quizScroll;}
    original.next();persist(true);
  };
  finish=function(){
    const z=QZ;if(!z)return;
    if(z.ans&&z.k<z.qs.length&&z.record){ // Count any answer already selected before explicit quit.
      clearTimeout(z.t);
      z.k++;
      if(z.k<z.qs.length)saveCur();
    }
    if(z.record&&z.k>=z.qs.length){delete data.quizAnswer;delete data.quizScroll;}
    original.finish();transientQuiz=false;hideDock();
    setView(z.d?{type:'day',d:+z.d,r:ST.round,tab:'test'}:{type:'wrong',r:ST.round});
    data.positions[locationKey()]={y:0,at:Date.now()};persist(true);
  };
  // Preserve game hub/range; transient timed games resume at their hub after a full reload.
  // Do not modify scores, game logic, or active timers.
  new MutationObserver(()=>{
    const g=app.querySelector('#gmroot');
    if(g&&view.type!=='game'){
      saveView();transientQuiz=false;setView({type:'game',r:ST.round});hideDock();persist(true);
    }
    const range=g?.querySelector('#grng');
    if(range&&!range.dataset.tvBound){
      range.dataset.tvBound='1';
      if(data.gameRange&&Array.from(range.options).some(o=>o.value===data.gameRange&&!o.disabled)){
        range.value=data.gameRange;range.dispatchEvent(new Event('change'));
      }
      range.addEventListener('change',()=>{data.gameRange=range.value;persist(true);});
    }
  }).observe(app,{childList:true});
  window.addEventListener('scroll',()=>{
    if(scrollFrame)return;
    scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;if(restoring)return;refreshProgress();capture();persist();});
  },{passive:true});
  window.addEventListener('pagehide',saveView);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveView();});
  // BFCache / app switch: keep live state rather than forcing a redraw.
  window.addEventListener('pageshow',()=>{refreshProgress();});
  const start=cleanView(initial);
  try {
    restoring=true;
    if(data.types&&typeof data.types==='object')Object.keys(TY).forEach(k=>{if(typeof data.types[k]==='number')TY[k]=data.types[k]?1:0;});
    if(start.type==='day'){ST.round=start.r;save();dayView(start.d,start.tab);}
    else if(start.type==='quiz'&&ST.cur&&ST.cur.d===start.d&&ST.cur.r===start.r){
      ST.round=start.r;save();const cu=ST.cur;TY={...cu.ty};runQuiz(start.d,build(start.d,start.r,cu.ty),true,cu);
    } else if(start.type==='search') {
      $('#search').value=start.query;$('#search').oninput({target:$('#search')});
    } else if(start.type==='wrong') allWrong();
    else if(start.type==='game'){$('#gameb').click();setView(start);restoring=false;persist(true);}
    else home();
  } catch(e) {console.warn('Study position could not be restored');restoring=false;home();}
})();
