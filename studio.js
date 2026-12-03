// Offline customization layer. All SVG text is created with textContent.
const styleDefaults={width:1400,fontSize:14,featureHeight:24,gap:32,arrow:12,stroke:1,background:'#ffffff',ink:'#183336',font:'Arial',transparent:false,ticks:true,guides:true,labels:true,labelBoxes:true,regionStart:0,regionEnd:2297};
const controls=document.createElement('section');
controls.innerHTML='<h2>Map appearance & region</h2><div class="toolbar" id="appearance"></div><p class="muted">Region coordinates are zero-based, end-exclusive. Features crossing the boundary are clipped; arrows appear only at their true endpoint. SVG exports retain editable text. Long labels wrap automatically.</p>';
document.querySelector('main').insertBefore(controls,document.querySelectorAll('main > section')[1]);
const captions={width:'SVG width (px)',fontSize:'Label size',featureHeight:'Feature height',gap:'Track spacing',arrow:'Arrow size',stroke:'Outline width',background:'Background',ink:'Text & outline',font:'Font family',transparent:'Transparent background',ticks:'Coordinate axis',guides:'Position guides',labels:'Feature labels',labelBoxes:'Boxed label backgrounds',regionStart:'Region start',regionEnd:'Region end'};
for(const [key,value] of Object.entries(styleDefaults)){const label=document.createElement('label');label.textContent=captions[key];const input=document.createElement('input');input.id='s_'+key;input.type=typeof value==='boolean'?'checkbox':typeof value==='number'?'number':value.startsWith('#')?'color':'text';if(input.type==='checkbox')input.checked=value;else input.value=value;if(input.type==='number')input.step=key==='stroke'?'0.1':'1';input.oninput=()=>render();label.append(input);$('appearance').append(label)}
function settings(){return Object.fromEntries(Object.keys(styleDefaults).map(k=>[k,$('s_'+k).type==='checkbox'?$('s_'+k).checked:typeof styleDefaults[k]==='number'?Number($('s_'+k).value):$('s_'+k).value]))}
const baseProject=project,baseValidate=validate;
project=function(){return {...baseProject(),style:settings()}};
validate=function(p){baseValidate(p);const s=p.style;if(!s)return;for(const [k,min,max] of [['width',400,10000],['fontSize',8,64],['featureHeight',4,100],['gap',8,300],['arrow',0,100],['stroke',0,10],['regionStart',0,p.sequence_length-1],['regionEnd',1,p.sequence_length]]){if(!Number.isFinite(s[k])||s[k]<min||s[k]>max)throw Error(captions[k]+' must be between '+min+' and '+max+'.')}if(!Number.isInteger(s.regionStart)||!Number.isInteger(s.regionEnd)||s.regionEnd<=s.regionStart)throw Error('Region end must exceed start; use whole-number coordinates.');if(s.gap<s.featureHeight+4)throw Error('Track spacing must be at least feature height + 4.');if(typeof s.font!=='string'||s.font.length>100)throw Error('Use a font name up to 100 characters.');for(const k of ['ink','background'])if(!/^#[0-9a-f]{6}$/i.test(s[k]))throw Error('Invalid '+k+' color.');};
render=function(){try{
 const p=project();validate(p);const s=p.style,w=s.width,pad=65,usable=w-pad*2,scale=usable/(s.regionEnd-s.regionStart),x=v=>pad+(v-s.regionStart)*scale;
 const measuring=document.createElement('canvas').getContext('2d');measuring.font=s.fontSize+'px '+s.font;
 const maxLabel=usable/3;
 function wrap(text){const lines=[];let line='';for(const char of text){if(measuring.measureText(line+char).width>maxLabel&&line){lines.push(line);line=''}line+=char}lines.push(line);return lines}
 // Pack the feature geometry independently from the text: adjacent features
 // share a DNA line even when their labels need different rows.
 const tracks=[],labelTracks=[],visible=features.filter(f=>f.start<s.regionEnd&&f.end>s.regionStart).sort((a,b)=>a.start-b.start||b.end-a.end).map(f=>{
  const a=Math.max(f.start,s.regionStart),b=Math.min(f.end,s.regionEnd),mid=(x(a)+x(b))/2,lines=s.labels?wrap(f.label):[],labelW=Math.max(0,...lines.map(l=>measuring.measureText(l).width)),labelX=Math.max(pad+labelW/2,Math.min(w-pad-labelW/2,mid)),lo=Math.min(x(a),labelX-labelW/2)-10,hi=Math.max(x(b),labelX+labelW/2)+10;
  let track=tracks.findIndex(t=>t.intervals.every(([l,h])=>x(b)+2<=l||x(a)>=h+2));if(track<0){track=tracks.length;tracks.push({intervals:[]})}tracks[track].intervals.push([x(a),x(b)]);
  const labelLo=labelX-labelW/2-8,labelHi=labelX+labelW/2+8;
  let labelTrack=labelTracks.findIndex(t=>t.intervals.every(([l,h])=>labelHi<l||labelLo>h));if(labelTrack<0){labelTrack=labelTracks.length;labelTracks.push({intervals:[],lines:0})}labelTracks[labelTrack].intervals.push([labelLo,labelHi]);labelTracks[labelTrack].lines=Math.max(labelTracks[labelTrack].lines,lines.length);
  return {...f,a,b,mid,lines,labelX,labelW,track,labelTrack};
 });
 let labelSpace=0;labelTracks.forEach(t=>{t.offset=labelSpace;labelSpace+=s.labels?t.lines*s.fontSize*1.25+16:0});
 const top=65+labelSpace,bandHeight=s.featureHeight+Math.max(0,tracks.length-1)*s.gap;
 tracks.forEach((t,i)=>{t.y=top+(tracks.length-1-i)*s.gap});
 const base=top+bandHeight+24,height=base+55;
 const svg=element('svg',{xmlns:ns,width:w,height,viewBox:`0 0 ${w} ${height}`,role:'img','aria-label':p.title||'DNA feature map'});
 svg.append(element('title',{},p.title||'DNA feature map'),element('desc',{},`DNA region ${s.regionStart} to ${s.regionEnd} bp. Coordinates are zero-based, end-exclusive.`));if(!s.transparent)svg.append(element('rect',{width:w,height,fill:s.background}));
 const text=(attrs,str)=>element('text',{'font-family':s.font,'font-size':s.fontSize,fill:s.ink,...attrs},str);
 svg.append(text({x:pad,y:36,'font-size':s.fontSize*1.5,'font-weight':'bold'},p.title));
 // Continuous DNA backbone through the main feature lane.
 const backboneY=top+bandHeight-s.featureHeight/2;
 svg.append(element('line',{x1:pad,x2:w-pad,y1:backboneY,y2:backboneY,stroke:s.ink,'stroke-width':1.5}));
 svg.append(element('line',{x1:pad,x2:w-pad,y1:base,y2:base,stroke:s.ink,'stroke-width':1.5}));
 if(s.ticks){const count=Math.min(10,s.regionEnd-s.regionStart);for(let i=0;i<=count;i++){const v=Math.round(s.regionStart+(s.regionEnd-s.regionStart)*i/count);svg.append(element('line',{x1:x(v),x2:x(v),y1:base,y2:base+6,stroke:s.ink}),text({x:x(v),y:base+24,'text-anchor':'middle','font-size':12},v.toLocaleString()))}svg.append(text({x:w-pad,y:base+43,'text-anchor':'end','font-size':11},'bp'))}
 const labelLayer=element('g',{'aria-label':'Feature labels'});
 for(const f of visible){const y=tracks[f.track].y,a=x(f.a),b=x(f.b),h=s.featureHeight,tip=Math.min(s.arrow,(b-a)/2),forward=f.strand===1&&f.end<=s.regionEnd,reverse=f.strand===-1&&f.start>=s.regionStart;
 const points=forward?`${a},${y} ${b-tip},${y} ${b},${y+h/2} ${b-tip},${y+h} ${a},${y+h}`:reverse?`${a+tip},${y} ${b},${y} ${b},${y+h} ${a+tip},${y+h} ${a},${y+h/2}`:`${a},${y} ${b},${y} ${b},${y+h} ${a},${y+h}`;
 const labelY=top-12-labelTracks[f.labelTrack].offset;
 if(s.guides&&s.labels&&f.label)svg.append(element('path',{d:`M ${f.mid} ${y-3} L ${f.mid} ${labelY+5} L ${f.labelX} ${labelY+5}`,fill:'none',stroke:s.ink,'stroke-opacity':.35,'stroke-width':.8}));const shape=element('polygon',{points,fill:f.color,stroke:s.ink,'stroke-width':s.stroke});shape.append(element('title',{},`${f.label}: [${f.start}, ${f.end}) bp; strand ${f.strand}`));svg.append(shape);
 if(s.labels&&f.label){
  if(s.labelBoxes){
   // An opaque pastel fill keeps connector lines out of the label text.
   const tint='#'+f.color.slice(1).match(/../g).map(c=>Math.round(parseInt(c,16)*.18+255*.82).toString(16).padStart(2,'0')).join('');
   const boxTop=labelY-(f.lines.length-1)*s.fontSize*1.25-s.fontSize-5;
   labelLayer.append(element('rect',{x:f.labelX-f.labelW/2-7,y:boxTop,width:f.labelW+14,height:(f.lines.length-1)*s.fontSize*1.25+s.fontSize+12,rx:4,fill:tint,stroke:f.color,'stroke-width':.8}));
  }
  f.lines.forEach((line,i)=>labelLayer.append(text({x:f.labelX,y:labelY-(f.lines.length-1-i)*s.fontSize*1.25,'text-anchor':'middle'},line)));
 }
 }
 svg.append(labelLayer);
 $('preview').replaceChildren(svg);currentSVG=svg;$('status').className='';$('status').textContent='Ready to export • '+visible.length+' visible annotations';$('count').textContent=`${features.length} features · ${p.sequence_length.toLocaleString()} bp`;for(const id of ['svgExport','jsonExport','pythonExport'])$(id).disabled=false;
 }catch(e){currentSVG=null;$('status').className='error';$('status').textContent=e.message;for(const id of ['svgExport','jsonExport','pythonExport'])$(id).disabled=true;}}
// Replace loading so appearance settings round-trip, including older projects.
$('file').onchange=async()=>{try{const file=$('file').files[0];if(!file)return;if(file.size>1000000)throw Error('Project file is too large.');const p=JSON.parse(await file.text());p.style={...styleDefaults,regionEnd:p.sequence_length,...p.style};validate(p);if(typeof p.title!=='string'||p.title.length>300)throw Error('Invalid title.');features=p.features.map(f=>({...f}));$('title').value=p.title;$('length').value=p.sequence_length;for(const [k,v] of Object.entries(p.style)){const input=$('s_'+k);if(input){if(input.type==='checkbox')input.checked=v;else input.value=v}}drawRows();render()}catch(e){$('status').textContent='Could not open project: '+e.message;$('status').className='error'}finally{$('file').value=''}};
$('length').oninput=()=>{const end=$('s_regionEnd');if(Number(end.value)>Number($('length').value))end.value=$('length').value;render()};
$('reset').onclick=()=>{if(confirm('Reset annotations and appearance?')){for(const [k,v] of Object.entries(styleDefaults)){const input=$('s_'+k);if(input.type==='checkbox')input.checked=v;else input.value=v}reset()}};
document.title='DNA Features Studio';document.querySelector('h1').textContent='DNA Features Studio';document.querySelector('header p').textContent='Design annotated DNA segments. Export crisp, editable SVGs.';
render();


