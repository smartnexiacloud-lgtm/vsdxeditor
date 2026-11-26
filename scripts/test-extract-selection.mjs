import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, cpSync, symlinkSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import JSZip from 'jszip';

const dom = new JSDOM('<!doctype html><body></body>');
for (const name of ['window', 'document', 'DOMParser', 'XMLSerializer', 'Node', 'CSS']) globalThis[name] = dom.window[name];
const tmp = mkdtempSync(join(tmpdir(), 'vsdx-extract-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
cpSync('src', tmp, { recursive: true });
writeFileSync(join(tmp, 'package.json'), '{"type":"module"}');
symlinkSync(join(process.cwd(), 'node_modules'), join(tmp, 'node_modules'), 'dir');
const { parseVsdx, extractVsdxSelection } = await import(pathToFileURL(join(tmp, 'vsdx-parser.js')));
const { collectShapeBoxes } = await import(pathToFileURL(join(tmp, 'shape-picker.js')));

const ns = 'xmlns="http://schemas.microsoft.com/office/visio/2012/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const relNS = 'http://schemas.openxmlformats.org/package/2006/relationships';
const cell = (n, v) => `<Cell N="${n}" V="${v}"/>`;
const geometry = '<Section N="Geometry" IX="0">' + cell('NoShow', 0) + cell('NoFill', 0) + cell('NoLine', 0)
  + [[0, 0], [1, 0], [0, 1], [0, 0]].map(([x, y], i) => `<Row IX="${i + 1}" T="${i ? 'RelLineTo' : 'RelMoveTo'}">${cell('X', x)}${cell('Y', y)}</Row>`).join('') + '</Section>';
const dimensions = (x, y, w, h) => cell('PinX', x) + cell('PinY', y) + cell('Width', w) + cell('Height', h)
  + cell('LocPinX', w / 2) + cell('LocPinY', h / 2);
const page = (id, name, extra = '') => `<Page ID="${id}" Name="${name}"${id === 99 ? ' Background="1"' : ''}><PageSheet>`
  + cell('PageWidth', 10) + cell('PageHeight', 10) + extra + `</PageSheet><Rel r:id="rId${id === 0 ? 1 : id === 99 ? 2 : 3}"/></Page>`;
const foreign = '<ForeignData ForeignType="Bitmap" CompressionType="PNG"><Rel r:id="rIdImage1"/></ForeignData>';
const zip = await JSZip.loadAsync(readFileSync('test-files/test9_rect_and_line.vsdx'));
zip.file('visio/pages/pages.xml', `<Pages ${ns}>${page(0, 'Selection', cell('BackPage', 99))}${page(99, 'Background')}${page(2, 'Other')}</Pages>`);
zip.file('visio/pages/_rels/pages.xml.rels', `<Relationships xmlns="${relNS}">`
  + [1, 2, 3].map(i => `<Relationship Id="rId${i}" Type="http://schemas.microsoft.com/visio/2010/relationships/page" Target="page${i}.xml"/>`).join('') + '</Relationships>');
zip.file('visio/pages/page1.xml', `<PageContents ${ns}><Shapes>`
  + `<Shape ID="1" Type="Shape">${dimensions(8, 8, 1, 1)}${geometry}</Shape>`
  + `<Shape ID="10" Type="Group" Master="77">${dimensions(4, 4, 4, 4)}${cell('Angle', 0.3)}${cell('FlipX', 1)}`
  + '<Shapes><Shape ID="11" Type="Shape" MasterShape="101">' + dimensions(2.5, 2.5, 1, 1) + '</Shape>'
  + '<Shape ID="12" Type="Foreign" MasterShape="102">' + dimensions(1, 1, 1, 1) + '</Shape></Shapes></Shape>'
  + '</Shapes><Connects><Connect FromSheet="11" ToSheet="12" FromCell="BeginX" ToCell="PinX"/></Connects></PageContents>');
for (const i of [2, 3]) zip.file(`visio/pages/page${i}.xml`, `<PageContents ${ns}><Shapes><Shape ID="90" Type="Shape">${dimensions(5, 5, 8, 8)}${geometry}</Shape></Shapes></PageContents>`);
zip.file('visio/pages/_rels/page1.xml.rels', `<Relationships xmlns="${relNS}"><Relationship Id="rIdImage1" Type="http://schemas.microsoft.com/visio/2010/relationships/image" Target="../media/selected.png"/></Relationships>`);
zip.file('visio/masters/masters.xml', `<Masters ${ns}><Master ID="77" Name="Test master"><Rel r:id="rId1"/></Master></Masters>`);
zip.file('visio/masters/_rels/masters.xml.rels', `<Relationships xmlns="${relNS}"><Relationship Id="rId1" Type="http://schemas.microsoft.com/visio/2010/relationships/master" Target="selection.xml"/></Relationships>`);
zip.file('visio/masters/selection.xml', `<MasterContents ${ns}><Shapes><Shape ID="100" Type="Group">${dimensions(2, 2, 4, 4)}${geometry}<Text>Unselected parent ink</Text>${foreign}`
  + `<Shapes><Shape ID="101" Type="Shape">${dimensions(2.5, 2.5, 1, 1)}${geometry}</Shape>`
  + `<Shape ID="102" Type="Foreign">${dimensions(1, 1, 1, 1)}${foreign}</Shape></Shapes></Shape></Shapes></MasterContents>`);
zip.file('visio/media/selected.png', 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==', { base64: true });
const original = await zip.generateAsync({ type: 'arraybuffer' });
const originalBytes = Buffer.from(original).toString('base64');
const parsed = await parseVsdx(original);
const entries = new Map(collectShapeBoxes(parsed.pages[0]).map(entry => [entry.id, entry]));
let checks = 0;
const equal = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks++; };
const ids = page => collectShapeBoxes(page).map(entry => entry.id).sort();
const nearBox = (a, b) => Object.keys(a).every(key => Math.abs(a[key] - b[key]) < 1e-7);

const extracted = await extractVsdxSelection(original, '0', ['11']);
const result = await parseVsdx(extracted.buffer);
equal(result.pages.length, 1, 'Only the current page remains');
equal(ids(result.pages[0]), ['10', '11'], 'Only the selected child and its required parent remain');
equal(result.pages[0].isBackground, false, 'The extracted page is a foreground canvas');
equal(!!result.pages[0].backPage, false, 'A background page cannot leak into the new canvas');
const copied = new Map(collectShapeBoxes(result.pages[0]).map(entry => [entry.id, entry]));
equal(nearBox(entries.get('11').bounds, copied.get('11').bounds), true, 'Nested rotation and reflection preserve the selected position');
equal(copied.get('11').shape.geometry, entries.get('11').shape.geometry, 'The selected shape still inherits its master geometry');
equal(copied.get('10').shape.geometry.every(geo => geo.noShow), true, 'Unselected parent geometry is suppressed, including inherited sections');
equal(copied.get('10').shape.hideText, true, 'Unselected parent text is suppressed');
assert.notEqual(copied.get('10').shape.image.href, entries.get('10').shape.image.href, 'Unselected parent images are overridden'); checks++;
equal(result.pages[0].connects.length, 0, 'Connections to excluded shapes are removed');
const outZip = await JSZip.loadAsync(extracted.buffer);
equal(!!outZip.file('visio/pages/page2.xml') || !!outZip.file('visio/pages/page3.xml'), false, 'Other drawing parts are removed from the package');
equal(!!outZip.file('visio/masters/selection.xml'), true, 'Master definitions remain available');
equal(Buffer.from(original).toString('base64'), originalBytes, 'Extraction never mutates the source bytes');

const whole = await parseVsdx((await extractVsdxSelection(original, '0', ['10', '11'])).buffer);
equal(ids(whole.pages[0]), ['10', '11', '12'], 'Selecting a group keeps its complete subtree once');
equal(whole.pages[0].shapes[0].hideText, entries.get('10').shape.hideText, 'A selected group keeps its own text');
equal(whole.pages[0].shapes[0].geometry, entries.get('10').shape.geometry, 'A selected group keeps its own ink');
equal(whole.pages[0].shapes[0].subShapes[1].image.href, entries.get('12').shape.image.href, 'Selected images retain their media relationships');
await assert.rejects(() => extractVsdxSelection(original, '0', []), /Select at least one/); checks++;
await assert.rejects(() => extractVsdxSelection(original, '0', ['missing']), /Could not find selected shape/); checks++;
await assert.rejects(() => extractVsdxSelection(original, 'missing', ['11']), /Could not find the current page/); checks++;

// Drive the built app: extract a pending move into a new tab, and verify the
// original drawing and its unselected sibling are still there afterwards.
const downloads = new Map(), navigations = [], transfers = [];
let blocked = false, openCount = 0;
const app = new JSDOM(readFileSync('dist/app.html', 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, ''), {
  runScripts: 'dangerously', url: 'http://localhost/app.html',
  beforeParse(window) {
    delete window.MutationObserver;
    window.setImmediate = (fn, ...args) => setTimeout(fn, 0, ...args);
    window.Element.prototype.scrollIntoView = function () {};
    window.HTMLAnchorElement.prototype.click = function () {};
    window.CSS = { escape: value => String(value) };
    window.URL.createObjectURL = blob => { const id = `blob:http://localhost/${downloads.size}`; downloads.set(id, blob); return id; };
    window.URL.revokeObjectURL = () => {};
    window.open = () => {
      openCount++;
      if (blocked) return null;
      const tab = {
        document: { body: { textContent: '' } }, closed: false,
        postMessage: data => transfers.push(data), close() { this.closed = true; },
        location: { replace(url) {
          navigations.push(url);
          const event = new window.MessageEvent('message', {
            origin: window.location.origin,
            data: { type: 'vsdxeditor:extract-ready', token: new URL(url).searchParams.get('extracted') }
          });
          Object.defineProperty(event, 'source', { value: tab });
          window.dispatchEvent(event);
        } }
      };
      return tab;
    };
  }
});
const win = app.window, $ = id => win.document.getElementById(id);
const originalArrayBuffer = win.Blob.prototype.arrayBuffer;
win.Blob.prototype.arrayBuffer = async function () { return new win.Uint8Array(new Uint8Array(await originalArrayBuffer.call(this))).buffer; };
const script = win.document.createElement('script');
script.textContent = readFileSync('dist/main.js', 'utf8');
win.document.body.appendChild(script);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async predicate => {
  const until = Date.now() + 20000;
  while (!predicate()) { assert.ok(Date.now() < until, `Timed out: ${$('error-box').textContent}`); await sleep(15); }
};
const currentSvg = () => $('svg-container').querySelector('svg');
const group = id => currentSvg().querySelector(`g[data-shape-id="${id}"]`);
equal($('btn-extract-selection').disabled, true, 'Extraction starts disabled');
const drop = new win.Event('drop', { bubbles: true, cancelable: true });
Object.defineProperty(drop, 'dataTransfer', { value: { files: [new win.File([original], 'original.vsdx')] } });
$('drop-zone').dispatchEvent(drop);
await waitFor(() => currentSvg() && $('load-progress').hidden);
equal($('btn-extract-selection').disabled, true, 'An empty selection cannot be extracted');
$('btn-select').click();
group(11).dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
equal($('btn-extract-selection').disabled, false, 'Selecting a shape enables extraction');
const start = entries.get('11').bounds;
const from = { x: (start.minX + start.maxX) * 48, y: (10 - (start.minY + start.maxY) / 2) * 96 };
const mouse = (type, target, x, y) => target.dispatchEvent(new win.MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: x, clientY: y }));
mouse('mousedown', group(11), from.x, from.y);
mouse('mousemove', win, from.x + 19.2, from.y - 14.4);
mouse('mouseup', win, from.x + 19.2, from.y - 14.4);
mouse('click', group(11), from.x + 19.2, from.y - 14.4);
const sourceSvg = currentSvg(), placement = group(11).getAttribute('transform');
$('btn-extract-selection').click();
equal(openCount, 1, 'The tab is opened synchronously during the button click');
await waitFor(() => navigations.length === 1 && $('load-progress').hidden);
equal(currentSvg(), sourceSvg, 'The original canvas stays open');
equal(!!group(1) && !!group(12), true, 'Unselected source shapes remain untouched');
equal(group(11).getAttribute('transform'), placement, 'Source placement is unchanged by extraction');
const destination = new URL(navigations[0]);
equal(!!destination.searchParams.get('extracted'), true, 'The new tab requests its own copy');
equal(transfers.length, 1, 'The file is transferred once to the requesting tab');
const copy = transfers[0];
equal(copy.fileName, 'original-selection.vsdx', 'The new drawing has a distinct name');
const extractedBytes = Buffer.from(new Uint8Array(copy.buffer));
const appCopy = await parseVsdx(extractedBytes);
equal(ids(appCopy.pages[0]), ['10', '11'], 'The new tab receives a pruned file, not a visibility filter');
const moved = collectShapeBoxes(appCopy.pages[0]).find(entry => entry.id === '11').bounds;
equal(Math.abs(moved.minX - start.minX - 0.2) < 1e-6 && Math.abs(moved.minY - start.minY - 0.15) < 1e-6, true, 'Pending moves are included in the new drawing');
blocked = true;
$('btn-extract-selection').click();
equal($('error-box').textContent.includes('Allow popups'), true, 'Popup blocking explains how to open the new canvas');
equal(currentSvg(), sourceSvg, 'A blocked popup leaves the original drawing intact');
// Boot the receiving tab too: local file windows use this same message path.
const child = new JSDOM(readFileSync('dist/app.html', 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, ''), {
  runScripts: 'dangerously', url: destination.href,
  beforeParse(window) {
    delete window.MutationObserver;
    window.setImmediate = (fn, ...args) => setTimeout(fn, 0, ...args);
    window.Element.prototype.scrollIntoView = function () {};
    window.CSS = { escape: value => String(value) };
    window.opener = { postMessage(request) {
      equal(request.token, copy.token, 'The new app requests the matching selection');
      setTimeout(() => {
        const event = new window.MessageEvent('message', { origin: window.location.origin, data: copy });
        Object.defineProperty(event, 'source', { value: window.opener });
        window.dispatchEvent(event);
      }, 0);
    } };
  }
});
const childBlobArrayBuffer = child.window.Blob.prototype.arrayBuffer;
child.window.Blob.prototype.arrayBuffer = async function () {
  return new child.window.Uint8Array(new Uint8Array(await childBlobArrayBuffer.call(this))).buffer;
};
const childScript = child.window.document.createElement('script');
childScript.textContent = readFileSync('dist/main.js', 'utf8');
child.window.document.body.appendChild(childScript);
await waitFor(() => child.window.document.querySelector('#svg-container svg g[data-shape-id="11"]')
  && child.window.document.getElementById('load-progress').hidden);
equal(child.window.location.search, '', 'The transfer token is removed after opening');
equal(child.window.document.getElementById('file-name').textContent, 'original-selection.vsdx', 'The new drawing opens under its own filename');
equal([...child.window.document.querySelectorAll('#svg-container svg g[data-shape-id]')].map(group => group.dataset.shapeId).sort(), ['10', '11'], 'The receiving app renders only the extracted shapes');
child.window.close();
app.window.close();
dom.window.close();
console.log(`extract-selection: ${checks} assertions passed`);
