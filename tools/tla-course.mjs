#!/usr/bin/env node
// The course from the command line. It uses the same commands as the page, and answers in JSON. tools/command.mjs has the commands.
import { execFileSync } from 'node:child_process'
import disk from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { run } from './command.mjs'

const { code, out, err } = run(process.argv.slice(2), {
  disk, pid: process.pid, now: Date.now,
  file: path.resolve(process.env.TLA_COURSE_DATA ?? path.join(os.homedir(), '.tla-course-2', 'work.json')),
  wait: ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms),
  input: () => disk.readFileSync(0, 'utf8'),
  picture(page, screen, to, size, script) {
    const dir = disk.mkdtempSync(path.join(os.tmpdir(), 'tla-course-')), js = path.join(dir, 'look.js')
    try {
      disk.writeFileSync(js, script)
      execFileSync('webshot', [`${pathToFileURL(page)}#${screen}`, to, size, '1.5', js], { stdio: ['ignore', 'ignore', 'pipe'] })
    } catch (x) { throw new Error(x.code === 'ENOENT' ? 'Pictures need the webshot command, and it isn’t here.' : `The picture failed: ${x.stderr || x.message}`) } finally { disk.rmSync(dir, { recursive: true, force: true }) }
  },
})
if (err) console.error(err)
if (out) console.log(out)
process.exitCode = code
