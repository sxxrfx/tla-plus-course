// The texts of the course as the page gets them, read from course/.
import fs from 'node:fs'
import path from 'node:path'
import { openCourse, readFilms, readWords } from '../page/core.js'

const HERE = path.resolve(import.meta.dirname, '../course'), read = (...p) => fs.readFileSync(path.join(HERE, ...p), 'utf8')
export const texts = () => ({
  lessons: fs.readdirSync(path.join(HERE, 'lessons')).filter(f => /^\d+\.txt$/.test(f)).sort().map(f => read('lessons', f)),
  words: read('words.txt'), films: read('films.txt'), chapters: read('chapters.txt'),
})
/** box is where the reader's work is kept: getItem, setItem and removeItem, as a browser has them. */
export const open = box => { const t = texts(); return openCourse({ lessons: t.lessons, words: readWords(t.words), films: readFilms(t.films), chapters: t.chapters.trim().split('\n') }, box) }
