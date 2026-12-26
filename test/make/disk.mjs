// A disk that is only a table, with the functions of node:fs that the command line uses. It can lose its power at any moment.
import path from 'node:path'

const trouble = (code, f) => Object.assign(new Error(`${code}: ${f}`), { code })
/** files: what is on it. room: how many characters fit. cut: the power goes at this operation, counted from 1. */
export class Disk {
  constructor(files = {}, { room = Infinity, now = () => 0 } = {}) {
    this.files = new Map(Object.entries(files).map(([f, text]) => [f, { text, safe: text, at: now(), mode: 0o600 }]))
    this.room = room; this.now = now; this.cut = Infinity; this.done = 0; this.open = new Map()
    for (const k of ['readFileSync', 'writeFileSync', 'openSync', 'closeSync', 'fsyncSync', 'renameSync', 'rmSync', 'mkdirSync', 'statSync', 'existsSync']) this[k] = this[k].bind(this)
  }
  // what was never told to stay is gone when the power goes: a file still has its name, and only half of its text
  turn() { if (++this.done < this.cut) return; for (const f of this.files.values()) f.text = f.safe ?? f.text.slice(0, f.text.length >> 1); throw new Error('the power went') }
  /** The same disk after somebody turned the power on again. */
  again() { const d = new Disk({}, { room: this.room, now: this.now }); d.files = this.files; return d }
  get(f) { const x = this.files.get(f); if (!x) throw trouble('ENOENT', f); if (!x.mode) throw trouble('EACCES', f); return x }
  text(f) { return this.files.get(f)?.text ?? null }
  names() { return [...this.files.keys()].sort() }
  readFileSync(f) { this.turn(); return this.get(f).text }
  existsSync(f) { this.turn(); return this.files.has(f) }
  statSync(f) { this.turn(); return { mtimeMs: this.get(f).at } }
  mkdirSync() { this.turn() }
  openSync(f, how) { this.turn(); if (how === 'wx' && this.files.has(f)) throw trouble('EEXIST', f); this.files.set(f, { text: '', safe: null, at: this.now(), mode: 0o600 }); const h = this.done + 10; this.open.set(h, f); return h }
  writeFileSync(h, t) {
    const x = this.files.get(this.open.get(h) ?? path.resolve(String(h)))
    x.text = t.slice(0, t.length >> 1); this.turn()
    if ([...this.files.values()].reduce((n, y) => n + (y === x ? t.length : y.text.length), 0) > this.room) throw trouble('ENOSPC', h)
    x.text = t
  }
  fsyncSync(h) { this.turn(); const x = this.files.get(this.open.get(h)); x.safe = x.text }
  closeSync(h) { this.turn(); this.open.delete(h) }
  renameSync(a, b) { this.turn(); this.files.set(b, this.get(a)); this.files.delete(a) }
  rmSync(f) { this.turn(); this.files.delete(f) }
}
