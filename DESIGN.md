# BudgetBeacon — Design System & UI Architecture

> **Visual Identity:** Sovereign Navy & Warm Ivory Ledger  
> **Domain:** Calm, mobile-first personal finance & daily budget ledger in Indian rupees (`₹`)

---

## 1. Design Philosophy & Principles

BudgetBeacon is built to answer three financial questions in under two seconds: **What did I spend? What is left? Where did it go?**

1. **Calm Treasury Craft:** Financial apps should feel like a composed personal passbook rather than a noisy trading terminal. Warm cotton-ivory paper in light mode and deep obsidian ink in dark mode anchor the canvas, while ornate banknote filigree and guilloché curves are reserved strictly for focal treasury cards (the Dashboard Safe-to-Spend centerpiece and Auth/Profile passbook cards).
2. **Numeric Clarity First:** Every monetary amount uses tabular monospace figures (`JetBrains Mono`, `tabular-nums`) and Indian digit grouping (`₹1,23,456.50`), stored internally as integer paise (`1050` = `₹10.50`) to guarantee zero floating-point drift.
3. **Never Color Alone:** Positive, negative, warning, and transfer states always pair color with an explicit directional sign (`+`, `-`), icon (`ArrowDownLeft`, `ArrowUpRight`, `ArrowLeftRight`, status icons), or text label (`On track`, `Near limit`, `Over budget`).
4. **Under-10-Second Entry:** Logging an expense from any screen requires one tap on the `+` action, focuses the numeric amount field immediately (`inputMode="decimal"`), defaults the date to local today (`YYYY-MM-DD`), and preselects the last used account.

---

## 2. Color System

BudgetBeacon uses a disciplined **60 / 30 / 10** color distribution across both light and dark modes (`@custom-variant dark (&:where(.dark, .dark *));` in `src/index.css`).

### Canvas, Surfaces & Chrome

| Token / Role | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| **App Canvas (`body`)** | `#F7F4EE` (Warm Cotton Ivory) | `#090D16` (Midnight Obsidian) | Root background with subtle `28px` sapphire dot grid (`3.5%`–`4%` opacity) |
| **Navigation Chrome** | `#FDFBF7/95` (`backdrop-blur-md`) | `#0E1320/95` (`backdrop-blur-md`) | Desktop sidebar, mobile top bar, mobile bottom navigation bar |
| **Primary Card Surface** | `#FFFFFF` | `#111724` | Standard cards, modals, bottom sheets, transaction groups |
| **Secondary / Inset Surface** | `stone-50` / `stone-100` | `#182032` (hover `#202B42`) | Segmented controls, icon badges, date headers, secondary buttons |
| **Hairline Borders** | `stone-200/85` | `white/[0.08]` | Single-elevation 1px card boundaries and row dividers (`stone-100` / `white/[0.06]`) |
| **Primary Text** | `stone-900` (`#1C1917`) | `stone-100` (`#F5F5F4`) | Headings, primary transaction titles, account balances |
| **Muted / Meta Text** | `stone-500` / `stone-600` | `stone-400` / `stone-300` | Subtitles, timestamps, category/account secondary metadata |

### Brand, Treasury Hero & Brass Accents

| Token / Role | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| **Primary Action Accent** | `blue-700` (`#1D4ED8`, hover `blue-800`) | `blue-400` (`#60A5FA`, text `slate-950`) | Primary CTAs, FAB, active nav links, focus rings, normal budget bars |
| **Active Nav Tint** | `blue-700/[0.08]` / `text-blue-800` | `blue-400/[0.12]` / `text-blue-300` | Active sidebar navigation state and selected category chips |
| **Treasury Hero Gradient** | `from-[#0F2357] via-[#0B193E] to-[#060D21]` | `from-[#102459] via-[#0A1636] to-[#050A18]` | Focal Safe-to-Spend hero card (`Card variant="mint"`) |
| **Antique Brass / Gold** | `amber-300` / `amber-200` (`rgba(251,191,36,0.24)` border) | Same | Golden `RupeeMintSeal`, hero corner filigree, hero border highlight, pace percentage |

### Semantic Finance Colors

| State | Light Mode | Dark Mode | Icon / Sign Pairing |
| :--- | :--- | :--- | :--- |
| **Income / Positive** | `emerald-700` / `emerald-50` | `emerald-400` / `emerald-950/60` | `+` prefix + `ArrowDownLeft` |
| **Expense / Over Budget** | `rose-600` / `rose-50` | `rose-400` / `rose-950/60` | `-` prefix + `ArrowUpRight` / `AlertCircle` |
| **Near Budget Limit (80%–100%)** | `amber-700` / `amber-500` bar | `amber-400` | `AlertTriangle` + `Near limit` label |
| **Transfer (Neutral)** | `stone-700` | `stone-300` | `ArrowLeftRight` + `From → To` |

