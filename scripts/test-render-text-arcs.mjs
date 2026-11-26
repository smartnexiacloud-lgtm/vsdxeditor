// Text blocks have a transform independent of their shapes. Elliptical arcs
// must pass through all three specified points, including on rotated ellipses.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,cpSync,symlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {JSDOM} from 'jsdom';
import JSZip from 'jszip';
const dom=new JSDOM('<!doctype html><body></body>');
for(const name of ['window','document','DOMParser','XMLSerializer','Node','CSS']) globalThis[name]=dom.window[name];
const tmp=mkdtempSync(join(tmpdir(),'vsdx-text-arcs-'));
process.on('exit',()=>rmSync(tmp,{recursive:true,force:true}));
cpSync('src',tmp,{recursive:true});
writeFileSync(join(tmp,'package.json'),'{"type":"module"}');
symlinkSync(join(process.cwd(),'node_modules'),join(tmp,'node_modules'),'dir');
const {parseVsdx}=await import(pathToFileURL(join(tmp,'vsdx-parser.js')));
const {renderPage,geometryToPath}=await import(pathToFileURL(join(tmp,'svg-renderer.js')));
let checks=0;
const equal=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};
const near=(a,b,label)=>{assert.ok(Math.abs(a-b)<1e-7,`${label}: ${a} != ${b}`);checks++;};
const ns='xmlns="http://schemas.microsoft.com/office/visio/2012/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const cell=(n,v)=>`<Cell N="${n}" V="${v}"/>`;
const zip=await JSZip.loadAsync(readFileSync('test-files/test9_rect_and_line.vsdx'));
zip.file('visio/pages/pages.xml',`<Pages ${ns}><Page ID="0" Name="Text"><PageSheet>${cell('PageWidth',10)}${cell('PageHeight',10)}</PageSheet><Rel r:id="rId1"/></Page></Pages>`);
const dims=cell('PinX',4)+cell('PinY',4)+cell('Width',2)+cell('Height',1)+cell('LocPinX',1)+cell('LocPinY',0.5);
zip.file('visio/pages/page1.xml',`<PageContents ${ns}><Shapes><Shape ID="1" Type="Shape" TextStyle="77" LineStyle="77">${dims}`
  +cell('Angle',Math.PI)+cell('FlipY',1)+cell('TxtAngle',-Math.PI)
  +cell('TxtPinX',0.7)+cell('TxtPinY',0.6)+cell('TxtWidth',1.8)+cell('TxtHeight',0.7)+cell('TxtLocPinX',0.2)+cell('TxtLocPinY',0.1)
  +cell('LeftMargin',0.125)+cell('LineCap',2)
  +'<Section N="Character"><Row IX="0">'+cell('Size',0.1)+'</Row></Section><Section N="Paragraph"><Row IX="0">'+cell('HorzAlign',0)+'</Row></Section><Text> Readable label</Text></Shape>'
  +`<Shape ID="2" Type="Group" Master="77">${dims}<Shapes><Shape ID="3" Type="Shape" MasterShape="101">${dims}<Text>Inherited</Text></Shape></Shapes></Shape></Shapes></PageContents>`);
