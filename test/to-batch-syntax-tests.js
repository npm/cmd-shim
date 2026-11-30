const { test } = require('node:test')
const assert = require('node:assert')
var toBatchSyntax = require('../lib/to-batch-syntax')

test('replace $ expressions with % pair', function () {
  var assertReplacement = function (string, expected) {
    assert.strictEqual(toBatchSyntax.replaceDollarWithPercentPair(string), expected)
  }
  assertReplacement('$A', '%A%')
  assertReplacement('$A:$B', '%A%:%B%')
  assertReplacement('$A bla', '%A% bla')
  assertReplacement('${A}bla', '%A%bla')
  assertReplacement('$A $bla bla', '%A% %bla% bla')
  assertReplacement('${A}bla ${bla}bla', '%A%bla %bla%bla')
  assertReplacement('./lib:$NODE_PATH', './lib:%NODE_PATH%')
})

test('convert variable declaration to set command', function () {
  assert.strictEqual(toBatchSyntax.convertToSetCommand('A', '.lib:$A '), '@SET A=.lib:%A%\r\n')
  assert.strictEqual(toBatchSyntax.convertToSetCommand('', ''), '')
  assert.strictEqual(toBatchSyntax.convertToSetCommand(' ', ''), '')
  assert.strictEqual(toBatchSyntax.convertToSetCommand(' ', ' '), '')
  assert.strictEqual(toBatchSyntax.convertToSetCommand(' ou', ' ou '), '@SET ou=ou\r\n')
})
