/**
 * A-MarkdownUI Editor - Master Application Controller
 * 
 * Features:
 * - Real-time auto-preview on editor typing
 * - CodeMirror 5 Code Editor with native Expand/Collapse (Code Folding)
 * - Schema-Tree-driven Folding Synchronization (Tree <-> Editor <-> Preview)
 * - Custom A-MarkdownUI Schema Fold Helper (Headings, Containers, Panels, Loops, Inputs, Actions)
 * - Diagnostics linting & one-click Auto-Fix remediation
 */

import { MarkdownUIParser } from "./parser.js";
import { MarkdownUIValidator } from "./validator.js";
import { AutoFixEngine } from "./autofix.js";
import { MarkdownUIPreview } from "./preview.js";
import { SCHEMA_DEFINITIONS } from "./schema.js";
import { PRESETS } from "./presets.js";

const DEFAULT_SOURCE = `# A-MarkdownUI Editor

::: card
### Getting Started
Welcome! Type or paste your A-MarkdownUI syntax here.
To start a group, type \`:::\` — it will automatically show auto-completion for archetypes and insert the closing syntax!

[Explore Actions](action:demo){primary}
:::
`;

// --- MarkdownUI Comprehensive Autocomplete Syntax Specifications ---

// 1. All 29 Container Archetypes + Compound Layouts + Autonomous Flow
export const CONTAINER_ARCHETYPES = [
  { name: "card", desc: "Elevated card container with rounded border and padding", icon: "🎴", category: "container", categoryName: "Container" },
  { name: "row", desc: "Horizontal flex row layout for side-by-side elements", icon: "↔️", category: "container", categoryName: "Container" },
  { name: "column", desc: "Vertical flex column stack", icon: "↕️", category: "container", categoryName: "Container" },
  { name: "grid", desc: "Auto-responsive multi-column grid layout", icon: "⊞", category: "container", categoryName: "Container" },
  { name: "neutralCard", desc: "Neutral KPI metric card (for stats/tiles)", icon: "🏷️", category: "container", categoryName: "Container" },
  { name: "positiveCard", desc: "Success metric card with positive accent", icon: "🟢", category: "container", categoryName: "Container" },
  { name: "negativeCard", desc: "Alert/danger card with warning accent", icon: "🔴", category: "container", categoryName: "Container" },
  { name: "hero", desc: "Prominent full-width hero highlight banner", icon: "🌟", category: "container", categoryName: "Container" },
  { name: "skeleton", desc: "Pulsing shimmer loading placeholder", icon: "⏳", category: "container", categoryName: "Container" },
  { name: "tableview", desc: "Structured inset grouped list container", icon: "📊", category: "container", categoryName: "Container" },
  { name: "list", desc: "Vertical item list container", icon: "📑", category: "container", categoryName: "Container" },
  { name: "flow", desc: "Fluid wrapping chip/tag layout", icon: "🌊", category: "container", categoryName: "Container" },
  { name: "carousel", desc: "Interactive horizontal sliding card track", icon: "🎠", category: "container", categoryName: "Container" },
  { name: "chart", desc: "Interactive chart data container", icon: "📈", category: "container", categoryName: "Container" },
  { name: "barChart", desc: "Vertical bar chart container", icon: "📊", category: "container", categoryName: "Container" },
  { name: "horizontalBarChart", desc: "Horizontal bar chart container", icon: "📊", category: "container", categoryName: "Container" },
  { name: "lineChart", desc: "Trend line chart container", icon: "📉", category: "container", categoryName: "Container" },
  { name: "areaChart", desc: "Area filled trend chart container", icon: "📈", category: "container", categoryName: "Container" },
  { name: "scatterChart", desc: "Scatter plot distribution chart", icon: "⁘", category: "container", categoryName: "Container" },
  { name: "pointChart", desc: "Point plot chart container", icon: "📍", category: "container", categoryName: "Container" },
  { name: "pieChart", desc: "Pie/donut distribution chart container", icon: "🥧", category: "container", categoryName: "Container" },
  { name: "donutChart", desc: "Donut proportion chart container", icon: "🍩", category: "container", categoryName: "Container" },
  { name: "progressChart", desc: "Target vs actual progress chart container", icon: "🎯", category: "container", categoryName: "Container" },
  { name: "progress", desc: "Progress gauge / status indicator container", icon: "🔋", category: "container", categoryName: "Container" },
  { name: "liveContent", desc: "Reactive real-time streaming data container", icon: "⚡", category: "container", categoryName: "Container" },
  { name: "live", desc: "Live updating component container", icon: "⚡", category: "container", categoryName: "Container" },
  { name: "plain", desc: "Unstyled grouping wrapper", icon: "📦", category: "container", categoryName: "Container" },
  { name: "spacer", desc: "Vertical layout breathing space", icon: "↕️", category: "container", categoryName: "Container" },
  { name: "auto", desc: "Autonomous adaptive flow container", icon: "✨", category: "container", categoryName: "Container" },
  { name: "card+row", desc: "Compound: Card with horizontal row flex", icon: "🧩", category: "container", categoryName: "Compound" },
  { name: "card+grid", desc: "Compound: Card with responsive grid", icon: "🧩", category: "container", categoryName: "Compound" },
  { name: "card+flow", desc: "Compound: Card with fluid wrapping tags", icon: "🧩", category: "container", categoryName: "Compound" },
  { name: "card+carousel", desc: "Compound: Card with swipeable carousel track", icon: "🧩", category: "container", categoryName: "Compound" },
  { name: "card+skeleton", desc: "Compound: Card with loading shimmer state", icon: "🧩", category: "container", categoryName: "Compound" },
  { name: "hero+row", desc: "Compound: Hero banner with horizontal layout", icon: "🧩", category: "container", categoryName: "Compound" },
  { name: "hero+grid", desc: "Compound: Hero banner with grid layout", icon: "🧩", category: "container", categoryName: "Compound" }
];

// 2. All 15 Form Input Types + Multi-line Input Block
export const FORM_INPUT_TEMPLATES = [
  { name: "text", label: "text", text: '??? text "Full Name" placeholder="Jane Doe" required', desc: "Single-line text input field", icon: "📝", category: "input", categoryName: "Input" },
  { name: "email", label: "email", text: '??? email "Work Email" placeholder="you@company.com" required', desc: "Email input field with RFC validation", icon: "✉️", category: "input", categoryName: "Input" },
  { name: "password", label: "password", text: '??? password "Create Password" secure required', desc: "Secure masked password input field", icon: "🔒", category: "input", categoryName: "Input" },
  { name: "number", label: "number", text: '??? number "Quantity" min=1 max=99 default=1', desc: "Numeric stepper input with min/max bounds", icon: "🔢", category: "input", categoryName: "Input" },
  { name: "phone", label: "phone", text: '??? phone "Phone Number" placeholder="+1 (555) 000-0000"', desc: "Telephone number input with formatting", icon: "📞", category: "input", categoryName: "Input" },
  { name: "toggle", label: "toggle", text: '??? toggle "Push Notifications" default=true', desc: "Binary toggle switch component", icon: "🔘", category: "input", categoryName: "Input" },
  { name: "slider", label: "slider", text: '??? slider "Volume" min=0 max=100 step=5 default=50', desc: "Continuous or stepped range slider", icon: "🎚️", category: "input", categoryName: "Input" },
  { name: "segmented", label: "segmented", text: '??? segmented "Billing Cycle" options=["Monthly", "Annually"] default="Monthly"', desc: "Segmented multi-option tab control", icon: "🔲", category: "input", categoryName: "Input" },
  { name: "datepicker", label: "datepicker", text: '??? datepicker "Appointment Date" style=graphical min=today', desc: "Calendar date picker control", icon: "📅", category: "input", categoryName: "Input" },
  { name: "date", label: "date", text: '??? date "Birth Date"', desc: "Compact date input", icon: "📆", category: "input", categoryName: "Input" },
  { name: "textarea", label: "textarea", text: '??? textarea "Feedback" lines=4 placeholder="Enter comments..."', desc: "Multi-line expandable textarea", icon: "📋", category: "input", categoryName: "Input" },
  { name: "singleSelection", label: "singleSelection", text: '??? singleSelection "Choose Plan" options=["Basic", "Pro", "Enterprise"]', desc: "Single choice radio selection list", icon: "⭕", category: "input", categoryName: "Input" },
  { name: "selections", label: "selections", text: '??? selections "Interests" options=["Design", "Code", "Music"]', desc: "Multi-select checkbox list", icon: "☑️", category: "input", categoryName: "Input" },
  { name: "searchablePicker", label: "searchablePicker", text: '??? searchablePicker "Country" options=["US", "CA", "UK", "DE", "FR"]', desc: "Searchable dropdown picker list", icon: "🔍", category: "input", categoryName: "Input" },
  { name: "progress", label: "progress", text: '??? progress "Upload Progress" value=60 total=100', desc: "Standalone progress bar component", icon: "⏳", category: "input", categoryName: "Input" },
  {
    name: "password (multi-line)",
    label: "password (multi-line)",
    isBlock: true,
    block: `??? password\nlabel: Password\nsecure: true\nrequired: true\nrule: minLength(8) -> "Must be at least 8 characters"\n???`,
    desc: "Multi-line field with cascading validation rules",
    icon: "📑",
    category: "input",
    categoryName: "Input Block"
  }
];

// 3. Action Schemes & Button Links
export const ACTION_SCHEMES = [
  { name: "action:<name>", label: "action:<name>", text: "action:demo", desc: "Standard custom action trigger", icon: "⚡", category: "action", categoryName: "Action" },
  { name: "action:save", label: "action:save", text: "action:save", desc: "Save / submit changes", icon: "💾", category: "action", categoryName: "Action" },
  { name: "action:cancel", label: "action:cancel", text: "action:cancel", desc: "Cancel current operation", icon: "❌", category: "action", categoryName: "Action" },
  { name: "action:delete", label: "action:delete", text: "action:delete", desc: "Destructive delete action", icon: "🗑️", category: "action", categoryName: "Action" },
  { name: "action:set:<var>=<val>", label: "action:set:<var>=<val>", text: "action:set:step=2", desc: "Set state variable to a value", icon: "🎯", category: "action", categoryName: "Action" },
  { name: "action:toggle:<var>", label: "action:toggle:<var>", text: "action:toggle:isDark", desc: "Toggle boolean state variable", icon: "🔄", category: "action", categoryName: "Action" },
  { name: "action:clear:<var>", label: "action:clear:<var>", text: "action:clear:searchQuery", desc: "Reset / clear state variable", icon: "🧹", category: "action", categoryName: "Action" },
  { name: "action:open-panel:<id>", label: "action:open-panel:<id>", text: "action:open-panel:detailsSheet", desc: "Open modal sheet or panel", icon: "🗂️", category: "action", categoryName: "Action" },
  { name: "action:panel:close", label: "action:panel:close", text: "action:panel:close", desc: "Dismiss open panel or modal", icon: "✕", category: "action", categoryName: "Action" },
  { name: "submit:<form>(fields)", label: "submit:<form>(fields)", text: "submit: loginForm(email, password)", desc: "Trigger form submission with validation", icon: "🚀", category: "action", categoryName: "Action" },
  { name: "open-url:<url>", label: "open-url:<url>", text: "open-url:https://", desc: "Open external URL in browser", icon: "🔗", category: "action", categoryName: "Action" },
  { name: "event:<name>", label: "event:<name>", text: "event:buttonClicked", desc: "Emit custom analytics event", icon: "📡", category: "action", categoryName: "Action" }
];

// 4. Button Style Modifiers
export const BUTTON_STYLES = [
  { name: "primary", label: "{primary}", text: "{primary}", desc: "High-prominence primary filled CTA button", icon: "🔵", category: "style", categoryName: "Style" },
  { name: "secondary", label: "{secondary}", text: "{secondary}", desc: "Secondary bordered action button", icon: "⚪", category: "style", categoryName: "Style" },
  { name: "ghost", label: "{ghost}", text: "{ghost}", desc: "Borderless lightweight subtle button", icon: "👻", category: "style", categoryName: "Style" },
  { name: "destructive", label: "{destructive}", text: "{destructive}", desc: "Red alert / danger action button", icon: "🔴", category: "style", categoryName: "Style" },
  { name: "outline", label: "{outline}", text: "{outline}", desc: "Outlined transparent button variant", icon: "🔲", category: "style", categoryName: "Style" },
  { name: "tinted", label: "{tinted}", text: "{tinted}", desc: "Subtle tinted color background button", icon: "🎨", category: "style", categoryName: "Style" },
  { name: "chevron", label: "{chevron}", text: "{chevron}", desc: "Navigation button with trailing chevron", icon: "›", category: "style", categoryName: "Style" },
  { name: "cell", label: "{cell}", text: "{cell}", desc: "Inset grouped list cell row", icon: "📑", category: "style", categoryName: "Style" },
  { name: "cell, icon: gear", label: "{cell, icon: gear}", text: "{cell, icon: gear}", desc: "List cell row with SF Symbol icon", icon: "⚙️", category: "style", categoryName: "Style" },
  { name: "plain", label: "{plain}", text: "{plain}", desc: "Unstyled inline interactive link", icon: "🔗", category: "style", categoryName: "Style" },
  { name: "processing", label: "{processing}", text: "{processing}", desc: "Animated loading / spinner state button", icon: "⏳", category: "style", categoryName: "Style" }
];

