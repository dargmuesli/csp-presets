# CSP Presets

Content security policy sources for common integrations, maintained in one place.
Projects then list only their own hosts.

| Package                                           | Use                                                                        |
| ------------------------------------------------- | -------------------------------------------------------------------------- |
| [`@dargmuesli/csp-presets`](packages/csp-presets) | The presets as plain functions, for any project                            |
| [`@dargmuesli/nuxt-csp-presets`](packages/nuxt)   | A Nuxt module that applies the presets for the integrations a project uses |

Each has its own version, which follows from the commits since its last release.
A release of the presets releases the module too, so that projects get an update for it.

## Tests

The tests open a page with all integrations in Chrome, under a policy that allows nothing but the presets.
They run weekly too, to notice when a provider changes its hosts.
What Cloudflare injects into proxied pages is only simulated, so check a live site after changing that preset.

## Releases

Merging to `main` publishes the packages it changed with [Nx Release](https://nx.dev/features/manage-releases), using npm's trusted publishing.
Merging to `beta` publishes prereleases under npm's `beta` tag, and merging `beta` into `main` then releases them as stable.
Versions live in tags and changelogs in the GitHub releases, so the version in each `package.json` stays `0.0.0`.
