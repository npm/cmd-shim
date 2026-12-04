'use strict'

const { test, before, after, snapshot } = require('node:test')
const assert = require('node:assert')
var fs = require('fs')
var os = require('os')
var path = require('path')

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cmd-shim-test-'))
const fixtures = path.join(root, 'fixtures')

const froms = {
  'from.exe': 'exe',
  'from.env': '#!/usr/bin/env node\nconsole.log(/hi/)\n',
  'from.env.args': '#!/usr/bin/env node --expose_gc\ngc()\n',
  'from.env.variables': '#!/usr/bin/env NODE_PATH=./lib:$NODE_PATH node',
  'from.sh': '#!/usr/bin/sh\necho hi\n',
  'from.sh.args': '#!/usr/bin/sh -x\necho hi\n',
  'from.env.multiple.variables': '#!/usr/bin/env key=value key2=value2 node --flag-one --flag-two',
  'from.env.S': '#!/usr/bin/env -S node --expose_gc\ngc()\n',
  'from.env.nospace': '#!/usr/bin/envnode\nconsole.log(/hi/)\n',
}

before(() => {
  fs.mkdirSync(fixtures, { recursive: true })
  for (const [f, content] of Object.entries(froms)) {
    fs.writeFileSync(path.join(fixtures, f), content)
  }
})

after(() => {
  fs.rmSync(root, { recursive: true, force: true })
})

// store shim contents verbatim so snapshots stay human-readable
snapshot.setDefaultSnapshotSerializers([v => v])

const matchSnapshot = (t, found) =>
  t.assert.snapshot(found.replace(/\r/g, '\\r'))

var cmdShim = require('..')

test('no shebang', async t => {
  var from = path.resolve(fixtures, 'from.exe')
  var to = path.resolve(fixtures, 'exe.shim')
  await cmdShim(from, to)
  matchSnapshot(t, fs.readFileSync(to, 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.cmd', 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.ps1', 'utf8'))
})

test('if exists (it does exist)', async t => {
  var from = path.resolve(fixtures, 'from.exe')
  var to = path.resolve(fixtures, 'exe.shim')
  await cmdShim.ifExists(from, to)
  matchSnapshot(t, fs.readFileSync(to, 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.cmd', 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.ps1', 'utf8'))
})

test('if exists (it does not exist)', async () => {
  var from = path.resolve(fixtures, 'argle bargle we like to sparkle')
  var to = path.resolve(fixtures, 'argle-bargle-shim')
  await cmdShim.ifExists(from, to)
  assert.throws(() => fs.statSync(to))
  assert.throws(() => fs.statSync(to + '.cmd'))
  assert.throws(() => fs.statSync(to + '.ps1'))
})

test('fails if from doesnt exist', async () => {
  var from = path.resolve(fixtures, 'argle bargle we like to sparkle')
  var to = path.resolve(fixtures, 'argle-bargle-shim')
  await assert.rejects(cmdShim(from, to), { code: 'ENOENT' })
})

test('fails if mkdir fails', async () => {
  var from = path.resolve(fixtures, 'from.env')
  var to = path.resolve(fixtures, 'from.env/a/b/c')
  await assert.rejects(cmdShim(from, to), { code: /^(ENOTDIR|EEXIST|ENOENT)$/ })
})

test('fails if to is a dir', async t => {
  var from = path.resolve(fixtures, 'from.env')
  var to = path.resolve(fixtures)
  t.after(() => {
    fs.rmSync(to + '.cmd', { recursive: true, force: true })
  })
  await assert.rejects(cmdShim(from, to), { code: 'EISDIR' })
})

test('just proceed if reading fails', async t => {
  var from = fixtures
  var to = path.resolve(fixtures, 'env.shim')
  await cmdShim(from, to)
  matchSnapshot(t, fs.readFileSync(to, 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.cmd', 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.ps1', 'utf8'))
})

test('env shebang', async t => {
  var from = path.resolve(fixtures, 'from.env')
  var to = path.resolve(fixtures, 'env.shim')
  await cmdShim(from, to)
  matchSnapshot(t, fs.readFileSync(to, 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.cmd', 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.ps1', 'utf8'))
})

test('env shebang with args', async t => {
  var from = path.resolve(fixtures, 'from.env.args')
  var to = path.resolve(fixtures, 'env.args.shim')
  await cmdShim(from, to)
  matchSnapshot(t, fs.readFileSync(to, 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.cmd', 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.ps1', 'utf8'))
})

test('env shebang with variables', async t => {
  var from = path.resolve(fixtures, 'from.env.variables')
  var to = path.resolve(fixtures, 'env.variables.shim')
  await cmdShim(from, to)
  matchSnapshot(t, fs.readFileSync(to, 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.cmd', 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.ps1', 'utf8'))
})

test('explicit shebang', async t => {
  var from = path.resolve(fixtures, 'from.sh')
  var to = path.resolve(fixtures, 'sh.shim')
  await cmdShim(from, to)
  matchSnapshot(t, fs.readFileSync(to, 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.cmd', 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.ps1', 'utf8'))
})

test('explicit shebang with args', async t => {
  var from = path.resolve(fixtures, 'from.sh.args')
  var to = path.resolve(fixtures, 'sh.args.shim')
  await cmdShim(from, to)
  matchSnapshot(t, fs.readFileSync(to, 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.cmd', 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.ps1', 'utf8'))
})

test('multiple variables', async t => {
  var from = path.resolve(fixtures, 'from.env.multiple.variables')
  var to = path.resolve(fixtures, 'sh.multiple.shim')
  await cmdShim(from, to)
  matchSnapshot(t, fs.readFileSync(to, 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.cmd', 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.ps1', 'utf8'))
})

test('shebang with env -S', async t => {
  var from = path.resolve(fixtures, 'from.env.S')
  var to = path.resolve(fixtures, 'sh.env.S.shim')
  await cmdShim(from, to)
  matchSnapshot(t, fs.readFileSync(to, 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.cmd', 'utf8'))
  matchSnapshot(t, fs.readFileSync(to + '.ps1', 'utf8'))
})