// 5. Action Blocks (!!!)
export const ACTION_BLOCK_TEMPLATES = [
  {
    name: "submitBtn",
    label: "!!! submit button block",
    desc: "Multi-line action button with trigger and style",
    icon: "⚡",
    category: "action",
    categoryName: "Action Block",
    block: `!!! submitBtn\ntrigger: set: step = 2; event: formSubmitted\nstyle: primary\n---\nProceed to Checkout →\n!!!`
  },
  {
    name: "trackEventBtn",
    label: "!!! analytics event button",
    desc: "Action block triggering custom telemetry events",
    icon: "📡",
    category: "action",
    categoryName: "Action Block",
    block: `!!! trackBtn\ntrigger: event: userEngagement\nstyle: secondary\n---\nLearn More\n!!!`
  }
];

// 6. Conditional Views (|||)
export const CONDITIONAL_TEMPLATES = [
  {
    name: "||| @isLoggedIn",
    label: "||| @condition",
    desc: "Conditional visibility block with else branch",
    icon: "🔀",
    category: "cond",
    categoryName: "Condition",
    block: `||| @isLoggedIn\n### Welcome back!\nelse:\n### Please Sign In\n|||`
  },
  {
    name: "||| switch",
    label: "||| switch @var",
    desc: "Reactive multi-state pattern matching switch",
    icon: "🔀",
    category: "cond",
    categoryName: "Switch",
    block: `||| switch @orderState\ncase processing:\n  ⏳ Connecting to payment gateway...\ncase completed:\n  ✅ Order confirmed!\ndefault:\n  Unknown status.\n|||`
  },
  {
    name: "||| @items.length > 0",
    label: "||| array check",
    desc: "Non-empty array condition with fallback",
    icon: "🔀",
    category: "cond",
    categoryName: "Condition",
    block: `||| @items.length > 0\n::: list\n~~~ @items as item\n- {{item.title}}\n~~~\n:::\nelse:\n*No items found.*\n|||`
  }
];

// 7. Slide-out Panels (>>>)
export const PANEL_TEMPLATES = [
  {
    name: "sheet",
    label: ">>> sheet (slide-out)",
    desc: "Slide-out bottom sheet panel presentation",
    icon: "🗂️",
    category: "panel",
    categoryName: "Panel",
    block: `>>> detailsSheet title="Item Details" displayMode=sheet\n### Details\nFull specifications and product information.\n\n[Close](action:panel:close){secondary}\n>>>`
  },
  {
    name: "modal",
    label: ">>> modal (dialog)",
    desc: "Centered modal confirmation dialog",
    icon: "🪟",
    category: "panel",
    categoryName: "Panel",
    block: `>>> confirmModal title="Confirm Action" displayMode=modal\nAre you sure you want to proceed with this action?\n\n[Confirm](action:confirm){destructive} [Cancel](action:panel:close){ghost}\n>>>`
  },
  {
    name: "alert",
    label: ">>> alert (dialog)",
    desc: "Native alert prompt presentation",
    icon: "⚠️",
    category: "panel",
    categoryName: "Panel",
    block: `>>> alertBox title="Notice" displayMode=alert\nImportant account notification.\n\n[OK](action:panel:close){primary}\n>>>`
  },
  {
    name: "actionSheet",
    label: ">>> actionSheet (menu)",
    desc: "Mobile-style contextual action sheet menu",
    icon: "📋",
    category: "panel",
    categoryName: "Panel",
    block: `>>> shareSheet title="Share Options" displayMode=actionSheet\n[Copy Link](action:copy){secondary}\n[Send via Email](action:email){secondary}\n[Cancel](action:panel:close){ghost}\n>>>`
  }
];

// 8. Accordions (^^^)
export const ACCORDION_TEMPLATES = [
  {
    name: "faqSection",
    label: "^^^ faqSection",
    desc: "Collapsible FAQ accordion list",
    icon: "📂",
    category: "accordion",
    categoryName: "Accordion",
    block: `^^^ faqSection\n**How do I get started?**\nvvv\nFollow the instructions in the quick start guide to complete setup.\n^^^`
  },
  {
    name: "settingsGroup",
    label: "^^^ settingsGroup",
    desc: "Collapsible settings accordion group",
    icon: "⚙️",
    category: "accordion",
    categoryName: "Accordion",
    block: `^^^ settingsGroup\n**Notification Preferences**\nvvv\nConfigure push, email, and SMS notifications in your account settings.\n^^^`
  }
];

// 9. Data Loops (~~~)
export const LOOP_TEMPLATES = [
  {
    name: "itemsLoop",
    label: "~~~ @items as item",
    desc: "Iterate over an array of items",
    icon: "🔁",
    category: "loop",
    categoryName: "Loop",
    block: `~~~ @items as item\n- **{{item.title}}** — {{item.price | currency}}\n~~~`
  },
  {
    name: "numberedLoop",
    label: "~~~ @products as prod (indexed)",
    desc: "Loop with $loop.index1 and $loop.count",
    icon: "🔢",
    category: "loop",
    categoryName: "Loop",
    block: `~~~ @products as prod\n1. {{prod.name}} (Rank #{{$loop.index1}} of {{$loop.count}})\n~~~`
  },
  {
    name: "tagFlowLoop",
    label: "::: flow loop tags",
    desc: "Loop tags into interactive action buttons inside flow container",
    icon: "🌊",
    category: "loop",
    categoryName: "Loop",
    block: `::: flow\n~~~ @tags as tag\n[Explore Tag](action:filter){secondary}\n~~~\n:::`
  }
];

// 10. State Declarations (@)
export const STATE_TEMPLATES = [
  { name: "title", label: '@title("Dashboard")', text: '@title("Dashboard")', desc: "String state declaration", icon: "🔤", category: "state", categoryName: "State" },
  { name: "count", label: "@count(0)", text: "@count(0)", desc: "Numeric state declaration", icon: "🔢", category: "state", categoryName: "State" },
  { name: "isLoggedIn", label: "@isLoggedIn(false)", text: "@isLoggedIn(false)", desc: "Boolean state flag", icon: "🔘", category: "state", categoryName: "State" },
  { name: "items", label: "@items([...])", text: '@items([ { "id": 1, "name": "Item 1" } ])', desc: "Array state collection", icon: "📚", category: "state", categoryName: "State" },
  { name: "user", label: "@user({...})", text: '@user({ "name": "Jane", "isPro": true })', desc: "Object state record", icon: "📦", category: "state", categoryName: "State" },
  { name: "price", label: "@price(49.99)", text: "@price(49.99)", desc: "Float currency state variable", icon: "💲", category: "state", categoryName: "State" },
  { name: "step", label: "@step(1)", text: "@step(1)", desc: "Multi-step wizard index", icon: "🪜", category: "state", categoryName: "State" },
  { name: "isDark", label: "@isDark(true)", text: "@isDark(true)", desc: "Theme toggle boolean state", icon: "🌙", category: "state", categoryName: "State" }
];

// 11. Interpolation Variables & Filters
export const INTERPOLATION_VARS = [
  { name: "@user.name", label: "{{@user.name}}", text: "@user.name", desc: "Live user name state property", icon: "👤", category: "interp", categoryName: "Variable" },
  { name: "@count", label: "{{@count}}", text: "@count", desc: "Live counter state variable", icon: "🔢", category: "interp", categoryName: "Variable" },
  { name: "@price", label: "{{@price}}", text: "@price", desc: "Currency float state variable", icon: "💲", category: "interp", categoryName: "Variable" },
  { name: "@isLoggedIn", label: "{{@isLoggedIn}}", text: "@isLoggedIn", desc: "Boolean status state flag", icon: "🔘", category: "interp", categoryName: "Variable" },
  { name: "$loop.index", label: "{{$loop.index}}", text: "$loop.index", desc: "Zero-based loop position (0, 1, 2...)", icon: "🔢", category: "loop", categoryName: "Loop Meta" },
  { name: "$loop.index1", label: "{{$loop.index1}}", text: "$loop.index1", desc: "One-based loop position (1, 2, 3...)", icon: "🔢", category: "loop", categoryName: "Loop Meta" },
  { name: "$loop.count", label: "{{$loop.count}}", text: "$loop.count", desc: "Total items in current loop", icon: "📊", category: "loop", categoryName: "Loop Meta" },
  { name: "$loop.isFirst", label: "{{$loop.isFirst}}", text: "$loop.isFirst", desc: "Boolean: true on first iteration", icon: "🏁", category: "loop", categoryName: "Loop Meta" },
  { name: "$loop.isLast", label: "{{$loop.isLast}}", text: "$loop.isLast", desc: "Boolean: true on last iteration", icon: "🛑", category: "loop", categoryName: "Loop Meta" },
  { name: "$loop.isEven", label: "{{$loop.isEven}}", text: "$loop.isEven", desc: "Boolean: true on even index", icon: "⚖️", category: "loop", categoryName: "Loop Meta" },
  { name: "$loop.isOdd", label: "{{$loop.isOdd}}", text: "$loop.isOdd", desc: "Boolean: true on odd index", icon: "⚖️", category: "loop", categoryName: "Loop Meta" }
];

export const INTERPOLATION_FILTERS = [
  { name: "capitalize", label: "| capitalize", text: "capitalize", desc: "Capitalize string (Title Case)", icon: "🔤", category: "interp", categoryName: "Filter" },
  { name: "currency", label: "| currency", text: "currency", desc: "Format number as currency: $49.99", icon: "💲", category: "interp", categoryName: "Filter" },
  { name: "number", label: "| number", text: "number", desc: "Locale number formatting: 1,250", icon: "🔢", category: "interp", categoryName: "Filter" },
  { name: "percent", label: "| percent", text: "percent", desc: "Percentage format: 85%", icon: "%", category: "interp", categoryName: "Filter" },
  { name: "phone", label: "| phone", text: "phone", desc: "Format phone number: (555) 123-4567", icon: "📞", category: "interp", categoryName: "Filter" },
  { name: "relativeTime", label: "| relativeTime", text: "relativeTime", desc: "Live relative ticker: 2m ago", icon: "🕒", category: "interp", categoryName: "Filter" },
  { name: "relative", label: "| relative", text: "relative", desc: "Live relative ticker alias: 2m ago", icon: "🕒", category: "interp", categoryName: "Filter" },
  { name: "countdown", label: "| countdown", text: "countdown", desc: "Live countdown timer: 04:59", icon: "⏳", category: "interp", categoryName: "Filter" },
  { name: "date", label: "| date", text: "date", desc: "Formatted date string: Sep 6, 2026", icon: "📅", category: "interp", categoryName: "Filter" },
  { name: "date-short", label: "| date-short", text: "date-short", desc: "Short date format: 9/6/26", icon: "📅", category: "interp", categoryName: "Filter" },
  { name: "date-long", label: "| date-long", text: "date-long", desc: "Long date format: September 6, 2026", icon: "📅", category: "interp", categoryName: "Filter" },
  { name: "date-time", label: "| date-time", text: "date-time", desc: "Date and time: Sep 6, 2026 at 12:00 PM", icon: "📅", category: "interp", categoryName: "Filter" },
  { name: "time", label: "| time", text: "time", desc: "Formatted time string: 10:30 AM", icon: "⏰", category: "interp", categoryName: "Filter" },
  { name: "uppercase", label: "| uppercase", text: "uppercase", desc: "Convert string to UPPERCASE", icon: "🔠", category: "interp", categoryName: "Filter" },
  { name: "lowercase", label: "| lowercase", text: "lowercase", desc: "Convert string to lowercase", icon: "🔡", category: "interp", categoryName: "Filter" },
  { name: "initials", label: "| initials", text: "initials", desc: "Extract name initials: JD", icon: "👤", category: "interp", categoryName: "Filter" },
  { name: "list", label: "| list", text: "list", desc: "Format array as readable English list", icon: "📜", category: "interp", categoryName: "Filter" }
];

