'use strict';
// Interactive SVG editor: positions are stored in the project, not in the DOM.
Object.assign(styleDefaults,{axisUnit:'bp',axisDivisor:1,tickStep:0,mapLeft:65,mapRight:1335,mapY:300,snapToLine:true,snapGrid:false,showGrid:false,gridSize:10,axisOrigin:0,axisPlacement:'bottom',extraLines:'[]',lineWidths:'[]',placeholderTitle:'',boardHeight:0,textBoxes:'[]'});
const extraLabels={axisUnit:'Axis unit label',axisDivisor:'Bases per axis unit (bp=1, kb=1000)',tickStep:'Tick interval in axis units (0 = automatic)',snapToLine:'Snap to sequence line (Alt bypasses)',snapGrid:'Snap to grid',showGrid:'Show grid',gridSize:'Grid spacing (SVG px)',axisOrigin:'Coordinate origin (bp)',axisPlacement:'Axis placement'};
for(const [key,caption] of Object.entries(extraLabels)){
 const label=document.createElement('label');label.textContent=caption;
 const input=document.createElement(key==='axisPlacement'?'select':'input');if(key==='axisPlacement')for(const v of ['bottom','top','both','hidden'])input.add(new Option(v[0].toUpperCase()+v.slice(1),v));input.id='s_'+key;if(key!=='axisPlacement')input.type=typeof styleDefaults[key]==='boolean'?'checkbox':key==='axisUnit'?'text':'number';input.value=styleDefaults[key];if(input.type==='checkbox')input.checked=styleDefaults[key];if(key==='gridSize'){input.min=5;input.max=200;input.step=1}input.oninput=()=>render();label.append(input);$('appearance').append(label);
}
// A font picker with editable text also accepts any locally installed font.
const fontOptions=document.createElement('datalist');fontOptions.id='font-options';
for(const name of ['Arial','Calibri','Helvetica','Verdana','Tahoma','Trebuchet MS','Georgia','Times New Roman','Courier New','Consolas','sans-serif','serif','monospace']){const option=document.createElement('option');option.value=name;fontOptions.append(option)}
$('appearance').append(fontOptions);$('s_font').setAttribute('list','font-options');$('s_font').title='Choose a font or type any installed font name';
for(const key of ['mapLeft','mapRight','mapY','extraLines','lineWidths','placeholderTitle','boardHeight','textBoxes']){const input=document.createElement('input');input.id='s_'+key;input.type='hidden';input.value=styleDefaults[key];$('appearance').append(input)}
const help=document.createElement('p');help.className='muted';help.textContent='Drag label boxes to position them; double-click a label to type. Drag a feature to move its coordinates and vertical position; drag its end handles to resize. Drag the backbone to move the whole map, or its end handles to stretch it. Features snap to the backbone and labels align with their feature centers when nearby. Hold Alt to bypass snapping. Coordinates stay in bp; axis units only change the legend. Optional grid snapping aligns label centers and feature heights; horizontal feature dragging still edits sequence coordinates. Use the lock checkboxes in the feature table to prevent accidental dragging. Grid and handles are omitted from SVG downloads.';
$('preview').before(help);
const resetLayout=document.createElement('button');resetLayout.textContent='Reset manual layout';resetLayout.onclick=()=>{features.forEach(f=>{delete f.labelPosition;delete f.featureOffset;delete f.featurePosition;delete f.labelLocked;delete f.featureLocked});$('s_mapLeft').value=65;$('s_mapRight').value=Number($('s_width').value)-65;$('s_mapY').value=300;render()};help.after(resetLayout);
const css=document.createElement('style');css.textContent='#preview svg{touch-action:none;user-select:none}#preview [data-drag]{cursor:move}#preview [data-resize]{cursor:ew-resize}.label-entry{position:fixed;z-index:1000;border:2px solid #167766;background:white;padding:7px;box-shadow:0 3px 15px #0003;font:14px Arial}';document.head.append(css);
let dragState=null,liveEditor=null;
const featureGeometry=new WeakMap();
// Separate drag locks for labels and feature geometry; persisted with each feature.
const oldDrawRows=drawRows;
const lockHeader=document.createElement('th');lockHeader.textContent='Position locks';const trackHeader=document.createElement('th');trackHeader.textContent='Line';document.querySelector('thead tr').insertBefore(trackHeader,document.querySelector('thead tr').lastElementChild);document.querySelector('thead tr').insertBefore(lockHeader,document.querySelector('thead tr').lastElementChild);
drawRows=function(){oldDrawRows();Array.from($('rows').children).forEach((row,index)=>{const f=features[index],cell=document.createElement('td');for(const [key,caption] of [['labelLocked','Label'],['featureLocked','Feature']]){const label=document.createElement('label');label.style.cssText='display:flex;align-items:center;gap:4px;white-space:nowrap';const input=document.createElement('input');input.type='checkbox';input.checked=!!f[key];input.setAttribute('aria-label',caption+' lock for '+f.label);input.onchange=()=>{f[key]=input.checked;if(key==='labelLocked'&&input.checked){const g=featureGeometry.get(f);if(g?.label)f.labelPosition={...g.label}}if(key==='featureLocked'&&input.checked){const g=featureGeometry.get(f);if(g)f.featurePosition=g.center-g.backbone}render()};label.append(input,caption);cell.append(label)}const trackCell=document.createElement('td'),trackSelect=document.createElement('select');trackSelect.add(new Option('Main line',0));extraLines().forEach((_,i)=>trackSelect.add(new Option('Line '+(i+2),i+1)));trackSelect.value=f.track||0;trackSelect.setAttribute('aria-label','Sequence line for '+f.label);trackSelect.onchange=()=>{f.track=Number(trackSelect.value);delete f.featurePosition;delete f.featureOffset;delete f.labelPosition;render()};trackCell.append(trackSelect);row.insertBefore(trackCell,row.lastElementChild);row.insertBefore(cell,row.lastElementChild)})};
function extraLines(s=settings()){return JSON.parse(s.extraLines||'[]')}
function setExtraLines(lines){$('s_extraLines').value=JSON.stringify(lines)}
function lineWidths(s=settings()){return JSON.parse(s.lineWidths||'[]')}
function setLineWidths(widths){$('s_lineWidths').value=JSON.stringify(widths)}
function lineSpan(s,track=0){return track>0?Math.min(s.width-20-s.mapLeft,Math.max(100,lineWidths(s)[track-1]??(s.mapRight-s.mapLeft))):s.mapRight-s.mapLeft}
function snapFeature(f,offset,s,base,enabled,grid){
 const lines=[0,...extraLines(s)];let nearest=0;for(let i=1;i<lines.length;i++)if(Math.abs(offset-lines[i])<Math.abs(offset-lines[nearest]))nearest=i;
 if(enabled&&Math.abs(offset-lines[nearest])<=12){f.track=nearest;f.featurePosition=lines[nearest];return;}
 if(grid)offset=gridRound(base+offset,s.gridSize)-base;
 f.featurePosition=clamp(offset,55-base,3500);
}
const gridRound=(v,g,axis="y")=>{const origin=window.figmentDocument?.gridOrigin?.()[axis]||0;return Math.round((v+origin)/g)*g-origin;};

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function manualPoint(value){return value&&Number.isFinite(value.x)&&Number.isFinite(value.y)}
const priorValidate=validate;
validate=function(p){priorValidate(p);const s=p.style;
 if(!['top','bottom','both','hidden'].includes(s.axisPlacement))throw Error('Invalid axis placement.');
 if(!Number.isSafeInteger(s.axisOrigin)||Math.abs(s.axisOrigin)>1e12)throw Error('Coordinate origin must be a whole number.');
 if(!Number.isInteger(s.gridSize)||s.gridSize<5||s.gridSize>200)throw Error('Grid spacing must be a whole number between 5 and 200.');
 if(!Number.isFinite(s.axisDivisor)||s.axisDivisor<=0)throw Error('Bases per axis unit must be greater than zero.');
 if(!Number.isFinite(s.tickStep)||s.tickStep<0)throw Error('Tick interval must be zero or positive.');
 if(typeof s.axisUnit!=='string'||s.axisUnit.length>30)throw Error('Use an axis unit name up to 30 characters.');
 if(![s.mapLeft,s.mapRight,s.mapY].every(Number.isFinite)||s.mapLeft<20||s.mapRight>s.width-20||s.mapRight-s.mapLeft<100||s.mapY<100||s.mapY>5000)throw Error('Map must fit within the SVG width (minimum 100 px long). Reset manual layout if needed.');
 let widths;try{widths=lineWidths(s)}catch{throw Error('Invalid line widths.')}if(!Array.isArray(widths)||widths.length>50||widths.some(v=>v!==null&&(!Number.isFinite(v)||v<100||v>10000)))throw Error('Invalid line widths.');
 let lines;try{lines=extraLines(s)}catch{throw Error('Invalid sequence lines.')}if(!Array.isArray(lines)||lines.length>50||lines.some(v=>!Number.isFinite(v)||Math.abs(v)>4000))throw Error('Invalid sequence lines.');
 for(const f of p.features){for(const [k,min,max] of [['labelWidth',10,10000],['labelHeight',10,5000],['featureHeight',4,300]])if(f[k]!==undefined&&(!Number.isFinite(f[k])||f[k]<min||f[k]>max))throw Error('Invalid '+k);if(f.labelSize!==undefined&&(!Number.isFinite(f.labelSize)||f.labelSize<8||f.labelSize>64))throw Error('Label size must be 8–64.');if(f.labelColor!==undefined&&!/^#[0-9a-f]{6}$/i.test(f.labelColor))throw Error('Invalid label color.');if(f.track!==undefined&&(!Number.isInteger(f.track)||f.track<0||f.track>lines.length))throw Error('Invalid feature track.');if(f.labelPosition!==undefined&&(!manualPoint(f.labelPosition)||f.labelPosition.x<0||f.labelPosition.x>s.width||f.labelPosition.y<50||f.labelPosition.y>5000))throw Error('Invalid manual label position.');if(f.featureOffset!==undefined&&(!Number.isFinite(f.featureOffset)||Math.abs(f.featureOffset)>4000))throw Error('Invalid feature position.');}
};
function eventPoint(event,svg=currentSVG,matrix=null){const point=svg.createSVGPoint();point.x=event.clientX;point.y=event.clientY;return point.matrixTransform(matrix||svg.getScreenCTM().inverse())}
function beginDrag(event,kind,feature=null){if(!currentSVG||event.button!==0||liveEditor||(feature&&(kind==='label'?feature.labelLocked:feature.featureLocked)))return;event.preventDefault();const p=eventPoint(event);dragState={kind,feature,start:p,matrix:currentSVG.getScreenCTM().inverse(),s:settings(),geometry:feature?featureGeometry.get(feature):null,original:feature?JSON.parse(JSON.stringify(feature)):null,positions:features.map(f=>manualPoint(f.labelPosition)?{...f.labelPosition}:null)};if(kind==='label'){dragState.original.labelPosition={...feature.labelPosition}}}
window.addEventListener('pointermove',event=>{if(!dragState||!currentSVG)return;event.preventDefault();const d=dragState,p=eventPoint(event,currentSVG,d.matrix),dx=p.x-d.start.x,dy=p.y-d.start.y,s=d.s;
 if(!d.moved&&Math.hypot(dx,dy)<3)return;d.moved=true;
 const bpDelta=Math.round(dx*(s.regionEnd-s.regionStart)/lineSpan(s,d.original?.track||0));
 const snap=s.snapToLine&&!event.altKey,grid=s.snapGrid&&!event.altKey;
 if(d.kind==='label'){let labelX=d.original.labelPosition.x+dx,labelY=d.original.labelPosition.y+dy;if(grid){labelX=gridRound(labelX,s.gridSize,"x");labelY=gridRound(labelY,s.gridSize)}else if(snap&&d.geometry&&Math.abs(labelX-d.geometry.mid)<=12)labelX=d.geometry.mid;d.feature.labelPosition={x:clamp(labelX,10,s.width-10),y:clamp(labelY,55,4900)}}
 if(d.kind==='feature'){const length=d.original.end-d.original.start,start=clamp(d.original.start+bpDelta,0,Number($('length').value)-length);d.feature.start=start;d.feature.end=start+length;let offset=(d.geometry?d.geometry.center-d.geometry.backbone:0)+dy;d.feature.track=d.original.track||0;snapFeature(d.feature,offset,s,d.geometry?.backbone||s.mapY,snap,grid)}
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

// Rotation helpers use SVG coordinates; positive angles are clockwise.
function rotationAngle(v){const n=Number(v);return Number.isFinite(n)?((n%360)+360)%360:0;}
function turnVector(x,y,angle){const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return {x:x*c-y*s,y:x*s+y*c};}
function localResizeHit(e,node){const r=node.getBBox(),m=node.getScreenCTM();if(!m)return {x:0,y:0};const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse()),tx=7/Math.hypot(m.a,m.b),ty=7/Math.hypot(m.c,m.d);return {x:Math.abs(p.x-r.x)<=tx?-1:Math.abs(p.x-r.x-r.width)<=tx?1:0,y:Math.abs(p.y-r.y)<=ty?-1:Math.abs(p.y-r.y-r.height)<=ty?1:0};}
function resizeCursor(x,y,angle=0){if(!x&&!y)return '';const direction=Math.atan2(y,x)*180/Math.PI+angle;return ['ew-resize','nwse-resize','ns-resize','nesw-resize'][((Math.round(direction/45)%4)+4)%4];}
