// packages/example-lib/src/index.ts
//
// Example package showing the house style:
//   - functional / procedural, no classes
//   - snake_case variables and functions
//   - PascalCase types (exported from the same module that uses them)
//   - SCREAMING_SNAKE_CASE for module-level constants
//   - single public entry point (this file)

export type Greeting = {
  readonly recipient: string
  readonly message: string
}

const DEFAULT_GREETING = 'hello'

export const make_greeting = (recipient: string, message?: string): Greeting => ({
  recipient,
  message: message ?? DEFAULT_GREETING,
})

export const format_greeting = (greeting: Greeting): string =>
  `${greeting.message}, ${greeting.recipient}!`