// 12. Global Quick Launcher Snippets (Ctrl+Space or empty line /)
export const GLOBAL_SNIPPETS = [
  { name: "card", label: "::: card", desc: "Elevated card container with rounded border", icon: "🎴", category: "snippet", categoryName: "Container", isBlock: true, fence: ":::", block: `::: card\n### Card Title\nAdd your content here.\n:::` },
  { name: "row", label: "::: row", desc: "Horizontal flex row layout for side-by-side elements", icon: "↔️", category: "snippet", categoryName: "Layout", isBlock: true, fence: ":::", block: `::: row\n[Button 1](action:one){secondary}\n[Button 2](action:two){primary}\n:::` },
  { name: "grid", label: "::: grid", desc: "Auto-responsive multi-column grid layout", icon: "⊞", category: "snippet", categoryName: "Layout", isBlock: true, fence: ":::", block: `::: grid\n::: card\nItem 1\n:::\n::: card\nItem 2\n:::\n:::` },
  { name: "hero", label: "::: hero", desc: "Prominent full-width hero highlight banner", icon: "🌟", category: "snippet", categoryName: "Container", isBlock: true, fence: ":::", block: `::: hero\n# Welcome to MarkdownUI\nBuild reactive native UIs with pure markdown.\n:::` },
  { name: "tableview", label: "::: tableview", desc: "Structured inset grouped list container", icon: "📊", category: "snippet", categoryName: "Container", isBlock: true, fence: ":::", block: `::: tableview\n[General Settings](action:general){cell}\n[Privacy & Security](action:privacy){cell}\n:::` },
  { name: "button", label: "[Button](action:demo){primary}", desc: "Primary CTA action button", icon: "🔵", category: "snippet", categoryName: "Action", text: `[Click Me](action:demo){primary}` },
  { name: "textInput", label: '??? text "Label"', desc: "Single-line text input field", icon: "📝", category: "snippet", categoryName: "Input", text: `??? text "Full Name" placeholder="Jane Doe" required` },
  { name: "emailInput", label: '??? email "Label"', desc: "Email input field with validation", icon: "✉️", category: "snippet", categoryName: "Input", text: `??? email "Email Address" placeholder="name@example.com" required` },
  { name: "toggleInput", label: '??? toggle "Label"', desc: "Binary toggle switch control", icon: "🔘", category: "snippet", categoryName: "Input", text: `??? toggle "Enable Notifications" default=true` },
  { name: "conditional", label: "||| @condition", desc: "Conditional visibility view with else branch", icon: "🔀", category: "snippet", categoryName: "Logic", isBlock: true, fence: "|||", block: `||| @isLoggedIn\n### Welcome back!\nelse:\n### Please Sign In\n|||` },
  { name: "panel", label: ">>> detailsSheet", desc: "Slide-out sheet presentation panel", icon: "🗂️", category: "snippet", categoryName: "Panel", isBlock: true, fence: ">>>", block: `>>> detailsSheet title="Item Details" displayMode=sheet\n### Details\nFull specifications.\n\n[Close](action:panel:close){secondary}\n>>>` },
  { name: "accordion", label: "^^^ faqSection", desc: "Collapsible FAQ accordion", icon: "📂", category: "snippet", categoryName: "Accordion", isBlock: true, fence: "^^^", block: `^^^ faqSection\n**How do I get started?**\nvvv\nFollow the instructions in the quick start guide to complete setup.\n^^^` },
  { name: "loop", label: "~~~ @items as item", desc: "Reactive data loop over array", icon: "🔁", category: "snippet", categoryName: "Loop", isBlock: true, fence: "~~~", block: `~~~ @items as item\n- **{{item.title}}** — {{item.price | currency}}\n~~~` },
  { name: "state", label: "@count(0)", desc: "Reactive numeric state variable", icon: "🔢", category: "snippet", categoryName: "State", text: `@count(0)` },
  { name: "table", label: "| Column 1 | Column 2 |", desc: "Strictly enclosed 2-column MarkdownUI table", icon: "📋", category: "snippet", categoryName: "Table", text: `| Feature | Status |\n| :--- | :--- |\n| Autocomplete | Supported |\n| Live Preview | Active |` },
  { name: "divider", label: "---", desc: "Horizontal rule divider", icon: "➖", category: "snippet", categoryName: "Divider", text: `---` }
];

export const GROUP_ARCHETYPES = CONTAINER_ARCHETYPES;

class MarkdownUIStudioApp {
  constructor() {
    this.parser = new MarkdownUIParser();
    this.validator = new MarkdownUIValidator();

    this.source = DEFAULT_SOURCE;
    // Pre-parse so AST and collapsibleMap are immediately available on line 1
    this.astResult = this.parser.parse(this.source);
    this.diagnostics = [];
    this.counts = { total: 0, errors: 0, warnings: 0, info: 0, divergences: 0 };
    
    // Collapsed sections set (by sectionId or startLine)
    this.collapsedSections = new Set();
    this.activeView = "split"; // "split" | "editor" | "preview"
    this.activeFilter = "all";
    this.searchQuery = "";
    this.treeSearchQuery = "";
    this.isDarkTheme = true;

    this.cm = null;
    this.debounceTimer = null;

    this.initElements();
    this.initCodeMirror();
    this.initSplitter();
    this.initHorizontalSplitter();
    this.initPreviewDiagnosticsSplitter();
    this.bindEvents();

    this.runFullPipeline(true);
  }

  initElements() {
    // Navbar controls
    this.themeToggleBtn = document.getElementById("themeToggleBtn");
    this.autoFixAllBtn = document.getElementById("autoFixAllBtn");
    this.clearEditorBtn = document.getElementById("clearEditorBtn");
    this.navStatusDot = document.getElementById("navStatusDot");
    this.navStatusText = document.getElementById("navStatusText");
    this.presetSelect = document.getElementById("presetSelect");

    // Section 1: Editor
    this.editorPane = document.getElementById("editorPane");
    this.editorSection = document.getElementById("editorSection");
    this.editorContainer = document.getElementById("editorContainer");
    this.editorTextarea = document.getElementById("editorTextarea");
    this.cursorPositionEl = document.getElementById("cursorPosition");
    this.lineCountEl = document.getElementById("lineCount");
    this.charCountEl = document.getElementById("charCount");
    this.foldedCountEl = document.getElementById("foldedCount");
    this.editorCollapseAllBtn = document.getElementById("editorCollapseAllBtn");
    this.editorExpandAllBtn = document.getElementById("editorExpandAllBtn");
    this.editorOutlineSplitter = document.getElementById("editorOutlineSplitter");

    // Section 2: Schema Outline
    this.schemaOutlinePane = document.getElementById("schemaOutlinePane");
    this.schemaTreeContainer = document.getElementById("schemaTreeContainer");
    this.treeSectionCount = document.getElementById("treeSectionCount");
    this.treeSearchInput = document.getElementById("treeSearchInput");
    this.expandAllSectionsBtn = document.getElementById("expandAllSectionsBtn");
    this.collapseAllSectionsBtn = document.getElementById("collapseAllSectionsBtn");

    // Center divider
    this.mainWorkspace = document.getElementById("mainWorkspace");
    this.workspaceSplitter = document.getElementById("workspaceSplitter");

    // Section 3: Preview
    this.previewPane = document.getElementById("previewPane");
    this.previewSection = document.getElementById("previewSection");
    this.previewContainer = document.getElementById("previewContainer");
    this.previewDiagnosticsSplitter = document.getElementById("previewDiagnosticsSplitter");
    this.previewThemeSelect = document.getElementById("previewThemeSelect");
    this.previewActionToast = document.getElementById("previewActionToast");
    this.viewportButtons = document.querySelectorAll(".btn-viewport");

    // Section 4: Validator
    this.previewDiagnosticsPane = document.getElementById("previewDiagnosticsPane");
    this.filterButtons = document.querySelectorAll(".filter-chip");
    this.diagSearchInput = document.getElementById("diagSearchInput");
    this.diagnosticsListEl = document.getElementById("diagnosticsList");
    this.countTotal = document.getElementById("countTotal");
    this.countErrors = document.getElementById("countErrors");
    this.countWarnings = document.getElementById("countWarnings");
    this.chipAllCount = document.getElementById("chipAllCount");

    // Toast
    this.toastEl = document.getElementById("toast");

    this.initPresetSelect();
  }

  initPresetSelect() {
    if (!this.presetSelect || !Array.isArray(PRESETS)) return;
    const categories = {};
    PRESETS.forEach(p => {
      const cat = p.category || "General";
      if (!categories[cat]) categories[cat] = [];
      categories[cat].push(p);
    });
    for (const [catName, list] of Object.entries(categories)) {
      const group = document.createElement("optgroup");
      group.label = catName;
      list.forEach(p => {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = p.name;
        group.appendChild(opt);
      });
      this.presetSelect.appendChild(group);
    }
  }

  /**
   * Evaluates the fold range for any given line in the editor.
   * Leverages both the Schema AST collapsible map and instant lexical parsing.
   */
  findFoldRange(cm, start) {
    const currentLine = cm.getLine(start.line) || "";
    const trimmed = currentLine.trim();

    // Headers must NEVER be part of expand/collapse in the editor
    if (/^#{1,6}\s+/.test(trimmed)) {
      return null;
    }

    const lineNum = start.line + 1; // 1-indexed line

    // 1. Primary: Use precise Schema AST collapsible map (groups, actions, conditionals, inputs)
    const sec = this.astResult?.collapsibleMap?.get(lineNum);
    if (sec && sec.canCollapse && sec.endLine > sec.startLine) {
      const endLineIdx = sec.endLine - 1;
      const endLineLen = (cm.getLine(endLineIdx) || "").length;
      return {
        from: window.CodeMirror.Pos(start.line, currentLine.length),
        to: window.CodeMirror.Pos(endLineIdx, endLineLen)
      };
    }

    // 2. Immediate Lexical Fallback ONLY for schema constructs:
    // Groups (:::), Actions (!!!), Conditional Views (|||), Input Elements (???), Panels (>>>), Accordions (^^^), Loops (~~~)
    const blockSpecs = [
      { prefix: ":::", close: ":::", isBlock: (t) => t.startsWith(":::") && t.length > 3 && !t.includes("|") },
      { prefix: "!!!", close: "!!!", isBlock: (t) => t.startsWith("!!!") && t.length > 3 },
      { prefix: "|||", close: "|||", isBlock: (t) => t.startsWith("|||") && t.length > 3 },
      { prefix: "???", close: "???", isBlock: (t) => t.startsWith("???") && t.length > 3 && !t.includes('"') },
      { prefix: ">>>", close: ">>>", isBlock: (t) => t.startsWith(">>>") && t.length > 3 },
      { prefix: "^^^", close: "^^^", isBlock: (t) => t.startsWith("^^^") && t.length > 3 },
      { prefix: "~~~", close: "~~~", isBlock: (t) => t.startsWith("~~~") && t.length > 3 }
    ];

    for (const b of blockSpecs) {
      if (b.isBlock(trimmed)) {
        let depth = 0;
        const lastLine = cm.lastLine();
        for (let i = start.line + 1; i <= lastLine; i++) {
          const l = (cm.getLine(i) || "").trim();
          if (b.isBlock(l)) {
            depth++;
          } else if (l === b.close) {
            if (depth === 0) {
              return {
                from: window.CodeMirror.Pos(start.line, currentLine.length),
                to: window.CodeMirror.Pos(i, (cm.getLine(i) || "").length)
              };
            }
            depth--;
          }
        }
      }
    }

    return null;
  }

  /**
   * Creates an interactive, clickable folded marker pill in the editor.
   */
  createFoldWidget(from, to) {
    const count = to.line - from.line;
    const badge = document.createElement("span");
    badge.className = "cm-fold-marker-pill";
    badge.setAttribute("title", `Click to expand ${count} collapsed lines (or press Ctrl+Q / Cmd+Q)`);
    badge.innerHTML = `
      <span class="fold-pill-icon">⊞</span>
      <span class="fold-pill-count">${count} lines</span>
      <span class="fold-pill-action">Expand ▾</span>
    `;
    return badge;
  }

