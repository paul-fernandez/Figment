'use strict';
// Interactive SVG editor: positions are stored in the project, not in the DOM.
Object.assign(styleDefaults,{axisUnit:'bp',axisDivisor:1,tickStep:0,mapLeft:65,mapRight:1335,mapY:300,snapToLine:true,snapGrid:false,showGrid:false,gridSize:10,axisOrigin:0});
const extraLabels={axisUnit:'Axis unit label',axisDivisor:'Bases per axis unit (bp=1, kb=1000)',tickStep:'Tick interval in axis units (0 = automatic)',snapToLine:'Snap to sequence line (Alt bypasses)',snapGrid:'Snap to grid',showGrid:'Show grid',gridSize:'Grid spacing (SVG px)',axisOrigin:'Coordinate origin (bp)'};
for(const [key,caption] of Object.entries(extraLabels)){
 const label=document.createElement('label');label.textContent=caption;
 const input=document.createElement('input');input.id='s_'+key;input.type=typeof styleDefaults[key]==='boolean'?'checkbox':key==='axisUnit'?'text':'number';input.value=styleDefaults[key];if(input.type==='checkbox')input.checked=styleDefaults[key];if(key==='gridSize'){input.min=5;input.max=200;input.step=1}input.oninput=()=>render();label.append(input);$('appearance').append(label);
}
// A font picker with editable text also accepts any locally installed font.
const fontOptions=document.createElement('datalist');fontOptions.id='font-options';
for(const name of ['Arial','Calibri','Helvetica','Verdana','Tahoma','Trebuchet MS','Georgia','Times New Roman','Courier New','Consolas','sans-serif','serif','monospace']){const option=document.createElement('option');option.value=name;fontOptions.append(option)}
$('appearance').append(fontOptions);$('s_font').setAttribute('list','font-options');$('s_font').title='Choose a font or type any installed font name';
for(const key of ['mapLeft','mapRight','mapY']){const input=document.createElement('input');input.id='s_'+key;input.type='hidden';input.value=styleDefaults[key];$('appearance').append(input)}
const help=document.createElement('p');help.className='muted';help.textContent='Drag label boxes to position them; double-click a label to type. Drag a feature to move its coordinates and vertical position; drag its end handles to resize. Drag the backbone to move the whole map, or its end handles to stretch it. Features snap to the backbone and labels align with their feature centers when nearby. Hold Alt to bypass snapping. Coordinates stay in bp; axis units only change the legend. Optional grid snapping aligns label centers and feature heights; horizontal feature dragging still edits sequence coordinates. Use the lock checkboxes in the feature table to prevent accidental dragging. Grid and handles are omitted from SVG downloads.';
$('preview').before(help);
const resetLayout=document.createElement('button');resetLayout.textContent='Reset manual layout';resetLayout.onclick=()=>{features.forEach(f=>{delete f.labelPosition;delete f.featureOffset;delete f.featurePosition;delete f.labelLocked;delete f.featureLocked});$('s_mapLeft').value=65;$('s_mapRight').value=Number($('s_width').value)-65;$('s_mapY').value=300;render()};help.after(resetLayout);
const css=document.createElement('style');css.textContent='#preview svg{touch-action:none;user-select:none}#preview [data-drag]{cursor:move}#preview [data-resize]{cursor:ew-resize}.label-entry{position:fixed;z-index:1000;border:2px solid #167766;background:white;padding:7px;box-shadow:0 3px 15px #0003;font:14px Arial}';document.head.append(css);
let dragState=null,liveEditor=null;
const featureGeometry=new WeakMap();
// Separate drag locks for labels and feature geometry; persisted with each feature.
const oldDrawRows=drawRows;
const lockHeader=document.createElement('th');lockHeader.textContent='Position locks';document.querySelector('thead tr').insertBefore(lockHeader,document.querySelector('thead tr').lastElementChild);
drawRows=function(){oldDrawRows();Array.from($('rows').children).forEach((row,index)=>{const f=features[index],cell=document.createElement('td');for(const [key,caption] of [['labelLocked','Label'],['featureLocked','Feature']]){const label=document.createElement('label');label.style.cssText='display:flex;align-items:center;gap:4px;white-space:nowrap';const input=document.createElement('input');input.type='checkbox';input.checked=!!f[key];input.setAttribute('aria-label',caption+' lock for '+f.label);input.onchange=()=>{f[key]=input.checked;if(key==='labelLocked'&&input.checked){const g=featureGeometry.get(f);if(g?.label)f.labelPosition={...g.label}}if(key==='featureLocked'&&input.checked){const g=featureGeometry.get(f);if(g)f.featurePosition=g.center-g.backbone}render()};label.append(input,caption);cell.append(label)}row.insertBefore(cell,row.lastElementChild)})};
const gridRound=(v,g)=>Math.round(v/g)*g;

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function manualPoint(value){return value&&Number.isFinite(value.x)&&Number.isFinite(value.y)}
const priorValidate=validate;
validate=function(p){priorValidate(p);const s=p.style;
 if(!Number.isSafeInteger(s.axisOrigin)||Math.abs(s.axisOrigin)>1e12)throw Error('Coordinate origin must be a whole number.');
 if(!Number.isInteger(s.gridSize)||s.gridSize<5||s.gridSize>200)throw Error('Grid spacing must be a whole number between 5 and 200.');
 if(!Number.isFinite(s.axisDivisor)||s.axisDivisor<=0)throw Error('Bases per axis unit must be greater than zero.');
 if(!Number.isFinite(s.tickStep)||s.tickStep<0)throw Error('Tick interval must be zero or positive.');
 if(typeof s.axisUnit!=='string'||s.axisUnit.length>30)throw Error('Use an axis unit name up to 30 characters.');
 if(![s.mapLeft,s.mapRight,s.mapY].every(Number.isFinite)||s.mapLeft<20||s.mapRight>s.width-20||s.mapRight-s.mapLeft<100||s.mapY<100||s.mapY>5000)throw Error('Map must fit within the SVG width (minimum 100 px long). Reset manual layout if needed.');
 for(const f of p.features){if(f.labelPosition!==undefined&&(!manualPoint(f.labelPosition)||f.labelPosition.x<0||f.labelPosition.x>s.width||f.labelPosition.y<50||f.labelPosition.y>5000))throw Error('Invalid manual label position.');if(f.featureOffset!==undefined&&(!Number.isFinite(f.featureOffset)||Math.abs(f.featureOffset)>4000))throw Error('Invalid feature position.');}
};
function eventPoint(event,svg=currentSVG,matrix=null){const point=svg.createSVGPoint();point.x=event.clientX;point.y=event.clientY;return point.matrixTransform(matrix||svg.getScreenCTM().inverse())}
function beginDrag(event,kind,feature=null){if(!currentSVG||event.button!==0||liveEditor||(feature&&(kind==='label'?feature.labelLocked:feature.featureLocked)))return;event.preventDefault();const p=eventPoint(event);dragState={kind,feature,start:p,matrix:currentSVG.getScreenCTM().inverse(),s:settings(),geometry:feature?featureGeometry.get(feature):null,original:feature?JSON.parse(JSON.stringify(feature)):null,positions:features.map(f=>manualPoint(f.labelPosition)?{...f.labelPosition}:null)};if(kind==='label'){dragState.original.labelPosition={...feature.labelPosition}}}
window.addEventListener('pointermove',event=>{if(!dragState||!currentSVG)return;event.preventDefault();const d=dragState,p=eventPoint(event,currentSVG,d.matrix),dx=p.x-d.start.x,dy=p.y-d.start.y,s=d.s;
 if(!d.moved&&Math.hypot(dx,dy)<3)return;d.moved=true;
 const bpDelta=Math.round(dx*(s.regionEnd-s.regionStart)/(s.mapRight-s.mapLeft));
 const snap=s.snapToLine&&!event.altKey,grid=s.snapGrid&&!event.altKey;
 if(d.kind==='label'){let labelX=d.original.labelPosition.x+dx,labelY=d.original.labelPosition.y+dy;if(grid){labelX=gridRound(labelX,s.gridSize);labelY=gridRound(labelY,s.gridSize)}else if(snap&&d.geometry&&Math.abs(labelX-d.geometry.mid)<=12)labelX=d.geometry.mid;d.feature.labelPosition={x:clamp(labelX,10,s.width-10),y:clamp(labelY,55,4900)}}
 if(d.kind==='feature'){const length=d.original.end-d.original.start,start=clamp(d.original.start+bpDelta,0,Number($('length').value)-length);d.feature.start=start;d.feature.end=start+length;let offset=(d.geometry?d.geometry.center-d.geometry.backbone:0)+dy;if(grid&&d.geometry)offset=gridRound(d.geometry.backbone+offset,s.gridSize)-d.geometry.backbone;else if(snap&&Math.abs(offset)<=12)offset=0;d.feature.featurePosition=clamp(offset,100-s.mapY,3500)}
 if(d.kind==='start')d.feature.start=clamp(d.original.start+bpDelta,0,d.original.end-1);
 if(d.kind==='end')d.feature.end=clamp(d.original.end+bpDelta,d.original.start+1,Number($('length').value));
 if(d.kind==='map'){const moveX=clamp(dx,20-s.mapLeft,s.width-20-s.mapRight);$('s_mapLeft').value=s.mapLeft+moveX;$('s_mapRight').value=s.mapRight+moveX;$('s_mapY').value=clamp(s.mapY+dy,100,4500)}
 if(d.kind==='mapStart')$('s_mapLeft').value=clamp(s.mapLeft+dx,20,s.mapRight-100);
 if(d.kind==='mapEnd')$('s_mapRight').value=clamp(s.mapRight+dx,s.mapLeft+100,s.width-20);
 if(['map','mapStart','mapEnd'].includes(d.kind)){
  const left=Number($('s_mapLeft').value),right=Number($('s_mapRight').value),shiftY=Number($('s_mapY').value)-s.mapY;
  features.forEach((f,index)=>{const old=d.positions[index];if(old)f.labelPosition={x:clamp(left+(old.x-s.mapLeft)*(right-left)/(s.mapRight-s.mapLeft),0,s.width),y:clamp(old.y+shiftY,55,4900)}});
 }
 render();
},{passive:false});
window.addEventListener('pointerup',()=>{if(dragState){const moved=dragState.moved;dragState=null;if(moved){drawRows();render()}}});
window.addEventListener('pointercancel',()=>{dragState=null;drawRows();render()});
function editLabel(event,f){event.preventDefault();event.stopPropagation();if(liveEditor)liveEditor.blur();const box=event.currentTarget.getBoundingClientRect(),input=document.createElement('input');input.className='label-entry';input.value=f.label;input.maxLength=300;input.style.left=clamp(box.left,0,window.innerWidth-260)+'px';input.style.top=clamp(box.top,0,window.innerHeight-45)+'px';input.style.width=Math.max(200,Math.min(500,box.width))+'px';input.setAttribute('aria-label','Edit feature label');let cancelled=false;input.onkeydown=e=>{if(e.key==='Enter')input.blur();if(e.key==='Escape'){cancelled=true;input.blur()}};input.onblur=()=>{if(!cancelled)f.label=input.value;input.remove();liveEditor=null;drawRows();render()};document.body.append(input);liveEditor=input;input.focus();input.select()}
render=function(){try{
 const p=project();validate(p);const s=p.style,w=s.width,left=s.mapLeft,right=s.mapRight,scale=(right-left)/(s.regionEnd-s.regionStart),x=v=>left+(v-s.regionStart)*scale;
 const canvas=document.createElement('canvas').getContext('2d');canvas.font=`${s.fontSize}px ${s.font}`;
 const wrap=label=>{const lines=[];let line='';for(const c of label){if(line&&canvas.measureText(line+c).width>Math.min(330,(right-left)/3)){lines.push(line);line=''}line+=c}lines.push(line);return lines};
 const lanes=[],labelLanes=[];
 const items=features.filter(f=>f.start<s.regionEnd&&f.end>s.regionStart).sort((a,b)=>a.start-b.start||b.end-a.end).map(f=>{
  const a=x(Math.max(f.start,s.regionStart)),b=x(Math.min(f.end,s.regionEnd)),mid=(a+b)/2;
  let lane=lanes.findIndex(intervals=>intervals.every(([l,r])=>b<=l+1e-8||a>=r-1e-8));if(lane<0){lane=lanes.length;lanes.push([])}lanes[lane].push([a,b]);
  const lines=wrap(f.label),labelWidth=Math.max(1,...lines.map(l=>canvas.measureText(l).width))+16,labelHeight=lines.length*s.fontSize*1.25+10;
  const labelX=clamp(mid,labelWidth/2+5,w-labelWidth/2-5);
  let labelLane=labelLanes.findIndex(t=>t.intervals.every(([l,r])=>labelX+labelWidth/2+8<l||labelX-labelWidth/2-8>r));if(labelLane<0){labelLane=labelLanes.length;labelLanes.push({intervals:[],height:0})}labelLanes[labelLane].intervals.push([labelX-labelWidth/2,labelX+labelWidth/2]);labelLanes[labelLane].height=Math.max(labelLanes[labelLane].height,labelHeight);
  return {f,a,b,mid,lane,lines,labelWidth,labelHeight,labelX,labelLane};
 });
 const automaticTop=s.mapY-Math.max(0,lanes.length-1)*s.gap-s.featureHeight/2;
 let labelOffset=0;labelLanes.forEach(t=>{t.bottom=automaticTop-20-labelOffset;labelOffset+=t.height+10});
 // Shift the drawing down if a dense automatic layout would reach the title.
 const autoShift=Math.max(0,65-(automaticTop-20-labelOffset));
 const backboneY=s.mapY+autoShift;
 for(const item of items){const offset=Number.isFinite(item.f.featurePosition)?item.f.featurePosition:-item.lane*s.gap+(item.f.featureOffset||0);item.y=backboneY-s.featureHeight/2+offset;featureGeometry.set(item.f,{center:item.y+s.featureHeight/2,backbone:backboneY,mid:item.mid});const automatic={x:item.labelX,y:labelLanes[item.labelLane].bottom+autoShift-item.labelHeight/2};item.label=manualPoint(item.f.labelPosition)?item.f.labelPosition:automatic;featureGeometry.get(item.f).label={...item.label};}
 const bottom=Math.max(backboneY,...items.map(i=>Math.max(i.y+s.featureHeight,i.label.y+i.labelHeight/2))),axisY=bottom+30,height=axisY+60;
 const svg=element('svg',{xmlns:ns,width:w,height,viewBox:`0 0 ${w} ${height}`,role:'img','aria-label':p.title||'DNA feature map'});
 svg.append(element('title',{},p.title||'DNA feature map'));if(!s.transparent)svg.append(element('rect',{width:w,height,fill:s.background}));
 if(s.showGrid){const defs=element('defs',{'data-editor-only':'true'}),pattern=element('pattern',{id:'figment-grid',width:s.gridSize,height:s.gridSize,patternUnits:'userSpaceOnUse'});pattern.append(element('path',{d:`M ${s.gridSize} 0 H 0 V ${s.gridSize}`,fill:'none',stroke:s.ink,'stroke-opacity':.18,'stroke-width':.7}));defs.append(pattern);svg.append(defs,element('rect',{width:w,height,fill:'url(#figment-grid)','pointer-events':'none','data-editor-only':'true'}))}
 const text=(attrs,value)=>element('text',{'font-family':s.font,'font-size':s.fontSize,fill:s.ink,...attrs},value);
 svg.append(text({x:40,y:35,'font-size':s.fontSize*1.5,'font-weight':'bold'},p.title));
 const lineLayer=element('g'),shapeLayer=element('g'),labelLayer=element('g'),handles=element('g',{'data-editor-only':'true'});svg.append(lineLayer,shapeLayer,labelLayer,handles);
 function handle(cx,cy,kind,f=null){const node=element('rect',{x:cx-5,y:cy-6,width:10,height:12,rx:2,fill:'#ffffff',stroke:'#167766','stroke-width':1.5,'data-resize':kind,...(f?{'data-handle-index':features.indexOf(f)}:{})});node.append(element('title',{},'Drag to resize'));node.onpointerdown=e=>beginDrag(e,kind,f);handles.append(node)}
 const backbone=element('line',{x1:left,x2:right,y1:backboneY,y2:backboneY,stroke:s.ink,'stroke-width':2});lineLayer.append(backbone);
 const hit=element('line',{x1:left,x2:right,y1:backboneY,y2:backboneY,stroke:'transparent','stroke-width':14,'data-drag':'backbone','data-editor-only':'true'});hit.onpointerdown=e=>beginDrag(e,'map');lineLayer.append(hit);handle(left,backboneY,'mapStart');handle(right,backboneY,'mapEnd');
 if(s.ticks){lineLayer.append(element('line',{x1:left,x2:right,y1:axisY,y2:axisY,stroke:s.ink}));const step=s.tickStep*s.axisDivisor,values=[];
  if(step>0){if((s.regionEnd-s.regionStart)/step>500)throw Error('Tick interval is too small; use at most 500 ticks.');for(let v=Math.ceil((s.regionStart+s.axisOrigin)/step)*step-s.axisOrigin;v<=s.regionEnd+step*1e-8;v+=step)values.push(v)}else{const count=Math.min(10,s.regionEnd-s.regionStart);for(let i=0;i<=count;i++)values.push(Math.round(s.regionStart+(s.regionEnd-s.regionStart)*i/count))}
  for(const v of values){const px=x(v);lineLayer.append(element('line',{x1:px,x2:px,y1:axisY,y2:axisY+6,stroke:s.ink}),text({x:px,y:axisY+24,'text-anchor':'middle','font-size':12},Number(((v+s.axisOrigin)/s.axisDivisor).toPrecision(12)).toLocaleString(undefined,{maximumFractionDigits:8})))}lineLayer.append(text({x:right,y:axisY+45,'text-anchor':'end','font-size':12},s.axisUnit));}
 for(const i of items){const {f,a,b,mid,y,lines,labelWidth,labelHeight,label}=i,h=s.featureHeight,tip=Math.min(s.arrow,(b-a)/2),forward=f.strand===1&&f.end<=s.regionEnd,reverse=f.strand===-1&&f.start>=s.regionStart;
  if(s.guides&&s.labels&&f.label){const anchorY=label.y<y?y:y+h,edgeY=label.y<y?label.y+labelHeight/2:label.y-labelHeight/2;
   const d=`M ${mid} ${anchorY} L ${label.x} ${edgeY}`;
   lineLayer.append(element('path',{d,fill:'none',stroke:s.transparent?'#ffffff':s.background,'stroke-width':4}),element('path',{d,fill:'none',stroke:s.ink,'stroke-width':1.5}));
  }
  const points=forward?`${a},${y} ${b-tip},${y} ${b},${y+h/2} ${b-tip},${y+h} ${a},${y+h}`:reverse?`${a+tip},${y} ${b},${y} ${b},${y+h} ${a+tip},${y+h} ${a},${y+h/2}`:`${a},${y} ${b},${y} ${b},${y+h} ${a},${y+h}`;
  const shape=element('polygon',{points,fill:f.color,stroke:s.ink,'stroke-width':s.stroke,'data-drag':'feature','data-feature-index':features.indexOf(f)});shape.append(element('title',{},`${f.label}: [${f.start}, ${f.end}) bp. Drag to move; handles resize.`));shape.onpointerdown=e=>beginDrag(e,'feature',f);shapeLayer.append(shape);
  if(!f.featureLocked){if(f.start>=s.regionStart)handle(a,y+h/2,'start',f);if(f.end<=s.regionEnd)handle(b,y+h/2,'end',f);}
  if(s.labels&&f.label){const group=element('g',{'data-drag':'label','data-feature-index':features.indexOf(f)});const tint='#'+f.color.slice(1).match(/../g).map(c=>Math.round(parseInt(c,16)*.18+255*.82).toString(16).padStart(2,'0')).join('');
   group.append(element('rect',{x:label.x-labelWidth/2,y:label.y-labelHeight/2,width:labelWidth,height:labelHeight,rx:4,fill:s.labelBoxes?tint:'transparent',stroke:s.labelBoxes?f.color:'none','stroke-width':.8}));
   lines.forEach((line,j)=>group.append(text({x:label.x,y:label.y-labelHeight/2+5+s.fontSize+j*s.fontSize*1.25,'text-anchor':'middle'},line)));
   group.onpointerdown=e=>{if(e.button!==0)return;f.labelPosition={...label};beginDrag(e,'label',f)};group.ondblclick=e=>editLabel(e,f);labelLayer.append(group);
  }
 }
 $('preview').replaceChildren(svg);currentSVG=svg;$('status').className='';$('status').textContent=`Ready to export · ${items.length} visible annotations`;$('count').textContent=`${features.length} features · ${p.sequence_length.toLocaleString()} bp`;for(const id of ['svgExport','jsonExport','pythonExport'])$(id).disabled=false;
 }catch(e){currentSVG=null;$('status').className='error';$('status').textContent=e.message;for(const id of ['svgExport','jsonExport','pythonExport'])$(id).disabled=true;}};
$('svgExport').onclick=()=>{if(!currentSVG)return;if(liveEditor)liveEditor.blur();const copy=currentSVG.cloneNode(true);copy.querySelectorAll('[data-editor-only]').forEach(node=>node.remove());copy.querySelectorAll('[data-drag],[data-resize]').forEach(node=>{node.removeAttribute('data-drag');node.removeAttribute('data-resize')});download('figment.svg',new XMLSerializer().serializeToString(copy),'image/svg+xml')};
// Preserve sensible geometry when changing canvas width.
$('s_width').oninput=()=>{const width=Number($('s_width').value);if(width>=400){$('s_mapRight').value=Math.min(Number($('s_mapRight').value),width-20);$('s_mapLeft').value=Math.min(Number($('s_mapLeft').value),width-120)}render()};
$('title').oninput=()=>render();drawRows();render();