### Category Swatch Palette (`src/utils/icons.ts`)
Categories select from 10 calibrated swatches rendered at `100%` foreground stroke and `10%` (`${colour}1A`) squircle icon background:
- `#0D9488` (Teal), `#0284C7` (Sky), `#2563EB` (Blue), `#7C3AED` (Violet), `#DB2777` (Pink)
- `#DC2626` (Red), `#EA580C` (Orange), `#D97706` (Amber), `#16A34A` (Green), `#475569` (Slate)

---

## 3. Typography & Numeric Discipline

Three intentional font families loaded via Google Fonts (`index.html`):

| Role | Font Family | CSS Class | Usage |
| :--- | :--- | :--- | :--- |
| **Display & Brand** | `Fraunces` (600, 700) | `.font-display` | `BudgetBeacon` wordmark, page titles, Dashboard welcome headline, Auth hero headline |
| **UI & Body Prose** | `Plus Jakarta Sans` (400, 500, 600, 700) | Root `html` font | Navigation, form labels, buttons, transaction descriptions, empty states |
| **Ledger & Numbers** | `JetBrains Mono` (500, 600, 700) | `.font-ledger` + `.tabular-nums` | All currency amounts, KPI figures, Safe-to-Spend value, percentages, budget counts |

### Typographic Rules
- **No orphan headline words:** Hero and welcome headlines apply `text-balance`.
- **Clean unboxed metadata:** Dates, categories, and accounts render as inline text separated by middots (`Food · GPay / UPI · Today`) rather than pill badges.
- **Single-line controls:** Buttons, navigation links, and segmented tabs use `whitespace-nowrap shrink-0` (or `truncate` where dynamic).

---

## 4. Spatial System, Elevation & Motifs

- **Spacing Scale:** Built on Tailwind's `4px` / `8px` grid (`gap-4` / `gap-6` between cards, `p-4` / `p-5` / `p-6` inside cards, `max-w-6xl` main content container).
- **Radius Discipline:**
  - Outer cards & desktop modals: `rounded-2xl` (`16px`)
  - Mobile bottom sheets: `rounded-t-3xl` (`24px` top corners)
  - Inner buttons, inputs, nav rows, squircle icons: `rounded-xl` (`12px`)
  - Segmented tab inner items & small buttons: `rounded-lg` (`8px`)
- **Single-Elevation Depth:**
  - Standard cards (`variant="default"`) use crisp 1px borders and subtle paper shadow without nested bordered boxes inside cards.
  - `.banknote-border` adds elevated ledger depth for focal passbook cards (Auth card, Profile passbook card, Budgets/Reports net highlight).
  - `.mint-gold-border` and `BanknoteCornerFiligree` + `GuillocheWavePattern` create the signature currency-note aesthetic on the Dashboard hero card.
  - `.ledger-rule` creates perforated cheque-stub horizontal dividers in sidebar footers and budget card summaries.

---

## 5. Layout & Responsive Shell (`src/components/AppShell.tsx`)

| Breakpoint | Navigation Pattern | Sticky / Fixed Chrome Budget |
| :--- | :--- | :--- |
| **Mobile (`< 768px`, tested down to `360px`)** | Sticky `52px` top header (`BudgetBeacon` lockup + theme toggle + Profile avatar) + fixed `64px` 5-tab bottom navigation bar with active top indicator pill (`Dashboard`, `Transactions`, `Budgets`, `Reports`, `Settings`) + `56px` Floating `+` button (`bottom-20 right-4`) | Combined header + bottom nav stay compact (`<= 15%` viewport height) with `pb-32` main scroll clearance and `pb-safe` inset support |
| **Desktop (`>= 768px`)** | Sticky `256px` (`md:w-64`) left sidebar (`BudgetBeacon` header + theme toggle, full-width `+ Add entry` primary CTA, 5 vertical nav links, perforated `.ledger-rule` divider, left-corner `ProfileMenu`) + `max-w-6xl` fluid content canvas + `bottom-7 right-7` Floating `+` button | Zero horizontal scrolling across all viewports |

---

## 6. Component Inventory

