import { expect, test } from '@playwright/test'

import { applyCspPresets, cloudflare, pwa, sentry } from '../src'

test('replaces none and removes duplicates', () => {
  expect(
    applyCspPresets(
      { 'connect-src': ["'none'"] },
      { 'connect-src': 'https://a.test https://b.test' },
      { 'connect-src': ['https://a.test'] },
    ),
  ).toEqual({ 'connect-src': ['https://a.test', 'https://b.test'] })
})

test('keeps what a missing directive allowed through its fallback', () => {
  expect(
    applyCspPresets(
      { 'default-src': ["'self'"] },
      { 'img-src': ['https://a.test'] },
    ),
  ).toEqual({
    'default-src': ["'self'"],
    'img-src': ["'self'", 'https://a.test'],
  })
})

test('does not restrict what the policy leaves open', () => {
  expect(
    applyCspPresets(
      { 'script-src': ["'self'"] },
      { 'img-src': ['https://a.test'] },
    ),
  ).toEqual({ 'script-src': ["'self'"] })
})

test('adds script sources to script-src-elem when the policy uses it', () => {
  expect(
    applyCspPresets(
      { 'script-src': ["'none'"], 'script-src-elem': ["'self'"] },
      { 'script-src': ['https://a.test'] },
    ),
  ).toEqual({
    'script-src': ['https://a.test'],
    'script-src-elem': ["'self'", 'https://a.test'],
  })
})

test('does not carry script keywords over to workers', () => {
  expect(
    applyCspPresets(
      { 'script-src': ["'strict-dynamic'", "'nonce-{{nonce}}'", 'https:'] },
      { 'worker-src': ['blob:'] },
    ),
  ).toMatchObject({ 'worker-src': ['https:', 'blob:'] })
})

test('limits sources to the given site and project', () => {
  expect(cloudflare({ siteUrl: 'https://a.test' })['script-src']).toContain(
    'https://a.test/cdn-cgi/',
  )
  expect(pwa({ siteUrl: 'https://a.test' })['worker-src']).toEqual([
    'https://a.test/sw.js',
  ])
  expect(sentry({ dsn: 'https://key@a.test/path/1' })).toEqual({
    'connect-src': ['https://a.test/path/api/1/envelope/'],
  })
})