  /**
   * Initializes CodeMirror 5 with full expand/collapse code folding.
   */
  initCodeMirror() {
    if (!window.CodeMirror) {
      console.error("CodeMirror is not loaded.");
      return;
    }

    const foldHelper = (cm, start) => this.findFoldRange(cm, start);

    // Register our fold helper for both 'markdown' and 'markdownui'
    window.CodeMirror.registerHelper("fold", "markdown", foldHelper);
    window.CodeMirror.registerHelper("fold", "markdownui", foldHelper);

    this.cm = window.CodeMirror.fromTextArea(this.editorTextarea, {
      value: this.source,
      mode: "markdown",
      theme: "dracula",
      lineNumbers: true,
      lineWrapping: true,
      foldGutter: {
        rangeFinder: foldHelper
      },
      gutters: ["CodeMirror-linenumbers", "CodeMirror-foldgutter"],
      foldOptions: {
        rangeFinder: foldHelper,
        widget: (from, to) => this.createFoldWidget(from, to)
      },
      extraKeys: {
        "Ctrl-Q": (cm) => { cm.foldCode(cm.getCursor()); },
        "Cmd-Q": (cm) => { cm.foldCode(cm.getCursor()); },
        "Ctrl-Space": (cm) => this.triggerMarkdownUIHint(cm),
        "Cmd-Space": (cm) => this.triggerMarkdownUIHint(cm)
      }
    });

    this.cm.setValue(this.source);

    // Auto-completion & Auto-closing when typing group syntax
    this.cm.on("inputRead", (cm, changeObj) => {
      this.handleInputRead(cm, changeObj);
    });

    // CodeMirror typing -> Automatic Live Preview
    this.cm.on("change", () => {
      this.source = this.cm.getValue();
      this.updateStats();
      clearTimeout(this.debounceTimer);
      this.debounceTimer = setTimeout(() => {
        this.runFullPipeline(false);
      }, 50);
    });

    // Cursor position tracking
    this.cm.on("cursorActivity", () => {
      const pos = this.cm.getCursor();
      this.cursorPositionEl.textContent = `Ln ${pos.line + 1}, Col ${pos.ch + 1}`;
    });

    // Code folding events from editor gutter or widgets
    this.cm.on("fold", (cm, from, to) => {
      const startLine = from.line + 1;
      const sec = this.astResult?.collapsibleMap?.get(startLine);
      if (sec) {
        this.collapsedSections.add(sec.id);
        this.collapsedSections.add(String(startLine));
      }
      this.renderSchemaTree();
      this.refreshFoldGutter();
      this.updateStats();
    });

    this.cm.on("unfold", (cm, from, to) => {
      const startLine = from.line + 1;
      const sec = this.astResult?.collapsibleMap?.get(startLine);
      if (sec) {
        this.collapsedSections.delete(sec.id);
        this.collapsedSections.delete(String(startLine));
      }
      this.renderSchemaTree();
      this.refreshFoldGutter();
      this.updateStats();
    });
  }

  toggleFoldAtCursor() {
    if (!this.cm) return;
    this.cm.foldCode(this.cm.getCursor());
    this.renderSchemaTree();
    this.refreshFoldGutter();
    this.updateStats();
  }

