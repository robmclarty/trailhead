// apps/example-cli/src/main.ts
//
// Tiny example of an app consuming a workspace package.
// Apps in apps/* are the program; they're allowed to log, accept CLI args,
// and call process.exit. Packages in packages/* are the library; they're not.

import { format_greeting, make_greeting } from '@app/example-lib'

const parse_args = (argv: readonly string[]): { recipient: string; message?: string } => {
  const positional = argv.slice(2).filter((a) => !a.startsWith('--'))
  const message_flag = argv.find((a) => a.startsWith('--message='))
  const message = message_flag?.split('=')[1]
  const result: { recipient: string; message?: string } = {
    recipient: positional[0] ?? 'world',
  }
  if (message !== undefined) result.message = message
  return result
}

const main = (): void => {
  const args = parse_args(process.argv)
  const greeting = make_greeting(args.recipient, args.message)
  process.stdout.write(`${format_greeting(greeting)}\n`)
}

main()
