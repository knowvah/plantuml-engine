/** Images for tests, as the `data:` URIs a diagram source holds. */
import { readFileSync } from 'node:fs';

const BASE64_SPRITE_FIXTURE = 'tests/fixtures/factories/cov-sprites-base64.puml';

/** A 16 by 16 colour PNG: the one of the base64 sprite fixture. */
export const PNG_DATA_URI = /data:image\/png;base64,[A-Za-z0-9+/=]+/.exec(
  readFileSync(BASE64_SPRITE_FIXTURE, 'utf8'),
)![0];

/** A 10 by 10 blue square as an SVG document. */
export const SVG_DOCUMENT =
  '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="blue"/></svg>';

/** {@link SVG_DOCUMENT} as a `data:` URI. */
export const SVG_DATA_URI = `data:image/svg+xml;base64,${Buffer.from(SVG_DOCUMENT).toString('base64')}`;
