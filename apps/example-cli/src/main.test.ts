// apps/example-cli/src/main.test.ts
//
// Regression tests would normally cover the exported logic. `main()` itself
// is the thinnest-possible shell; put the logic in exported functions and
// test those. Here we just smoke-test that the example-lib integration works.

import { describe, expect, test } from 'vitest'
import { format_greeting, make_greeting } from '@app/example-lib'

describe('example-cli integration', () => {
  test('composes the library into a greeting string', () => {
    const output = format_greeting(make_greeting('claude', 'hi'))
    expect(output).toBe('hi, claude!')
  })
})
