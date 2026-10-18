/**
 * MarkdownUI Presets & Test Cases
 * 
 * Curated test suites representing standard valid architectural patterns
 * as well as negative test cases triggering schema and divergence rules.
 */

export const PRESETS = [
  {
    id: "kpi-dashboard",
    name: "Executive KPI Dashboard (Valid)",
    category: "Valid Architecture",
    description: "Multi-card responsive grid with metric delta capsules, single-line group shortcuts, and action buttons.",
    content: `# Executive Revenue Telemetry

::: grid
::: card
### $128,450 {+14.2%}
**Monthly Recurring Revenue**
[View Telemetry](action:viewRevenue){primary}
:::

::: card
### 14,280 {+8.5%}
**Active Subscriptions**
+1,120 net new this month
:::

::: card
### 1.18% {-0.4% good}
**Customer Churn**
Lowest in 12 months
:::
:::

---

### Dense Metric Tiles

::: grid
::: neutralCard ### $120k | **MRR Target** | [Details](action:viewTarget)
::: neutralCard ### 99.98% {neutral} | **SLA Uptime** | Global Edge
::: positiveCard ### 42ms {-18ms good} | **P99 Latency** | Optimized
:::
`
  },
  {
    id: "form-validation",
    name: "Interactive Form & Cascading Rules (Valid)",
    category: "Valid Architecture",
    description: "Complex form inputs with cascading validation rules, cross-field password checks, and scoped submit.",
    content: `# Developer Onboarding Form

::: card
### Account Credentials

??? fullName "Full Name" placeholder="Jane Doe" required
??? workEmail: email "Work Email" placeholder="jane@company.com" required

??? password
typeOf: password
label: Master Password
placeholder: At least 8 characters
secure: true
required: Password is required.
rule: length < 8 -> "Password must be at least 8 characters."
???

??? confirmPassword
typeOf: password
label: Confirm Master Password
placeholder: Re-enter your password
secure: true
required: Please confirm your password.
rule: confirmPassword != password -> "Passwords do not match."
???

??? role "Engineering Role" options=["Frontend", "Backend", "Architecture", "DevOps"] singleSelection
??? enable2FA "Enable Hardware 2FA Security Key" toggle default=true

---

[Submit Application](submit: onboardingForm(fullName, workEmail, password)){primary}
:::
`
  },
  {
    id: "dynamic-loops",
    name: "Data State & Loop Expansion (Valid)",
    category: "Valid Architecture",
    description: "Reactive state definitions (@key), array loop templates (~~~), and $loop.* token metadata.",
    content: `@members([
  {"id": "john", "name": "John Architect", "role": "Staff"},
  {"id": "jane", "name": "Jane Engineer", "role": "Principal"},
  {"id": "alex", "name": "Alex Designer", "role": "Lead"}
])

# Team Roster ({{members.length}} Members)

~~~ members as member
::: card
### {{member.name}}
- **Role:** {{member.role}}
- **Record Position:** #{{$loop.index1}} of {{$loop.count}}
- **Even Index:** {{$loop.isEven}}
:::
~~~
`
  },
  {
    id: "modal-panels",
    name: "Alert & ActionSheet Panels (Valid)",
    category: "Valid Architecture",
    description: "Defined panels (>>>) with alert/actionSheet presentation, button role mapping, and triggers.",
    content: `# Security Center

[Delete Account](open-panel:confirmDelete){destructive}
[Manage Detents](open-panel:detentSheet){secondary}

>>> confirmDelete
title: Permanent Deletion
displayMode: alert
---
Are you sure you want to delete your workspace? All cloud assets will be permanently unlinked.

!!! deleteBtn
trigger: action:purgeData
style: destructive
---
Delete Everything
!!!

!!! cancelBtn
trigger: dismiss
style: ghost
---
Keep Workspace
!!!
>>>

>>> detentSheet
title: Workspace Preferences
displayMode: sheet
detents: medium, large
---
Customize your workspace layout and sync intervals.
>>>
`
  },
  {
    id: "gfm-divergences",
    name: "CommonMark & GFM Divergences Suite (Violations)",
    category: "Divergence Checks",
    description: "Triggers all 5 strict MarkdownUI divergence rules (+ lists, 1) lists, inline images, loose tables, - - - dividers).",
    content: `# CommonMark Migration Test

### Divergence 1: Unordered list using plus symbol
+ Item with plus symbol (reserved for underline and compound containers)
+ Another item with plus

### Divergence 2: Ordered list with parenthesis
1) First step with parenthesis format
2) Second step with parenthesis format

### Divergence 3: Inline image in paragraph text
Welcome to our platform! Check out our badge: ![Badge](https://example.com/badge.png) in this sentence.

### Divergence 4: Table without strict outer pipes
Feature | Status | Priority
Auth | Stable | High
Cache | Beta | Medium

### Divergence 5: Spaced divider
- - -

End of migration document.
`
  },
  {
    id: "unbalanced-fences",
    name: "Unbalanced Fences & Broken Stacks (Violations)",
    category: "Syntax Errors",
    description: "Demonstrates linter diagnostics for unclosed containers, unclosed conditionals, and unmatched closing fences.",
    content: `# Malformed Container Hierarchy

::: card
### Header Inside Card
Some introductory text.

||| isFeatureActive
::: row
[Action One](action:act1){primary}
// Notice: missing closing ::: for row

::: neutralCard
### Nested Card
Text content.
:::

// Notice: missing closing ||| for conditional
// Notice: missing closing ::: for outer card

:::
`
  },
  {
    id: "schema-violations",
    name: "Forbidden Attributes & Deprecated Tokens (Violations)",
    category: "Schema Violations",
    description: "Triggers forbidden layout knobs (columns/spacing), invalid compound types, deprecated loop tokens, and duplicate IDs.",
    content: `# Anti-Pattern Validation

::: grid
columns: 3
spacing: 24
### Grid with manual knobs
Manual columns and spacing are strictly forbidden by MarkdownUI design.
:::

::: badStyle+unknownLayout
### Invalid Compound Container
Left must be container style, right must be layout style.
:::

??? username "Username" text
??? username "Username Duplicate" text

~~~ dataset as item
- Position: {{_index}} of {{_count}}
~~~
`
  },
  {
    id: "compound-skeletons",
    name: "Compound Containers & Loading Skeletons (Valid)",
    category: "Valid Architecture",
    description: "Demonstrates compound style+layout (::: card+row) and shimmer placeholders (::: card+skeleton).",
    content: `# Loading Shimmer & Compound Flex Layouts

<!-- Card with horizontal row flex in a single fence -->
::: card+row
??? taskName placeholder="New feature..." text
[Add Task](action:addTask){primary}
:::

<!-- Loading Shimmer with automatic fallback -->
::: card+skeleton if:!isLoading
### {{ order.id }}
Shipped via {{ order.carrier }}
[Track Package](action:trackOrder){primary}
:::

<!-- Flow chip container -->
::: positiveCard+flow
[React](action:f1){ghost}
[Swift](action:f2){ghost}
[TypeScript](action:f3){ghost}
[Python](action:f4){ghost}
:::
`
  }
];
