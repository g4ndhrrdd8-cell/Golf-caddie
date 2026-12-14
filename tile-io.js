'use strict';
// Explicit local metadata or allowlisted GSI tile URLs. Never infer coordinates from pixels.
const TileIO=(()=>{
 const layers={dem1a_png:'DEM1A',dem5a_png:'DEM5A',dem5b_png:'DEM5B',dem5c_png:'DEM5C',dem_png:'DEM10B',seamlessphoto:'PHOTO',ort:'ORT'};
 const maxima={DEM1A:17,DEM5A:15,DEM5B:15,DEM5C:15,DEM10B:14,PHOTO:18,ORT:18};
 function meta(source,z,x,y){source=String(source).toUpperCase();if(!Object.hasOwn(maxima,source)||!Number.isInteger(z)||z<(source==='PHOTO'||source==='ORT'?14:1)||z>maxima[source]||![x,y].every(v=>Number.isInteger(v)&&v>=0&&v<2**z))throw Error('タイル種別・z/x/yが範囲外です');return {source,z,x,y,id:`${source}/${z}/${x}/${y}`,kind:source==='PHOTO'||source==='ORT'?'photo':'dem'}}
 function url(s){let u;try{u=new URL(s.trim())}catch(e){throw Error('地理院タイルの画像URLを入力してください')}if(u.protocol!=='https:'||u.hostname!=='cyberjapandata.gsi.go.jp'||u.port||u.username||u.password||u.search||u.hash)throw Error('国土地理院の直接画像URLのみ対応');let a=/^\/xyz\/([a-z0-9_]+)\/(\d+)\/(\d+)\/(\d+)\.(png|jpg)$/i.exec(u.pathname);if(!a||!Object.hasOwn(layers,a[1].toLowerCase()))throw Error('対応するDEM/航空写真タイルURLではありません');let m=meta(layers[a[1].toLowerCase()],...a.slice(2,5).map(Number));if(a[5].toLowerCase()!==(m.kind==='dem'?'png':'jpg'))throw Error('タイル拡張子が不正');return m}
 function name(s){let t=String(s).trim().replace(/[－–—]/g,'-'); // iOS duplicate extensions and download suffixes
 for(let i=0;i<5;i++)t=t.replace(/(?:\s*\(\d+\)|\.(?:png|jpe?g|webp))$/i,'');
 let a=/^(DEM1A|DEM5A|DEM5B|DEM5C|DEM10B|PHOTO|ORT|seamlessphoto|dem1a_png|dem5a_png|dem5b_png|dem5c_png|dem_png)[-_](\d+)[-_](\d+)[-_](\d+)$/i.exec(t);if(!a)return null;return meta(layers[a[1].toLowerCase()]||a[1],...a.slice(2).map(Number))}
 function canonical(m){return `https://cyberjapandata.gsi.go.jp/xyz/${Object.keys(layers).find(k=>layers[k]===m.source)}/${m.z}/${m.x}/${m.y}.${m.kind==='dem'?'png':'jpg'}`}
 function filename(m){return `${m.source}-${m.z}-${m.x}-${m.y}.${m.kind==='dem'?'png':'jpg'}`}
 function ll(z,x,y){let n=2**z;return [Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI,x/n*360-180]}
 function bounds(ms){if(!ms.length||ms.some(m=>m.kind!=='photo'||m.z!==ms[0].z||m.source!==ms[0].source))throw Error('同じ写真種別・ズームのタイルを選択');let x0=Math.min(...ms.map(m=>m.x)),x1=Math.max(...ms.map(m=>m.x)),y0=Math.min(...ms.map(m=>m.y)),y1=Math.max(...ms.map(m=>m.y));let cols=x1-x0+1,rows=y1-y0+1;if(cols>12||rows>12||cols*rows>96)throw Error('範囲が広すぎます。少ない範囲に分けてください');if(new Set(ms.map(m=>m.id)).size!==cols*rows||ms.length!==cols*rows)throw Error('タイルが重複、または長方形の範囲に欠損があります');return {source:ms[0].source,z:ms[0].z,x0,y0,cols,rows}}
 function anchors(b,w,h){return [[0,0],[w,0],[0,h]].map(pixel=>{let [lat,lon]=ll(b.z,b.x0+pixel[0]/w*b.cols,b.y0+pixel[1]/h*b.rows);return {pixel,lat,lon}})}
 function mapCenter(s){let u;try{u=new URL(s.trim())}catch(e){throw Error('地理院地図のURLを入力してください')}if(u.protocol!=='https:'||u.hostname!=='maps.gsi.go.jp'||u.username||u.password||u.port)throw Error('地理院地図のURLが必要です');let a=/^#(\d+)\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)(?:\/|&|$)/.exec(u.hash);if(!a)throw Error('URLに地図中心の緯度・経度がありません');let lat=Number(a[2]),lon=Number(a[3]);if(Math.abs(lat)>85||Math.abs(lon)>=180)throw Error('緯度経度が範囲外');return {lat,lon}}
 function neighborhood(lat,lon,z){if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>85||Math.abs(lon)>=180||![17,18].includes(z))throw Error('地図中心・ズームが不正');let n=2**z,x=Math.floor((lon+180)/360*n),y=Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*n),ms=[];for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)ms.push(meta('PHOTO',z,x+i,y+j));return ms}
 return {meta,url,name,canonical,filename,ll,bounds,anchors,mapCenter,neighborhood};
})();if(typeof module!=='undefined')module.exports=TileIO;
