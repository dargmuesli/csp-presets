# CSP Presets

Content security policy sources for common integrations, maintained in one place.
Projects then list only their own hosts.

| Package                                           | Use                                                                        |
| ------------------------------------------------- | -------------------------------------------------------------------------- |
| [`@dargmuesli/csp-presets`](packages/csp-presets) | The presets as plain functions, for any project                            |
| [`@dargmuesli/nuxt-csp-presets`](packages/nuxt)   | A Nuxt module that applies the presets for the integrations a project uses |

Both are released together under the same version.

## Tests

The tests open a page with all integrations in Chrome, under a policy that allows nothing but the presets.
They run weekly too, to notice when a provider changes its hosts.
What Cloudflare injects into proxied pages is only simulated, so check a live site after changing that preset.
