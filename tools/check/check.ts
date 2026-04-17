#!/usr/bin/env node
// tools/check/check.ts
//
// The one command. Runs typecheck + linters + tests in parallel,
// prints a compact summary, exits non-zero on any failure.
//
// Modes:
//   (default)  fast inner loop: tsc, oxlint, ast-grep, vitest --changed
//   --fast     same as default (alias, for clarity in docs)
//   --full     adds knip --strict, fallow full scan, vitest run (all tests)
//
// Design notes in docs/architecture.md and tools/check/README.md.

import { spawn } from 'node:child_process'
import { performance } from 'node:perf_hooks'
import { styleText } from 'node:util'

type check_mode = 'fast' | 'full'

type check_task = {
  readonly name: string
  readonly cmd: string
  readonly args: readonly string[]
  readonly required_in: readonly check_mode[]
  // When true, output is suppressed unless the task fails. Keeps the LLM's
  // context window free of noise on happy paths.
  readonly quiet_on_success: boolean
}

type check_result = {
  readonly name: string
  readonly ok: boolean
  readonly duration_ms: number
  readonly output: string
  readonly exit_code: number
}

const TASKS: readonly check_task[] = [
  {
    name: 'typecheck',
    cmd: 'pnpm',
    args: ['-s', 'exec', 'tsc', '--build'],
    required_in: ['fast', 'full'],
    quiet_on_success: true,
  },
  {
    name: 'oxlint',
    cmd: 'pnpm',
    args: ['-s', 'exec', 'oxlint', '--format', 'unix'],
    required_in: ['fast', 'full'],
    quiet_on_success: true,
  },
  {
    name: 'ast-grep',
    cmd: 'pnpm',
    args: ['-s', 'exec', 'ast-grep', 'scan', '--error', '--report-style', 'rich'],
    required_in: ['fast', 'full'],
    quiet_on_success: true,
  },
  {
    name: 'agnix',
    cmd: 'pnpm',
    args: ['-s', 'exec', 'agnix', '.', '--format', 'text'],
    required_in: ['fast', 'full'],
    quiet_on_success: true,
  },
  {
    name: 'markdownlint',
    cmd: 'pnpm',
    args: ['-s', 'exec', 'markdownlint-cli2', '**/*.md'],
    required_in: ['fast', 'full'],
    quiet_on_success: true,
  },
  {
    name: 'vitest',
    cmd: 'pnpm',
    args: ['-s', 'exec', 'vitest', 'run', '--changed', 'HEAD~1', '--reporter', 'dot'],
    required_in: ['fast'],
    quiet_on_success: false,
  },
  {
    name: 'vitest-all',
    cmd: 'pnpm',
    args: ['-s', 'exec', 'vitest', 'run', '--reporter', 'dot'],
    required_in: ['full'],
    quiet_on_success: false,
  },
  {
    name: 'knip',
    cmd: 'pnpm',
    args: ['-s', 'exec', 'knip', '--no-progress', '--reporter', 'compact'],
    required_in: ['full'],
    quiet_on_success: true,
  },
  {
    name: 'fallow',
    cmd: 'pnpm',
    args: ['-s', 'exec', 'fallow', '--format', 'compact'],
    required_in: ['full'],
    quiet_on_success: true,
  },
] as const

const MAX_TASK_NAME_WIDTH = TASKS.reduce((w, t) => Math.max(w, t.name.length), 0)

const run_task = (task: check_task): Promise<check_result> =>
  new Promise((resolve) => {
    const started = performance.now()
    let output = ''
    const child = spawn(task.cmd, [...task.args], {
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: process.platform === 'win32',
    })
    child.stdout.on('data', (chunk: Buffer) => {
      output += chunk.toString('utf8')
    })
    child.stderr.on('data', (chunk: Buffer) => {
      output += chunk.toString('utf8')
    })
    child.on('close', (code) => {
      resolve({
        name: task.name,
        ok: code === 0,
        duration_ms: performance.now() - started,
        output: output.trim(),
        exit_code: code ?? -1,
      })
    })
    child.on('error', (err) => {
      resolve({
        name: task.name,
        ok: false,
        duration_ms: performance.now() - started,
        output: `failed to spawn ${task.cmd}: ${err.message}`,
        exit_code: -1,
      })
    })
  })

const format_duration = (ms: number): string => {
  if (ms < 1000) return `${Math.round(ms)}ms`
  return `${(ms / 1000).toFixed(1)}s`
}

const pad_right = (s: string, width: number): string =>
  s.length >= width ? s : s + ' '.repeat(width - s.length)

const print_task_line = (result: check_result): void => {
  const badge = result.ok
    ? styleText('green', '✓')
    : styleText('red', '✗')
  const name = pad_right(result.name, MAX_TASK_NAME_WIDTH)
  const duration = styleText('gray', format_duration(result.duration_ms))
  process.stdout.write(`  ${badge} ${name}  ${duration}\n`)
}

const print_failure_detail = (result: check_result): void => {
  if (!result.output) return
  const header = styleText('red', `── ${result.name} ${'─'.repeat(60 - result.name.length)}`)
  process.stdout.write(`\n${header}\n${result.output}\n`)
}

const parse_mode = (argv: readonly string[]): check_mode => {
  if (argv.includes('--full')) return 'full'
  return 'fast'
}

const main = async (): Promise<void> => {
  const mode = parse_mode(process.argv.slice(2))
  const to_run = TASKS.filter((t) => t.required_in.includes(mode))

  const started = performance.now()
  process.stdout.write(`\n${styleText('bold', `check`)} ${styleText('gray', `(${mode})`)}\n\n`)

  // Run everything in parallel. The check pipeline is a fan-out over
  // independent subprocesses; serializing it wastes the main reason we have
  // a multicore machine.
  const results = await Promise.all(to_run.map(run_task))

  for (const result of results) print_task_line(result)

  const failures = results.filter((r) => !r.ok)
  for (const failure of failures) print_failure_detail(failure)

  // Surface non-fatal output for tasks that users expect to see output from
  // (vitest summary, etc.) even on success.
  const verbose_successes = results.filter(
    (r) => r.ok && r.output && !TASKS.find((t) => t.name === r.name)?.quiet_on_success
  )
  for (const verbose of verbose_successes) {
    process.stdout.write(`\n${styleText('gray', `── ${verbose.name} ─────────`)}\n${verbose.output}\n`)
  }

  const total = performance.now() - started
  const summary = failures.length === 0
    ? styleText('green', `✓ all checks passed`)
    : styleText('red', `✗ ${failures.length} of ${results.length} failed`)
  process.stdout.write(`\n${summary} ${styleText('gray', `in ${format_duration(total)}`)}\n\n`)

  process.exit(failures.length === 0 ? 0 : 1)
}

void main()
