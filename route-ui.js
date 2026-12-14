'use strict';
// Display layer only. Schematic positions are never sent to the surveyed spatial model.
(()=>{
 const svg=$('routeMap'),root=$('results'),ns='http://www.w3.org/2000/svg',colors=['#087d66','#2863b5','#a14e15'],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let state={plans:[],opts:null,spatial:null,active:0},clickModel=null,pin=null;
 const laneX={left:-43,center:0,right:43,outside:97,unknown:0},laneName=s=>Forest.names[s]||'中央';
 function mk(tag,attrs={},parent=svg){const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));parent.append(e);return e}
 function text(x,y,t,attrs={},parent=svg){let n=mk('text',{x,y,'font-size':11,fill:'#29463b',...attrs},parent);n.textContent=t;return n}
 function resetState(){state={plans:[],opts:null,spatial:null,active:0};}
 function base(){svg.replaceChildren();clickModel=null;const g=geometry(),dist=read('distance'),yard=holeYard(),lie=$('lie').value,side=$('side').value;
 let real=g?.h.photoVerified&&mapProject&&(lie==='tee'&&g.h.photoTeeType===teeType||selectedPosition)&&(!pin||selectedPosition);
 if(state.spatial)real=true;if(real&&selectedPosition)pin=null;
 if(real){let m=mapProject;const pr=p=>{let [x,y]=m.project(p);return [x+10,y+70]};let group=mk('g',{transform:'translate(10 70)'});for(let n of $('map').children)if(!n.hasAttribute('data-route')&&!n.hasAttribute('data-pos'))group.append(n.cloneNode(true));text(16,23,'照合済み地形図',{ 'font-weight':700});text(16,42,'上＝北／表示済み地物のみ',{fill:'#50685a'});$('routeMapSource').textContent='照合済み実座標 · 登録地形（未登録の障害物は現地確認）';let p=state.spatial?.pos||selectedPosition||g.h.path[0];clickModel={real:true,pr,back:(x,y)=>m.back([x-10,y-70]),start:pr(p)};return clickModel;}
 // No coordinates invented from proprietary EVO attributes. Use a labelled relative-distance template.
 const span=Math.max(1,yard||0,Number.isFinite(dist)?dist:0),canPin=Boolean(yard||dist>0),y0=48,y1=374,dy=(y1-y0)/span,bend=isForest()?profile().bend:'straight',curve=bend==='left'?-27:bend==='right'?27:0;
 const cx=r=>170+curve*Math.max(0,1-r/span)**1.5, xy=(r,l)=>[cx(clamp(r,0,span))+(laneX[l]??0),y0+clamp(r,0,span)*dy];
 const width=68,pts=Array.from({length:31},(_,i)=>{let r=span*i/30;return [cx(r),y0+r*dy]});
 mk('rect',{x:0,y:0,width:340,height:420,rx:12,fill:'#e6eee1'});
 mk('path',{d:'M'+pts.map(p=>[p[0]-width,p[1]].join(',')).join(' L')+' L'+pts.slice().reverse().map(p=>[p[0]+width,p[1]].join(',')).join(' L')+' Z',fill:'#c8d9bc'});
 mk('polyline',{points:pts.map(p=>p.join(',')).join(' '),stroke:'#98b58c','stroke-width':56,'stroke-linecap':'round',fill:'none'});
 mk('polyline',{points:pts.map(p=>p.join(',')).join(' '),stroke:'#f6f9f0','stroke-width':1.5,'stroke-dasharray':'4 5',fill:'none'});
 const grid=span>400?100:span>180?50:25; if(canPin){for(let r=grid;r<span;r+=grid){let y=y0+r*dy;mk('line',{x1:22,x2:318,y1:y,y2:y,stroke:'#637861','stroke-opacity':.18,'stroke-dasharray':'3 5'});text(13,y-3,r+' yd',{fill:'#50685a','font-size':10})}}
 let [gx,gy]=xy(0,'center');mk('ellipse',{cx:gx,cy:gy,rx:31,ry:18,fill:'#80ab70',stroke:'#f5f7ee','stroke-width':2});mk('path',{d:`M${gx} ${gy+5} v-26 l15 5 -15 5`,stroke:'#29463b','stroke-width':1.5,fill:'#e99564'});text(gx,16,'グリーン',{ 'text-anchor':'middle','font-weight':700});
 if(yard){let [tx,ty]=xy(yard,'center');mk('rect',{x:tx-22,y:ty-7,width:44,height:14,rx:6,fill:'#73956a',stroke:'#fff'});text(tx,ty+28,'ティー '+yard+'yd',{'text-anchor':'middle','font-size':11})}else text(170,402,'ティー距離未登録',{'text-anchor':'middle',fill:'#596b62'});
 text(32,18,'左側',{fill:'#596b62'});text(306,18,'右側',{'text-anchor':'end',fill:'#596b62'});text(170,419,'縦：残距離の目安／横：左右の区分',{'text-anchor':'middle','font-size':10,fill:'#596b62'});
 $('routeMapSource').textContent=(isForest()?'公式ホール情報':'EVO / SMA 登録ホール情報')+'から生成した簡易図 · PAR '+pars()[hi]+'。実測形状・障害物位置・GPSとは未連携。';
 let r=dist==null?yard:dist,start=r==null?null:xy(r,lie==='tee'?'center':side);if(pin&&r!=null)start=[pin.x,xy(r,side)[1]];
 clickModel={real:false,xy,span,y0,y1,dy,cx,canPin,start};return clickModel;
 }
 function pathLine(a,b,color,active){mk('path',{d:`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`,fill:'none',stroke:color,'stroke-width':active?3.2:1.9,'stroke-dasharray':active?'':'5 4',opacity:active?1:.55,'stroke-linecap':'round'});}
 function ellipse(pt,prev,shot,color,model,active){let ang=Math.atan2(pt[1]-prev[1],pt[0]-prev[0])*180/Math.PI, along=model.real?clamp(shot*.12*(model.scale||.5),4,32):clamp(shot*.12*model.dy,5,34),across=model.real?along*.8:clamp(shot*.10,8,38);mk('ellipse',{cx:pt[0],cy:pt[1],rx:along,ry:across,transform:`rotate(${ang} ${pt[0]} ${pt[1]})`,fill:color,'fill-opacity':active?.13:.05,stroke:color,'stroke-opacity':active?.9:.45,'stroke-dasharray':'3 3','stroke-width':1});}
 function draw(){let model=base(),plans=state.plans,order=plans.map((_,i)=>i).filter(i=>i!==state.active);if(plans[state.active])order.push(state.active);
 for(let i of order){let p=plans[i],color=colors[i],active=i===state.active,prev=model.start;if(!prev)continue;
 let steps=state.spatial?p.route:p.steps;
 for(let [j,s] of steps.entries()){if(!state.spatial&&s.remain==null)break;let pt=state.spatial?model.pr(s.p):model.xy(s.aim?0:s.remain,s.lane||'center');if(!state.spatial&&s.mode==='脱出優先')pt=model.xy(s.remain,'center');if(Math.hypot(pt[0]-prev[0],pt[1]-prev[1])<.2)continue;pathLine(prev,pt,color,active);if(active){if(state.spatial&&j===0){for(let o of p.out||[]){if(!o.landing)continue;let a=model.pr(o.landing);mk('circle',{cx:a[0],cy:a[1],r:2.3,fill:color,opacity:.32})}}else if(!state.spatial)ellipse(pt,prev,s.shot||Math.abs(s.from-s.remain),color,model,true);else {let scale=Math.hypot(...model.pr([1,0]).map((v,k)=>v-model.pr([0,0])[k]));ellipse(pt,prev,s.d,color,{...model,scale},true)}}mk('circle',{cx:pt[0],cy:pt[1],r:active?8:4,fill:color,stroke:'#fff','stroke-width':1.4,opacity:active?1:.8});if(active)text(pt[0],pt[1]+3.6,String((state.opts?.used||0)+j+1),{fill:'white','font-size':9,'font-weight':700,'text-anchor':'middle'});prev=pt;}
 }
 if(model.start){let [x,y]=model.start;mk('circle',{cx:x,cy:y,r:10,fill:'#237bb7','fill-opacity':.2});mk('circle',{cx:x,cy:y,r:5.5,fill:'#237bb7',stroke:'#fff','stroke-width':2});text(clamp(x+11,12,270),clamp(y-11,12,404),$('lie').value==='tee'?'現在地・ティー':'現在地ピン',{'font-size':11,'font-weight':700,fill:'#194f78'});}
 $('routeMapHint').textContent=(model.real?'地図上をタップすると残距離・左右を計算。':'図をタップして位置を指定（残距離は概算。実距離で修正可）。')+(pin?' ライは仮設定です。現地の残距離・見通しを確認。':'')+' 線は平面上の想定経路、着弾範囲はモデルの目安で実測弾道ではありません。';if(!model.real&&!model.canPin)$('routeMapHint').textContent='先にティー距離または残距離を入力してください。距離未登録のためピン配置は無効です。';
 let selector=$('routeSelect');selector.replaceChildren();plans.forEach((p,i)=>{let b=el('button',`${i+1}位 · ${(state.spatial?p.total:p.mean).toFixed(2)}打`);b.style.borderBottom='3px solid '+colors[i];b.setAttribute('aria-pressed',String(i===state.active));b.onclick=()=>choose(i,false);selector.append(b)});for(let n of root.querySelectorAll('.rankcard'))n.classList.toggle('active',Number(n.dataset.rank)===state.active);
 }
 function choose(i,scroll){state.active=i;draw();if(scroll)$('routeMapCard').scrollIntoView({block:'start',behavior:'smooth'});}
 function metric(k,v){let n=el('div',null,'metric');n.append(el('small',k),el('b',v));return n}
 function build(plans,opts,spatial){root.replaceChildren();let riskNote=spatial?'照合地形の2段階探索・残りは近似分布。候補絞り込み後の上位3案。':'残距離・ライ・左右区分の6段階期待打数モデル。障害物の実座標と標高は未反映。';root.append(el('p',riskNote+' 期待打数の小さい順（0.01打丸めで同順位の場合、トリプル以上・次打罰打・目標内の順に比較）。','note'));
 if(opts.used>=opts.target)root.append(el('p','このホールの目標打数を消費済みです。無理な挽回は避けてください。','warn'));if(!plans.length){root.append(el('p','候補がありません。距離・ライ・クラブの条件を確認してください。','warn'));return}
 for(let [i,p] of plans.entries()){let box=el('article',null,'rankcard');box.dataset.rank=i;box.style.setProperty('--rank',colors[i]);let a=spatial?p.a:p.steps[0],total=spatial?p.total:p.mean,left=spatial?p.ev:p.left;let title=el('div',null,'ranktitle');title.append(el('h3',`${i+1}位${i===0?' · 推奨':''}　${a?(spatial?a.club:a.club):'パッティング'}`),el('b',total.toFixed(2)+'打'));box.append(title);
 let grid=el('div',null,'grid three');grid.append(metric('残り期待打数',left.toFixed(2)),metric('目標内（試算）',Math.round(p.goal*100)+'%'),metric('トリプル以上',Math.round(p.bad*100)+'%'));box.append(grid);
 if(a){let lane=spatial?Forest.classify(state.spatial.m.h.path,a.p):a.lane,remain=spatial?Math.round(Terrain.D(a.p,state.spatial.m.h.green)):a.remain,shot=Math.round(spatial?a.d:a.shot),aim=a.aim;
 box.append(el('p',`狙い：${a.mode==='脱出優先'?'見える出口へ横出し':aim?'グリーン '+laneName(lane):laneName(lane)+'へ'} ／ 目標地点：${aim?'グリーン':'残り約'+remain+'yd'}`));let distances=el('div',null,'grid');distances.append(metric('キャリー目安',Number.isFinite(a.carryEstimate)?Math.round(a.carryEstimate)+'yd':'未測定'),metric('総飛距離の目安',shot+'yd'));box.append(distances,el('p','登録の通常距離をモデル飛距離として利用。キャリーは実測登録時のみ目安を表示（ライ補正、風・弾道未反映）。'+(a.known?'':' 番手・距離は参考値。'),'note'));
 box.append(el('p',`次打の罰打リスク（試算）：${Math.round((spatial?p.water+p.ob:p.pen)*100)}%`+(spatial?` ／ 林 ${Math.round(p.wood*100)}% ／ 砂 ${Math.round(p.sand*100)}%`:''),'note'));
 if(spatial&&a.dh!=null)box.append(el('p',`高低差 ${a.dh.toFixed(1)}m ／ 補正距離の目安 ${Math.round(a.need)}yd`,'note'));
 if(!spatial&&opts.carryNeed>0)box.append(el('p',`必要キャリー ${opts.carryNeed}yd。実測値と余裕を現地で確認。`,'warn'));if(spatial&&p.farWater!=null)box.append(el('p',`水域遠端まで水平 ${Math.round(p.farWater)}yd。実測キャリーと余裕を確認。`,'warn'));
 let advice=a.mode==='脱出優先'?'まず正常なライに戻し、実際の残距離を更新。':aim?'ピンより安全なグリーン面を優先。':'次のショットが打てるライを優先し、残距離を減らす。';if(opts.hazard==='front'||opts.carryNeed||profile().front)advice+=' 手前の障害と必要キャリーを現地確認。';if(opts.hazard==='left'||opts.hazard==='right')advice+=' 入力した危険側との余裕を確認。';if(!spatial&&opts.hole)advice+=' '+profile().note;box.append(el('p',advice));
 let steps=spatial?p.route:p.steps,det=el('details');det.open=i===0;det.append(el('summary','グリーンまでの想定ルート'));let route=el('div',null,'route');for(let [j,t] of steps.entries()){let row=el('div',null,'step');if(!spatial&&t.remain==null){row.append(el('p','ここから残距離を再入力して続行'));route.append(row);break}let r=spatial?Math.round(Terrain.D(t.p,state.spatial.m.h.green)):t.remain;row.append(el('small',`${opts.used+j+1}打目`),el('br'),el('strong',`${t.club} · ${t.mode}`),el('br'),el('span',t.aim?'グリーンへ':t.mode==='脱出優先'?'脱出後に再入力':`${Math.round(spatial?t.d:t.shot)}yd → 残り約${r}yd`));route.append(row)}det.append(route,el('p',(spatial&&!p.reaches?'6打以内の想定経路では未到達。途中から再計算してください。':'成功時の想定ルート。実際の着弾地点から再計算します。'),'note'));box.append(det);let b=el('button','このルートを図で表示','wide');b.onclick=()=>choose(i,true);box.append(b);
 }else box.append(el('p','グリーン上のため、ショット経路は表示しません。'));root.append(box);}
 if(plans.length<3)root.append(el('p','実行可能な比較候補が3件未満です。無理に候補を追加しません。','note'));root.append(el('p','すべて未校正のモデル値。実際の安全性・成功率や飛距離を保証しません。競技時は使用可否を確認してください。','note'));
 }
 renderPlans=function(plans,opts,a){state={plans,opts,spatial:null,active:0};build(plans,opts,false);if(a.unallocated<0)root.prepend(el('p','ラウンド目標の配分下限を下回っています。無理な挽回を避けてください。','warn'));draw();};
 renderSpatial=function(plans,m,pos,opts){if(!plans.length){root.prepend(el('p','地形モデルで候補がありません。下の距離ベース案は参考です。','warn'));return;}state={plans,opts,spatial:{m,pos},active:0};build(plans,opts,true);if(!m.h.hazardsReviewed)root.prepend(el('p','障害物の照合が未完了です。未登録の池・砂・林を避けられる保証はありません。','warn'));draw();};
 const oldSet=setHole;setHole=function(i){pin=null;resetState();oldSet(i);draw()};
 const oldDirty=dirty;dirty=function(){oldDirty();resetState();draw()};
 const oldSchedule=scheduleCalc;scheduleCalc=function(scroll=false){resetState();draw();oldSchedule(scroll)};
 const oldCalc=calculate;calculate=function(){oldCalc();if(!root.querySelector('.rankcard')){resetState();draw()}};
 // Existing callbacks bound directly before patch use original function, so listen to condition changes too.
 $('lie').addEventListener('change',()=>{if($('lie').value==='tee'||$('lie').value==='green')pin=null;draw()});$('distance').addEventListener('input',()=>{pin=null;draw()});$('sideChoices').addEventListener('click',()=>{pin=null;draw()});
 $('goImport').onclick=()=>tab('library');$('resetPin').onclick=()=>setHole(hi);
 svg.addEventListener('click',e=>{if(!clickModel)return;let pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;let mat=svg.getScreenCTM();if(!mat)return;let p=pt.matrixTransform(mat.inverse());let m=clickModel;if(m.real){if(p.y<70||p.y>330)return;pin=null;mapPoint(m.back(p.x,p.y));draw();return}if(!m.canPin||p.y<m.y0||p.y>m.y1)return;let r=Math.max(1,Math.round((p.y-m.y0)/m.dy)),dx=p.x-m.cx(r),side=Math.abs(dx)>72?'outside':dx<-18?'left':dx>18?'right':'center';pin={x:clamp(p.x,12,328)};selectedPosition=null;$('distance').value=r;$('side').value=side;if($('lie').value==='tee'||$('lie').value==='green')$('lie').value=side==='outside'?'rough':'fairway';if(read('used')===0)$('used').value=1;$('visibility').value='unknown';paintSide();scheduleCalc();$('routeMapHint').textContent='ピンから概算残距離 '+r+'yd。ライは仮設定です。現地の距離・ライ・見通しを確認して修正してください。';});
 draw();
})();