| Component | File | Purpose & Key Variants |
| :--- | :--- | :--- |
| **AppShell** | `src/components/AppShell.tsx` | Responsive sidebar/bottom-bar shell, theme toggle, FAB, Toast host |
| **Button** | `src/components/Button.tsx` | `primary`, `secondary`, `ghost`, `danger`; sizes `sm` (`38px`), `md` (`44px`), `lg` (`48px`) |
| **Card** | `src/components/Card.tsx` | `default`, `banknote`, `mint` (hero navy); optional `filigree` brackets; `padding` `none`–`lg` |
| **MoneyVisuals** | `src/components/MoneyVisuals.tsx` | `RupeeMintSeal` (`teal`/`gold`), `BanknoteCornerFiligree`, `GuillocheWavePattern`, `CoinStackIllustration` |
| **Input / Select** | `src/components/Input.tsx` | Accessible `44px` height controls with label, inline hint/error, optional prefix (`₹`) |
| **SheetModal** | `src/components/SheetModal.tsx` | Bottom sheet with grab handle on mobile, centered dialog on desktop, Escape & backdrop dismiss |
| **ProgressBar** | `src/components/ProgressBar.tsx` | Gradient progress track (`normal`, `warning`, `over`) + status icon/text + tabular `%` |
| **CategoryChip** | `src/components/CategoryChip.tsx` | Interactive selector button or static squircle icon + label |
| **TransactionAmount** | `src/components/TransactionAmount.tsx` | Semantic signed amount with directional icon in `font-ledger` |
| **MonthSwitcher** | `src/components/MonthSwitcher.tsx` | Period stepper (`< November 2026 >`) with quick jump to current period |
| **ProfileMenu** | `src/components/ProfileMenu.tsx` | Left-corner sidebar / mobile header popover showing identity, cloud/local sync status, live counts, theme switch, and logout |
| **EmptyState** | `src/components/EmptyState.tsx` | Dashed banknote-bordered guidance card with clear next action CTA |
| **Toast** | `src/components/Toast.tsx` | Floating `role="status"` bar supporting timed Undo actions on delete |

---

## 7. Screen Blueprints

1. **Auth (`/login` — `AuthPage.tsx`):** Two-column editorial split pairing BudgetBeacon's value proposition on the left with a banknote-filigree `Log in` / `Sign up` passbook card on the right (Google Auth + `Continue without account (local only)`).
2. **Onboarding (`OnboardingFlow.tsx`):** Centered `max-w-xl` card with a 3-segment visual progress bar (`Currency` → `Accounts & opening balances` → `Monthly budgets`) plus one-click `Load sample data` and `Skip setup`.
3. **Dashboard (`/` — `DashboardPage.tsx`):**
   - **Welcome Header:** Personalized time-of-day greeting (`Good morning, <FirstName>` or `Good morning — welcome to BudgetBeacon` via `src/logic/greeting.ts`) + contextual budget status subtitle + `MonthSwitcher`.
   - **Hero Treasury Card:** `Safe to spend per day`, remaining budget total, days left in period, inline `Budget pace` bar (`% used`), and high-contrast `+ Add expense` button.
   - **KPI Trio:** `Total balance`, `Income this period` (with net cashflow subtext), and `Spent this period` (with savings rate subtext).
   - **Detail Grid (5 / 7 split on desktop):** `Accounts` & `Top budgets` on the left; `Recent entries` on the right.
4. **Transactions (`/transactions` — `TransactionsPage.tsx`):** Unified search/type/category/account/date filter card above date-grouped transaction ledgers with daily income/expense totals and `44px` edit/delete actions.
5. **Budgets (`/budgets` — `BudgetsPage.tsx`):** 3-card period budget summary strip, 2-column category budget cards with progress bars and `Spent / Limit / Left` ledger footers, `Copy last month`, and quick-add grid for unbudgeted categories.
6. **Reports (`/reports` — `ReportsPage.tsx`):** Date range picker with `Current period` / `30d` / `90d` presets, range summary KPIs, category Donut chart with centered total overlay & proportional breakdown bars, 6-period Income vs Expense bar chart, and CSV export.
7. **Settings (`/settings` — `SettingsPage.tsx`):** Currency, custom month start day, Light/Dark theme switch, Account/Recurring/Category management with safe archive/reassignment modals, JSON backup/restore, CSV export, sample data toggle, and confirmed reset.
8. **Profile (`/profile` — `ProfilePage.tsx`):** Passbook identity card with cloud/local sync indicator, editable display name, quick record counters, section filter tabs, and complete read/edit access to all saved user data.

---

## 8. Accessibility & Interaction Standards

- **Touch Targets:** Interactive buttons, icon triggers, nav links, and form controls enforce `min-h-[44px]` / `min-w-[44px]` on mobile (`min-h-[38px]` for compact desktop utility buttons).
- **Focus Management:** All interactive controls render `focus-visible:ring-2` (`blue-600` light / `blue-400` dark) with background offset.
- **Keyboard & Screen Readers:** Native `<button>`, `<nav>`, `<main>`, `<header>`, `<aside>`, labeled `<input>` / `<select>`, `role="dialog"`, `role="tablist"`, `role="progressbar"`, and descriptive `aria-label`s (e.g., `Edit <title>`, `Delete <title>`).
- **Motion:** Transitions settle within `150ms`–`300ms` using compositor-friendly properties (`colors`, `opacity`, `transform`).
