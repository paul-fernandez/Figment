// Current workspace walkthrough. No separate tutorial script is needed.
function installTutorial(tutorialButton,make){
 const steps=[
 ['Workspace','The single ribbon contains Color, Typography, Shape, Tracks & molecules, Sequence, Axis, Arrange and Properties. The turquoise header holds editing and file actions. Hover over icons for tooltips. The bottom bar has canvas settings, visibility toggles, snapping and the editable zoom slider.'],
 ['Tracks and molecules','Use +/− Track to add or remove a separate map. Use +/− Molecule for sequence lines inside the active map, or double-click empty space in that track to add a line. Drag a line or its edge to move or resize it. Features snap to the nearest line. Move entire tracks with the move tool.'],
 ['Sequence and axis','Set title, sequence length and visible region in Sequence. Axis controls change placement, origin, units and tick interval without altering zero-based feature coordinates. Dashed placeholder map names do not appear in exports.'],
 ['Select and edit','Click an object to reveal its inline Properties. Shift-click features or drag a marquee from blank space for multiple selection. Use the header plus/minus for adding or deleting features or objects. Drag an object interior to move it; use edges for one dimension and corners for two. Feature width sets sequence coordinates.'],
 ['Labels and color','Double-click a label to edit it. The bottom new-label toggle controls whether new features have labels; use the header label toggle to remove or restore existing labels. Select Fill, Label, Text or Bg in Color. The chain icon relinks custom label colors. Use the eyedropper to sample colors.'],
 ['Text, shapes and rotation','Use the header text icon to insert text and type immediately. Enter commits; Shift+Enter adds a line; Escape cancels. The Shapes menu inserts geometric shapes. Move and resize these like other objects. Select one and enter Angle in Properties, or choose the Rotate tool and drag a shape, text box or feature label around its center. Shift snaps rotation to 15°. Click Select to exit Rotate. Sequence backbones and coordinate-bound feature bodies stay horizontal.'],
 ['Arrange and copy','Select features and choose Labels or Features, then an alignment reference: Selection, First selected or Last selected. Align, distribute, lock or change stacking order with the Arrange icons. Use Copy, Paste and Duplicate in the header (Ctrl/Cmd+C, V, D). Properties also copies annotations to another line or duplicates lines and tracks.'],
 ['Grid and zoom','The grid icon enables the artboard-wide grid and grid snapping. The magnet toggles sequence-line snapping. Hold Alt during dragging to bypass snapping. Use the bottom zoom slider, typed percent or Fit. Grids and selection overlays are excluded from SVG.'],
 ['Save, export and reset','Save a JSON project before closing. Open restores it. SVG exports the artboard; Python exports the active map as biological feature definitions, not custom graphics. Reset board restores the original Gene Feature Map after an in-app confirmation; Undo restores the prior project.']
 ];
 const dialog=make('dialog','tutorial-dialog'),title=make('h2'),body=make('p'),nav=make('div','tutorial-nav'),counter=make('span'),back=make('button','','Back'),next=make('button','primary','Next'),close=make('button','','Close');title.id='tutorial-heading';dialog.setAttribute('aria-labelledby',title.id);nav.append(counter,back,next,close);dialog.append(title,body,nav);document.body.append(dialog);let step=0;
 function showStep(){const [t,p]=steps[step];title.textContent=t;body.textContent=p;counter.textContent=`${step+1} / ${steps.length}`;back.disabled=step===0;next.textContent=step===steps.length-1?'Done':'Next';}tutorialButton.onclick=()=>{step=0;showStep();if(!dialog.open)dialog.showModal();};back.onclick=()=>{step--;showStep()};next.onclick=()=>{if(step===steps.length-1)dialog.close();else{step++;showStep()}};close.onclick=()=>dialog.close();
}

