render=function(){try{
 const p=project();validate(p);const s=p.style,w=s.width,left=s.mapLeft,right=s.mapRight,scale=(right-left)/(s.regionEnd-s.regionStart),x=v=>left+(v-s.regionStart)*scale;
 const canvas=document.createElement('canvas').getContext('2d');canvas.font=`${s.fontSize}px ${s.font}`;
 const wrap=label=>{const lines=[];let line='';for(const c of label){if(line&&canvas.measureText(line+c).width>Math.min(330,(right-left)/3)){lines.push(line);line=''}line+=c}lines.push(line);return lines};
 const lanes=[],labelLanes=[],extra=extraLines(s);
 const items=features.filter(f=>f.start<s.regionEnd&&f.end>s.regionStart).sort((a,b)=>a.start-b.start||b.end-a.end).map(f=>{
  const fx=v=>left+(v-s.regionStart)*lineSpan(s,f.track||0)/(s.regionEnd-s.regionStart);const a=fx(Math.max(f.start,s.regionStart)),b=fx(Math.min(f.end,s.regionEnd)),mid=(a+b)/2;
  let lane=lanes.findIndex(intervals=>intervals.every(([l,r])=>b<=l+1e-8||a>=r-1e-8));if(lane<0){lane=lanes.length;lanes.push([])}lanes[lane].push([a,b]);
  const fontSize=f.labelSize??s.fontSize;canvas.font=`${fontSize}px ${s.font}`;const lines=wrap(f.label),labelWidth=f.labelWidth??(Math.max(1,...lines.map(l=>canvas.measureText(l).width))+16),labelHeight=f.labelHeight??(lines.length*fontSize*1.25+10);
  const labelX=clamp(mid,labelWidth/2+5,w-labelWidth/2-5);
  let labelLane=labelLanes.findIndex(t=>t.intervals.every(([l,r])=>labelX+labelWidth/2+8<l||labelX-labelWidth/2-8>r));if(labelLane<0){labelLane=labelLanes.length;labelLanes.push({intervals:[],height:0})}labelLanes[labelLane].intervals.push([labelX-labelWidth/2,labelX+labelWidth/2]);labelLanes[labelLane].height=Math.max(labelLanes[labelLane].height,labelHeight);
  return {f,a,b,mid,lane,lines,labelWidth,labelHeight,labelX,labelLane,fontSize};
 });
 const automaticTop=s.mapY-Math.max(0,lanes.length-1)*s.gap-s.featureHeight/2;
 let labelOffset=0;labelLanes.forEach(t=>{t.bottom=automaticTop-20-labelOffset;labelOffset+=t.height+10});
 // Shift the drawing down if a dense automatic layout would reach the title.
 const autoShift=Math.max(0,(s.ticks&&['top','both'].includes(s.axisPlacement)?125:65)-(automaticTop-20-labelOffset));
 const backboneY=s.mapY+autoShift;
 for(const item of items){const offset=Number.isFinite(item.f.featurePosition)?item.f.featurePosition:(item.f.track?extra[item.f.track-1]:-item.lane*s.gap)+(item.f.featureOffset||0);item.y=backboneY-(item.f.featureHeight??s.featureHeight)/2+offset;featureGeometry.set(item.f,{center:item.y+(item.f.featureHeight??s.featureHeight)/2,backbone:backboneY,mid:item.mid});const automatic={x:item.labelX,y:labelLanes[item.labelLane].bottom+autoShift-item.labelHeight/2};item.label=manualPoint(item.f.labelPosition)?item.f.labelPosition:automatic;featureGeometry.get(item.f).label={...item.label};}
 const boxes=JSON.parse(s.textBoxes||'[]');const bottom=Math.max(backboneY,...boxes.map(b=>b.y+b.h/2+Math.abs(turnVector(b.w/2,0,rotationAngle(b.rotation)).y)+Math.abs(turnVector(0,b.h/2,rotationAngle(b.rotation)).y)),...extra.map(v=>backboneY+v),...items.map(i=>Math.max(i.y+(i.f.featureHeight??s.featureHeight),i.label.y+Math.abs(turnVector(i.labelWidth/2,0,rotationAngle(i.f.labelRotation)).y)+Math.abs(turnVector(0,i.labelHeight/2,rotationAngle(i.f.labelRotation)).y)))),axisY=bottom+30,height=Math.max(axisY+60,s.boardHeight||0);
 const svg=element('svg',{xmlns:ns,width:w,height,viewBox:`0 0 ${w} ${height}`,role:'img','aria-label':p.title||'DNA feature map'});
 svg.append(element('title',{},p.title||'DNA feature map'));if(!s.transparent)svg.append(element('rect',{width:w,height,fill:s.background}));

 const text=(attrs,value)=>element('text',{'font-family':s.font,'font-size':s.fontSize,fill:s.ink,...attrs},value);
 if(p.title)svg.append(text({x:40,y:35,'font-size':s.fontSize*1.5,'font-weight':'bold'},p.title));else if(s.placeholderTitle){const name=text({x:40,y:35,'font-size':s.fontSize*1.5,fill:'#82928f','font-weight':'bold','data-placeholder-title':'true','data-editor-only':'true'},s.placeholderTitle);svg.append(name,element('line',{x1:40,x2:40+Math.max(70,s.placeholderTitle.length*s.fontSize*.8),y1:41,y2:41,stroke:'#82928f','stroke-dasharray':'4 3','data-placeholder-title':'true','data-editor-only':'true'}));}
 const lineLayer=element('g'),shapeLayer=element('g'),labelLayer=element('g'),handles=element('g',{'data-editor-only':'true'});svg.append(lineLayer,shapeLayer,labelLayer,handles);
 function handle(cx,cy,kind,f=null){const node=element('rect',{x:cx-5,y:cy-6,width:10,height:12,rx:2,fill:'#ffffff',stroke:'#167766','stroke-width':1.5,'data-resize':kind,...(f?{'data-handle-index':features.indexOf(f)}:{})});node.append(element('title',{},'Drag to resize'));node.onpointerdown=e=>beginDrag(e,kind,f);handles.append(node)}
 const backbone=element('line',{x1:left,x2:right,y1:backboneY,y2:backboneY,stroke:s.ink,'stroke-width':2,'data-extra-line':-1});lineLayer.append(backbone);extra.forEach((offset,i)=>{const yy=backboneY+offset,rr=left+lineSpan(s,i+1);lineLayer.append(element('line',{x1:left,x2:rr,y1:yy,y2:yy,stroke:s.ink,'stroke-width':2,'data-extra-line':i}));lineLayer.append(element('line',{x1:left,x2:rr,y1:yy,y2:yy,stroke:'transparent','stroke-width':14,'data-extra-hit':i,'data-editor-only':'true'}));});
 const hit=element('line',{x1:left,x2:right,y1:backboneY,y2:backboneY,stroke:'transparent','stroke-width':14,'data-drag':'backbone','data-editor-only':'true'});hit.onpointerdown=e=>beginDrag(e,'map');lineLayer.append(hit);
 if(s.ticks&&s.axisPlacement!=='hidden'){const axes=[];if(s.axisPlacement!=='top')axes.push({y:axisY,dir:1});if(s.axisPlacement!=='bottom')axes.push({y:Math.max(85,Math.min(backboneY,...extra.map(v=>backboneY+v),...items.map(i=>Math.min(i.y,i.label.y-i.labelHeight/2)))-15),dir:-1});const step=s.tickStep*s.axisDivisor,values=[];
  if(step>0){if((s.regionEnd-s.regionStart)/step>500)throw Error('Tick interval is too small; use at most 500 ticks.');for(let v=Math.ceil((s.regionStart+s.axisOrigin)/step)*step-s.axisOrigin;v<=s.regionEnd+step*1e-8;v+=step)values.push(v)}else{const count=Math.min(10,s.regionEnd-s.regionStart);for(let i=0;i<=count;i++)values.push(Math.round(s.regionStart+(s.regionEnd-s.regionStart)*i/count))}
  for(const axis of axes){lineLayer.append(element('line',{x1:left,x2:right,y1:axis.y,y2:axis.y,stroke:s.ink}));for(const v of values){const px=x(v);lineLayer.append(element('line',{x1:px,x2:px,y1:axis.y,y2:axis.y+axis.dir*6,stroke:s.ink}),text({x:px,y:axis.y+(axis.dir===1?24:-12),'text-anchor':'middle','font-size':12},Number(((v+s.axisOrigin)/s.axisDivisor).toPrecision(12)).toLocaleString(undefined,{maximumFractionDigits:8})))}lineLayer.append(text({x:right,y:axis.y+(axis.dir===1?45:-30),'text-anchor':'end','font-size':12},s.axisUnit));}}
 for(const i of [...items].sort((a,b)=>(a.f.z||0)-(b.f.z||0))){const {f,a,b,mid,y,lines,labelWidth,labelHeight,label}=i,h=f.featureHeight??s.featureHeight,tip=Math.min(s.arrow,(b-a)/2),forward=f.strand===1&&f.end<=s.regionEnd,reverse=f.strand===-1&&f.start>=s.regionStart;
  if(s.guides&&s.labels&&f.label&&f.showLabel!==false){const anchorY=label.y<y?y:y+h,edgeY=label.y<y?label.y+labelHeight/2:label.y-labelHeight/2;
   const v=turnVector(0,edgeY-label.y,rotationAngle(f.labelRotation));const d=`M ${mid} ${anchorY} L ${label.x+v.x} ${label.y+v.y}`;
   lineLayer.append(element('path',{d,fill:'none',stroke:s.transparent?'#ffffff':s.background,'stroke-width':4}),element('path',{d,fill:'none',stroke:s.ink,'stroke-width':1.5}));
  }
  const points=forward?`${a},${y} ${b-tip},${y} ${b},${y+h/2} ${b-tip},${y+h} ${a},${y+h}`:reverse?`${a+tip},${y} ${b},${y} ${b},${y+h} ${a+tip},${y+h} ${a},${y+h/2}`:`${a},${y} ${b},${y} ${b},${y+h} ${a},${y+h}`;
  const shape=element('polygon',{points,fill:f.color,stroke:s.ink,'stroke-width':s.stroke,'data-drag':'feature','data-feature-index':features.indexOf(f)});shape.append(element('title',{},`${f.label}: [${f.start}, ${f.end}) bp. Drag to move; handles resize.`));shape.onpointerdown=e=>beginDrag(e,'feature',f);shapeLayer.append(shape);
  if(!f.featureLocked){if(f.start>=s.regionStart)handle(a,y+h/2,'start',f);if(f.end<=s.regionEnd)handle(b,y+h/2,'end',f);}
  if(s.labels&&f.label&&f.showLabel!==false){const group=element('g',{'data-drag':'label','data-feature-index':features.indexOf(f)});group.setAttribute('transform',`rotate(${rotationAngle(f.labelRotation)} ${label.x} ${label.y})`);const labelColor=f.labelColor||f.color;const tint='#'+labelColor.slice(1).match(/../g).map(c=>Math.round(parseInt(c,16)*.18+255*.82).toString(16).padStart(2,'0')).join('');
   group.append(element('rect',{x:label.x-labelWidth/2,y:label.y-labelHeight/2,width:labelWidth,height:labelHeight,rx:4,fill:s.labelBoxes?tint:'transparent',stroke:s.labelBoxes?labelColor:'none','stroke-width':.8}));
   lines.forEach((line,j)=>group.append(text({x:label.x,y:label.y-(lines.length-1)*i.fontSize*1.25/2+i.fontSize*.35+j*i.fontSize*1.25,'font-size':i.fontSize,'text-anchor':'middle'},line)));
   group.onpointerdown=e=>{if(e.button!==0)return;f.labelPosition={...label};beginDrag(e,'label',f)};group.ondblclick=e=>editLabel(e,f);labelLayer.append(group);
  }
 }
 for(const [index,b] of boxes.entries()){
 const g=element('g',{'data-text-box':index,style:'cursor:move'}),{x,y,w,h}=b;
 g.setAttribute('transform',`rotate(${rotationAngle(b.rotation)} ${x+w/2} ${y+h/2})`);
 const bounds=element('rect',{x,y,width:w,height:h,fill:'transparent',stroke:'none','data-object-bounds':'true','data-editor-only':'true','pointer-events':'all'});g.append(bounds);
 if(b.shape){const attrs={fill:b.fill||'#419b83',stroke:b.stroke||s.ink,'stroke-width':b.strokeWidth??1.5};let node;
 if(b.shape==='ellipse')node=element('ellipse',{cx:x+w/2,cy:y+h/2,rx:w/2,ry:h/2,...attrs});
 else if(b.shape==='triangle')node=element('polygon',{points:`${x+w/2},${y} ${x+w},${y+h} ${x},${y+h}`,...attrs});
 else if(b.shape==='diamond')node=element('polygon',{points:`${x+w/2},${y} ${x+w},${y+h/2} ${x+w/2},${y+h} ${x},${y+h/2}`,...attrs});
 else if(b.shape==='arrow')node=element('polygon',{points:`${x},${y+h*.25} ${x+w*.65},${y+h*.25} ${x+w*.65},${y} ${x+w},${y+h/2} ${x+w*.65},${y+h} ${x+w*.65},${y+h*.75} ${x},${y+h*.75}`,...attrs});
 else if(b.shape==='line')node=element('line',{x1:x,y1:y+h/2,x2:x+w,y2:y+h/2,...attrs});
 else node=element('rect',{x,y,width:w,height:h,rx:b.shape==='rounded'?Math.min(w,h)*.18:0,...attrs});g.append(node);
 }else{g.append(element('rect',{x,y,width:w,height:h,rx:3,fill:b.fill||'transparent',stroke:b.stroke||'none'}));String(b.text).split('\n').forEach((line,j)=>g.append(text({x:x+6,y:y+6+(j+1)*(b.size||s.fontSize)*1.2,'font-size':b.size||s.fontSize,fill:b.color||s.ink},line)));}svg.append(g);}

 $('preview').replaceChildren(svg);currentSVG=svg;$('status').className='';$('status').textContent=`Ready to export · ${items.length} visible annotations`;$('count').textContent=`${features.length} features · ${p.sequence_length.toLocaleString()} bp`;for(const id of ['svgExport','jsonExport','pythonExport'])$(id).disabled=false;
 }catch(e){currentSVG=null;$('status').className='error';$('status').textContent=e.message;for(const id of ['svgExport','jsonExport','pythonExport'])$(id).disabled=true;}};
