/**
 * Stands in for `@semantic-release/npm`, which semantic-release depends on and `.releaserc.json` does not list
 * (`overrides` in package.json). The real plugin brings a whole `npm` with it: its bundled `tar`, `glob` and
 * `minimatch` carry advisories no override can reach, and `npx semantic-release` puts it on the PATH ahead of the
 * npm that release.yml checks. Publishing is `scripts/release/publish.sh`; see PUBLISHING.md.
 */
throw new Error(
  '@semantic-release/npm is replaced by a stub here: publish with scripts/release/publish.sh, ' +
    'or remove the override in package.json to use the plugin.',
);