'use strict';
// Reorganize existing controls; move the actual inputs so their handlers remain intact.
(function(){
 const main=document.querySelector('main'), header=document.querySelector('header');
 const sections=Array.from(main.children), seq=sections[0], appearance=sections[1], canvas=sections[2], featureSection=sections[3];
 const byId=id=>document.getElementById(id);
 const moveInput=(id,parent)=>{const input=byId(id);if(input)parent.append(input.closest('label')||input);};
 const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
 
 const actionBar=make('div','workspace-actions');header.append(actionBar);for(const [id,label] of [['load','Open'],['jsonExport','Save'],['svgExport','Export SVG'],['pythonExport','Python']]){const b=byId(id);b.textContent=label;actionBar.append(b)}actionBar.append(byId('file'));
 const tutorialButton=make('button','','Tutorial');actionBar.append(tutorialButton);
 const inspector=make('section','inspector'), heading=make('div','inspector-heading','PROPERTIES'), tabs=make('div','inspector-tabs'), content=make('div','inspector-content');tabs.setAttribute('role','tablist');inspector.append(heading,tabs,content);
 const panels={};function panel(name){const n=make('div');n.id='panel-'+name.toLowerCase();n.setAttribute('role','tabpanel');content.append(n);panels[name]=n;const b=make('button','',name);b.setAttribute('role','tab');b.setAttribute('aria-controls',n.id);b.onclick=()=>select(name);tabs.append(b);return n;}
 function select(name){Object.entries(panels).forEach(([k,v])=>v.hidden=k!==name);Array.from(tabs.children).forEach(b=>b.setAttribute('aria-selected',String(b.textContent===name)));content.scrollTop=0;}
 function group(parent,title,ids){const g=make('div','control-group');g.append(make('h3','',title));parent.append(g);ids.forEach(id=>moveInput(id,g));return g;}
 const sequence=panel('Sequence');group(sequence,'Map',['title','length']);group(sequence,'Visible region',['s_regionStart','s_regionEnd']);const resetGroup=group(sequence,'Reset',[]);byId('reset').textContent='Reset project';resetGroup.append(byId('reset'));
 const fp=panel('Features');fp.className='feature-panel';fp.append(byId('add'),featureSection.querySelector('.tablewrap'));
 const ap=panel('Appearance');group(ap,'Geometry',['s_width','s_featureHeight','s_gap','s_arrow','s_stroke']);group(ap,'Colors',['s_background','s_ink','s_transparent']);
 const lp=panel('Labels');group(lp,'Typography',['s_font','s_fontSize']);group(lp,'Visibility',['s_labels','s_labelBoxes','s_guides']);
 const ax=panel('Axis');group(ax,'Scale',['s_axisUnit','s_axisDivisor','s_tickStep','s_axisOrigin','s_ticks','s_axisPlacement']);ax.querySelector('#s_axisOrigin').title='Displayed coordinate at base 0; does not change feature coordinates.';
 const align=panel('Alignment');group(align,'Snapping',['s_snapToLine','s_snapGrid','s_gridSize']);const layoutGroup=group(align,'Layout',[]);layoutGroup.append(resetLayout);
 const tool=make('div','canvas-toolbar');tool.append(make('h2','','Sequence preview'));moveInput('s_showGrid',tool);tool.append(byId('count'));
 // Keep hidden state and font datalist connected, but not visible.
 const hidden=make('div');hidden.hidden=true;for(const id of ['s_mapLeft','s_mapRight','s_mapY','s_extraLines','s_lineWidths','s_placeholderTitle','s_boardHeight','s_textBoxes','font-options'])hidden.append(byId(id));inspector.append(hidden);
 const preview=byId('preview'),status=byId('status');canvas.className='canvas-panel';canvas.replaceChildren(tool,preview,status);main.className='workspace';main.replaceChildren(canvas,inspector);document.querySelector('footer').className='workspace-footer';select('Sequence');
 window.figmentPanel=select;
 // Existing handlers sometimes call render after changing settings. No wrapper needed.
 installTutorial(tutorialButton,make);
 render();
})();
