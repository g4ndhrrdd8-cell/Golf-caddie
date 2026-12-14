'use strict';
// Qualitative interpretation of the club's published diagrams, not GIS or surveyed boundaries.
const Forest=(()=>{
const source='https://www.fngcc.com/コースガイド/';
const rt=[528,376,471,144,392,386,360,363,171,395,504,148,331,330,375,498,175,393];
const tees={FB:[558,396,494,168,427,440,396,384,215,421,550,185,377,375,423,531,220,440],BT:[544,396,494,168,392,397,375,384,192,421,533,164,353,375,397,515,191,418],RT:rt,LT:[396,338,418,122,325,365,277,237,141,290,416,130,289,300,270,405,135,347]};
// bend, recommended lay-up lane, water/OB/green sand qualitative exposure, front water flag, note
const rows=[
['straight','center',null,'both',false,'緩い下り。終盤の左側とグリーン周囲に砂。中央の広い芝をつなぐ。'],
['straight','right','left','right',true,'グリーン左手前の池と右側の砂。池と砂の間の進入路を現地で確認。'],
['straight','center',null,'both',false,'緩い上り。終盤の両側の砂を避け、中央からグリーンへ。'],
['straight','center',null,'both',false,'グリーン周囲に4つの砂。中央優先。'],
['right','center',null,'both',false,'ティーからグリーンが見えない。曲がり角の砂に注意し、視界のある位置へ。'],
['left','right',null,'both',false,'緩い下りの左ドッグ。ティーは右寄りが公式推奨。左内側の林越えを避ける。'],
['straight','center',null,'both',false,'緩い上り。グリーン手前の両側の砂。'],
['right','center',null,'both',false,'ティーは上り、右ドッグ。曲がり角・終盤に砂。見通しを優先。'],
['straight','center',null,'both',false,'下りのPAR3。風とグリーン周囲の砂に注意。'],
['left','left',null,'both',false,'距離のあるPAR4。公式はFW左側を推奨。公式図ではティー付近に池、終盤に砂。池の位置は現地で確認。'],
['left','right',null,'both',false,'長いPAR5。第2打から左に曲がる。左内側へのショートカットより見通し。'],
['straight','center','both','right',true,'池越えのPAR3。水域の向こう側までのキャリーを確認。'],
['left','right',null,'both',false,'上りの左ドッグ。曲がり角までの着弾位置が重要。'],
['straight','center',null,'both',false,'左へ外すことに注意。グリーンの砂を避ける。'],
['straight','left','right','both',true,'下り。グリーン右手前から右側に池。左寄りの進入路を現地で確認。'],
['straight','center',null,'both',false,'直線的なPAR5。中盤左に砂、グリーン周囲にも砂。'],
['straight','center',null,'both',false,'長いPAR3。グリーン周辺に複数の砂。'],
['straight','center',null,'left',false,'長いPAR4。公式は右OBが浅いと注意喚起。右端への狙いを避ける。']];
const profiles=rows.map(([bend,lane,water,sand,front,note],i)=>({hole:i+1,bend,lane,water,sand,front,note,edge:i===17?'right':i===13?'left':null,source,diagram:'https://www.fngcc.com/wp_new/wp-content/uploads/2024/02/image-'+(i+1)+'.jpg'}));
const names={left:'左寄り',center:'中央',right:'右寄り',outside:'コース外・林側',unknown:'未確認',tee:'ティー'};
function risk(profile,from,to,r,aim,visibility='unknown',manual='unknown',trend={}){
 const p=profile||{}, near=aim||r<=110; // 110yd is a model band, not a surveyed feature location.
 let trouble=0, sand=0, water=0, ob=0, blocked=0;
 const on=(x,y)=>x==='both'||x===y;
 if(p.edge===to){if(p.hole===18)ob+=.075;else trouble+=.08}
 if(near&&on(p.water,to))water+=.09;
 if(near&&p.water==='both')water+=.05;
 if(near&&on(p.sand,to))sand+=.085;
 if(!near&&p.lane&&p.lane!=='center'&&to!==p.lane)trouble+=to==='center'?.055:.12;
 if(near&&p.water&&p.water!=='both'&&to==='center')water+=.035;
 if(near&&p.water&&p.water!=='both'&&from===p.water&&visibility!=='open')blocked+=.055;
 if(near&&p.sand==='both'&&to!=='center')sand+=.07;
 if(!near&&p.bend!=='straight'&&p.bend===from&&from!=='unknown'&&to===p.bend)blocked+=.09;
 if(visibility==='unknown'&&from===p.bend&&from!=='straight'&&from!=='unknown')blocked+=.045;
 if(manual===to||manual==='tight'&&to!=='center')trouble+=.10;
 if(manual==='left'&&to==='left'||manual==='right'&&to==='right')trouble+=.06;
 if((trend.left||0)>.08&&(to==='left'||p.edge==='left'||near&&p.water==='left'))trouble+=.10*(trend.left||0)*(to==='left'?2:1);
 if((trend.right||0)>.08&&(to==='right'||p.edge==='right'||near&&p.water==='right'))trouble+=.10*(trend.right||0)*(to==='right'?2:1);
 return {trouble,sand,water,ob,blocked};
}
function classify(path,p){let best=null;for(let i=1;i<path.length;i++){let a=path[i-1],b=path[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<.01)continue;let t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(len*len))),d=Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy),cross=(dx*(p[1]-a[1])-dy*(p[0]-a[0]))/len;if(!best||d<best.d)best={d,cross};}return !best?'unknown':best.d>55?'outside':Math.abs(best.cross)<9?'center':best.cross>0?'left':'right'}
function parseMap(base,data){
 const finite=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat-base.lat)<.05&&Math.abs(p.lon-base.lon)<.06;
 const xy=p=>[(p.lon-base.lon)*111195*Math.cos(base.lat*Math.PI/180)/.9144,(p.lat-base.lat)*111195/.9144];
 const D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const inside=(p,poly)=>{let b=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){let a=poly[i],c=poly[j];if((a[1]>p[1])!==(c[1]>p[1])&&p[0]<(c[0]-a[0])*(p[1]-a[1])/(c[1]-a[1])+a[0])b=!b}return b};
 const es=Array.isArray(data?.elements)?data.elements:[], raw=[];
 for(const x of es){const t=x.tags||{},g=x.geometry;if(!Array.isArray(g)||!g.every(finite)||g.length<2)continue;let kind=t.golf;if(['water_hazard','lateral_water_hazard'].includes(kind)||t.natural==='water')kind='water';if(t.natural==='wood'||t.landuse==='forest')kind='wood';let p=g.map(xy);if(kind==='hole'&&x.type==='way')raw.push({kind,p,t});else if(['green','fairway','tee','bunker','water','wood','rough'].includes(kind)&&p.length>=4&&D(p[0],p.at(-1))<2)raw.push({kind,p,t});}
 const greens=raw.filter(x=>x.kind==='green'),holes=[],errors=[];
 for(let i=1;i<=18;i++){let matches=raw.filter(x=>x.kind==='hole'&&String(x.t.ref??x.t.golf_hole??'').trim()===String(i));if(matches.length!==1){errors.push(`${i}H: ${matches.length?'番号重複':'ラインなし'}`);continue}let x=matches[0],length=x.p.slice(1).reduce((a,p,j)=>a+D(p,x.p[j]),0);let end=x.p.at(-1),g=greens.filter(g=>inside(end,g.p));if(g.length!==1){errors.push(`${i}H: グリーン未照合`);continue}if(length<rt[i-1]*.65||length>tees.FB[i-1]*1.35){errors.push(`${i}H: 距離不一致`);continue}if(x.t.par&&Number(x.t.par)!==[5,4,5,3,4,4,4,4,3,4,5,3,4,4,4,5,3,4][i-1]){errors.push(`${i}H: PAR不一致`);continue}let pts=g[0].p.slice(0,-1),center=pts.reduce((a,p)=>[a[0]+p[0]/pts.length,a[1]+p[1]/pts.length],[0,0]);if(!inside(center,g[0].p))center=end;holes.push({ref:String(i),path:x.p,green:center,greenMapped:true});}
 return {id:'forest-narusawa',name:'フォレスト鳴沢',base,holes,features:raw.filter(x=>x.kind!=='hole').map(({kind,p})=>({kind,p})),errors,downloaded:new Date().toISOString(),source:'OpenStreetMap',checked:true};
}
return {source,tees,profiles,names,risk,classify,parseMap};})();
if(typeof module!=='undefined')module.exports=Forest;
