import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDashboardGreeting, extractFirstName, getTimeGreeting } from './greeting';

test('getTimeGreeting maps hours to morning, afternoon, and evening', () => {
  assert.equal(getTimeGreeting(6), 'Good morning');
  assert.equal(getTimeGreeting(11), 'Good morning');
  assert.equal(getTimeGreeting(12), 'Good afternoon');
  assert.equal(getTimeGreeting(16), 'Good afternoon');
  assert.equal(getTimeGreeting(17), 'Good evening');
  assert.equal(getTimeGreeting(23), 'Good evening');
  assert.equal(getTimeGreeting(2), 'Good evening');
});

test('extractFirstName returns trimmed first token or null', () => {
  assert.equal(extractFirstName('  Aarav Sharma  '), 'Aarav');
  assert.equal(extractFirstName('Maya'), 'Maya');
  assert.equal(extractFirstName('   '), null);
  assert.equal(extractFirstName(null), null);
});

test('buildDashboardGreeting personalizes headline and contextual subtitle', () => {
  const signedInMorning = buildDashboardGreeting({
    displayName: 'Aarav Sharma',
    hour: 9,
    hasTransactions: true,
    isCurrentPeriod: true,
    hasBudgets: true,
    totalRemaining: 50000,
    periodLabel: 'November 2026',
  });
  assert.equal(signedInMorning.headline, 'Good morning, Aarav');
  assert.equal(signedInMorning.eyebrow, 'BudgetBeacon · November 2026');
  assert.match(signedInMorning.subtitle, /on track/i);

  const guestEmpty = buildDashboardGreeting({
    displayName: null,
    hour: 19,
    hasTransactions: false,
    isCurrentPeriod: true,
    hasBudgets: false,
    totalRemaining: 0,
    periodLabel: 'November 2026',
  });
  assert.equal(guestEmpty.headline, 'Good evening — welcome to BudgetBeacon');
  assert.match(guestEmpty.subtitle, /first entry/i);

  const overBudget = buildDashboardGreeting({
    displayName: 'Riya',
    hour: 14,
    hasTransactions: true,
    isCurrentPeriod: true,
    hasBudgets: true,
    totalRemaining: -1200,
    periodLabel: 'November 2026',
  });
  assert.equal(overBudget.headline, 'Good afternoon, Riya');
  assert.match(overBudget.subtitle, /crossed your planned budgets/i);
});
