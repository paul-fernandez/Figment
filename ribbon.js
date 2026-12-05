'use strict';
// Ribbon presentation: move live controls rather than clone their handlers.
(()=>{
 const q=s=>document.querySelector(s), make=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls||'';if(text)n.textContent=text;return n;};
 const bar=make('div','ribbon'),body=make('div','ribbon-body'),panel=make('div','ribbon-panel single-panel');bar.append(body);body.append(panel);q('main').before(bar);
 const oldSelect=window.figmentPanel;
 function open(){oldSelect('Features');syncProperties();}
 function group(parent,title,...nodes){const g=make('div','ribbon-group'),items=make('div','ribbon-items');nodes.filter(Boolean).forEach(n=>items.append(n));g.append(items,make('span','ribbon-caption',title));parent.append(g);return items;}
 const btn=(label,fn)=>{const b=make('button','',label);b.onclick=fn;return b;};
 const field=id=>$(id)?.closest('label')||$(id);
 const home=panel,sequence=panel,arrange=panel;
 const color=q('.color-panel');color.querySelector('strong')?.remove();const swatches=color.querySelector('.swatches');Array.from(swatches.children).forEach((b,i)=>{if(i>=8)b.remove()});
 const rail=q('.tools-rail'),tool=q('.canvas-toolbar'), toolButtons=Array.from(rail.children);
 toolButtons.forEach(b=>{b.setAttribute('aria-label',b.title);b.classList.add('ribbon-tool');b.setAttribute('type','button');});
 // Move real controls, preserving IDs, event listeners and saved project state.
 const stackGroup=(parent,title,...nodes)=>{const n=group(parent,title,...nodes);n.classList.add('stacked-controls');return n;};
 const quick=make('nav','quick-tools');quick.setAttribute('aria-label','Quick editing tools');q('header').insertBefore(quick,q('header .workspace-actions'));quick.append(toolButtons[0],toolButtons[1],toolButtons[8],toolButtons[6],toolButtons[2]);
 const deleteBtn=btn('−',()=>window.figmentDocument.deleteSelected&&window.figmentDocument.deleteSelected());
 deleteBtn.type='button';deleteBtn.title='Delete selected features or sequence line';deleteBtn.classList.add('ribbon-tool');deleteBtn.setAttribute('aria-label',deleteBtn.title);quick.append(deleteBtn);
 // Popovers keep less frequent controls accessible without expanding the ribbon.
 const popovers=[];
 function menu(label,...nodes){const b=btn(label+' ▾',()=>toggle());const box=make('div','ribbon-popover');box.hidden=true;box.setAttribute('aria-label',label);document.body.append(box);nodes.filter(Boolean).forEach(n=>box.append(n));b.setAttribute('aria-expanded','false');b.classList.add('ribbon-menu');
 function close(){box.hidden=true;b.setAttribute('aria-expanded','false')}
 function toggle(){if(!box.hidden){close();return}popovers.forEach(x=>x.close());box.hidden=false;b.setAttribute('aria-expanded','true');const r=b.getBoundingClientRect();box.style.top=r.bottom+5+'px';box.style.left=Math.max(6,Math.min(r.left,innerWidth-box.offsetWidth-8))+'px';}
 popovers.push({b,box,close,toggle});return b;}
 document.addEventListener('pointerdown',e=>popovers.forEach(p=>{if(!p.box.contains(e.target)&&!p.b.contains(e.target))p.close()}));document.addEventListener('keydown',e=>{if(e.key==='Escape')popovers.forEach(p=>p.close())});window.addEventListener('resize',()=>popovers.forEach(p=>p.close()));

 const target=color.querySelector('select');
 if(target){
   target.style.display='none';
   const picker=make('div','color-targets');
   [['feature','Fill'],['label','Label'],['ink','Text'],['background','Bg']].forEach(([value,label])=>{
     const b=btn(label,()=>{target.value=value;target.dispatchEvent(new Event('change',{bubbles:true}));syncTargets()});
     b.type='button';b.dataset.target=value;picker.append(b);
   });
   const link=btn('',()=>window.figmentDocument.linkLabelColors());iconize(link,'Match label box color to feature','M10 8H7a5 5 0 0 0 0 10h4m3-2h3a5 5 0 0 0 0-10h-4M8 12h8');link.id='link-label-colors';picker.append(link);color.insertBefore(picker,color.querySelector('.swatches')); color.querySelector('.color-line').append(toolButtons[7]);
   const transparentField=field('s_transparent');
   transparentField?.classList.add('compact-check');
   function syncTargets(){picker.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.target===target.value));}
   target.addEventListener('change',syncTargets);syncTargets();
 }
 const showGrid=$('s_showGrid'),snapGrid=$('s_snapGrid');
 function syncGridMode(){ if(showGrid&&snapGrid){ snapGrid.checked=showGrid.checked; } }
 if(showGrid&&snapGrid){ showGrid.addEventListener('change',()=>{syncGridMode(); render();}); syncGridMode(); }
 if(toolButtons[6]) toolButtons[6].onclick=()=>{ showGrid.checked=!showGrid.checked; syncGridMode(); render(); };


 const colorGroup=group(home,'Color',color);
 stackGroup(home,'Typography',field('s_font'),field('s_fontSize'));
 stackGroup(home,'Feature shape',...['s_featureHeight','s_arrow','s_stroke'].map(field));
 const swatchRow=make('div','swatch-row');swatches.before(swatchRow);swatchRow.append(swatches,field('s_transparent'));const trans=field('s_transparent');trans.title='Transparent background';const transText=Array.from(trans.childNodes).find(n=>n.nodeType===Node.TEXT_NODE);if(transText)transText.textContent='Clear';
 const inspector=q('.inspector'),moleculePicker=q('.molecule-list select');moleculePicker.classList.add('ribbon-molecule-picker');
 const [addMolecule,removeMolecule]=Array.from(q('.molecule-actions').children);
 const structure=make('div','structure-tools');
 const addTrack=btn('',()=>window.figmentDocument.addBoard()),removeTrack=btn('',()=>window.figmentDocument.removeBoard()),addLine=btn('',()=>window.figmentDocument.addLine()),removeLine=btn('',()=>window.figmentDocument.removeLine());
 for(const [caption,pair,shape] of [['Track',[addTrack,removeTrack],'M3 4h18v16H3z'],['Molecule',[addLine,removeLine],'M3 12h10']]){const row=make('div','structure-row');row.append(make('span','',caption));pair.forEach((b,i)=>{iconize(b,(i?'Remove ':'Add ')+caption.toLowerCase(),i?'M5 12h14':'M5 12h14M12 5v14');row.append(b)});structure.append(row);}
 const widthLabel=make('label','line-width-label','Line width');const widthInput=make('input');widthInput.type='number';widthInput.min=100;widthInput.step=1;widthInput.title='Horizontal span in SVG pixels for selected molecule line (main line if none selected)';widthInput.setAttribute('aria-label','Molecule line width');widthInput.onchange=()=>window.figmentDocument.resizeLine(widthInput.value);widthLabel.append(widthInput);
 stackGroup(sequence,'Tracks & molecules',moleculePicker,structure);
 function syncStructure(){const info=window.figmentDocument.lineInfo();removeLine.disabled=!info.canRemove;removeTrack.disabled=!info.canRemoveBoard;widthInput.max=info.max;if(document.activeElement!==widthInput)widthInput.value=Math.round(info.width);}


 const featurePanel=$('panel-features');featurePanel.classList.add('ribbon-feature-editor');
 const ga=q('.group-actions');
 const linePanel=make('div','line-properties');linePanel.append(widthLabel);const context=make('div','context-properties');context.append(linePanel);featurePanel.append($('add'));$('add').hidden=true;
 const overview=make('div','feature-overview'),featureEdit=make('div','inline-feature-edit'),multi=make('div','multi-properties');context.append(overview,featureEdit,multi);
 const overviewList=make('div','overview-list');overview.append(overviewList);featurePanel.hidden=true;document.querySelector('.inspector').append(featurePanel);
 const editFields={};function prop(key,label,type,options){const l=make('label','',label),n=make(type==='select'?'select':'input');if(type==='select')options.forEach(([v,t])=>n.add(new Option(t,v)));else n.type=type;n.setAttribute('aria-label',label);n.onchange=()=>window.figmentDocument.editSelected(key,n.type==='number'?Number(n.value):n.value);l.append(n);featureEdit.append(l);editFields[key]=n;}
 prop('label','Name','text');prop('start','Start','number');prop('end','End','number');prop('strand','Strand','select',[[1,'Forward'],[-1,'Reverse'],[0,'None']]);prop('track','Line','select',[]);prop('featureHeight','Feature height','number');prop('labelWidth','Box width','number');prop('labelHeight','Box height','number');prop('labelSize','Label size','number');prop('labelRotation','Label angle','number');for(const [k,n] of Object.entries(editFields))n.closest('label').dataset.prop=k;editFields.labelSize.min=8;editFields.labelSize.max=64;
 const copyTarget=make('select');copyTarget.setAttribute('aria-label','Copy destination line');const copyRow=make('div','copy-row');copyRow.append(copyTarget,btn('Copy feature(s)',()=>window.figmentDocument.copyFeaturesToLine(copyTarget.value)));context.append(copyRow);
 const copyScope=make('select');copyScope.add(new Option('All','all'));copyScope.add(new Option('Selected','selected'));copyScope.setAttribute('aria-label','Duplicate contents');const copies=make('div','copy-row');const copyLine=btn('',()=>window.figmentDocument.duplicateLine(copyScope.value==='selected')),copyTrack=btn('',()=>window.figmentDocument.duplicateBoard(copyScope.value==='selected'));iconize(copyLine,'Copy line','M3 8h13M8 15h13M17 5v6M14 8h6');iconize(copyTrack,'Copy track','M3 3h13v13H3zM8 19h13V8M11 9h6M14 6v6');copies.append(copyScope,copyLine,copyTrack);copies.classList.add('duplicate-controls');context.append(copies);const propertyActions=make('div','property-actions');propertyActions.append(copies,copyRow);context.append(propertyActions);
 const multiEdit=make('div','inline-feature-edit multi-edit'),multiFields={};
 for(const [key,label,type,options] of [['label','Name','text'],['start','Start','number'],['end','End','number'],['strand','Strand','select',[[1,'Forward'],[-1,'Reverse'],[0,'None']]],['track','Line','select',[]],['featureHeight','Height','number'],['labelWidth','Box width','number'],['labelHeight','Box height','number'],['labelSize','Label size','number'],['labelRotation','Label angle','number']]){
  const l=make('label','',label),n=make(type==='select'?'select':'input');
  if(type==='select'){n.add(new Option('Mixed values',''));n.options[0].disabled=true;options.forEach(([v,t])=>n.add(new Option(t,v)));}
  else {n.type=type;if(key==='label')n.maxLength=300;}
  const bounds={start:[0,Number($('length').value)-1],end:[1,Number($('length').value)],featureHeight:[4,300],labelWidth:[10,10000],labelHeight:[10,5000],labelSize:[8,64],labelRotation:[-360,360]};
  if(type==='number'){n.min=String(bounds[key][0]);n.max=String(bounds[key][1]);n.step='1';}
  n.setAttribute('aria-label',label+' for selected features');
  n.onchange=()=>{if(type==='number'&&n.value==='')return;const value=type==='number'?Number(n.value):n.value;if(type==='number'&&(!Number.isFinite(value)||value<Number(n.min)||value>Number(n.max)))return;window.figmentDocument.editSelected(key,value);};
  l.append(n);multiEdit.append(l);multiFields[key]=n;
 }
 const clearSelection=btn('Clear selection',()=>window.figmentDocument.clearSelection());multi.append(make('span','multi-count'),multiEdit,clearSelection);
 const textEdit=make('div','inline-feature-edit');context.append(textEdit);const textFields={};for(const [k,caption,type] of [['text','Text','text'],['size','Font size','number'],['w','Width','number'],['h','Height','number'],['rotation','Angle °','number']]){const label=make('label','',caption),n=make('input');n.type=type;n.onchange=()=>window.figmentDocument.editText(k,n.value);label.append(n);textEdit.append(label);textFields[k]=n;}
 const shapeEdit=make('div','inline-feature-edit shape-properties');context.append(shapeEdit);const shapeFields={};for(const [k,caption,type] of [['shape','Shape','select'],['w','Width','number'],['h','Height','number'],['fill','Fill','color'],['stroke','Outline','color'],['strokeWidth','Stroke','number'],['rotation','Angle °','number']]){const l=make('label','',caption),n=make(type==='select'?'select':'input');if(type==='select'){for(const v of ['rectangle','rounded','ellipse','triangle','diamond','arrow','line'])n.add(new Option(v,v));}else n.type=type;n.setAttribute('aria-label','Shape '+caption);n.onchange=()=>window.figmentDocument.editText(k,n.value);l.append(n);shapeEdit.append(l);shapeFields[k]=n;}
 function multiPropertyValue(f,key){
  if(key==='featureHeight')return f.featureHeight??settings().featureHeight;
  if(key==='labelSize')return f.labelSize??settings().fontSize;
  if(key==='labelRotation'||key==='track')return f[key]??0;
  if(key==='labelWidth'||key==='labelHeight'){const rect=currentSVG?.querySelector(`[data-drag=label][data-feature-index="${features.indexOf(f)}"] rect`);return rect?Math.round(Number(rect.getAttribute(key==='labelWidth'?'width':'height'))):undefined;}
  return f[key];
 }
 let overviewKey='';function syncProperties(){const api=window.figmentDocument,info=api.selectionInfo(),f=api.selectedFeature();linePanel.hidden=info.line===null;featureEdit.hidden=info.line!==null||info.features!==1;multi.hidden=info.line!==null||info.features<2;overview.hidden=info.line!==null||info.features!==0;multi.firstChild.textContent=info.features+' features selected';context.dataset.mode=info.line!==null?'line':info.features===1?'feature':info.features>1?'multi':'overview';
  if(info.features>1){const track=multiFields.track;if(track.options.length!==extraLines().length+2){track.replaceChildren(new Option('Mixed values',''));track.options[0].disabled=true;for(let i=0;i<=extraLines().length;i++)track.add(new Option('Line '+(i+1),i));}multiFields.start.max=String(Number($('length').value)-1);multiFields.end.max=String(Number($('length').value));const list=api.selectedFeatures();for(const [key,input] of Object.entries(multiFields)){if(document.activeElement===input)continue;const values=list.map(item=>multiPropertyValue(item,key)),same=values.every(value=>value===values[0]);input.value=same?(values[0]??''):'';input.title=same?'Apply this value to all selected features':'Mixed values; changing applies one value to all selected features';}}

 copyRow.hidden=!info.features;copyScope.options[1].disabled=!info.features;if(!info.features&&copyScope.value==='selected')copyScope.value='all';copyTarget.disabled=extraLines().length===0;if(copyTarget.options.length!==extraLines().length+1){copyTarget.replaceChildren();for(let i=0;i<=extraLines().length;i++)copyTarget.add(new Option('Line '+(i+1),i));}copyRow.lastChild.disabled=extraLines().length===0;const key=JSON.stringify(features.map(f=>[f.label,f.color,f.start,f.end]));if(key!==overviewKey){overviewKey=key;overviewList.replaceChildren();features.forEach((f,i)=>{const b=btn(f.label||'Feature '+(i+1),()=>api.selectFeature(i));b.title=f.label||'Feature '+(i+1);b.style.borderLeft='3px solid '+f.color;const row=make('div','overview-row');row.append(b,make('span','',`${f.start}–${f.end}`));overviewList.append(row)});if(!features.length)overviewList.append(make('span','','No features'));}
 if(f){const n=editFields.track;if(n.options.length!==extraLines().length+1){n.replaceChildren();for(let i=0;i<=extraLines().length;i++)n.add(new Option('Line '+(i+1),i));}for(const [k,input] of Object.entries(editFields))if(document.activeElement!==input)input.value=f[k]??(k==='track'||k==='labelRotation'?0:k==='labelSize'?settings().fontSize:k==='featureHeight'?settings().featureHeight:k==='labelWidth'||k==='labelHeight'?Math.round(Number(currentSVG?.querySelector(`[data-drag=label][data-feature-index="${features.indexOf(f)}"] rect`)?.getAttribute(k==='labelWidth'?'width':'height')||0)):'');}
 const tb=api.selectedText();textEdit.hidden=!tb||!!tb.shape;shapeEdit.hidden=!tb?.shape;if(tb){overview.hidden=true;featureEdit.hidden=true;linePanel.hidden=true;multi.hidden=true;propertyActions.hidden=true;context.dataset.mode='text';if(tb.shape){for(const [k,n] of Object.entries(shapeFields))if(document.activeElement!==n)n.value=tb[k]??(k==='rotation'?0:'');}for(const [k,n] of Object.entries(textFields))if(document.activeElement!==n)n.value=tb[k]??(k==='rotation'?0:'');}else propertyActions.hidden=false;
 const link=$('link-label-colors');if(link){link.disabled=!api.hasCustomLabelColor();link.setAttribute('aria-pressed',String(!api.hasCustomLabelColor()&&info.features>0));}}

 const seqFields=group(sequence,'Sequence',...['title','length','s_regionStart','s_regionEnd'].map(field));seqFields.classList.add('direct-fields','sequence-fields');
 const axisFields=group(sequence,'Axis',...['s_axisPlacement','s_axisOrigin','s_axisUnit','s_axisDivisor','s_tickStep','s_ticks'].map(field));axisFields.classList.add('direct-fields','axis-fields');
 // Short captions preserve the full explanations in tooltips.
 for(const [id,caption] of Object.entries({s_axisOrigin:'Origin',s_axisUnit:'Units',s_axisDivisor:'Bases/unit',s_tickStep:'Tick interval',s_axisPlacement:'Position',s_ticks:'Visible',title:'Title',length:'Length',s_regionStart:'Start',s_regionEnd:'End'})){const el=$(id),label=el?.closest('label');if(!label)continue;const previous=label.textContent.trim();label.title=previous;el.setAttribute('aria-label',previous);const node=Array.from(label.childNodes).find(n=>n.nodeType===Node.TEXT_NODE);if(node)node.textContent=caption;}
 const arrangeTools=group(arrange,'Arrange'); arrangeTools.classList.add('direct-arrange');
 const alignTarget=make('select','align-target');alignTarget.add(new Option('Labels','label'));alignTarget.add(new Option('Features','feature'));alignTarget.title='Choose objects to align';alignTarget.setAttribute('aria-label','Alignment target');arrangeTools.append(alignTarget);const reference=make('select','align-reference');for(const [v,t] of [['selection','Selection'],['first','First selected'],['last','Last selected']])reference.add(new Option(t,v));reference.title='Align relative to';reference.setAttribute('aria-label','Alignment reference');arrangeTools.append(reference);
 const alignmentButtons=[];
 for(const [kind,name,path] of [['top','Align top','M3 4h18M6 7h4v13H6zM14 7h4v8h-4z'],['middle','Align horizontal centers','M3 12h18M6 5h4v14H6zM14 8h4v8h-4z'],['bottom','Align bottom','M3 20h18M6 4h4v13H6zM14 9h4v8h-4z'],['left','Align left','M4 3v18M7 6h13v4H7zM7 14h8v4H7z'],['center','Align vertical centers','M12 3v18M5 6h14v4H5zM8 14h8v4H8z'],['right','Align right','M20 3v18M4 6h13v4H4zM9 14h8v4H9z'],['distribute','Distribute horizontally','M3 4v16M21 4v16M6 9h3v6H6zM11 9h3v6h-3zM16 9h3v6h-3z']]){const b=btn('',()=>window.figmentDocument.align(kind,alignTarget.value,reference.value));iconize(b,name,path);arrangeTools.append(b);alignmentButtons.push({b,kind});}
 alignTarget.onchange=()=>syncArrange();
 const lockTools=make('div','direct-locks');arrangeTools.append(lockTools);
 for(const [name,path] of [['Lock labels','M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4'],['Lock features','M4 11h16v10H4zM8 11V7a4 4 0 0 1 8 0v4'],['Unlock','M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0'],['Clear','M5 5l14 14M19 5 5 19']]){const original=Array.from(ga.children).find(b=>b.textContent===name);if(original){iconize(original,name==='Clear'?'Clear selection':name,path);lockTools.append(original);}}
 function syncArrange(){const n=window.figmentDocument.selectionCount(alignTarget.value);for(const {b,kind} of alignmentButtons)b.disabled=n<(kind==='distribute'?3:2)||(alignTarget.value==='feature'&&['left','center','right','distribute'].includes(kind));for(const b of lockTools.children)b.disabled=window.figmentDocument.selectionCount('any')===0;}
 group(sequence,'Properties',context).parentElement.classList.add('live-properties');
 const grid=$('s_showGrid'),gridLabel=grid.closest('label');gridLabel.hidden=true;gridLabel.style.display='none';inspector.append(gridLabel);
 const resetDialog=make('dialog','tutorial-dialog reset-dialog');resetDialog.setAttribute('aria-labelledby','reset-heading');const resetHeading=make('h2','','Reset entire artboard?');resetHeading.id='reset-heading';const resetActions=make('div','tutorial-nav'),cancelReset=btn('Cancel',()=>resetDialog.close()),doReset=btn('Reset board',()=>{resetDialog.close();clearTimeout(timer);checkpoint();api.resetBoard();checkpoint();newLabel.classList.toggle('active',api.newLabels());newLabel.setAttribute('aria-pressed',String(api.newLabels()));});doReset.classList.add('primary');resetActions.append(cancelReset,doReset);resetDialog.append(resetHeading,make('p','','Restore the default Gene Feature Map and remove additional tracks, molecules, shapes and text. You can undo this action.'),resetActions);document.body.append(resetDialog);const resetMenu=btn('',()=>{if(!resetDialog.open){resetDialog.showModal();cancelReset.focus();}});$('reset').onclick=()=>resetMenu.click(); resetMenu.classList.add('header-reset'); q('header .workspace-actions').prepend(resetMenu);
 const zoomDock=make('div','zoom-dock');q('.canvas-panel').append(zoomDock);const visibility=make('div','visibility-controls'); const canvasFields=make('div','canvas-fields');canvasFields.append(make('span','canvas-caption','Canvas'),field('s_width'),field('s_gap'),field('s_gridSize'));zoomDock.append(canvasFields,$('count'),visibility,q('.zoom-controls'));
 for(const [id,label] of [['s_width','Width'],['s_gap','Track spacing'],['s_gridSize','Grid spacing']]){const f=field(id);const t=Array.from(f.childNodes).find(n=>n.nodeType===Node.TEXT_NODE);if(t)t.textContent=label;}
 for(const [id,name,path] of [['s_labels','Show labels','M4 4h16M12 4v16M8 20h8'],['s_labelBoxes','Show label boxes','M3 5h18v14H3zM7 10h10M7 14h7'],['s_guides','Show connectors','M5 4v10h14v6M2 4h6M16 20h6'],['s_snapToLine','Snap to sequence line (Alt bypasses)','M4 4v10a8 8 0 0 0 16 0V4M4 9h5M15 9h5M9 4v10a3 3 0 0 0 6 0V4']]){const input=$(id),b=btn('',()=>{input.checked=!input.checked;input.dispatchEvent(new Event('input',{bubbles:true}));syncVisibility()});iconize(b,name,path);visibility.append(b);b.dataset.toggle=id;}
 function syncVisibility(){for(const b of visibility.children){const on=$(b.dataset.toggle).checked;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));}toolButtons[6].classList.toggle('active',showGrid.checked);toolButtons[6].setAttribute('aria-pressed',String(showGrid.checked));}
 const originalRender=render;render=function(){originalRender();syncVisibility();syncArrange();syncStructure();syncProperties()};
 // No secondary toolbar or visible inspector. Keep hidden state controls connected.
 rail.remove();tool.remove();q('main').classList.add('full-artboard');inspector.hidden=true;q('.inspector-tabs').hidden=true;oldSelect('Features');
 // Selecting a feature should not yank the user out of the active formatting tab.
 window.figmentPanel=name=>{open();};
 // History snapshots are collected after completed gestures or changes, not during dragging.
 const api=window.figmentDocument,history=[],future=[];let restoring=false,timer;
 function checkpoint(){if(restoring||!currentSVG)return;let state;try{state=api.snapshot()}catch{return}const key=JSON.stringify(state);if(history.at(-1)?.key===key)return;history.push({key,state});if(history.length>80)history.shift();future.length=0;sync()}
 function sync(){undo.disabled=history.length<2;redo.disabled=!future.length}
 function restore(entry){restoring=true;try{api.restore(entry.state)}finally{restoring=false;sync()}}
 function undoAction(){clearTimeout(timer);checkpoint();if(history.length<2)return;future.push(history.pop());restore(history.at(-1))}
 function redoAction(){if(!future.length)return;const v=future.pop();history.push(v);restore(v)}
 const undo=btn('Undo',undoAction),redo=btn('Redo',redoAction);const actions=q('header .workspace-actions');
 const historyBar=make('div','history-actions');historyBar.setAttribute('aria-label','History');historyBar.append(undo,redo);q('header').insertBefore(historyBar,quick);
 function iconize(b,label,path){if(!b)return;b.title=label;b.setAttribute('aria-label',label);b.classList.add('icon-button');const svg=element('svg',{viewBox:'0 0 24 24','aria-hidden':'true'});svg.append(element('path',{d:path,fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round'}));b.replaceChildren(svg);}
 iconize(resetMenu,'Reset entire artboard','M3 12a9 9 0 1 0 3-7M3 3v6h6');
 iconize(undo,'Undo (Ctrl+Z)','M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3');
 iconize(redo,'Redo (Ctrl+Shift+Z)','m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3');
 iconize($('load'),'Open project','M3 19V5h6l2 3h10v11H3m0 0 4-8h15l-3 8');
 iconize($('jsonExport'),'Save project (JSON)','M4 3h13l3 3v15H4zM8 3v6h8V3M8 21v-8h8v8');
 iconize($('svgExport'),'Export SVG','M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5');
 iconize($('pythonExport'),'Export Python script','m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18');
 iconize(actions.lastElementChild,'Tutorial','M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20m-3-13a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 4h.01');
 iconize($('add'),'Add feature','M12 4v16M4 12h16');
 iconize(deleteBtn,'Delete selected features or sequence line','M5 12h14');
 for(const [name,cmd,path] of [['Copy selection','copySelection','M8 8h13v13H8zM3 16V3h13'],['Paste selection','pasteSelection','M8 5H4v16h16V5h-4M8 3h8v5H8z'],['Duplicate selection','duplicateSelection','M8 8h13v13H8zM3 16V3h13M11 14h7M14.5 11v7'],['Add text box','addTextBox','M3 3h18v18H3zM7 7h10M12 7v10']]){const b=btn('',()=>api[cmd]());iconize(b,name,path);quick.append(b)}
 const shapeButtons=['rectangle','rounded','ellipse','triangle','diamond','arrow','line'].map(v=>btn(v[0].toUpperCase()+v.slice(1),()=>{api.addShape(v);popovers.forEach(p=>p.close())}));const shapes=menu('Shapes',...shapeButtons);iconize(shapes,'Insert shape','M3 3h10v10H3zM15 15h6v6h-6zM16 3l5 10h-10z');quick.append(shapes);const rotate=btn('',()=>api.rotateTool());iconize(rotate,'Rotate objects (drag; Shift snaps to 15°)','M20 10a8 8 0 1 0-2 8M20 3v7h-7');rotate.setAttribute('aria-pressed','false');quick.append(rotate);document.addEventListener('figment-tool',()=>{const on=api.isRotating();rotate.classList.toggle('active',on);rotate.setAttribute('aria-pressed',String(on));});
 const newLabel=btn('',()=>{api.newLabels(!api.newLabels());newLabel.classList.toggle('active',api.newLabels());newLabel.setAttribute('aria-pressed',String(api.newLabels()))});iconize(newLabel,'Include label on new features','M3 4h18v12H3zM7 8h10M12 16v5M9 21h6');newLabel.classList.add('active');newLabel.setAttribute('aria-pressed','true');visibility.after(newLabel);
 const toggleLabel=btn('',()=>api.toggleLabels());iconize(toggleLabel,'Remove or restore selected feature labels','M3 5h18v14H3zM5 3l14 18');quick.append(toggleLabel);
 for(const [direction,name,path] of [[1,'Bring forward','M5 10l7-7 7 7M12 3v18'],[-1,'Send backward','M5 14l7 7 7-7M12 21V3']]){const b=btn('',()=>api.layer(direction));iconize(b,name,path);lockTools.append(b)}
 document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.target.closest('input,textarea,select,[contenteditable]'))return;const cmd={c:'copySelection',v:'pasteSelection',d:'duplicateSelection'}[e.key.toLowerCase()];if(cmd){e.preventDefault();api[cmd]()}});

 for(const b of q('.zoom-controls').querySelectorAll('button')){if(b.title==='Fit width')iconize(b,'Fit width','M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M7 12h10');}
 // Keep the export format visible; the download symbol alone is ambiguous.
 $('svgExport').append(make('span','export-format','SVG'));
 function schedule(){clearTimeout(timer);timer=setTimeout(checkpoint,180)}
 for(const event of ['change','input','click','pointerup','keyup'])document.addEventListener(event,schedule);
 document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.target.closest('input,textarea,select'))return;if(e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redoAction():undoAction()}else if(e.key.toLowerCase()==='y'){e.preventDefault();redoAction()}});
 document.addEventListener("figment-selection",()=>{syncArrange();syncStructure();syncProperties()});open();checkpoint();render();
})();
