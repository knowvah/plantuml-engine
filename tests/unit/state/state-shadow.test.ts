/**
 * Unit tests for state-shadow.ts — mission skin-file-loading Batch 2.
 * Verifies the filter def markup matches jar's exact shape (byte-verified
 * against nimana-36-veco708's canonical SVG per svg-graphics-shadow.ts's own
 * doc comment) and that the id used in the def matches the id used in the
 * `url(#...)` reference (D5's "id-normalized" self-consistency bar).
 */
import { describe, it, expect } from 'vitest';
import {
  STATE_SHADOW_FILTER_ID,
  buildStateShadowFilterDef,
  onDocumentShadow,
  stateShadowFilterUrl,
} from '../../../src/diagrams/state/state-shadow.js';

describe('state-shadow.ts', () => {
  it('builds a <filter> def with jar-verified x/y/width/height and the fixed dx=dy=4/stdDeviation=2 shape', () => {
    const def = buildStateShadowFilterDef();
    expect(def).toContain(`<filter id="${STATE_SHADOW_FILTER_ID}" x="-1" y="-1" width="300%" height="300%">`);
    expect(def).toContain('<feGaussianBlur result="blurOut" stdDeviation="2"/>');
    expect(def).toContain(
      '<feColorMatrix type="matrix" in="blurOut" result="blurOut2" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .4 0"/>',
    );
    expect(def).toContain('<feOffset result="blurOut3" in="blurOut2" dx="4" dy="4"/>');
    expect(def).toContain('<feBlend in="SourceGraphic" in2="blurOut3" mode="normal"/>');
    expect(def).toContain('</filter>');
  });

  it('the url() reference targets the SAME id as the def (self-consistent, id-normalized)', () => {
    const def = buildStateShadowFilterDef();
    const url = stateShadowFilterUrl();
    expect(url).toBe(`url(#${STATE_SHADOW_FILTER_ID})`);
    expect(def).toContain(`id="${STATE_SHADOW_FILTER_ID}"`);
  });
});

describe('onDocumentShadow', () => {
  const size = { width: 10, height: 10 };

  it('leaves a fragment that drew no shadow as it is', () => {
    const document = { used: false };
    expect(onDocumentShadow({ ...size, body: '<rect/>', extraDefs: '<filter id="back"/>' }, document)).toEqual({
      defs: '<filter id="back"/>',
      body: '<rect/>',
    });
    expect(onDocumentShadow({ ...size, body: '<rect/>' }, document)).toEqual({ defs: '', body: '<rect/>' });
    expect(document.used).toBe(false);
  });

  it('moves every shape of the fragment to the filter of the document, and drops only its own', () => {
    const document = { used: false };
    const moved = onDocumentShadow(
      {
        ...size,
        body: '<rect filter="url(#f1)"/><rect filter="url(#back)"/><rect filter="url(#f1)"/>',
        extraDefs: '<filter id="back"><feFlood/></filter><filter x="-1" id="f1"><feOffset/></filter>',
        shadowId: 'f1',
      },
      document,
    );
    expect(moved).toEqual({
      defs: '<filter id="back"><feFlood/></filter>',
      body: `<rect filter="${stateShadowFilterUrl()}"/><rect filter="url(#back)"/><rect filter="${stateShadowFilterUrl()}"/>`,
    });
    expect(document.used).toBe(true);
  });
});
