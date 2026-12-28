/**
 * Graphviz's attribute table, for the tests of the names the xdot output writes (ADR-004, decision 5).
 *
 * {@link GRAPHVIZ_SCHEMA_ATTRIBUTES} is every `<xsd:attribute name>` of `doc/schema/attributes.xml` at Graphviz
 * `16bcc988d`. That file is older than the reference at https://graphviz.org/doc/info/attrs.html, so
 * {@link GRAPHVIZ_LATER_ATTRIBUTES} adds the names that the reference has and the schema lacks.
 */
export const GRAPHVIZ_SCHEMA_ATTRIBUTES: readonly string[] = (
  'Damping K URL arrowhead arrowsize arrowtail bb bgcolor center charset clusterrank color colorscheme comment ' +
  'compound concentrate constraint decorate defaultdist dim dir diredgeconstraints distortion dpi edgeURL edgehref ' +
  'edgetarget edgetooltip epsilon esep fillcolor fixedsize fontcolor fontname fontnames fontpath fontsize group ' +
  'headURL headclip headhref headlabel headport headtarget headtooltip height href image imagepath imagescale label ' +
  'labelURL labelangle labeldistance labelfloat labelfontcolor labelfontname labelfontsize labelhref labeljust ' +
  'labelloc labeltarget labeltooltip landscape layer layers layersep layout len levelsgap lhead lp ltail margin ' +
  'maxiter mclimit mindist minlen mode model mosek nodesep nojustify normalize nslimit ordering orientation ' +
  'outputorder overlap pack packmode pad page pagedir pencolor peripheries pin pos quantum rank rankdir ranksep ' +
  'ratio rects regular remincross resolution root rotate samehead sametail samplepoints searchsize sep shape ' +
  'shapefile showboxes sides size skew splines start style stylesheet tailURL tailclip tailhref taillabel tailport ' +
  'tailtarget tailtooltip target tooltip truecolor vertices viewport voro_margin weight width z'
).split(' ');

export const GRAPHVIZ_LATER_ATTRIBUTES: readonly string[] = (
  '_background area beautify class cluster dimen fontname forcelabels gradientangle head_lp id imagepos inputscale ' +
  'label_scheme layerlistsep layerselect levels linelength newrank nslimit1 oneblock ordering overlap_scaling ' +
  'overlap_shrink penwidth quadtree radius repulsiveforce rotation scale smoothing sortv tail_lp TBbalance xdotversion ' +
  'xlabel xlp'
).split(' ');

export const GRAPHVIZ_ATTRIBUTES: ReadonlySet<string> = new Set([
  ...GRAPHVIZ_SCHEMA_ATTRIBUTES,
  ...GRAPHVIZ_LATER_ATTRIBUTES,
]);
