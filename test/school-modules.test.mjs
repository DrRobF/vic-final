import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MODULES, MODULE_KEYS, moduleLabel, isModule, moduleVerdict, allowedModules, daysLeft,
} from '../lib/school-modules.mjs'

const NOW = new Date('2026-12-17T12:00:00Z')
const past = '2026-12-01T00:00:00Z'
const future = '2027-06-30T00:00:00Z'

test('Shipping this switches nothing off: not enforced means everything is on', () => {
  // Every school that exists today, the founder schools included. This is the case that matters
  // most, because getting it wrong takes the gradebook away from Saint Peter's on deploy.
  for (const module of MODULE_KEYS) {
    assert.equal(moduleVerdict({ module, rows: [], enforced: false, now: NOW }).allowed, true, module)
  }
  assert.deepEqual(allowedModules({ rows: [], enforced: false, now: NOW }), MODULE_KEYS)
})

test('Once enforced, a school has what it bought and nothing else', () => {
  const rows = [{ module: 'attendance', status: 'active' }, { module: 'gradebook', status: 'active' }]
  assert.equal(moduleVerdict({ module: 'attendance', rows, enforced: true, now: NOW }).allowed, true)
  assert.equal(moduleVerdict({ module: 'gradebook', rows, enforced: true, now: NOW }).allowed, true)
  const denied = moduleVerdict({ module: 'discipline', rows, enforced: true, now: NOW })
  assert.equal(denied.allowed, false)
  assert.equal(denied.status, 'not_bought')
  assert.deepEqual(allowedModules({ rows, enforced: true, now: NOW }), ['attendance', 'gradebook'])
})

test('A trial runs until its date and then stops', () => {
  const live = [{ module: 'gradebook', status: 'trial', expires_at: future }]
  assert.equal(moduleVerdict({ module: 'gradebook', rows: live, enforced: true, now: NOW }).status, 'trial')
  assert.equal(moduleVerdict({ module: 'gradebook', rows: live, enforced: true, now: NOW }).allowed, true)

  const over = [{ module: 'gradebook', status: 'trial', expires_at: past }]
  const ended = moduleVerdict({ module: 'gradebook', rows: over, enforced: true, now: NOW })
  assert.equal(ended.allowed, false)
  assert.equal(ended.status, 'expired')
})

test('No expiry means it does not expire, which is what paid and founder schools look like', () => {
  const rows = [{ module: 'lessons', status: 'active', expires_at: null }]
  assert.equal(moduleVerdict({ module: 'lessons', rows, enforced: true, now: NOW }).allowed, true)
  assert.equal(daysLeft(rows[0], NOW), null)
})

test('A suspended module says so rather than pretending it was never bought', () => {
  const rows = [{ module: 'connect', status: 'suspended' }]
  const verdict = moduleVerdict({ module: 'connect', rows, enforced: true, now: NOW })
  assert.equal(verdict.allowed, false)
  assert.equal(verdict.status, 'suspended')
  assert.match(verdict.reason, /paused/)
})

test('The reason is written for the teacher who reads it, not for a log', () => {
  const verdict = moduleVerdict({ module: 'discipline', rows: [], enforced: true, now: NOW })
  assert.match(verdict.reason, /Discipline and parent contact log/)
  assert.match(verdict.reason, /plan/)
  assert.equal(/403|forbidden|denied/i.test(verdict.reason), false)
})

test('An unknown module is refused rather than quietly allowed', () => {
  assert.equal(moduleVerdict({ module: 'payroll_v2', rows: [], enforced: false, now: NOW }).allowed, false)
  assert.equal(moduleVerdict({ module: '', rows: [], enforced: false, now: NOW }).allowed, false)
  assert.equal(moduleVerdict({}).allowed, false)
  assert.equal(isModule('gradebook'), true)
  assert.equal(isModule('toString'), false)
})

test('Days left on a trial, for a banner', () => {
  assert.equal(daysLeft({ expires_at: '2026-12-20T12:00:00Z' }, NOW), 3)
  assert.equal(daysLeft({ expires_at: past }, NOW), null)
  assert.equal(daysLeft({}, NOW), null)
})

test('The module list covers what the school site actually does', () => {
  for (const key of ['attendance', 'gradebook', 'discipline', 'family', 'connect', 'admissions']) {
    assert.equal(isModule(key), true, `${key} should be sellable`)
  }
  assert.equal(moduleLabel('connect'), 'Group calls and texts')
  assert.equal(moduleLabel('nope'), 'nope')
  assert.equal(MODULE_KEYS.length, Object.keys(MODULES).length)
})
