const [, , elkEnginePath, elkjsPath] = process.argv;
const E = await import(elkEnginePath);
const { createRequire } = await import('node:module');
const require = createRequire(import.meta.url);
const ELK = require(elkjsPath);

const { ElkGraphUtil, RecursiveGraphLayoutEngine, BasicProgressMonitor, CoreOptions, Direction, ElkPadding, LayoutMetaDataService, LayeredMetaDataProvider, HierarchyHandling, NodeLabelPlacement } = E;
LayoutMetaDataService.getInstance().registerLayoutMetaDataProviders(new LayeredMetaDataProvider());
const root = ElkGraphUtil.createGraph();
root.setProperty(CoreOptions.DIRECTION, Direction.DOWN);
root.setProperty(CoreOptions.HIERARCHY_HANDLING, HierarchyHandling.INCLUDE_CHILDREN);
const cl = ElkGraphUtil.createNode(root);
cl.setProperty(CoreOptions.DIRECTION, Direction.DOWN);
cl.setProperty(CoreOptions.PADDING, new ElkPadding(40, 15, 15, 15));
const cll = ElkGraphUtil.createLabel(cl); cll.setText('C'); cll.setDimensions(10, 14);
const set = NodeLabelPlacement.outsideTopLeft(); set.clear(); set.add(NodeLabelPlacement.OUTSIDE);
cll.setProperty(CoreOptions.NODE_LABELS_PLACEMENT, set);
const a = ElkGraphUtil.createNode(cl); a.setDimensions(60, 40);
const b = ElkGraphUtil.createNode(cl); b.setDimensions(80, 30);
const c = ElkGraphUtil.createNode(root); c.setDimensions(50, 50);
const e1 = ElkGraphUtil.createSimpleEdge(a, b);
const l1 = ElkGraphUtil.createLabel(e1); l1.setText('x'); l1.setDimensions(20, 12);
const e2 = ElkGraphUtil.createSimpleEdge(b, c);
const t0 = performance.now();
new RecursiveGraphLayoutEngine().layout(root, new BasicProgressMonitor());
const ms = (performance.now() - t0).toFixed(1);
const pos = (n) => [n.getX(), n.getY(), n.getWidth(), n.getHeight()];
const sec = (e) => { const s = e.getSections().get ? e.getSections().get(0) : [...e.getSections()][0]; return [s.getStartX(), s.getStartY(), ...[...s.getBendPoints()].flatMap(p=>[p.getX(),p.getY()]), s.getEndX(), s.getEndY()]; };
const engine = { cl: pos(cl), a: pos(a), b: pos(b), c: pos(c), label: [cll.getX(), cll.getY()], e1: sec(e1), e2: sec(e2), l1: [l1.getX(), l1.getY()], e1cont: e1.getContainingNode() === cl, e2cont: e2.getContainingNode() === root };
console.log('elk-engine', ms, 'ms', JSON.stringify(engine));

const g = { id: 'root', layoutOptions: { 'org.eclipse.elk.direction': 'DOWN', 'org.eclipse.elk.hierarchyHandling': 'INCLUDE_CHILDREN' }, children: [
  { id: 'cl', layoutOptions: { 'org.eclipse.elk.direction': 'DOWN', 'org.eclipse.elk.padding': '[top=40,left=15,bottom=15,right=15]' }, labels: [{ id: 'cll', text: 'C', width: 10, height: 14, layoutOptions: { 'org.eclipse.elk.nodeLabels.placement': '[OUTSIDE]' } }],
    children: [{ id: 'a', width: 60, height: 40 }, { id: 'b', width: 80, height: 30 }],
    edges: [{ id: 'e1', sources: ['a'], targets: ['b'], labels: [{ id: 'l1', text: 'x', width: 20, height: 12 }] }] },
  { id: 'c', width: 50, height: 50 }], edges: [{ id: 'e2', sources: ['b'], targets: ['c'] }] };
const out = await new ELK({ algorithms: ['layered'] }).layout(g);
const find = (n, id) => n.id === id ? n : (n.children || []).map(k => find(k, id)).find(Boolean);
const p2 = (n) => [n.x, n.y, n.width, n.height];
const s2 = (e) => { const s = e.sections[0]; return [s.startPoint.x, s.startPoint.y, ...(s.bendPoints||[]).flatMap(p=>[p.x,p.y]), s.endPoint.x, s.endPoint.y]; };
const clj = find(out, 'cl');
const js = { cl: p2(clj), a: p2(find(out,'a')), b: p2(find(out,'b')), c: p2(find(out,'c')), label: [clj.labels[0].x, clj.labels[0].y], e1: s2(clj.edges[0]), e2: s2(out.edges[0]), l1: [clj.edges[0].labels[0].x, clj.edges[0].labels[0].y] };
console.log('elkjs     ', JSON.stringify(js));
for (const k of Object.keys(js)) console.log(k, JSON.stringify(js[k]) === JSON.stringify(engine[k]) ? 'EQUAL' : 'DIFF');
