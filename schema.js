/**
 * MarkdownUI Formal Schema Specification (v1.2.0)
 * 
 * Defines the structural, syntactic, and semantic schema rules
 * for the MarkdownUI dialect based on SYNTAX.md.
 */

export const MARKDOWN_UI_VERSION = "1.2.0";

export const SCHEMA_DEFINITIONS = {
  version: MARKDOWN_UI_VERSION,
  specification: "MarkdownUI Dialect Reference",

  // 1. Direct archetype keywords supported for ::: containers
  containerArchetypes: [
    "card",
    "positiveCard",
    "negativeCard",
    "neutralCard",
    "tableview",
    "list",
    "row",
    "column",
    "plain",
    "grid",
    "auto",
    "flow",
    "carousel",
    "hero",
    "spacer",
    "skeleton",
    "liveContent",
    "live",
    "chart",
    "barChart",
    "horizontalBarChart",
    "lineChart",
    "areaChart",
    "scatterChart",
    "pointChart",
    "pieChart",
    "donutChart",
    "progressChart",
    "progress"
  ],

  // Archetypes that can be on the right side of a compound container (::: style+layout)
  compoundLayoutArchetypes: [
    "row",
    "column",
    "grid",
    "flow",
    "auto",
    "carousel",
    "skeleton"
  ],

  // Container attributes intentionally forbidden by MarkdownUI design (autonomous layout)
  forbiddenContainerAttributes: [
    {
      name: "columns",
      reason: "Layout engine automatically calculates optimal column counts based on container width ($minCellWidth = 160pt). Manual 'columns' is forbidden."
    },
    {
      name: "spacing",
      reason: "Spacing is allocated automatically from the design system theme ('theme.spacing'). Manual 'spacing' is forbidden."
    }
  ],

  // Permitted container attributes
  allowedContainerAttributes: [
    "style",
    "layout",
    "if",
    "unless",
    "bg-image",
    "scrim",
    "title",
    "footer",
    "threshold",
    "variant",
    "full",
    "bleed",
    "currency",
    "timeframe"
  ],

  actionSchemes: [
    "action",
    "event",
    "open-panel",
    "panel",
    "open-url",
    "url",
    "set",
    "toggle",
    "clear",
    "insert",
    "push",
    "remove",
    "delete",
    "submit",
    "openExample",
    "http",
    "https"
  ],

  actionStyles: [
    "primary",
    "secondary",
    "ghost",
    "destructive",
    "plain",
    "processing",
    "chevron",
    "cell",
    "tableview",
    "tableviewcell",
    "outline",
    "tinted",
    "subtle",
    "danger"
  ],

  // 3. Panel definitions (>>>)
  panelDisplayModes: [
    "sheet",
    "alert",
    "actionSheet",
    "popover",
    "modal",
    "banner"
  ],

  panelAttributes: [
    "title",
    "displayMode",
    "dismissible",
    "detents"
  ],

  // 4. Form inputs (???)
  inputTypes: [
    "text",
    "email",
    "password",
    "number",
    "phone",
    "date",
    "toggle",
    "slider",
    "textarea",
    "datepicker",
    "selections",
    "singleSelection",
    "segmented",
    "progress",
    "searchablePicker"
  ],

  inputAttributes: [
    "typeOf",
    "type",
    "label",
    "placeholder",
    "default",
    "min",
    "max",
    "step",
    "options",
    "secure",
    "lines",
    "style",
    "group",
    "required",
    "rule",
    "disabled",
    "notes",
    "format",
    "unit",
    "total",
    "value"
  ],

  // Built-in interpolation filters
  interpolationFilters: [
    "currency",
    "number",
    "percent",
    "relativeTime",
    "relative",
    "countdown",
    "phone",
    "date",
    "date-short",
    "date-long",
    "date-time",
    "time",
    "uppercase",
    "lowercase",
    "capitalize",
    "list",
    "initials"
  ],

  // Built-in loop metadata tokens
  validLoopTokens: [
    "$loop.index",
    "$loop.index1",
    "$loop.count",
    "$loop.isFirst",
    "$loop.isLast",
    "$loop.isEven",
    "$loop.isOdd"
  ],

  // Deprecated tokens in older content
  deprecatedLoopTokens: [
    {
      old: "_index",
      replacement: "$loop.index",
      reason: "{{_index}} is not implemented; renders as literal string. Use {{$loop.index}} instead."
    },
    {
      old: "_count",
      replacement: "$loop.count",
      reason: "{{_count}} is not implemented; renders as literal string. Use {{$loop.count}} instead."
    }
  ],

  // 5 strict CommonMark & GFM Divergences defined in SYNTAX.md
  divergences: [
    {
      id: "DIV-001",
      name: "Unordered Lists (+ not supported)",
      description: "Use '-' or '*' for list items. The '+' symbol is reserved for underline (++text++) and compound containers (::: card+row).",
      severity: "error",
      regex: /^\s*\+\s+(.+)$/,
      suggestedFix: (line) => line.replace(/^(\s*)\+\s+/, "$1- ")
    },
    {
      id: "DIV-002",
      name: "Ordered Lists (1) not supported)",
      description: "Only '1.' syntax is recognized for ordered lists. Parenthesis style '1)' is not parsed as an ordered list.",
      severity: "warning",
      regex: /^\s*(\d+)\)\s+(.+)$/,
      suggestedFix: (line) => line.replace(/^(\s*\d+)\)\s+/, "$1. ")
    },
    {
      id: "DIV-003",
      name: "Standalone Images Requirement",
      description: "An image ![alt](url) must occupy its own standalone line to render as an image block. Inline images inside a paragraph line fall through to plain text.",
      severity: "warning",
      regex: /(?:[^\n!|^]|^[^\n!]+)!\[.*?\]\(.*?\)/,
      test: (line) => {
        const trimmed = line.trim();
        // Check if line contains ![...](...) but is not starting and ending with the image tag
        if (trimmed.includes("![") && trimmed.includes("](") && !trimmed.startsWith("![")) {
          // Exclude markdown links or escaped characters
          return true;
        }
        return false;
      }
    },
    {
      id: "DIV-004",
      name: "Strict Table Enclosure",
      description: "Tables strictly require both leading and trailing pipes (| col | col |) on every row. Loose tables without outer pipes are not parsed in MarkdownUI.",
      severity: "error",
      test: (line) => {
        const trimmed = line.trim();
        // Ignore container directives, headings, comments, block fences, blockquotes, and list items
        if (
          trimmed.startsWith(":::") ||
          trimmed.startsWith(">>>") ||
          trimmed.startsWith("^^^") ||
          trimmed.startsWith("|||") ||
          trimmed.startsWith("~~~") ||
          trimmed.startsWith("???") ||
          trimmed.startsWith("!!!") ||
          trimmed.startsWith("@") ||
          trimmed.startsWith("#") ||
          trimmed.startsWith("//") ||
          trimmed.startsWith("<!--") ||
          trimmed.startsWith(">") ||
          /^\s*(?:[-*+]|\d+[.)])\s/.test(line)
        ) {
          return false;
        }

        // Mask/strip constructs whose '|' characters are NOT table column separators:
        // 1. Escaped pipes (\|)
        // 2. Data injections / interpolations ({{ ... }}) where pipes separate expression | fallback | format | style
        // 3. Inline code spans (`...`)
        const cleanLine = trimmed
          .replace(/\\\|/g, "")
          .replace(/\{\{[\s\S]*?\}\}/g, "")
          .replace(/`[^`]*`/g, "");

        if (!cleanLine.includes("|")) return false;

        const hasLeading = trimmed.startsWith("|");
        const hasTrailing = trimmed.endsWith("|");
        if (hasLeading && hasTrailing) return false;

        // If it starts with '|' or ends with '|', it's an unclosed table row lacking one outer pipe
        if (hasLeading || hasTrailing) return true;

        // Otherwise (loose table row without outer pipes):
        // Must have at least 2 pipes (3 columns) or be a table separator row (e.g. --- | ---)
        const parts = cleanLine.split("|");
        if (parts.length >= 3) return true;
        if (parts.length >= 2 && parts.every(p => /^\s*:?-+:?\s*$/.test(p))) return true;

        return false;
      },
      suggestedFix: (line) => {
        let trimmed = line.trim();
        if (!trimmed.startsWith("|")) trimmed = "| " + trimmed;
        if (!trimmed.endsWith("|")) trimmed = trimmed + " |";
        return trimmed;
      }
    },
    {
      id: "DIV-005",
      name: "Divider Syntax (- - - is a list item)",
      description: "Use '---', '***', or '___' for horizontal rules. Dashes separated by spaces ('- - -') are claimed by the list handler in MarkdownUI.",
      severity: "warning",
      regex: /^\s*-\s+-\s+-\s*$/,
      suggestedFix: () => "---"
    }
  ]
};
