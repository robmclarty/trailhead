// packages/example-lib/src/index.test.ts
import { describe, expect, test } from 'vitest'
import { format_greeting, make_greeting } from './index.ts'

describe('make_greeting', () => {
  test('uses the default message when none given', () => {
    const g = make_greeting('world')
    expect(g).toEqual({ recipient: 'world', message: 'hello' })
  })

  test('honors a custom message', () => {
    const g = make_greeting('world', 'howdy')
    expect(g.message).toBe('howdy')
  })
})

describe('format_greeting', () => {
  test('formats the record into a string', () => {
    const g = make_greeting('world', 'hi')
    expect(format_greeting(g)).toBe('hi, world!')
  })
})