  bindEvents() {
    // 1. Clear Editor Button
    if (this.clearEditorBtn) {
      this.clearEditorBtn.addEventListener("click", () => {
        this.source = "";
        this.cm.setValue("");
        this.runFullPipeline(true);
        this.showToast("Editor cleared");
      });
    }

    // 3. Schema Outline Global Collapse & Expand in Editor
    if (this.expandAllSectionsBtn) {
      this.expandAllSectionsBtn.addEventListener("click", () => this.expandAllInEditor());
    }
    if (this.collapseAllSectionsBtn) {
      this.collapseAllSectionsBtn.addEventListener("click", () => this.collapseAllInEditor());
    }

    // 3b. Dedicated Code Editor Header Expand/Collapse Actions
    if (this.editorCollapseAllBtn) {
      this.editorCollapseAllBtn.addEventListener("click", () => this.collapseAllInEditor());
    }
    if (this.editorExpandAllBtn) {
      this.editorExpandAllBtn.addEventListener("click", () => this.expandAllInEditor());
    }

    // 4. Schema Outline Search Filter
    if (this.treeSearchInput) {
      this.treeSearchInput.addEventListener("input", (e) => {
        this.treeSearchQuery = e.target.value.toLowerCase().trim();
        this.renderSchemaTree();
      });
    }

    // 5. Auto-Fix All
    if (this.autoFixAllBtn) {
      this.autoFixAllBtn.addEventListener("click", () => {
        const fixed = AutoFixEngine.fixAll(this.source, this.diagnostics);
        if (fixed !== this.source) {
          this.source = fixed;
          this.cm.setValue(this.source);
          this.runFullPipeline(true);
          this.showToast("Applied all automatic fixes!");
        } else {
          this.showToast("No auto-fixable issues found.");
        }
      });
    }

    // 6. Theme Toggle
    if (this.themeToggleBtn) {
      this.themeToggleBtn.addEventListener("click", () => {
        this.isDarkTheme = !this.isDarkTheme;
        document.body.classList.toggle("theme-light", !this.isDarkTheme);
        this.cm.setOption("theme", this.isDarkTheme ? "dracula" : "default");
        MarkdownUIPreview.setTheme(this.isDarkTheme);
        this.themeToggleBtn.innerHTML = this.isDarkTheme 
          ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`
          : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;
      });
    }

    // 7. Template & Preset Switcher
    if (this.presetSelect) {
      this.presetSelect.addEventListener("change", (e) => {
        const pId = e.target.value;
        const preset = PRESETS.find(p => p.id === pId);
        if (preset) {
          this.source = preset.content;
          this.cm.setValue(this.source);
          this.runFullPipeline(true);
          this.showToast(`Loaded: ${preset.name}`);
        }
      });
    }

    // 8. Preview Theme Preset Switcher (Cyberpunk Dark, Default Indigo, Fintech Emerald, etc.)
    if (this.previewThemeSelect) {
      this.previewThemeSelect.addEventListener("change", (e) => {
        const themeKey = e.target.value;
        MarkdownUIPreview.setPreset(themeKey);
        this.showToast(`Theme preset: ${themeKey}`);
      });
    }

    // 9. Preview Viewport Width Switcher (Desktop 100%, Tablet 768px, Mobile 375px)
    if (this.viewportButtons) {
      this.viewportButtons.forEach(btn => {
        btn.addEventListener("click", () => {
          this.viewportButtons.forEach(b => b.classList.remove("active"));
          btn.classList.add("active");
          const width = btn.getAttribute("data-width") || "100%";
          MarkdownUIPreview.setViewportWidth(width);
        });
      });
    }

    // 12. Filter Chips
    this.filterButtons.forEach(btn => {
      btn.addEventListener("click", () => {
        this.filterButtons.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        this.activeFilter = btn.dataset.filter;
        this.renderDiagnosticsList();
      });
    });

    this.diagSearchInput.addEventListener("input", (e) => {
      this.searchQuery = e.target.value.toLowerCase().trim();
      this.renderDiagnosticsList();
    });
  }

  collapseAllInEditor() {
    if (!this.cm || !this.astResult || !this.astResult.sections) return;
    const foldNodes = (nodes) => {
      for (const n of nodes) {
        if (n.canCollapse) {
          const pos = window.CodeMirror.Pos(n.startLine - 1, 0);
          this.cm.foldCode(pos, null, "fold");
          this.collapsedSections.add(n.id);
          this.collapsedSections.add(String(n.startLine));
        }
        if (n.children && n.children.length > 0) foldNodes(n.children);
      }
    };
    foldNodes(this.astResult.sections);
    this.renderSchemaTree();
    this.updateStats();
    this.showToast("Collapsed all groups, actions, conditionals & inputs");
  }

  expandAllInEditor() {
    if (!this.cm || !this.astResult || !this.astResult.sections) return;
    const unfoldNodes = (nodes) => {
      for (const n of nodes) {
        if (n.canCollapse) {
          const pos = window.CodeMirror.Pos(n.startLine - 1, 0);
          this.cm.foldCode(pos, null, "unfold");
          this.collapsedSections.delete(n.id);
          this.collapsedSections.delete(String(n.startLine));
        }
        if (n.children && n.children.length > 0) unfoldNodes(n.children);
      }
    };
    unfoldNodes(this.astResult.sections);
    this.collapsedSections.clear();
    this.renderSchemaTree();
    this.updateStats();
    this.showToast("Expanded all groups, actions, conditionals & inputs");
  }

  toggleOutline(force) {
    this.isOutlineCollapsed = (typeof force === "boolean") ? !force : !this.isOutlineCollapsed;
    document.body.classList.toggle("outline-collapsed", this.isOutlineCollapsed);
    if (this.outlineToggleIcon) {
      this.outlineToggleIcon.textContent = this.isOutlineCollapsed ? "▲" : "▼";
    }
    if (this.isOutlineCollapsed) {
      this.editorSection.style.height = "100%";
      this.editorSection.style.flex = "1 1 100%";
    } else {
      const savedHeight = localStorage.getItem("markdownui_editor_height");
      if (savedHeight) {
        this.setEditorHeight(parseFloat(savedHeight));
      } else {
        this.resetHorizontalSplit();
      }
    }
    setTimeout(() => this.cm?.refresh(), 100);
  }

  /**
   * Initializes interactive draggable horizontal splitter between Editor (top) and Schema Outline (bottom).
   * Supports mouse dragging, touch dragging, double-click to reset, keyboard navigation, and localStorage persistence.
   */
  initHorizontalSplitter() {
    if (!this.editorOutlineSplitter || !this.editorSection || !this.editorPane) return;

    let isDragging = false;
    let startY = 0;
    let startHeight = 0;

    // Restore saved height from localStorage if valid
    try {
      const savedHeight = localStorage.getItem("markdownui_editor_height");
      if (savedHeight) {
        const parsed = parseFloat(savedHeight);
        if (!isNaN(parsed) && parsed >= 100) {
          this.setEditorHeight(parsed);
        }
      }
    } catch (e) {}

    const onStart = (clientY) => {
      if (this.isOutlineCollapsed) return;
      isDragging = true;
      startY = clientY;
      startHeight = this.editorSection.getBoundingClientRect().height;
      document.body.classList.add("is-resizing-v");
    };

    const onMove = (clientY) => {
      if (!isDragging) return;
      const paneRect = this.editorPane.getBoundingClientRect();
      const minHeight = 120;
      const maxHeight = paneRect.height - 70; // outline header + margin
      
      const delta = clientY - startY;
      let newHeight = startHeight + delta;
      
      if (newHeight < minHeight) newHeight = minHeight;
      if (newHeight > maxHeight) newHeight = maxHeight;

      this.setEditorHeight(newHeight);
    };

    const onEnd = () => {
      if (!isDragging) return;
      isDragging = false;
      document.body.classList.remove("is-resizing-v");
      this.cm?.refresh();
      const currentHeight = this.editorSection.getBoundingClientRect().height;
      try {
        localStorage.setItem("markdownui_editor_height", currentHeight);
      } catch (e) {}
    };

    // Mouse events
    this.editorOutlineSplitter.addEventListener("mousedown", (e) => {
      e.preventDefault();
      onStart(e.clientY);
    });

    window.addEventListener("mousemove", (e) => {
      if (isDragging) {
        e.preventDefault();
        onMove(e.clientY);
      }
    });

    window.addEventListener("mouseup", () => {
      if (isDragging) onEnd();
    });

    // Touch events
    this.editorOutlineSplitter.addEventListener("touchstart", (e) => {
      if (e.touches && e.touches[0]) {
        onStart(e.touches[0].clientY);
      }
    }, { passive: true });

    window.addEventListener("touchmove", (e) => {
      if (isDragging && e.touches && e.touches[0]) {
        onMove(e.touches[0].clientY);
      }
    }, { passive: true });

    window.addEventListener("touchend", () => {
      if (isDragging) onEnd();
    });

    // Double-click to reset 65% / 35%
    this.editorOutlineSplitter.addEventListener("dblclick", () => {
      this.resetHorizontalSplit();
    });

    // Keyboard accessibility for horizontal splitter
    this.editorOutlineSplitter.addEventListener("keydown", (e) => {
      if (this.isOutlineCollapsed) return;
      const currentHeight = this.editorSection.getBoundingClientRect().height;
      if (e.key === "ArrowUp") {
        e.preventDefault();
        this.setEditorHeight(currentHeight - 25);
        this.cm?.refresh();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        this.setEditorHeight(currentHeight + 25);
        this.cm?.refresh();
      } else if (e.key === "Home" || e.key === "Enter") {
        e.preventDefault();
        this.resetHorizontalSplit();
      }
    });

    // Window resize listener to keep vertical proportions clamped
    window.addEventListener("resize", () => {
      if (!this.isOutlineCollapsed && this.editorPane && this.editorSection) {
        const paneRect = this.editorPane.getBoundingClientRect();
        const currentHeight = this.editorSection.getBoundingClientRect().height;
        const maxHeight = paneRect.height - 70;
        if (currentHeight > maxHeight && maxHeight > 120) {
          this.setEditorHeight(maxHeight);
        }
        this.cm?.refresh();
      }
    });
  }

  setEditorHeight(heightPx) {
    if (!this.editorSection) return;
    this.editorSection.style.height = `${heightPx}px`;
    this.editorSection.style.flex = `0 0 ${heightPx}px`;
    if (this.schemaOutlinePane) {
      this.schemaOutlinePane.style.flex = "1 1 0%";
    }
    requestAnimationFrame(() => this.cm?.refresh());
  }

  resetHorizontalSplit() {
    if (!this.editorSection) return;
    this.editorSection.style.height = "65%";
    this.editorSection.style.flex = "0 0 65%";
    if (this.schemaOutlinePane) {
      this.schemaOutlinePane.style.flex = "1 1 0%";
    }
    try {
      localStorage.removeItem("markdownui_editor_height");
    } catch (e) {}
    this.cm?.refresh();
    this.showToast("Editor / Outline split reset to 65% / 35%");
  }

  /**
   * Initializes interactive draggable splitter between Editor (left) and Live Preview (right).
   * Supports mouse dragging, touch dragging, double-click to reset 50/50, keyboard arrows, and localStorage persistence.
   */
  initSplitter() {
    if (!this.workspaceSplitter || !this.mainWorkspace || !this.editorPane) return;

    let isDragging = false;
    let startX = 0;
    let startWidth = 0;

    // Restore saved width from localStorage if valid
    try {
      const savedWidth = localStorage.getItem("markdownui_editor_width");
      if (savedWidth) {
        const parsed = parseFloat(savedWidth);
        if (!isNaN(parsed) && parsed >= 200) {
          this.setEditorWidth(parsed);
        }
      }
    } catch (e) {}

    const onStart = (clientX) => {
      if (this.activeView !== "split") return;
      isDragging = true;
      startX = clientX;
      startWidth = this.editorPane.getBoundingClientRect().width;
      document.body.classList.add("is-resizing");
    };

    const onMove = (clientX) => {
      if (!isDragging) return;
      const workspaceRect = this.mainWorkspace.getBoundingClientRect();
      const minWidth = 240;
      const maxWidth = workspaceRect.width - minWidth;
      
      const delta = clientX - startX;
      let newWidth = startWidth + delta;
      
      if (newWidth < minWidth) newWidth = minWidth;
      if (newWidth > maxWidth) newWidth = maxWidth;

      this.setEditorWidth(newWidth);
    };

    const onEnd = () => {
      if (!isDragging) return;
      isDragging = false;
      document.body.classList.remove("is-resizing");
      this.cm?.refresh();
      const currentWidth = this.editorPane.getBoundingClientRect().width;
      try {
        localStorage.setItem("markdownui_editor_width", currentWidth);
      } catch (e) {}
    };

    // Mouse events
    this.workspaceSplitter.addEventListener("mousedown", (e) => {
      e.preventDefault();
      onStart(e.clientX);
    });

    window.addEventListener("mousemove", (e) => {
      if (isDragging) {
        e.preventDefault();
        onMove(e.clientX);
      }
    });

    window.addEventListener("mouseup", () => {
      if (isDragging) onEnd();
    });

    // Touch events for tablet/mobile
    this.workspaceSplitter.addEventListener("touchstart", (e) => {
      if (e.touches && e.touches[0]) {
        onStart(e.touches[0].clientX);
      }
    }, { passive: true });

    window.addEventListener("touchmove", (e) => {
      if (isDragging && e.touches && e.touches[0]) {
        onMove(e.touches[0].clientX);
      }
    }, { passive: true });

    window.addEventListener("touchend", () => {
      if (isDragging) onEnd();
    });

    // Double-click to reset 50/50 split
    this.workspaceSplitter.addEventListener("dblclick", () => {
      this.resetSplit();
    });

    // Keyboard accessibility for splitter
    this.workspaceSplitter.addEventListener("keydown", (e) => {
      if (this.activeView !== "split") return;
      const currentWidth = this.editorPane.getBoundingClientRect().width;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        this.setEditorWidth(currentWidth - 30);
        this.cm?.refresh();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        this.setEditorWidth(currentWidth + 30);
        this.cm?.refresh();
      } else if (e.key === "Home" || e.key === "Enter") {
        e.preventDefault();
        this.resetSplit();
      }
    });

    // Window resize listener to keep layout clamped
    window.addEventListener("resize", () => {
      if (this.activeView === "split") {
        const workspaceRect = this.mainWorkspace.getBoundingClientRect();
        const currentWidth = this.editorPane.getBoundingClientRect().width;
        const minWidth = 240;
        const maxWidth = workspaceRect.width - minWidth;
        if (currentWidth > maxWidth) {
          this.setEditorWidth(maxWidth);
        }
        this.cm?.refresh();
      }
    });
  }

  setEditorWidth(widthPx) {
    if (!this.editorPane) return;
    this.editorPane.style.flex = `0 0 ${widthPx}px`;
    this.editorPane.style.width = `${widthPx}px`;
    if (this.previewPane) {
      this.previewPane.style.flex = "1 1 0%";
    }
    requestAnimationFrame(() => this.cm?.refresh());
  }

  resetSplit() {
    if (!this.editorPane) return;
    this.editorPane.style.flex = "0 0 50%";
    this.editorPane.style.width = "50%";
    if (this.previewPane) {
      this.previewPane.style.flex = "1 1 0%";
    }
    try {
      localStorage.removeItem("markdownui_editor_width");
    } catch (e) {}
    this.cm?.refresh();
    this.showToast("Split reset to 50% / 50%");
  }

  setViewMode(view) {
    this.activeView = view;
    this.viewButtons.forEach(btn => btn.classList.toggle("active", btn.dataset.view === view));

    document.body.classList.remove("layout-split", "layout-editor-only", "layout-preview-only");
    if (view === "split") {
      document.body.classList.add("layout-split");
      try {
        const savedWidth = localStorage.getItem("markdownui_editor_width");
        if (savedWidth) {
          this.setEditorWidth(parseFloat(savedWidth));
        } else {
          this.editorPane.style.flex = "0 0 50%";
          this.editorPane.style.width = "50%";
          if (this.previewPane) this.previewPane.style.flex = "1 1 0%";
        }
      } catch (e) {
        this.editorPane.style.flex = "0 0 50%";
        this.editorPane.style.width = "50%";
      }
    } else if (view === "editor") {
      document.body.classList.add("layout-editor-only");
      this.editorPane.style.flex = "1 1 100%";
      this.editorPane.style.width = "100%";
    } else if (view === "preview") {
      document.body.classList.add("layout-preview-only");
    }
    setTimeout(() => this.cm?.refresh(), 100);
  }

  toggleDiagnosticsPane(force) {
    this.isDiagnosticsCollapsed = (typeof force === "boolean") ? !force : !this.isDiagnosticsCollapsed;
    document.body.classList.toggle("diagnostics-collapsed", this.isDiagnosticsCollapsed);
    if (this.diagToggleIcon) {
      this.diagToggleIcon.textContent = this.isDiagnosticsCollapsed ? "▲" : "▼";
    }
    if (this.isDiagnosticsCollapsed) {
      this.previewSection.style.height = "100%";
      this.previewSection.style.flex = "1 1 100%";
    } else {
      const savedHeight = localStorage.getItem("markdownui_preview_height");
      if (savedHeight) {
        this.setPreviewHeight(parseFloat(savedHeight));
      } else {
        this.resetPreviewDiagnosticsSplit();
      }
    }
  }

  /**
   * Initializes interactive draggable horizontal splitter between Live Preview (top) and Schema Validation (bottom).
   */
  initPreviewDiagnosticsSplitter() {
    if (!this.previewDiagnosticsSplitter || !this.previewSection || !this.previewPane) return;

    let isDragging = false;
    let startY = 0;
    let startHeight = 0;

    // Restore saved height from localStorage if valid
    try {
      const savedHeight = localStorage.getItem("markdownui_preview_height");
      if (savedHeight) {
        const parsed = parseFloat(savedHeight);
        if (!isNaN(parsed) && parsed >= 100) {
          this.setPreviewHeight(parsed);
        }
      }
    } catch (e) {}

    const onStart = (clientY) => {
      if (this.isDiagnosticsCollapsed) return;
      isDragging = true;
      startY = clientY;
      startHeight = this.previewSection.getBoundingClientRect().height;
      document.body.classList.add("is-resizing-v");
    };

    const onMove = (clientY) => {
      if (!isDragging) return;
      const paneRect = this.previewPane.getBoundingClientRect();
      const minHeight = 120;
      const maxHeight = paneRect.height - 70; // diagnostics header
      
      const delta = clientY - startY;
      let newHeight = startHeight + delta;
      
      if (newHeight < minHeight) newHeight = minHeight;
      if (newHeight > maxHeight) newHeight = maxHeight;

      this.setPreviewHeight(newHeight);
    };

    const onEnd = () => {
      if (!isDragging) return;
      isDragging = false;
      document.body.classList.remove("is-resizing-v");
      const currentHeight = this.previewSection.getBoundingClientRect().height;
      try {
        localStorage.setItem("markdownui_preview_height", currentHeight);
      } catch (e) {}
    };

    // Mouse events
    this.previewDiagnosticsSplitter.addEventListener("mousedown", (e) => {
      e.preventDefault();
      onStart(e.clientY);
    });

    window.addEventListener("mousemove", (e) => {
      if (isDragging) {
        e.preventDefault();
        onMove(e.clientY);
      }
    });

    window.addEventListener("mouseup", () => {
      if (isDragging) onEnd();
    });

    // Touch events
    this.previewDiagnosticsSplitter.addEventListener("touchstart", (e) => {
      if (e.touches && e.touches[0]) {
        onStart(e.touches[0].clientY);
      }
    }, { passive: true });

    window.addEventListener("touchmove", (e) => {
      if (isDragging && e.touches && e.touches[0]) {
        onMove(e.touches[0].clientX);
      }
    }, { passive: true });

    window.addEventListener("touchend", () => {
      if (isDragging) onEnd();
    });

    // Double-click to reset 65% / 35%
    this.previewDiagnosticsSplitter.addEventListener("dblclick", () => {
      this.resetPreviewDiagnosticsSplit();
    });

    // Keyboard accessibility
    this.previewDiagnosticsSplitter.addEventListener("keydown", (e) => {
      if (this.isDiagnosticsCollapsed) return;
      const currentHeight = this.previewSection.getBoundingClientRect().height;
      if (e.key === "ArrowUp") {
        e.preventDefault();
        this.setPreviewHeight(currentHeight - 25);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        this.setPreviewHeight(currentHeight + 25);
      } else if (e.key === "Home" || e.key === "Enter") {
        e.preventDefault();
        this.resetPreviewDiagnosticsSplit();
      }
    });

    // Window resize listener
    window.addEventListener("resize", () => {
      if (!this.isDiagnosticsCollapsed && this.previewPane && this.previewSection) {
        const paneRect = this.previewPane.getBoundingClientRect();
        const currentHeight = this.previewSection.getBoundingClientRect().height;
        const maxHeight = paneRect.height - 70;
        if (currentHeight > maxHeight && maxHeight > 120) {
          this.setPreviewHeight(maxHeight);
        }
      }
    });
  }

  setPreviewHeight(heightPx) {
    if (!this.previewSection) return;
    this.previewSection.style.height = `${heightPx}px`;
    this.previewSection.style.flex = `0 0 ${heightPx}px`;
    if (this.previewDiagnosticsPane) {
      this.previewDiagnosticsPane.style.flex = "1 1 0%";
    }
  }

  resetPreviewDiagnosticsSplit() {
    if (!this.previewSection) return;
    this.previewSection.style.height = "65%";
    this.previewSection.style.flex = "0 0 65%";
    if (this.previewDiagnosticsPane) {
      this.previewDiagnosticsPane.style.flex = "1 1 0%";
    }
    try {
      localStorage.removeItem("markdownui_preview_height");
    } catch (e) {}
    this.showToast("Preview / Diagnostics split reset to 65% / 35%");
  }


  /**
   * Helper to render CodeMirror hint item using rich UI badges and icons.
   */
  renderMarkdownUIHint(element, item) {
    const row = document.createElement("div");
    row.className = "cm-hint-row";

    const iconSpan = document.createElement("span");
    iconSpan.className = "cm-hint-icon";
    iconSpan.textContent = item.icon || "⚡";

    const labelSpan = document.createElement("span");
    labelSpan.className = "cm-hint-label";
    labelSpan.textContent = item.label || item.name || item.text;

    const badgeSpan = document.createElement("span");
    badgeSpan.className = `cm-hint-badge cm-hint-badge-${item.category || "container"}`;
    badgeSpan.textContent = item.categoryName || item.category || "UI";

    const descSpan = document.createElement("span");
    descSpan.className = "cm-hint-desc";
    descSpan.textContent = item.desc || "";

    row.appendChild(iconSpan);
    row.appendChild(labelSpan);
    row.appendChild(badgeSpan);
    row.appendChild(descSpan);
    element.appendChild(row);
  }

  /**
   * Triggers CodeMirror auto-completion for all MarkdownUI syntax elements.
   */
  triggerMarkdownUIHint(cm) {
    if (!cm || !window.CodeMirror || !window.CodeMirror.showHint) return;
    if (cm.state.completionActive) return;

    cm.showHint({
      hint: (cmInstance) => this.getMarkdownUIHints(cmInstance),
      completeSingle: false,
      closeOnUnfocus: true
    });
  }

  /**
   * Backward-compatible alias for triggerMarkdownUIHint.
   */
  triggerGroupHint(cm) {
    this.triggerMarkdownUIHint(cm);
  }

  /**
   * Backward-compatible alias for getMarkdownUIHints.
   */
  getGroupHints(cm) {
    return this.getMarkdownUIHints(cm);
  }

  /**
   * Master CodeMirror Hint Provider: Dynamically resolves the editing context
   * and provides contextual completions for ALL MarkdownUI syntax:
   * 1. Interpolation & Filters ({{ ... | ... }})
   * 2. Button Style Modifiers ({...})
   * 3. Action Links & URIs ([...](...)
   * 4. Containers & Archetypes (:::)
   * 5. Form Inputs (???)
   * 6. Action Blocks (!!!)
   * 7. Conditional Views (|||)
   * 8. Slide-out Panels (>>>)
   * 9. Accordions (^^^)
   * 10. Data Loops (~~~)
   * 11. State Declarations (@)
   * 12. Global Quick Launcher (empty line, '/', or Ctrl+Space)
   */
  getMarkdownUIHints(cm) {
    const cur = cm.getCursor();
    const line = cm.getLine(cur.line) || "";
    const lineUpToCursor = line.slice(0, cur.ch);
    const trimmedBefore = lineUpToCursor.trim();
    const indent = (line.match(/^\s*/) || [""])[0];

    const makeHint = (item, startCh, endCh, onInsert) => ({
      text: item.text || item.label || item.name,
      displayText: `${item.icon} ${item.label || item.name} — ${item.desc}`,
      className: `cm-hint-item cm-hint-${item.category}`,
      render: (element) => this.renderMarkdownUIHint(element, item),
      hint: (cmInstance) => {
        if (typeof onInsert === "function") {
          onInsert(cmInstance);
        } else {
          cmInstance.replaceRange(item.text, window.CodeMirror.Pos(cur.line, startCh), window.CodeMirror.Pos(cur.line, endCh));
          cmInstance.focus();
        }
      }
    });

    // 1. Context: Interpolation ({{ ... }})
    const interpMatch = lineUpToCursor.match(/\{\{([^}]*)$/);
    if (interpMatch) {
      const inside = interpMatch[1];
      const pipeIdx = inside.lastIndexOf("|");
      const restOfLine = line.slice(cur.ch);
      const hasCloseBraces = /^\s*\}\}/.test(restOfLine);

      if (pipeIdx !== -1) {
        // Filter context after '|'
        const filterQuery = inside.slice(pipeIdx + 1).trim().toLowerCase();
        const startCh = lineUpToCursor.length - inside.slice(pipeIdx + 1).length;
        const filtered = INTERPOLATION_FILTERS.filter(f =>
          !filterQuery || f.name.toLowerCase().includes(filterQuery) || f.label.toLowerCase().includes(filterQuery)
        );
        if (filtered.length > 0) {
          return {
            list: filtered.map(item => makeHint(item, startCh, cur.ch, (cmInstance) => {
              const insertText = hasCloseBraces ? ` ${item.text}` : ` ${item.text} }}`;
              cmInstance.replaceRange(insertText, window.CodeMirror.Pos(cur.line, startCh), window.CodeMirror.Pos(cur.line, cur.ch));
              const newPos = startCh + insertText.length;
              cmInstance.setCursor({ line: cur.line, ch: newPos });
              cmInstance.focus();
            })),
            from: window.CodeMirror.Pos(cur.line, startCh),
            to: window.CodeMirror.Pos(cur.line, cur.ch)
          };
        }
      } else {
        // Variable or filter context inside {{
        const varQuery = inside.trim().toLowerCase();
        const startCh = lineUpToCursor.length - inside.length;
        const candidates = [...INTERPOLATION_VARS, ...INTERPOLATION_FILTERS];
        const filtered = candidates.filter(v =>
          !varQuery || v.name.toLowerCase().includes(varQuery) || (v.label && v.label.toLowerCase().includes(varQuery))
        );
        if (filtered.length > 0) {
          return {
            list: filtered.map(item => makeHint(item, startCh, cur.ch, (cmInstance) => {
              let insertText = item.text;
              if (item.category === "interp" && item.categoryName === "Filter") {
                insertText = `| ${item.text}`;
              }
              if (!hasCloseBraces) insertText += " }}";
              cmInstance.replaceRange(insertText, window.CodeMirror.Pos(cur.line, startCh), window.CodeMirror.Pos(cur.line, cur.ch));
              const newPos = startCh + insertText.length;
              cmInstance.setCursor({ line: cur.line, ch: newPos });
              cmInstance.focus();
            })),
            from: window.CodeMirror.Pos(cur.line, startCh),
            to: window.CodeMirror.Pos(cur.line, cur.ch)
          };
        }
      }
    }

    // 2. Context: Button Style Modifier ({...}) right after action link
    const styleMatch = lineUpToCursor.match(/(\[[^\]]*\]\([^)]+\))\{([a-zA-Z0-9,_-]*)$/);
    if (styleMatch) {
      const styleQuery = styleMatch[2].toLowerCase();
      const startCh = lineUpToCursor.length - styleQuery.length - 1; // includes '{'
      const restOfLine = line.slice(cur.ch);
      const closeOffset = restOfLine.startsWith("}") ? 1 : 0;
      const filtered = BUTTON_STYLES.filter(s =>
        !styleQuery || s.name.toLowerCase().includes(styleQuery)
      );
      if (filtered.length > 0) {
        return {
          list: filtered.map(item => makeHint(item, startCh, cur.ch + closeOffset, (cmInstance) => {
            cmInstance.replaceRange(item.text, window.CodeMirror.Pos(cur.line, startCh), window.CodeMirror.Pos(cur.line, cur.ch + closeOffset));
            cmInstance.setCursor({ line: cur.line, ch: startCh + item.text.length });
            cmInstance.focus();
          })),
          from: window.CodeMirror.Pos(cur.line, startCh),
          to: window.CodeMirror.Pos(cur.line, cur.ch + closeOffset)
        };
      }
    }

    // 3. Context: Action Link URI ([...](...)
    const actionMatch = lineUpToCursor.match(/\[([^\]]*)\]\(([^)]*)$/);
    if (actionMatch) {
      const actionQuery = actionMatch[2].toLowerCase();
      const startCh = lineUpToCursor.length - actionMatch[2].length;
      const restOfLine = line.slice(cur.ch);
      const hasCloseParen = restOfLine.startsWith(")");
      const filtered = ACTION_SCHEMES.filter(a =>
        !actionQuery || a.name.toLowerCase().includes(actionQuery) || a.text.toLowerCase().includes(actionQuery)
      );
      if (filtered.length > 0) {
        return {
          list: filtered.map(item => makeHint(item, startCh, cur.ch, (cmInstance) => {
            const hasStyleAlready = /\)\{[a-zA-Z0-9,_-]*\}?/.test(restOfLine);
            let insertText = item.text;
            if (!hasCloseParen) {
              insertText += hasStyleAlready ? ")" : "){primary}";
            }
            cmInstance.replaceRange(insertText, window.CodeMirror.Pos(cur.line, startCh), window.CodeMirror.Pos(cur.line, cur.ch));
            cmInstance.setCursor({ line: cur.line, ch: startCh + insertText.length });
            cmInstance.focus();
          })),
          from: window.CodeMirror.Pos(cur.line, startCh),
          to: window.CodeMirror.Pos(cur.line, cur.ch)
        };
      }
    }

    // 4. Context: Containers & Archetypes (:::)
    const groupMatch = lineUpToCursor.match(/^(\s*:::)\s*([a-zA-Z0-9_\-+]*)$/);
    if (groupMatch) {
      const query = groupMatch[2].toLowerCase();
      const startCh = lineUpToCursor.length - query.length;
      const filtered = CONTAINER_ARCHETYPES.filter(item =>
        !query || item.name.toLowerCase().startsWith(query) || item.name.toLowerCase().includes(query)
      );
      if (filtered.length > 0) {
        return {
          list: filtered.map(item => makeHint(item, startCh, cur.ch, (cmInstance) => {
            const hasClosing = this.hasClosingFenceBelow(cmInstance, cur.line, ":::");
            if (!hasClosing) {
              const fullBlock = `${indent}::: ${item.name}\n${indent}\n${indent}:::`;
              cmInstance.replaceRange(fullBlock, window.CodeMirror.Pos(cur.line, 0), window.CodeMirror.Pos(cur.line, line.length));
              cmInstance.setCursor({ line: cur.line + 1, ch: indent.length });
            } else {
              const newHeader = `${indent}::: ${item.name}`;
              cmInstance.replaceRange(newHeader, window.CodeMirror.Pos(cur.line, 0), window.CodeMirror.Pos(cur.line, line.length));
              cmInstance.setCursor({ line: cur.line + 1, ch: indent.length });
            }
            cmInstance.focus();
          })),
          from: window.CodeMirror.Pos(cur.line, startCh),
          to: window.CodeMirror.Pos(cur.line, cur.ch)
        };
      }
    }

    // 5. Context: Form Inputs (???)
    const inputMatch = lineUpToCursor.match(/^(\s*\?\?\?)\s*([a-zA-Z0-9_\-]*)$/);
    if (inputMatch) {
      const query = inputMatch[2].toLowerCase();
      const startCh = lineUpToCursor.length - query.length;
      const filtered = FORM_INPUT_TEMPLATES.filter(item =>
        !query || item.name.toLowerCase().startsWith(query) || item.label.toLowerCase().includes(query)
      );
      if (filtered.length > 0) {
        return {
          list: filtered.map(item => makeHint(item, startCh, cur.ch, (cmInstance) => {
            if (item.isBlock) {
              const hasClosing = this.hasClosingFenceBelow(cmInstance, cur.line, "???");
              const fullBlock = hasClosing 
                ? `${indent}??? password\n${indent}label: Password\n${indent}secure: true\n${indent}required: true\n${indent}rule: minLength(8) -> "Must be at least 8 characters"`
                : `${indent}??? password\n${indent}label: Password\n${indent}secure: true\n${indent}required: true\n${indent}rule: minLength(8) -> "Must be at least 8 characters"\n${indent}???`;
              cmInstance.replaceRange(fullBlock, window.CodeMirror.Pos(cur.line, 0), window.CodeMirror.Pos(cur.line, line.length));
              cmInstance.setCursor({ line: cur.line + 1, ch: indent.length });
            } else {
              const lineText = `${indent}${item.text}`;
              cmInstance.replaceRange(lineText, window.CodeMirror.Pos(cur.line, 0), window.CodeMirror.Pos(cur.line, line.length));
              cmInstance.setCursor({ line: cur.line, ch: lineText.length });
            }
            cmInstance.focus();
          })),
          from: window.CodeMirror.Pos(cur.line, startCh),
          to: window.CodeMirror.Pos(cur.line, cur.ch)
        };
      }
    }

    // 6. Context: Action Blocks (!!!)
    const actionBlockMatch = lineUpToCursor.match(/^(\s*!!!)\s*([a-zA-Z0-9_\-]*)$/);
    if (actionBlockMatch) {
      const query = actionBlockMatch[2].toLowerCase();
      const startCh = lineUpToCursor.length - query.length;
      const filtered = ACTION_BLOCK_TEMPLATES.filter(item =>
        !query || item.name.toLowerCase().includes(query) || item.label.toLowerCase().includes(query)
      );
      if (filtered.length > 0) {
        return {
          list: filtered.map(item => makeHint(item, startCh, cur.ch, (cmInstance) => {
            const hasClosing = this.hasClosingFenceBelow(cmInstance, cur.line, "!!!");
            let block = item.block.split("\n").map(l => indent + l).join("\n");
            if (hasClosing && block.endsWith("\n" + indent + "!!!")) {
              block = block.slice(0, -(indent.length + 4));
            }
            cmInstance.replaceRange(block, window.CodeMirror.Pos(cur.line, 0), window.CodeMirror.Pos(cur.line, line.length));
            cmInstance.setCursor({ line: cur.line + 1, ch: indent.length });
            cmInstance.focus();
          })),
          from: window.CodeMirror.Pos(cur.line, startCh),
          to: window.CodeMirror.Pos(cur.line, cur.ch)
        };
      }
    }

    // 7. Context: Conditional Views (|||)
    const condMatch = lineUpToCursor.match(/^(\s*\|\|\|)\s*([a-zA-Z0-9_@\- ]*)$/);
    if (condMatch) {
      const query = condMatch[2].toLowerCase();
      const startCh = lineUpToCursor.length - query.length;
      const filtered = CONDITIONAL_TEMPLATES.filter(item =>
        !query || item.name.toLowerCase().includes(query) || item.label.toLowerCase().includes(query)
      );
      if (filtered.length > 0) {
        return {
          list: filtered.map(item => makeHint(item, startCh, cur.ch, (cmInstance) => {
            const hasClosing = this.hasClosingFenceBelow(cmInstance, cur.line, "|||");
            let block = item.block.split("\n").map(l => indent + l).join("\n");
            if (hasClosing && block.endsWith("\n" + indent + "|||")) {
              block = block.slice(0, -(indent.length + 4));
            }
            cmInstance.replaceRange(block, window.CodeMirror.Pos(cur.line, 0), window.CodeMirror.Pos(cur.line, line.length));
            cmInstance.setCursor({ line: cur.line + 1, ch: indent.length });
            cmInstance.focus();
          })),
          from: window.CodeMirror.Pos(cur.line, startCh),
          to: window.CodeMirror.Pos(cur.line, cur.ch)
        };
      }
    }

    // 8. Context: Slide-out Panels (>>>)
    const panelMatch = lineUpToCursor.match(/^(\s*>>>)\s*([a-zA-Z0-9_\-]*)$/);
    if (panelMatch) {
      const query = panelMatch[2].toLowerCase();
      const startCh = lineUpToCursor.length - query.length;
      const filtered = PANEL_TEMPLATES.filter(item =>
        !query || item.name.toLowerCase().includes(query) || item.label.toLowerCase().includes(query)
      );
      if (filtered.length > 0) {
        return {
          list: filtered.map(item => makeHint(item, startCh, cur.ch, (cmInstance) => {
            const hasClosing = this.hasClosingFenceBelow(cmInstance, cur.line, ">>>");
            let block = item.block.split("\n").map(l => indent + l).join("\n");
            if (hasClosing && block.endsWith("\n" + indent + ">>>")) {
              block = block.slice(0, -(indent.length + 4));
            }
            cmInstance.replaceRange(block, window.CodeMirror.Pos(cur.line, 0), window.CodeMirror.Pos(cur.line, line.length));
            cmInstance.setCursor({ line: cur.line + 1, ch: indent.length });
            cmInstance.focus();
          })),
          from: window.CodeMirror.Pos(cur.line, startCh),
          to: window.CodeMirror.Pos(cur.line, cur.ch)
        };
      }
    }

    // 9. Context: Accordions (^^^)
    const accMatch = lineUpToCursor.match(/^(\s*\^\^\^)\s*([a-zA-Z0-9_\-]*)$/);
    if (accMatch) {
      const query = accMatch[2].toLowerCase();
      const startCh = lineUpToCursor.length - query.length;
      const filtered = ACCORDION_TEMPLATES.filter(item =>
        !query || item.name.toLowerCase().includes(query) || item.label.toLowerCase().includes(query)
      );
      if (filtered.length > 0) {
        return {
          list: filtered.map(item => makeHint(item, startCh, cur.ch, (cmInstance) => {
            const hasClosing = this.hasClosingFenceBelow(cmInstance, cur.line, "^^^");
            let block = item.block.split("\n").map(l => indent + l).join("\n");
            if (hasClosing && block.endsWith("\n" + indent + "^^^")) {
              block = block.slice(0, -(indent.length + 4));
            }
            cmInstance.replaceRange(block, window.CodeMirror.Pos(cur.line, 0), window.CodeMirror.Pos(cur.line, line.length));
            cmInstance.setCursor({ line: cur.line + 1, ch: indent.length });
            cmInstance.focus();
          })),
          from: window.CodeMirror.Pos(cur.line, startCh),
          to: window.CodeMirror.Pos(cur.line, cur.ch)
        };
      }
    }

    // 10. Context: Data Loops (~~~)
    const loopMatch = lineUpToCursor.match(/^(\s*~~~)\s*([a-zA-Z0-9_@\- ]*)$/);
    if (loopMatch) {
      const query = loopMatch[2].toLowerCase();
      const startCh = lineUpToCursor.length - query.length;
      const filtered = LOOP_TEMPLATES.filter(item =>
        !query || item.name.toLowerCase().includes(query) || item.label.toLowerCase().includes(query)
      );
      if (filtered.length > 0) {
        return {
          list: filtered.map(item => makeHint(item, startCh, cur.ch, (cmInstance) => {
            const hasClosing = this.hasClosingFenceBelow(cmInstance, cur.line, "~~~");
            let block = item.block.split("\n").map(l => indent + l).join("\n");
            if (hasClosing && block.endsWith("\n" + indent + "~~~")) {
              block = block.slice(0, -(indent.length + 4));
            }
            cmInstance.replaceRange(block, window.CodeMirror.Pos(cur.line, 0), window.CodeMirror.Pos(cur.line, line.length));
            cmInstance.setCursor({ line: cur.line + 1, ch: indent.length });
            cmInstance.focus();
          })),
          from: window.CodeMirror.Pos(cur.line, startCh),
          to: window.CodeMirror.Pos(cur.line, cur.ch)
        };
      }
    }

    // 11. Context: State Declarations (@)
    const stateMatch = lineUpToCursor.match(/^(\s*@)([a-zA-Z0-9_\-]*)$/);
    if (stateMatch) {
      const query = stateMatch[2].toLowerCase();
      const startCh = lineUpToCursor.length - query.length;
      const filtered = STATE_TEMPLATES.filter(item =>
        !query || item.name.toLowerCase().startsWith(query) || item.label.toLowerCase().includes(query)
      );
      if (filtered.length > 0) {
        return {
          list: filtered.map(item => makeHint(item, startCh, cur.ch, (cmInstance) => {
            const lineText = `${indent}${item.text}`;
            cmInstance.replaceRange(lineText, window.CodeMirror.Pos(cur.line, 0), window.CodeMirror.Pos(cur.line, line.length));
            cmInstance.setCursor({ line: cur.line, ch: lineText.length });
            cmInstance.focus();
          })),
          from: window.CodeMirror.Pos(cur.line, startCh),
          to: window.CodeMirror.Pos(cur.line, cur.ch)
        };
      }
    }

    // 12. Context: Global Quick Launcher (Empty line, slash '/', or Ctrl+Space)
    const isSlash = trimmedBefore === "/" || trimmedBefore.startsWith("/");
    const slashQuery = isSlash ? trimmedBefore.slice(1).trim().toLowerCase() : (trimmedBefore ? trimmedBefore.toLowerCase() : "");
    const filteredGlobal = GLOBAL_SNIPPETS.filter(item =>
      !slashQuery || item.name.toLowerCase().includes(slashQuery) || item.label.toLowerCase().includes(slashQuery) || item.desc.toLowerCase().includes(slashQuery)
    );

    if (filteredGlobal.length > 0) {
      const startCh = isSlash ? lineUpToCursor.lastIndexOf("/") : 0;
      return {
        list: filteredGlobal.map(item => makeHint(item, startCh, cur.ch, (cmInstance) => {
          if (item.isBlock) {
            const hasClosing = item.fence ? this.hasClosingFenceBelow(cmInstance, cur.line, item.fence) : false;
            let block = item.block.split("\n").map(l => indent + l).join("\n");
            if (hasClosing && item.fence && block.endsWith("\n" + indent + item.fence)) {
              block = block.slice(0, -(indent.length + item.fence.length + 1));
            }
            cmInstance.replaceRange(block, window.CodeMirror.Pos(cur.line, 0), window.CodeMirror.Pos(cur.line, line.length));
            cmInstance.setCursor({ line: cur.line + 1, ch: indent.length });
          } else {
            const lineText = `${indent}${item.text}`;
            cmInstance.replaceRange(lineText, window.CodeMirror.Pos(cur.line, 0), window.CodeMirror.Pos(cur.line, line.length));
            cmInstance.setCursor({ line: cur.line, ch: lineText.length });
          }
          cmInstance.focus();
        })),
        from: window.CodeMirror.Pos(cur.line, startCh),
        to: window.CodeMirror.Pos(cur.line, cur.ch)
      };
    }

    return null;
  }

  /**
   * Only triggers the autocomplete dropdown when author types a recognized MarkdownUI prefix.
   * NEVER inserts group syntax or newlines automatically upon Enter.
   */
  handleInputRead(cm, changeObj) {
    if (changeObj.origin !== "+input") return;
    
    // ENTER key guard: any multi-line change means Enter was pressed -> immediately exit!
    if (changeObj.text.length > 1 || changeObj.text[0] === "\n" || changeObj.text[0] === "\r\n") {
      return;
    }

    const cur = cm.getCursor();
    const line = cm.getLine(cur.line) || "";
    const beforeCursor = line.slice(0, cur.ch);
    const trimmed = beforeCursor.trim();

    // Check if the cursor is at a recognized MarkdownUI completion trigger:
    const shouldTrigger = 
      (trimmed.startsWith(":::") && !trimmed.includes("|")) ||
      (trimmed.startsWith("???") && !trimmed.includes('"')) ||
      trimmed.startsWith("!!!") ||
      trimmed.startsWith("|||") ||
      trimmed.startsWith(">>>") ||
      trimmed.startsWith("^^^") ||
      trimmed.startsWith("~~~") ||
      (trimmed.startsWith("@") && !trimmed.includes("(")) ||
      beforeCursor.endsWith("](") ||
      /\[[^\]]*\]\([^)]*$/.test(beforeCursor) ||
      beforeCursor.endsWith("){") ||
      /\[[^\]]*\]\([^)]+\)\{[a-zA-Z0-9,_-]*$/.test(beforeCursor) ||
      /\{\{[^}]*$/.test(beforeCursor) ||
      trimmed === "/";

    if (shouldTrigger) {
      setTimeout(() => this.triggerMarkdownUIHint(cm), 10);
    }
  }

  /**
   * Counts unclosed group depth above the given line.
   */
  getGroupDepthAbove(cm, lineIdx) {
    let depth = 0;
    for (let i = 0; i < lineIdx; i++) {
      const l = (cm.getLine(i) || "").trim();
      if (l.startsWith(":::") && l.length > 3 && !l.includes("|")) {
        depth++;
      } else if (l === ":::") {
        depth = Math.max(0, depth - 1);
      }
    }
    return depth;
  }

  /**
   * Checks if a matching closing fence exists below the given line.
   */
  hasClosingFenceBelow(cm, lineIdx, fenceToken) {
    let openCount = 1;
    const totalLines = cm.lineCount();
    for (let i = lineIdx + 1; i < totalLines; i++) {
      const l = (cm.getLine(i) || "").trim();
      if (l.startsWith(fenceToken) && l.length > fenceToken.length && !l.includes("|")) {
        openCount++;
      } else if (l === fenceToken) {
        openCount--;
        if (openCount === 0) return true;
      }
    }
    return false;
  }

  updateStats() {
    const text = this.source;
    const lines = text.split("\n");
    this.lineCountEl.textContent = `${lines.length} lines`;
    this.charCountEl.textContent = `${text.length} chars`;

    const foldedCount = this.cm ? this.cm.getAllMarks().filter(m => m.__isFold).length : 0;
    if (foldedCount > 0) {
      this.foldedCountEl.style.display = "inline-block";
      this.foldedCountEl.textContent = `${foldedCount} folded`;
    } else {
      this.foldedCountEl.style.display = "none";
    }
  }

  runFullPipeline(initial = false) {
    // 1. Parse AST and extract Section Hierarchy
    this.astResult = this.parser.parse(this.source);

    // 2. Validate against schema
    const valResult = this.validator.validate(this.source, this.astResult);
    this.diagnostics = valResult.diagnostics;
    this.counts = valResult.counts;

    // 3. Update stats & status badges
    this.updateStats();
    this.updateStatusBadges();

    // 4. Automatic Live Preview rendering in real time using official @markdown-ui/web
    MarkdownUIPreview.render(this.source, this.previewContainer, this.isDarkTheme);

    // 5. Render Schema Tree in left sidebar
    this.renderSchemaTree();

    // 6. Refresh Editor Code Gutter folding markers (▼ / ▶)
    this.refreshFoldGutter();

    // 7. Update Validator Diagnostics
    this.renderDiagnosticsList();

    if (initial && this.cm) {
      setTimeout(() => {
        this.cm.refresh();
        this.refreshFoldGutter();
      }, 50);
    }
  }

  updateStatusBadges() {
    if (this.countTotal) this.countTotal.textContent = this.counts.total;
    if (this.countErrors) this.countErrors.textContent = this.counts.errors;
    if (this.countWarnings) this.countWarnings.textContent = this.counts.warnings;
    if (this.chipAllCount) this.chipAllCount.textContent = this.counts.total;

    if (this.navStatusDot && this.navStatusText) {
      this.navStatusDot.className = "status-dot-sm";
      if (this.counts.errors > 0) {
        this.navStatusDot.classList.add("dot-error");
        this.navStatusText.textContent = `${this.counts.errors} Error${this.counts.errors > 1 ? "s" : ""}`;
      } else if (this.counts.warnings > 0 || this.counts.divergences > 0) {
        this.navStatusDot.classList.add("dot-warning");
        const totalWarn = this.counts.warnings + this.counts.divergences;
        this.navStatusText.textContent = `${totalWarn} Warning${totalWarn > 1 ? "s" : ""}`;
      } else {
        this.navStatusDot.classList.add("dot-valid");
        this.navStatusText.textContent = "Schema Valid";
      }
    }
  }

  /**
   * Toggles fold on a section in the CodeMirror editor from the Schema Tree.
   */
  toggleSectionCollapse(sectionId, lineNum) {
    if (!this.cm) return;
    const line0 = lineNum - 1;
    const pos = window.CodeMirror.Pos(line0, 0);
    this.cm.foldCode(pos);
  }

  renderSchemaTree() {
    if (!this.astResult || !this.astResult.sections) return;
    const { sections } = this.astResult;

    this.treeSectionCount.textContent = this.countTotalSections(sections);
    this.schemaTreeContainer.innerHTML = "";

    if (sections.length === 0) {
      this.schemaTreeContainer.innerHTML = `<div class="tree-empty text-muted">No sections parsed.</div>`;
      return;
    }

    this.renderTreeLevel(sections, this.schemaTreeContainer);
  }

  countTotalSections(sections) {
    let count = 0;
    for (const s of sections) {
      count++;
      if (s.children) count += this.countTotalSections(s.children);
    }
    return count;
  }

  renderTreeLevel(nodes, containerEl) {
    for (const node of nodes) {
      if (this.treeSearchQuery && !node.title.toLowerCase().includes(this.treeSearchQuery) && !node.type.toLowerCase().includes(this.treeSearchQuery)) {
        continue;
      }

      const itemEl = document.createElement("div");
      itemEl.className = "tree-node-item";
      itemEl.dataset.sectionId = node.id;
      itemEl.dataset.line = node.startLine;

      const isCollapsed = this.isLineFoldedInEditor(node.startLine);

      const rowEl = document.createElement("div");
      rowEl.className = `tree-row ${isCollapsed ? 'tree-row-collapsed' : ''}`;
      
      const chevron = document.createElement("span");
      chevron.className = `tree-chevron ${node.canCollapse ? 'clickable' : 'leaf'}`;
      chevron.textContent = node.canCollapse ? (isCollapsed ? "▶" : "▼") : "•";

      if (node.canCollapse) {
        chevron.addEventListener("click", (e) => {
          e.stopPropagation();
          this.toggleSectionCollapse(node.id, node.startLine);
        });
      }

      const iconSpan = document.createElement("span");
      iconSpan.className = "tree-node-icon";
      iconSpan.textContent = node.icon || "📄";

      const labelSpan = document.createElement("span");
      labelSpan.className = "tree-node-label";
      labelSpan.textContent = node.title;

      const lineSpan = document.createElement("span");
      lineSpan.className = "tree-line-badge";
      lineSpan.textContent = `L${node.startLine}${node.endLine > node.startLine ? `-${node.endLine}` : ''}`;

      const collapseTag = document.createElement("button");
      collapseTag.className = `tree-collapse-pill ${isCollapsed ? 'is-folded' : ''}`;
      collapseTag.textContent = isCollapsed ? "Folded" : "Fold";
      collapseTag.title = isCollapsed ? "Click to expand in editor" : "Click to collapse in editor";
      collapseTag.addEventListener("click", (e) => {
        e.stopPropagation();
        this.toggleSectionCollapse(node.id, node.startLine);
      });

      rowEl.appendChild(chevron);
      rowEl.appendChild(iconSpan);
      rowEl.appendChild(labelSpan);
      rowEl.appendChild(lineSpan);
      if (node.canCollapse) {
        rowEl.appendChild(collapseTag);
      }

      rowEl.addEventListener("click", () => {
        this.jumpToSection(node);
      });

      itemEl.appendChild(rowEl);

      if (node.children && node.children.length > 0) {
        const childrenContainer = document.createElement("div");
        childrenContainer.className = "tree-children-container";
        if (isCollapsed) {
          childrenContainer.style.display = "none";
        }
        this.renderTreeLevel(node.children, childrenContainer);
        itemEl.appendChild(childrenContainer);
      }

      containerEl.appendChild(itemEl);
    }
  }

  isLineFoldedInEditor(lineNum) {
    if (!this.cm) return false;
    const line0 = lineNum - 1;
    const marks = this.cm.findMarks(
      window.CodeMirror.Pos(line0, 0),
      window.CodeMirror.Pos(line0 + 1, 0)
    );
    for (const m of marks) {
      if (m.__isFold) {
        const fromPos = m.find ? m.find(-1) : null;
        if (fromPos && fromPos.line === line0) return true;
      }
    }
    return false;
  }

  /**
   * Refreshes gutter fold markers (▾ and ▸) across the entire visible viewport.
   */
  refreshFoldGutter() {
    if (!this.cm || !this.cm.state.foldGutter) return;
    const vp = this.cm.getViewport();
    const state = this.cm.state.foldGutter;
    if (state && this.cm.operation) {
      this.cm.operation(() => {
        const opts = state.options;
        for (let i = vp.from; i <= vp.to; i++) {
          const line = this.cm.getLineHandle(i);
          if (!line) continue;
          const isFolded = this.isLineFoldedInEditor(i + 1);
          if (isFolded) {
            const mark = document.createElement("div");
            mark.className = "CodeMirror-foldgutter-folded CodeMirror-guttermarker-subtle";
            mark.title = "Click to expand section";
            this.cm.setGutterMarker(line, opts.gutter, mark);
          } else {
            const pos = window.CodeMirror.Pos(i, 0);
            const range = this.findFoldRange(this.cm, pos);
            if (range && range.to.line > range.from.line) {
              const mark = document.createElement("div");
              mark.className = "CodeMirror-foldgutter-open CodeMirror-guttermarker-subtle";
              mark.title = "Click to collapse section";
              this.cm.setGutterMarker(line, opts.gutter, mark);
            } else {
              this.cm.setGutterMarker(line, opts.gutter, null);
            }
          }
        }
      });
    }
  }

  jumpToSection(node) {
    if (!this.cm) return;
    const line0 = node.startLine - 1;

    // If folded, unfold so user can view
    const marks = this.cm.findMarksAt(window.CodeMirror.Pos(line0, 0));
    for (const m of marks) {
      if (m.__isFold) m.clear();
    }

    this.cm.setCursor({ line: line0, ch: 0 });
    this.cm.scrollIntoView({ line: line0, ch: 0 }, 100);
    this.cm.focus();

    // Pulse highlight line in CodeMirror
    const lineHandle = this.cm.addLineClass(line0, "background", "cm-line-highlight");
    setTimeout(() => {
      this.cm.removeLineClass(lineHandle, "background", "cm-line-highlight");
    }, 1500);

    // Scroll matching element in live preview
    let previewEl = this.previewContainer.querySelector(`[data-line="${node.startLine}"]`);
    if (!previewEl && node.title) {
      const candidates = this.previewContainer.querySelectorAll("h1, h2, h3, h4, h5, h6, .mdui-card, .mdui-hero, .mdui-tableview, .mdui-action, .mdui-input-wrapper");
      for (const el of candidates) {
        if (el.textContent && el.textContent.includes(node.title)) {
          previewEl = el;
          break;
        }
      }
    }
    if (previewEl) {
      previewEl.scrollIntoView({ behavior: "smooth", block: "center" });
      previewEl.classList.add("highlight-flash");
      setTimeout(() => previewEl.classList.remove("highlight-flash"), 1200);
    }

    this.showToast(`Focused: ${node.title} (Line ${node.startLine})`);
  }

  renderDiagnosticsList() {
    this.diagnosticsListEl.innerHTML = "";

    let filtered = this.diagnostics.filter(d => {
      if (this.activeFilter === "errors") return d.severity === "error";
      if (this.activeFilter === "warnings") return d.severity === "warning";
      if (this.activeFilter === "divergences") return d.category === "divergence";
      if (this.activeFilter === "info") return d.severity === "info";
      return true;
    });

    if (this.searchQuery) {
      filtered = filtered.filter(d => 
        d.message.toLowerCase().includes(this.searchQuery) ||
        d.id.toLowerCase().includes(this.searchQuery) ||
        d.explanation.toLowerCase().includes(this.searchQuery) ||
        d.snippet.toLowerCase().includes(this.searchQuery)
      );
    }

    if (filtered.length === 0) {
      this.diagnosticsListEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">✓</div>
          <h4>Zero Schema Violations</h4>
          <p class="text-muted">The document conforms to MarkdownUI syntax and architecture standards.</p>
        </div>
      `;
      return;
    }

    filtered.forEach(diag => {
      const card = document.createElement("div");
      card.className = `diagnostic-card diag-${diag.severity}`;
      
      const badgeClass = diag.severity === "error" ? "badge-error" : (diag.severity === "warning" ? "badge-warning" : "badge-info");
      
      card.innerHTML = `
        <div class="diag-header">
          <div class="diag-meta">
            <span class="badge ${badgeClass}">${diag.severity.toUpperCase()}</span>
            <span class="diag-id">${diag.id}</span>
            <span class="diag-location">Line ${diag.line}:${diag.column}</span>
          </div>
          ${diag.autoFixable ? `<button class="btn-fix-sm" data-fix="${diag.id}">⚡ Quick Fix</button>` : ""}
        </div>
        <div class="diag-body">
          <div class="diag-message">${this.escapeHtml(diag.message)}</div>
          <div class="diag-explanation">${this.escapeHtml(diag.explanation)}</div>
          ${diag.snippet ? `<pre class="diag-snippet"><code>${this.escapeHtml(diag.snippet)}</code></pre>` : ""}
        </div>
      `;

      if (diag.autoFixable) {
        card.querySelector(".btn-fix-sm").addEventListener("click", (e) => {
          e.stopPropagation();
          this.applySingleFix(diag);
        });
      }

      card.addEventListener("click", () => {
        this.jumpToLine(diag.line);
      });

      this.diagnosticsListEl.appendChild(card);
    });
  }