const doc=new DOMParser().parseFromString(await zip.file('visio/document.xml').async('string'),'text/xml');
const style=doc.createElementNS(doc.documentElement.namespaceURI,'StyleSheet');
style.setAttribute('ID','77');
for(const [n,v] of [['LeftMargin',0],['RightMargin',0.25],['TopMargin',0],['BottomMargin',0.375],['LineCap',1]]) {
 const c=doc.createElementNS(doc.documentElement.namespaceURI,'Cell');c.setAttribute('N',n);c.setAttribute('V',String(v));style.appendChild(c);
}
doc.getElementsByTagName('StyleSheets')[0].appendChild(style);
zip.file('visio/document.xml',new XMLSerializer().serializeToString(doc));
zip.file('visio/masters/masters.xml',`<Masters ${ns}><Master ID="77"><Rel r:id="rId1"/></Master></Masters>`);
zip.file('visio/masters/_rels/masters.xml.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.microsoft.com/visio/2010/relationships/master" Target="master1.xml"/></Relationships>');
zip.file('visio/masters/master1.xml',`<MasterContents ${ns}><Shapes><Shape ID="100" Type="Group"><Shapes><Shape ID="101" Type="Shape">${cell('TxtAngle',0.4)}${cell('LeftMargin',0.2)}${cell('LineCap',1)}</Shape></Shapes></Shape></Shapes></MasterContents>`);
const {pages}=await parseVsdx(await zip.generateAsync({type:'arraybuffer'}));
const shape=pages[0].shapes[0],child=pages[0].shapes[1].subShapes[0];
near(shape.txtAngle,-Math.PI,'TxtAngle is read from the shape');
equal([shape.leftMargin,shape.rightMargin,shape.topMargin,shape.bottomMargin],[0.125,0.25,0,0.375],'Margins resolve from shape and stylesheet, preserving zero');
equal(shape.lineCap,2,'A shape can override its line cap');
near(child.txtAngle,0.4,'TxtAngle can be inherited from a master child');
near(child.leftMargin,0.2,'Margins can be inherited from a master child');
equal(child.lineCap,1,'Line cap can be inherited from a master child');
const host=document.createElement('div');renderPage(pages[0],host);
const text=host.querySelector('#shape1 text');
equal(text.textContent.startsWith(' '),true,'Leading spaces retain their glyph advance');
equal(text.getAttribute('xml:space'),'preserve','SVG preserves intentional text whitespace');
near(Number(text.getAttribute('x')),(0.7-0.2+0.125)*96,'Text anchor uses TxtLocPin and its actual left margin');
assert.match(text.getAttribute('transform'),/rotate\(180\).*scale\(1, -1\)/);checks++;
equal(host.querySelector('#shape1').getAttribute('stroke-linecap'),'square','Extended cap maps to SVG square');
equal(host.querySelector('#shape3').getAttribute('stroke-linecap'),'butt','Flat cap maps to SVG butt');
const centeredHost=document.createElement('div');
renderPage({...pages[0],shapes:[{...shape,horzAlign:1,vertAlign:1}]},centeredHost);
const centered=centeredHost.querySelector('text');
near(Number(centered.getAttribute('x')),(0.7-0.2+1.8/2+(0.125-0.25)/2)*96,'Centered text accounts for asymmetric horizontal margins');
near(Number(centered.getAttribute('y')),(1-(0.6-0.1+0.7/2)+(0-0.375)/2)*96,'Centered text accounts for asymmetric vertical margins');
// The two local text basis vectors must end up readable after a half-turn and
// reflection of the shape, rather than becoming mirrored or upside-down.
const transform=text.getAttribute('transform');
const angle=Number(/rotate\(([^)]+)\)/.exec(transform)[1])*Math.PI/180;
const scale=/scale\(([^,]+), ([^)]+)\)/.exec(transform).slice(1).map(Number);
const textX={x:Math.cos(angle)*scale[0],y:Math.sin(angle)*scale[0]};
const textY={x:-Math.sin(angle)*scale[1],y:Math.cos(angle)*scale[1]};
near(-textX.x,1,'Combined text/shape transform keeps glyphs facing right');
near(textX.y,0,'Combined transform keeps the baseline horizontal');
near(-textY.x,0,'Combined transform keeps vertical strokes vertical');
near(textY.y,1,'Combined transform keeps glyphs upright');

// An analytic ellipse rotated 30 degrees, with radii 2 and 1 inches. A/B is
// on the curve, not its centre or a bounding-box corner.
const phi=Math.PI/6;
const point=t=>({x:3+2*Math.cos(t)*Math.cos(phi)-Math.sin(t)*Math.sin(phi),y:4+2*Math.cos(t)*Math.sin(phi)+Math.sin(t)*Math.cos(phi)});
for(const [control,large,sweep] of [[Math.PI/4,0,0],[5*Math.PI/4,1,1]]) {
 const start=point(0),end=point(Math.PI/2),cp=point(control);
 for(const relative of [false,true]) {
  const row={type:relative?'RelEllipticalArcTo':'EllipticalArcTo',x:end.x,y:end.y,a:cp.x,b:cp.y,c:phi,d:2};
  if(relative) for(const key of ['x','y','a','b'])row[key]/=10;
  const d=geometryToPath([{type:'MoveTo',...start},row],10,10);
  const arc=d.slice(d.indexOf('A ')+2).trim().split(/\s+/).map(Number);
  near(arc[0],192,'Solved ellipse has its analytic major radius');
  near(arc[1],96,'Solved ellipse has its analytic minor radius');
  near(arc[2],-30,'Ellipse rotation is converted to SVG coordinates');
  equal(arc.slice(3,5),[large,sweep],'Arc flags choose the portion containing the control point');
 }
}
const straight=geometryToPath([{type:'MoveTo',x:0,y:0},{type:'EllipticalArcTo',x:2,y:2,a:1,b:1,c:0,d:1}],10,10);
equal(straight.includes('A '),false,'Collinear points produce a finite straight segment');
assert.ok(!/NaN|Infinity/.test(straight));checks++;
dom.window.close();
console.log(`render-text-arcs: ${checks} assertions passed`);
