export interface DashboardGreetingInput {
  displayName?: string | null;
  hour: number;
  hasTransactions: boolean;
  isCurrentPeriod: boolean;
  hasBudgets: boolean;
  totalRemaining: number;
  periodLabel: string;
}

export interface DashboardGreeting {
  eyebrow: string;
  headline: string;
  subtitle: string;
}

export function extractFirstName(displayName?: string | null): string | null {
  if (!displayName) return null;
  const trimmed = displayName.trim();
  if (!trimmed) return null;
  const first = trimmed.split(/\s+/)[0];
  return first || null;
}

export function getTimeGreeting(hour: number): string {
  const normalized = ((Math.floor(hour) % 24) + 24) % 24;
  if (normalized >= 5 && normalized < 12) return 'Good morning';
  if (normalized >= 12 && normalized < 17) return 'Good afternoon';
  return 'Good evening';
}

export function buildDashboardGreeting(input: DashboardGreetingInput): DashboardGreeting {
  const firstName = extractFirstName(input.displayName);
  const timeGreeting = getTimeGreeting(input.hour);

  const headline = firstName ? `${timeGreeting}, ${firstName}` : `${timeGreeting} — welcome to BudgetBeacon`;

  let subtitle: string;
  if (!input.hasTransactions) {
    subtitle = 'Ready when you are — log your first entry to see where your money goes.';
  } else if (input.isCurrentPeriod && input.hasBudgets && input.totalRemaining < 0) {
    subtitle = `Spending has crossed your planned budgets for ${input.periodLabel}.`;
  } else if (input.isCurrentPeriod && input.hasBudgets) {
    subtitle = `Your budget plan is on track for ${input.periodLabel}.`;
  } else {
    subtitle = `Here is your financial overview for ${input.periodLabel}.`;
  }

  return {
    eyebrow: `BudgetBeacon · ${input.periodLabel}`,
    headline,
    subtitle,
  };
}