  jumpToLine(lineNum) {
    if (!this.cm || !lineNum) return;
    const line0 = Math.max(0, lineNum - 1);

    // If the line is within ANY folded range, unfold that range immediately
    const lastLine = this.cm.lastLine();
    for (let l = 0; l <= lastLine; l++) {
      const marks = this.cm.findMarksAt(window.CodeMirror.Pos(l, 0));
      for (const m of marks) {
        if (m.__isFold) {
          const range = m.find();
          if (range && range.from.line <= line0 && range.to.line >= line0) {
            m.clear();
          }
        }
      }
    }

    this.cm.setCursor({ line: line0, ch: 0 });
    this.cm.scrollIntoView({ line: line0, ch: 0 }, 140);
    this.cm.focus();

    // Pulse highlight line in CodeMirror
    const lineHandle = this.cm.addLineClass(line0, "background", "cm-line-highlight");
    setTimeout(() => {
      this.cm?.removeLineClass(lineHandle, "background", "cm-line-highlight");
    }, 2000);

    this.showToast(`Jumped to Line ${lineNum}`);
  }

  applySingleFix(diag) {
    const lines = this.source.split(/\r?\n/);
    const fixedLines = AutoFixEngine.applyFix(lines, diag);
    this.source = fixedLines.join("\n");
    this.cm.setValue(this.source);
    this.runFullPipeline(true);
    this.showToast(`Fixed: ${diag.id}`);
  }


  exportValidationReport() {
    const report = {
      timestamp: new Date().toISOString(),
      schemaVersion: SCHEMA_DEFINITIONS.version,
      summary: this.counts,
      diagnostics: this.diagnostics.map(d => ({
        id: d.id,
        severity: d.severity,
        category: d.category,
        line: d.line,
        message: d.message,
        snippet: d.snippet,
        autoFixable: d.autoFixable
      }))
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `markdownui-validation-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast("Report exported as JSON");
  }

  showToast(msg) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add("show");
    setTimeout(() => {
      this.toastEl.classList.remove("show");
    }, 2400);
  }

  escapeHtml(str) {
    if (!str) return "";
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("DOMContentLoaded", () => {
    new MarkdownUIStudioApp();
  });
}
