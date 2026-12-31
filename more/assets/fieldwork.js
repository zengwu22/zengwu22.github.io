'use strict';
// Render once at build time, then enhance the exact same figures in the browser.
(function(init) {
 if(typeof module==='object'&&module.exports) { module.exports=init; return; }
 const table=document.getElementById('rise-table');
 const rows=table?JSON.parse(table.textContent):[];
 const ui=init(document.documentElement.lang==='zh-CN',rows);
 for(const figure of document.querySelectorAll('[data-chart]'))ui.mount(figure);
})(function notebookFigures(zh,rows){
 const t=(a,b)=>zh?a:b;
 const textEscape=a=>String(a).replace(/[&"<>]/g,ch=>({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;'}[ch]));
 const pad=x=>String(x).padStart(2,'0');
 const time=m=>pad(Math.floor(m/60))+':'+pad(m%60);
 const clamp=(x,a,b)=>Math.min(Math.max(a,x),b);
 const round=(v)=>Number(v.toFixed(2));
 const sign=(v,n=1)=>(v>1e-9?'+':v< -1e-9?'−':'')+Math.abs(v).toFixed(n);
 const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 const dateFor=index=>new Date(Date.UTC(2021,0,index+1));
 const labelDate=index=>{
  const d=dateFor(index),m=d.getUTCMonth(),x=d.getUTCDate();
  return t(`${m+1}月${x}日`,`${x} ${months[m]}`);
 };
 const guide=(x,y,u,v,cls='grid')=>`<line x1="${round(x)}" x2="${round(u)}" y1="${round(y)}" y2="${round(v)}" class="${cls}"/>`;
 const print=(x,y,s,a='middle',c='axis')=>`<text x="${round(x)}" y="${round(y)}" text-anchor="${a}" class="${c}">${textEscape(s)}</text>`;
 const dot=(x,y,r,c)=>`<circle cx="${round(x)}" cy="${round(y)}" r="${r}" class="${c}"/>`;
 function vector(w,h,label,content){
  return `<svg class="plot" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${textEscape(label)}" focusable="false">${content}</svg>`;
 }
 const numberControl=(min,max,value,step,label,key,desc)=>`<input type="range" class="ruler" min="${min}" max="${max}" step="${step}" value="${value}" data-key="${key}" aria-label="${textEscape(label)}" aria-valuetext="${textEscape(desc)}">`;
 const frame=(id,label,body,compact=false)=>`<figure id="plot-${id}" class="sheet ${id}${compact?' mini':''}" data-chart="${id}" aria-label="${textEscape(label)}">${body}</figure>`;
 const switcher=(values,sel,key,unit,label)=>`<div class="choice-set" hidden data-js role="group" aria-label="${label}">${values.map(v=>`<button type="button" data-set="${key}" data-value="${v}" aria-pressed="${v===sel}">${v}${unit}</button>`).join('')}</div>`;
 const block=(field,body)=>`<div data-result="${field}">${body}</div>`;
 const output=(field,body)=>`<span data-text="${field}">${body}</span>`;

 // The rounded USNO minutes are authoritative here, including ties at 05:30.
 const tCity=[t('大连','Dalian'),t('北京','Beijing')];
 function totals(clock){
  const result=[[0,0,0],[0,0,0]];
  for(const row of rows){
   for(let i=0;i<2;i++)result[i][clock<row[i*2]?0:clock<row[i*2+1]?1:2]++;
  }
  return result;
 }
 const solarTitle=t('2021 年日出时间，按北京时间','Sunrise in 2021, China Standard Time');
 const solarText=n=>labelDate(n)+' · '+tCity.map((c,j)=>c+' '+time(rows[n][1+j*2])).join(' · ');
 const xstart=43,xend=10;
 const spot=n=>[0,1].map(city=>{
  const m=rows[n][1+city*2]-330;
  return m===0?t('正好日出','at sunrise'):m<0?t(`日出后 ${-m} 分钟`,`${-m} min after sunrise`):t(`日出前 ${m} 分钟`,`${m} min before sunrise`);
 });
 function sunplot(n,W=610){
  const H=W<450?213:W<620?234:254;
  const x=k=>xstart+(W-xstart-xend)*k/364;
  const y=v=>9+(v-230)*(H-37)/240;
  const line=k=>rows.map((row,j)=>`${j?'L':'M'}${round(x(j))} ${round(y(row[k]))}`).join('');
  const bowl=(seq)=>seq.map(([row,j])=>`L${round(x(j))} ${round(y(row[3]))}`).join('');
  let out='';
  for(const v of [240,300,330,360,420]){
   out+=guide(x(0),y(v),x(364),y(v),v===330?'clock-line':'grid')+print(xstart-8,y(v)+4,time(v),'end',v===330?'axis strong':'axis');
  }
  for(let j=0;j<12;j++){
   const d=(Date.UTC(2021,j,1)-Date.UTC(2021,0,1))/86400000;
   const next=(Date.UTC(2021,j+1,1)-Date.UTC(2021,0,1))/86400000;
   if(j)out+=guide(x(d),H-29,x(d),H-25,'axis-tick');
   if(W>480||zh||j%2===0)out+=print(x((d+next-1)/2),H-6,t(W<515?j+1:(j+1)+'月',months[j]));
  }
  const dal=line(1),bei=line(3);
  out+=`<path class="interval-band" d="${dal}${bowl(rows.map((r,j)=>[r,j]).reverse())}Z"/>`;
  out+=`<path class="sunline dali" d="${dal}"/><path class="sunline bei" d="${bei}"/>`;
  out+=guide(x(n),6,x(n),H-27,'cursor-line');
  out+=dot(x(n),y(rows[n][1]),4.8,'morning-dot');
  const cx=x(n),cy=y(rows[n][3]);
  out+=`<path d="M${round(cx)} ${round(cy-5.4)}l5.4 5.4 -5.4 5.4 -5.4 -5.4Z" class="capital-dot"/>`;
  return vector(W,H,solarTitle+' · '+solarText(n),out);
 }
 function morning(compact){
  const n=243;
  return frame('dawn',solarTitle,`
   <figcaption class="plot-key"><span class="date-text">${output('day',labelDate(n))}</span>
    <span class="legend one">${tCity[0]} <b>${output('dal',time(rows[n][1]))}</b></span>
    <span class="legend two">${tCity[1]} <b>${output('bei',time(rows[n][3]))}</b></span></figcaption>
   <div class="sky" data-sky>${block('chart',sunplot(n,compact?580:690))}</div>
   <div hidden data-js class="day-track">
    ${numberControl(0,364,n,1,t('选择 2021 年的日期','Select a date in 2021'),'day',solarText(n))}
   </div>
   <div class="sun-explain"><span>${t('2021 年日出时间','Sunrise in 2021')} <span class="zone">UTC+8</span></span>
   <span class="adjust" data-js hidden>${t('拖动查看日期','Drag to explore')}</span></div>
   ${compact?'':`<div class="sun-note"><span>${tCity[0]} ${output('da',spot(n)[0])}</span><span>${tCity[1]} ${output('be',spot(n)[1])}</span></div>`}
  `,compact);
 }
 function sunCounts(){
  const m=330,cc=totals(m);
  const tags=[t('晨光开始前','Before dawn'),t('晨光中','Civil twilight'),t('已日出','Sun up')];
  return frame('dawncounts',t('两地出门时的晨光和日出天数','Dawn and sunrise by departure time'),`
   <figcaption class="setting">${t('出门时刻','Departure time')} <b>${output('depart',time(m))}</b></figcaption>
   <div data-js hidden class="control-row">${numberControl(240,480,m,5,t('出门时刻','Departure time'),'depart',time(m))}<button type="button" class="reset-link" data-reset-figure>${t('重置','Reset')}</button></div>
   <table class="countlist"><thead><tr><th scope="col">${t('天数','Days')}</th>${tags.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead>
    <tbody>${tCity.map((c,i)=>`<tr><th scope="row">${c}</th>${cc[i].map((v,j)=>`<td>${output('n'+i+j,v)}</td>`).join('')}</tr>`).join('')}</tbody>
   </table>
   <div class="scale-note">${t('每行共 365 天。按年表中精确到分钟的时刻归类。','Each row sums to 365 days. Times use the minutes reported in the tables.')}</div>`);
 }

 // Synthetic paired readings. The 20 residuals sum to zero.
 const error=[-2,1,0,2,-1,3,-2,1,-1,2,-1,-2,3,1,-3,2,0,-3,1,-1];
 const sum=a=>a.reduce((s,v)=>s+v,0);
 const mean=a=>sum(a)/a.length;
 const centred=a=>a.map(x=>x-mean(a));
 const dotProduct=(a,b)=>sum(a.map((v,i)=>v*b[i]));
 function biasStats(shift){
  const a=error.map((_,i)=>10+2*i);
  const b=a.map((x,j)=>round(x+shift+error[j]/10));
  const d=b.map((y,j)=>round(y-a[j]));
  const x=centred(a),y=centred(b),v=centred(d);
  const sd=Math.sqrt(dotProduct(v,v)/(a.length-1));
  const r=dotProduct(x,y)/Math.sqrt(dotProduct(x,x)*dotProduct(y,y));
  return {a,b,d,r,bias:mean(d),sd,low:mean(d)-1.96*sd,high:mean(d)+1.96*sd,ok:d.filter(h=>Math.abs(h)<=0.5).length};
 }
 const biasLabels=[t('两支表的读数','Paired readings'),t('读数之差','Paired differences')];
 const biasUnits=[t('温度计 A (°C)','Thermometer A (°C)'),t('两表平均值 (°C)','Mean of A and B (°C)')];
 function pairplot(stats,diff,w=320){
  const l=33,r=w-15,b=Math.min(254,w-16),top=29;
  const i=diff?1:0,x=v=>l+(v-6)*(r-l)/48;
  const y=diff?v=>b-(v+3)*(b-top)/6:v=>b-(v-6)*(b-top)/48;
  let out=print(l,16,diff?'B − A (°C)':'B (°C)','start','axis strong');
  for(const v of (diff?[-3,-2,-1,0,1,2,3]:[10,20,30,40,50])){
   out+=guide(l,y(v),r,y(v),diff&&v===0?'diagonal':'grid');
   out+=print(l-8,y(v)+4,v,'end');
  }
  for(const v of [10,20,30,40,50])out+=print(x(v),b+20,v);
  out+=print((l+r)/2,b+42,biasUnits[i],'middle','axis strong');
  if(diff){
   out+=`<rect x="${l}" y="${round(y(0.5))}" width="${r-l}" height="${round(y(-0.5)-y(0.5))}" class="tolerance"/>`;
   out+=guide(l,y(stats.bias),r,y(stats.bias),'bias-line');
   for(const t of [stats.low,stats.high])out+=guide(l,y(t),r,y(t),'limit');
  } else out+=guide(x(6),y(6),x(54),y(54),'diagonal');
  stats.a.forEach((a,j)=>{
   const b=stats.b[j];
   out+=dot(x(diff?(a+b)/2:a),y(diff?stats.d[j]:b),3.45,'pair-point');
  });
  return vector(w,b+51,`${biasLabels[i]} · ${diff?'B − A = '+sign(stats.bias,2)+' °C':'r = '+stats.r.toFixed(4)}`,out);
 }
 function simulatedCSV(stats){
  let result='synthetic_pair,A_C,B_C,mean_C,B_minus_A_C\r\n';
  stats.a.forEach((v,j)=>{result+=[j+1,v.toFixed(1),stats.b[j].toFixed(1),((v+stats.b[j])/2).toFixed(2),stats.d[j].toFixed(1)].join(',')+'\r\n'});
  return 'data:text/csv;charset=utf-8,'+encodeURIComponent(result);
 }
 function biasView(){
  const z=biasStats(2);
  return frame('bias',t('模拟温度计读数与一致性分析','Agreement of simulated temperature readings'),`
   <figcaption class="setting">${t('B 表的固定偏移','Offset added to B')} <b>${output('bias',sign(2))} °C</b><span class="sim-label">${t('模拟数据','Simulated data')}</span></figcaption>
   <div class="control-row" hidden data-js>${numberControl(-2,2,2,0.1,t('固定偏移，摄氏度','Offset in degrees Celsius'),'bias','+2.0 °C')}<button class="reset-link" type="button" data-reset-figure>${t('重置','Reset')}</button></div>
   <div class="pair-display">
    ${biasLabels.map((label,i)=>`<div class="pair-piece">
     <div class="plot-tag">${label} <b>${i?'B − A = '+output('avg',sign(z.bias,2))+' °C':'<i>r</i> = '+output('r',z.r.toFixed(4))}</b></div>
     ${block('panel'+i,pairplot(z,!!i))}
    </div>`).join('')}
   </div>
   <div class="plot-gloss">${t('灰线为 A = B 或差值为零。第二张图的浅色带表示 ±0.5 °C 的容许范围，棕色实线为差值均值，虚线为估计的一致性界限。','Grey lines mark equality. In the difference plot, the shaded band spans the ±0.5 °C tolerance. The solid brown line marks the mean difference, and the dashed lines mark the estimated limits of agreement.')}</div>
   <div class="readings"><div>${t('一致性界限','Limits of agreement')} <b>${output('low',sign(z.low,2))} ${t('至','to')} ${output('high',sign(z.high,2))} °C</b></div><div>${t('落在容许范围内','Within tolerance')} <b>${output('ok',z.ok)} / 20</b></div></div>
   <a class="save-csv" data-bias-file download="thermometers-simulated.csv" href="${simulatedCSV(z)}">${t('下载当前模拟读数','Download current simulated readings')} (CSV) ↓</a>`);
 }

 const rates=[8,9,14,16,24];
 const angle=(hz,frame,speed)=>((360*frame*speed/hz)%360+360)%360;
 const heading=hz=>t(`每秒 ${hz} 帧`,`Recording at ${hz} fps`);
 function wheelDiagram(rate,mid,w=600){
  const left=27,right=8;
  const n=8;
  const span=(w-left-right)/n;
  const r=Math.min(span*0.386,31);
  const row=2*r+21;
  let xx='';
  for(const [k,speed] of [7,-1].entries()){
   const cy=18+r+row*k;
   xx+=print(11,cy+5,k?'B':'A','middle','axis strong');
   for(let j=0;j<n;j++){
    const x=left+(j+0.5)*span;
    const a=angle(rate,j+mid,speed)*Math.PI/180;
    const px=x+Math.sin(a)*r*0.82,py=cy-Math.cos(a)*r*0.82;
    xx+=dot(x,cy,r,'disc');
    xx+=guide(x,cy-r-3,x,cy-r+3,'tick-top');
    xx+=dot(x,cy,1.9,'pivot')+guide(x,cy,px,py,'spoke');
    xx+=dot(px,py,round(Math.min(4.5,Math.max(2.65,r*0.187))),k?'pin-b':'pin-a');
    if(k===1){
     const tail=mid>0?j+'½':String(j);
     xx+=print(x,row*2+13,tail);
    }
   }
  }
  return vector(w,row*2+22,heading(rate)+t('，上排顺时针每秒七圈，下排逆时针每秒一圈',', top row seven turns clockwise per second, bottom row one turn counterclockwise per second'),xx);
 }
 function wheelText(hz,mid){
  const d=angle(hz,1+mid,7),e=angle(hz,1+mid,-1),gap=round(Math.min(Math.abs(d-e),360-Math.abs(d-e)));
  const lab=mid?t('在第 2 次与第 3 次曝光的中点','Halfway between exposures 2 and 3'):t('第 2 次曝光时','At the second exposure');
  if(!mid&&hz===8)return t('每次曝光，两排的记号都重合。','The marks coincide in every exposure.');
  if(!gap)return t(`${lab}，两个点重合。`,`${lab}, the marks coincide.`);
  return t(`${lab}，两点相隔 ${gap}°。`,`${lab}, the marks are ${gap}° apart.`);
 }
 function rotorView(){
  return frame('rotor',t('两只转盘的逐帧位置','Positions of two rotating discs'),`
   <figcaption class="setting">${output('speed',heading(8))}</figcaption>
   ${switcher(rates,8,'hz','',t('拍摄帧率','Frame rate'))}
   <div class="wheel-labs"><span>A · ${t('顺时针 7 圈/秒','7 turns/s clockwise')}</span><span>B · ${t('逆时针 1 圈/秒','1 turn/s anticlockwise')}</span></div>
   ${block('disc',wheelDiagram(8,0))}
   <div class="scale-note">${t('下方数字为帧序号，从 0 开始。','Frames are numbered starting at zero.')}</div>
   <div class="wheel-pick" hidden data-js role="group" aria-label="${t('查看时刻','View at')}"><button type="button" aria-pressed="true" data-value="0" data-set="mid">${t('曝光时刻','At exposure')}</button><button type="button" aria-pressed="false" data-value="0.5" data-set="mid">${t('两帧正中间','Between frames')}</button></div>
   <div class="wheel-caption" aria-live="polite">${output('wheel',wheelText(8,0))}</div>`);
 }

 const dimensions=mm=>({length:29700/mm,width:21000/mm,thickness:mm/100});
 function paperView(){
  return frame('paper',t('一张纸放大后有多长','How long is the enlarged sheet?'),`
   <figcaption class="setting">${t('纸厚一米，长边有多长？','One metre thick. How long?')}</figcaption>
   <div class="pause-strip" hidden data-js>
    <button type="button" data-pause>${t('留五秒钟','Take five seconds')}</button>
    <span class="ticks" aria-hidden="true">${'<i></i>'.repeat(5)}</span>
    <span class="pause-words" role="status">${output('prompt',t('先猜一猜','Make a guess'))}</span>
   </div>
   <details class="paper-answer"><summary>${t('展开计算','Show the calculation')}</summary>
    <div class="paper-formula">${t('100 张叠起来厚','Height of 100 sheets')} <b>${output('thick',10)} mm</b></div>
    <div class="control-row" data-js hidden>${numberControl(6,18,10,0.5,t('一百张纸的厚度，毫米','Stack of 100 sheets, millimetres'),'thick','10 mm')}<button class="reset-link" type="button" data-reset-figure>${t('重置','Reset')}</button></div>
    <div class="paper-formula">${t('一张纸的厚度','Thickness of one sheet')} = ${output('thin','0.100')} mm</div>
    <div class="paper-result">297 mm ÷ ${output('den','0.100')} mm × 1 m ≈ <b>${output('meters','2,970')} m</b></div>
    <div class="scale-note">${t('假定各向等比放大，长度按米取整。纸叠越厚，放到同样厚度所需的倍数越小。','Scale all dimensions equally. Length is rounded to the nearest metre. A thicker stack requires less magnification.')}</div>
   </details>`);
 }

 // One length under gravity-wave similitude. The two hulls are framed alike.
 const scales=[16,25,64,100];
 function passage(scale,slow){
  const r=Math.sqrt(scale),length=100/scale,speed=10/r,film=10/r;
  const elapsed=slow?10:film,travel=slow?100:100/r;
  return {r,length,speed,film,elapsed,travel,ratio:r**3};
 }
 const shown=v=>String(Math.round(v*1e4)/1e4);
 function vesselWords(scale,slow){
  const {r,elapsed,travel}=passage(scale,slow);
  if(slow)return t(`慢放 ${r} 倍，两艘船都用 10 秒过杆。`,`At 1/${r} speed both sterns clear the post in 10 s.`);
  return t(`原片放完，实船只走了自身长度的 1/${r}。`,`At normal speed the ship has covered only 1/${r} of its length.`);
 }
 function hull(x,y,L,c,ghost=false){
  const k=L/240;
  const body=`<path d="M0 4H181L203 1L213 -4H240L230 10L218 12L213 19H33L21 14L12 5H0Z"/>`;
  const upper=`<path d="M15 4V-12H25V-30H54V-15H62V4Z M20 -30V-37H58V-30Z M14 -12H11V-24H19V-12Z"/>
   <path d="M68 4V-1H107V4 M112 4V-1H151V4 M156 4V-1H195V2 L195 4"/>
   <path d="M78 -1V-26H80V-1 M78 -24L119 -11 M78 -24L100 -20L120 -10 M143 -1V-26H145V-1 M143 -24L182 -11 M143 -24L164 -20L184 -10 M37 -37V-51M32 -46H42 M31 -41H45 M225 -4V-16M222 -14H227" fill="none"/>`;
  const bridge=Array.from({length:6},(_,i)=>`<path d="M${24+i*5.4} -34h3" />`).join('');
  const portholes=`<g class="portholes">${bridge}<path d="M27 -25h25M27 -19h25M26 -12h30M18 -6h38M25 10h191"/></g>`;
  return `<g class="${ghost?'trace':c} ship-mark" transform="translate(${round(x)} ${round(y)}) scale(${k})">${body}${upper}${ghost?'':portholes}</g>`;
 }
 function ships(width,scale,slow){
  const {length,elapsed,film,travel}=passage(scale,slow);
  const small=width<445,w=width,x=w/2,L=(w-22)/2;
  const ht=Math.round(L*.22)+62,gap=small?15:19;
  const row=(top,isShip)=>{
   const y=top+ht-24;
   const label=isShip?t('实船  ·  100 m','Ship  ·  100 m'):t('船模  ·  ','Model  ·  ')+shown(length)+' m';
   const clock=isShip?t('用时 ','Elapsed ')+shown(elapsed)+' s':t('原片 ','Footage ')+shown(film)+' s';
   const c=isShip?'full-hull':'model-hull';
   const dx=isShip?travel/100:1;
   return print(1,top+15,label,'start','axis strong')+print(w-1,top+15,clock,'end','axis')+
    guide(0,y+L*.062,w,y+L*.062,'sea-line')+
    hull(x-L,y,L,c,true)+hull(x+(dx-1)*L,y,L,c)+
    guide(x,top+26,x,top+ht-1,'land-post')+dot(x,top+26,2.6,'land-cap');
  };
  const label=t(`同样画幅，实船长 100 米，模型长 ${shown(length)} 米。`,`Matched framing. Ship 100 m, model ${shown(length)} m. `)+vesselWords(scale,slow);
  return vector(w,2*ht+gap+4,label,row(0,true)+row(ht+gap,false));
 }
 function shipView(compact=false){
  const label=t('船模影像播放速度与过杆时间','Playback speed and the time to pass a fixed post');
  return frame('vessel',label,`
  <div class="vessel-head">
   <span class="vessel-ratio">${t('比例','Scale')} ${output('ratio','1∶100')}</span>
   <div class="film-speed" hidden data-js role="group" aria-label="${t('船模影片播放速度','Model footage playback speed')}">
    <button type="button" data-set="slow" data-value="0" aria-pressed="true">${t('原速','Real time')}</button>
    <button type="button" data-set="slow" data-value="1" aria-pressed="false">${output('speedChoice',t('慢放 10 倍','1/10 speed'))}</button>
   </div>
  </div>
  ${block('hulls',ships(compact?585:703,100,0))}
  <figcaption class="ship-reading" aria-live="polite">${output('timing',vesselWords(100,0))}</figcaption>
  ${compact?'':`<div class="vessel-lower" data-js hidden>
   <span>${t('更换模型比例','Change scale')}</span>
   <div class="film-speed" role="group" aria-label="${t('船模与实船长度比','Model to ship length ratio')}">${scales.map(n=>`<button type="button" data-set="scale" data-value="${n}" aria-pressed="${n===100}">1∶${n}</button>`).join('')}</div>
   </div>
   <div class="ship-calc">${output('relation',relation(100))}</div>`}
  `,compact);
 }
 function relation(n){
  const {length,speed,film,r}=passage(n,0);
  return t(`船模过杆时间　${shown(length)} m ÷ ${shown(speed)} m/s = ${shown(film)} s。`,
           `Model transit time ${shown(length)} m ÷ ${shown(speed)} m/s = ${shown(film)} s.`)+
         t(`放慢 ${r} 倍，${shown(film)} s × ${r} = 10 s。`,` At 1/${r} speed, ${shown(film)} s × ${r} = 10 s.`);
 }

 // Radial distances are measured from the outer face of the kerb, in metres.
 // In the counterfactual, the same nominal lanes are run down their centres.
 function laneModel(centre){
  const width=1.22;
  const offsets=centre?[width/2,width/2,width/2]:[.30,.20,.20];
  const marks=offsets.map((d,i)=>i*width+d);
  const gaps=marks.slice(1).map((d,i)=>d-marks[i]);
  const added=gaps.map(d=>2*Math.PI*d);
  return {width,marks,gaps,added};
 }
 function laneReading(centre){
  const {added}=laneModel(centre);
  const [first,next]=added.map(x=>x.toFixed(2));
  return centre?t('沿每道中线跑，两次都多跑 '+first+' 米。','On the centre lines, both moves add '+first+' m to a lap.'):
   t('从第一道到第二道多跑 '+first+' 米，从第二道到第三道多跑 '+next+' 米。','Moving from lane 1 to 2 adds '+first+' m to a lap. From lane 2 to 3, it adds '+next+' m.');
 }
 function laneDiagram(centre,w){
  const {width,marks,gaps}=laneModel(centre);
  const edge=13, unit=(w-2*edge)/(3*width),x=v=>edge+v*unit;
  const label=centre?t('各道中线','Lane centres'):t('规定测量线','Measurement lines');
  const annotations=marks.map((val,i)=>t('第'+(i+1)+'道','Lane '+(i+1))+' '+val.toFixed(2)+' m').join(', ');
  let svg='';
  for(let i=0;i<3;i++){
   const start=x(width*i),end=x(width*(i+1));
   svg+=`<rect x="${round(start)}" y="60" width="${round(end-start)}" height="62" class="lane-band b${i}"/>`+
     print((start+end)/2,19,t('第'+['一','二','三'][i]+'道','Lane '+(i+1)),'middle','axis strong')+
     print((start+end)/2,43,marks[i].toFixed(2)+' m','middle','lane-distance');
  }
  for(let i=0;i<=3;i++)svg+=guide(x(i*width),60,x(i*width),122,i?'lane-line':'kerb');
  const dots=marks.map(m=>x(m));
  const y=141;
  for(let i=0;i<2;i++){
   const a=dots[i],b=dots[i+1],mid=(a+b)/2;
   svg+=guide(a,y,b,y,'span-line')+print(mid,165,gaps[i].toFixed(2)+' m','middle','axis strong');
  }
  dots.forEach(v=>{
   svg+=guide(v,61,v,121,'measure-line')+
     guide(v,122,v,y+6,'span-tick')+dot(v,121,3.9,'track-dot');
  });
  return vector(w,174,label+'. '+annotations+'. '+laneReading(centre),svg);
 }
 function lapOffsets(centre){
  const {added}=laneModel(centre);
  return added.map((v,i)=>`<div><span>${t(i?'第二道至第三道':'第一道至第二道',i?'Lane 2 to 3':'Lane 1 to 2')}</span><strong>+${v.toFixed(2)} m</strong></div>`).join('');
 }
 function lanesView(){
  const heading=t('同一圈的两种跑法','Two ways to run a lap');
  return frame('lanes',heading,`
   <div class="lane-controls">
    <div class="choice-set" hidden data-js role="group" aria-label="${t('选择跑线','Choose a path')}">
     <button type="button" data-set="centre" data-value="0" aria-pressed="true">${t('规定测量线','Measurement lines')}</button>
     <button type="button" data-set="centre" data-value="1" aria-pressed="false">${t('各道中线','Lane centres')}</button>
    </div>
   </div>
   <div class="lane-key">${t('从左侧突沿向外量，虚线标出跑线。','Distances from the kerb on the left. Dashed lines mark each path.')}</div>
   <div data-result="cross-track">${laneDiagram(false,484)}</div>
   <div class="lane-readings" data-result="extra" aria-hidden="true">${lapOffsets(false)}</div>
   <span class="visually-hidden" aria-live="polite" aria-atomic="true" data-text="lane-summary">${laneReading(false)}</span>
   <figcaption>${t('两条跑线之间的径向距离乘以 2π，就是每圈多跑的路程。这里采用标准尺寸，未实测紫荆操场。','Multiply the gap between paths along a radius by 2π to get the extra distance per lap. I used standard dimensions for this calculation, without measuring the track at Zijing.')}</figcaption>`);
 }

 function staticView(id,compact=false){
  const handlers={lanes:lanesView,vessel:()=>shipView(compact),dawn:()=>morning(compact),dawncounts:sunCounts,bias:biasView,rotor:rotorView,paper:paperView};
  if(!Object.prototype.hasOwnProperty.call(handlers,id))throw new Error('Unknown figure: '+id);
  return handlers[id]();
 }
 function mount(el){
  const q=s=>el.querySelector(s),all=s=>[...el.querySelectorAll(s)];
  const id=el.dataset.chart;
  const size=k=>Math.max(242,Math.round(q(`[data-result="${k}"]`).clientWidth));
  const put=(k,v)=>{const node=q(`[data-text="${k}"]`);if(node)node.textContent=v};
  const render=(k,svg)=>{q(`[data-result="${k}"]`).innerHTML=svg};
  const slider=q('input[type="range"]');
  const state={hz:8,mid:0,scale:100,slow:0};
  const address=new URL(location.href);
  if(id==='lanes')state.centre=Number(address.searchParams.get('path')==='centre');
  if(slider){
   const key=slider.dataset.key;
   if(address.searchParams.has(key)){
    const value=Number(address.searchParams.get(key));
    if(Number.isFinite(value)&&value>=Number(slider.min)&&value<=Number(slider.max)){
     slider.value=String(value);
     if(id==='paper')q('details').open=true;
    }
   }
  }
  if(id==='rotor'){
   const hz=Number(address.searchParams.get('hz'));
   if(rates.includes(hz))state.hz=hz;
   if(address.searchParams.get('mid')==='0.5')state.mid=0.5;
  }
  if(id==='vessel'){
   const val=Number(address.searchParams.get('scale'));
   if(scales.includes(val))state.scale=val;
   if(address.searchParams.get('slow')==='1')state.slow=1;
  }
  function setShipParams(url){
   for(const name of ['scale','slow']){
    if(state[name]===({slow:0,scale:100})[name])url.searchParams.delete(name);
    else url.searchParams.set(name,state[name]);
   }
  }
  const language=document.querySelector('.switch[data-alternate]');
  function toURL(next){
   if(slider){
    const key=slider.dataset.key;
    if(id==='paper'?q('details').open:slider.value!==slider.defaultValue)next.searchParams.set(key,slider.value);
    else next.searchParams.delete(key);
   }
   if(id==='rotor'){
    for(const k of ['hz','mid']){
     if(state[k]!==({hz:8,mid:0})[k])next.searchParams.set(k,state[k]);
     else next.searchParams.delete(k);
    }
   }
   if(id==='vessel')setShipParams(next);
   if(id==='lanes'){
    if(state.centre)next.searchParams.set('path','centre');else next.searchParams.delete('path');
   }
  }
  // Only user edits change the address. Resize and initial rendering leave it alone.
  let defer;
  function save(){
   if(!/^https?:$/.test(location.protocol))return;
   clearTimeout(defer);
   const next=new URL(location.href);
   toURL(next);
   if(location.href!==next.href)history.replaceState(history.state,'',next.href);
  }
  function adjust(){schedule();clearTimeout(defer);defer=setTimeout(save,140)}
  language?.addEventListener('click',()=>{
   const next=new URL(language.href);
   toURL(next);
   if(id==='lanes'){
    const r=el.getBoundingClientRect();
    if(r.top<innerHeight*.55&&r.bottom>innerHeight*.40)next.hash=el.id;
   }
   if(!next.hash&&window.scrollY>100){
    const r=el.getBoundingClientRect();
    if(r.top<innerHeight*.65&&r.bottom>innerHeight*.25)next.hash=el.id;
   }
   language.href=next.href;
  });
  if(id==='vessel'&&el.classList.contains('mini')){
   for(const a of el.closest('article').querySelectorAll('a[href^="note-"]')){
    a.addEventListener('click',()=>{
     const url=new URL(a.href);setShipParams(url);a.href=url.href;
    });
   }
  }
  if(id==='dawn'&&el.classList.contains('mini')){
   for(const a of el.closest('article').querySelectorAll('a[href^="note-daybreak"]')){
    a.addEventListener('click',()=>{
     const url=new URL(a.href);
     if(Number(slider.value)===243)url.searchParams.delete('day');
     else url.searchParams.set('day',slider.value);
     a.href=url.href;
    });
   }
  }
  let width=0,scheduled=0;
  function draw(){
   scheduled=0;
   const v=slider?Number(slider.value):0;
   if(id==='dawn'){
    put('day',labelDate(v));put('dal',time(rows[v][1]));put('bei',time(rows[v][3]));
    put('da',spot(v)[0]);put('be',spot(v)[1]);
    slider.setAttribute('aria-valuetext',solarText(v));
    render('chart',sunplot(v,size('chart')));
   } else if(id==='dawncounts'){
    put('depart',time(v));slider.setAttribute('aria-valuetext',time(v));
    totals(v).forEach((row,i)=>row.forEach((c,j)=>put('n'+i+j,c)));
   } else if(id==='vessel'){
    const {slow,scale}=state;
    const root=Math.sqrt(scale);
    for(const btn of all('[data-set]'))btn.setAttribute('aria-pressed',String(Number(btn.dataset.value)===state[btn.dataset.set]));
    put('ratio','1∶'+scale);
    put('speedChoice',t('慢放 '+root+' 倍','1/'+root+' speed'));
    put('timing',vesselWords(scale,slow));put('relation',relation(scale));
    render('hulls',ships(size('hulls'),scale,slow));
   } else if(id==='bias'){
    const s=biasStats(v);
    slider.setAttribute('aria-valuetext',sign(v)+' °C');
    put('r',s.r.toFixed(4));put('bias',sign(v));put('avg',sign(s.bias,2));
    put('low',sign(s.low,2));put('high',sign(s.high,2));put('ok',s.ok);
    render('panel0',pairplot(s,false,size('panel0')));
    render('panel1',pairplot(s,true,size('panel1')));
    q('[data-bias-file]').href=simulatedCSV(s);
   } else if(id==='lanes'){
    const centre=state.centre===1;
    for(const btn of all('[data-set]'))btn.setAttribute('aria-pressed',String(Number(btn.dataset.value)===state.centre));
    render('cross-track',laneDiagram(centre,size('cross-track')));
    render('extra',lapOffsets(centre));
    const words=laneReading(centre);
    if(q('[data-text="lane-summary"]').textContent!==words)put('lane-summary',words);
   } else if(id==='rotor'){
    const {hz,mid}=state;
    for(const btn of all('[data-set]'))btn.setAttribute('aria-pressed',String(Number(btn.dataset.value)===state[btn.dataset.set]));
    put('speed',heading(hz));put('wheel',wheelText(hz,mid));
    render('disc',wheelDiagram(hz,mid,size('disc')));
   } else if(id==='paper'){
    const model=dimensions(v);
    slider.setAttribute('aria-valuetext',v+' mm');
    put('thick',v);put('thin',model.thickness.toFixed(3));put('den',model.thickness.toFixed(3));
    put('meters',Math.round(model.length).toLocaleString('en-US'));
   }
  }
  function schedule(){if(!scheduled)scheduled=requestAnimationFrame(draw)}
  if(id==='dawn'){
   const area=q('[data-sky]');
   let active=null;
   function move(e){
    if(e.pointerId!==active)return;
    const rect=area.getBoundingClientRect();
    slider.value=String(clamp(Math.round((e.clientX-rect.left-xstart)/(rect.width-xstart-xend)*364),0,364));
    adjust();
   }
   area.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    active=e.pointerId;area.setPointerCapture(active);move(e);
   });
   area.addEventListener('pointermove',move);
   area.addEventListener('lostpointercapture',()=>{active=null});
   area.addEventListener('pointercancel',()=>{active=null});
   area.addEventListener('pointerup',e=>{if(active===e.pointerId){move(e);active=null;save()}});

  }
  for(const btn of all('[data-set]'))btn.addEventListener('click',()=>{
   state[btn.dataset.set]=Number(btn.dataset.value);draw();save();
  });
  if(slider){slider.addEventListener('input',adjust);slider.addEventListener('change',save)}
  q('[data-reset-figure]')?.addEventListener('click',()=>{slider.value=slider.defaultValue;draw();save()});
  if(id==='paper'){
   const btn=q('[data-pause]'),ticks=all('.ticks i'),details=q('details');
   let timer=0;
   function finish(txt){
    clearInterval(timer);timer=0;btn.disabled=false;put('prompt',txt);btn.textContent=t('再试一次','Try again');
   }
   btn.addEventListener('click',()=>{
    if(timer)return;
    details.open=false;
    const start=performance.now();ticks.forEach(el=>el.classList.remove('elapsed'));
    btn.disabled=true;put('prompt',t('想一想…','Thinking…'));
    timer=setInterval(()=>{
     const n=Math.floor((performance.now()-start)/1000);
     ticks.forEach((el,j)=>el.classList.toggle('elapsed',j<n));
     if(n>=5)finish(t('五秒到了','Five seconds up'));
    },70);
   });
   details.addEventListener('toggle',()=>{save();if(details.open&&timer)finish(t('已展开','Answer open'))});
   window.addEventListener('pagehide',()=>{if(timer)finish(t('已暂停','Paused'))});
  }
  for(const node of all('[data-js]'))node.hidden=false;
  draw();
  if(['dawn','bias','rotor','vessel','lanes'].includes(id)){
   if(typeof ResizeObserver==='function'){
    const observer=new ResizeObserver(entries=>{
     const w=Math.round(entries[0].contentRect.width);
     if(w!==width){width=w;schedule()}
    });
    observer.observe(el);
   }else window.addEventListener('resize',schedule);
  }
  window.addEventListener('pageshow',schedule);
 }

return {staticView,mount,laneModel,biasStats,totals,angle,dimensions,passage};
});