$('svgExport').onclick=()=>{if(!currentSVG)return;if(liveEditor)liveEditor.blur();const copy=currentSVG.cloneNode(true);copy.querySelectorAll('[data-editor-only]').forEach(node=>node.remove());copy.querySelectorAll('[data-drag],[data-resize]').forEach(node=>{node.removeAttribute('data-drag');node.removeAttribute('data-resize')});download('figment.svg',new XMLSerializer().serializeToString(copy),'image/svg+xml')};
// Preserve sensible geometry when changing canvas width.
$('s_width').oninput=()=>{const width=Number($('s_width').value);if(width>=400){$('s_mapRight').value=Math.min(Number($('s_mapRight').value),width-20);$('s_mapLeft').value=Math.min(Number($('s_mapLeft').value),width-120)}render()};
$('title').oninput=()=>render();drawRows();render();


'use strict';
// Remove editing overlays from exported SVGs.
function clean(svg,previewOnly=false){const c=svg.cloneNode(true);c.querySelectorAll('[data-editor-only]').forEach(n=>{if(!previewOnly||!n.hasAttribute('data-placeholder-title'))n.remove()});c.querySelectorAll('[data-drag],[data-resize],[data-feature-index]').forEach(n=>{for(const a of ['data-drag','data-resize','data-feature-index'])n.removeAttribute(a)});c.querySelectorAll('[data-extra-line]').forEach(n=>n.removeAttribute('data-extra-line'));return c}
