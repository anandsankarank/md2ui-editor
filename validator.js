/**
 * MarkdownUI Schema Validator & Semantic Diagnostics Engine
 *
 * Validates AST and raw source code against formal MarkdownUI schema rules,
 * GFM divergences, state bindings, container archetypes, and form expressions.
 */

import { SCHEMA_DEFINITIONS } from "./schema.js";

export class Diagnostic {
  constructor({
    id,
    severity = "error", // "error" | "warning" | "info"
    category = "syntax", // "divergence" | "syntax" | "schema" | "state" | "accessibility"
    message,
    explanation,
    line,
    column = 1,
    endLine,
    endColumn,
    snippet = "",
    autoFixable = false,
    fixAction = null
  }) {
    this.id = id;
    this.severity = severity;
    this.category = category;
    this.message = message;
    this.explanation = explanation;
    this.line = line;
    this.column = column;
    this.endLine = endLine || line;
    this.endColumn = endColumn || column;
    this.snippet = snippet;
    this.autoFixable = autoFixable;
    this.fixAction = fixAction;
  }
}

export class MarkdownUIValidator {
  constructor() {
    this.diagnostics = [];
    this.inputIds = new Set();
    this.panelIds = new Set();
  }

  validate(source, parseResult) {
    this.diagnostics = [];
    this.inputIds.clear();
    this.panelIds.clear();

    const lines = source.split(/\r?\n/);
    const { ast, stateDeclarations, unclosedStacks } = parseResult;

    // 1. Line-by-line checks: Divergences from CommonMark/GFM
    this.checkDivergences(lines);

    // 2. Action buttons, links, state mutation and bracket validation
    this.checkActionLinksAndBrackets(lines);

    // 3. Document state variables (@key(val)) validation
    this.checkStateDeclarations(lines);

    // 4. Interpolation syntax & unclosed tags
    this.checkInterpolations(lines);

    // 3. Unclosed stack / fence balance check
    this.checkUnclosedStacks(unclosedStacks, lines);

    // 4. AST-level semantic & schema validation
    this.validateNode(ast, stateDeclarations, false);

    // Sort diagnostics by line number ascending, then severity
    const severityWeight = { error: 1, warning: 2, info: 3 };
    this.diagnostics.sort((a, b) => {
      if (a.line !== b.line) return a.line - b.line;
      return severityWeight[a.severity] - severityWeight[b.severity];
    });

    return {
      diagnostics: this.diagnostics,
      counts: {
        total: this.diagnostics.length,
        errors: this.diagnostics.filter(d => d.severity === "error").length,
        warnings: this.diagnostics.filter(d => d.severity === "warning").length,
        info: this.diagnostics.filter(d => d.severity === "info").length,
        divergences: this.diagnostics.filter(d => d.category === "divergence").length
      }
    };
  }

  checkDivergences(lines) {
    let inCode = false;
    let inComment = false;

    for (let i = 0; i < lines.length; i++) {
      const lineNum = i + 1;
      const line = lines[i];
      const trimmed = line.trim();

      if (inComment) {
        if (trimmed.includes("-->")) inComment = false;
        continue;
      }
      if (trimmed.startsWith("<!--")) {
        if (!trimmed.endsWith("-->")) inComment = true;
        continue;
      }
      if (trimmed.startsWith("//")) continue;

      if (trimmed.startsWith("```")) {
        inCode = !inCode;
        continue;
      }
      if (inCode) continue;

      // DIV-001: Unordered Lists with '+'
      const div001 = SCHEMA_DEFINITIONS.divergences[0];
      if (div001.regex.test(line)) {
        this.diagnostics.push(new Diagnostic({
          id: "MDUI-DIV-001",
          severity: div001.severity,
          category: "divergence",
          message: "Unordered list uses '+' which is unsupported in MarkdownUI.",
          explanation: div001.description,
          line: lineNum,
          snippet: line,
          autoFixable: true,
          fixAction: "FIX_PLUS_LIST"
        }));
      }

      // DIV-002: Ordered Lists with '1)'
      const div002 = SCHEMA_DEFINITIONS.divergences[1];
      if (div002.regex.test(line)) {
        this.diagnostics.push(new Diagnostic({
          id: "MDUI-DIV-002",
          severity: div002.severity,
          category: "divergence",
          message: "Ordered list uses parenthesis format '1)' which is not recognized.",
          explanation: div002.description,
          line: lineNum,
          snippet: line,
          autoFixable: true,
          fixAction: "FIX_PAREN_ORDERED_LIST"
        }));
      }

      // DIV-003: Standalone Image Requirement
      const div003 = SCHEMA_DEFINITIONS.divergences[2];
      if (div003.test(line)) {
        this.diagnostics.push(new Diagnostic({
          id: "MDUI-DIV-003",
          severity: div003.severity,
          category: "divergence",
          message: "Inline image detected inside paragraph. MarkdownUI requires standalone lines for block images.",
          explanation: div003.description,
          line: lineNum,
          snippet: line,
          autoFixable: false
        }));
      }

      // DIV-004: Strict Table Enclosure
      const div004 = SCHEMA_DEFINITIONS.divergences[3];
      if (div004.test(line)) {
        this.diagnostics.push(new Diagnostic({
          id: "MDUI-DIV-004",
          severity: div004.severity,
          category: "divergence",
          message: "Table row lacks leading or trailing pipe '|'.",
          explanation: div004.description,
          line: lineNum,
          snippet: line,
          autoFixable: true,
          fixAction: "FIX_TABLE_PIPES"
        }));
      }

      // DIV-005: Divider Syntax '- - -'
      const div005 = SCHEMA_DEFINITIONS.divergences[4];
      if (div005.regex.test(line)) {
        this.diagnostics.push(new Diagnostic({
          id: "MDUI-DIV-005",
          severity: div005.severity,
          category: "divergence",
          message: "Divider syntax '- - -' will be claimed by list item handler.",
          explanation: div005.description,
          line: lineNum,
          snippet: line,
          autoFixable: true,
          fixAction: "FIX_DIVIDER"
        }));
      }
    }
  }

  checkInterpolations(lines) {
    let inCode = false;
    for (let i = 0; i < lines.length; i++) {
      const lineNum = i + 1;
      const line = lines[i];

      if (line.trim().startsWith("```")) {
        inCode = !inCode;
        continue;
      }
      if (inCode) continue;

      // Check unclosed {{
      const openCount = (line.match(/\{\{/g) || []).length;
      const closeCount = (line.match(/\}\}/g) || []).length;
      if (openCount !== closeCount) {
        this.diagnostics.push(new Diagnostic({
          id: "MDUI-SYN-001",
          severity: "error",
          category: "syntax",
          message: "Unbalanced variable interpolation brackets '{{ ... }}'.",
          explanation: "Every opening '{{' must have a matching closing '}}' on the same line.",
          line: lineNum,
          snippet: line,
          autoFixable: false
        }));
      }

      // Check deprecated loop tokens: {{_index}} and {{_count}}
      for (const dep of SCHEMA_DEFINITIONS.deprecatedLoopTokens) {
        if (line.includes(`{{${dep.old}}}`) || line.includes(`{{ ${dep.old} }}`)) {
          this.diagnostics.push(new Diagnostic({
            id: "MDUI-DEP-001",
            severity: "warning",
            category: "syntax",
            message: `Deprecated loop token '{{${dep.old}}}' detected.`,
            explanation: dep.reason,
            line: lineNum,
            snippet: line,
            autoFixable: true,
            fixAction: "FIX_DEPRECATED_LOOP_TOKEN"
          }));
        }
      }

      // Check variable interpolation tags: {{ expr | fallback | format | style }}
      // Per SYNTAX.md:
      // {{key}} - substitute key
      // {{key|fallback}} - substitute key, or fallback if key is absent
      // {{key||format}} - substitute key and apply format (no fallback)
      // {{key|fallback|format}} - substitute key with fallback and format
      // Pipes '|' are delimiters for fallback value, formatting filter, and style.
      const interpRegex = /\{\{([^}]+)\}\}/g;
      let interpMatch;
      while ((interpMatch = interpRegex.exec(line)) !== null) {
        const fullToken = interpMatch[0];
        let inner = interpMatch[1].trim();

        // Strip trailing style block {style} if present
        inner = inner.replace(/\{[^}]*\}$/, "").trim();

        // Split by unescaped pipe '|'
        const segments = [];
        let cur = "";
        for (let j = 0; j < inner.length; j++) {
          if (inner[j] === "\\" && inner[j + 1] === "|") {
            cur += "\\|";
            j++;
          } else if (inner[j] === "|") {
            segments.push(cur.trim());
            cur = "";
          } else {
            cur += inner[j];
          }
        }
        segments.push(cur.trim());

        // When 3 or more segments are present: {{ key | fallback | format }} or {{ key || format }}
        // The 3rd segment (index 2) is explicitly the formatting filter.
        if (segments.length >= 3) {
          const formatSegment = segments[2];
          if (formatSegment.length > 0) {
            const [filterName] = formatSegment.split(":");
            const cleanFilter = filterName.trim();
            const isBuiltin = SCHEMA_DEFINITIONS.interpolationFilters.some(
              f => f.toLowerCase() === cleanFilter.toLowerCase()
            );
            const isMask = cleanFilter.includes("#");
            const isStyleOrVar = cleanFilter.startsWith(".") || cleanFilter.startsWith("$");

            if (!isBuiltin && !isMask && !isStyleOrVar) {
              this.diagnostics.push(new Diagnostic({
                id: "MDUI-INF-001",
                severity: "info",
                category: "schema",
                message: `Custom or unrecognized interpolation filter: '${cleanFilter}'.`,
                explanation: `Standard filters: ${SCHEMA_DEFINITIONS.interpolationFilters.join(", ")}. Custom application filters require host registration.`,
                line: lineNum,
                snippet: fullToken,
                autoFixable: false
              }));
            }
          }
        }
      }
    }
  }

  checkActionLinksAndBrackets(lines) {
    let inCode = false;
    let inComment = false;

    for (let i = 0; i < lines.length; i++) {
      const lineNum = i + 1;
      const line = lines[i];
      const trimmed = line.trim();

      if (inComment) {
        if (trimmed.includes("-->")) inComment = false;
        continue;
      }
      if (trimmed.startsWith("<!--")) {
        if (!trimmed.endsWith("-->")) inComment = true;
        continue;
      }

      if (trimmed.startsWith("```")) {
        inCode = !inCode;
        continue;
      }
      if (inCode) continue;

      // Skip lines that are developer comments //
      if (trimmed.startsWith("//")) continue;

      // 1-4. Robust Action buttons, links, brackets, and state mutation validation
      const items = this.parseActionLinksOnLine(line);
      for (const item of items) {
        if (item.type === "MISMATCHED_BRACKET") {
          this.diagnostics.push(new Diagnostic({
            id: "MDUI-SYN-020",
            severity: "error",
            category: "syntax",
            message: `Mismatched bracket in action button/link: expected ')' to close '(${item.target}', but found '}'.`,
            explanation: `Action button targets must be enclosed in parentheses '(${item.target})' before style modifiers '{style}'. Valid syntax: [${item.label || "Button"}](${item.target})${item.styleMod ? `{${item.styleMod}}` : ""}.`,
            line: lineNum,
            column: item.openBracket + 1,
            snippet: item.fullSnippet,
            autoFixable: true,
            fixAction: "FIX_ACTION_MISMATCHED_BRACKET"
          }));
        } else if (item.type === "UNCLOSED_PAREN") {
          this.diagnostics.push(new Diagnostic({
            id: "MDUI-SYN-021",
            severity: "error",
            category: "syntax",
            message: "Unclosed parenthesis '(' in action button or link destination.",
            explanation: `Button and link targets must be closed with a matching ')'. Syntax: [${item.label}](action:...)`,
            line: lineNum,
            column: item.openParen + 1,
            snippet: item.raw,
            autoFixable: false
          }));
        } else if (item.type === "UNCLOSED_BRACE") {
          this.diagnostics.push(new Diagnostic({
            id: "MDUI-SYN-022",
            severity: "error",
            category: "syntax",
            message: `Unclosed brace '{' in button style modifier '{${item.styleModifier}'.`,
            explanation: "Button style modifiers must be closed with a matching '}'. Example: {primary}, {secondary}, {ghost}.",
            line: lineNum,
            column: item.openBracket + 1,
            snippet: item.raw,
            autoFixable: false
          }));
        } else if (item.type === "VALID_ACTION_LINK") {
          const full = item.fullSnippet;
          const label = item.label;
          const target = item.target.trim();
          const style = item.styleModifier ? item.styleModifier.trim() : null;

          let cleanTarget = target;
          if (cleanTarget.startsWith("<") && cleanTarget.endsWith(">")) {
            cleanTarget = cleanTarget.slice(1, -1).trim();
          }

          const triggers = this.splitChainedTriggers(cleanTarget);
          for (const trig of triggers) {
            let scheme = "";
            let payload = "";
            const colonIdx = trig.indexOf(":");
            if (colonIdx !== -1) {
              scheme = trig.slice(0, colonIdx).trim();
              payload = trig.slice(colonIdx + 1).trim();
            } else {
              scheme = trig.trim();
            }

            if (scheme === "action") {
              if (payload.startsWith("set:") || payload.startsWith("set=") || payload === "set") {
                scheme = "set";
                payload = payload.replace(/^set:?/, "");
              } else if (payload.startsWith("toggle:")) {
                scheme = "toggle";
                payload = payload.slice(7).trim();
              } else if (payload.startsWith("clear:")) {
                scheme = "clear";
                payload = payload.slice(6).trim();
              } else if (payload.startsWith("delete:")) {
                scheme = "delete";
                payload = payload.slice(7).trim();
              } else if (payload.startsWith("remove:")) {
                scheme = "remove";
                payload = payload.slice(7).trim();
              } else if (payload.startsWith("insert:")) {
                scheme = "insert";
                payload = payload.slice(7).trim();
              } else if (payload.startsWith("push:")) {
                scheme = "push";
                payload = payload.slice(5).trim();
              }
            }

            const allSchemes = [
              ...SCHEMA_DEFINITIONS.actionSchemes,
              "http",
              "https",
              "openExample",
              "dismiss"
            ];

            if (scheme && allSchemes.includes(scheme)) {
              // 4a. Empty action: action:
              if (!payload && scheme !== "submit" && scheme !== "dismiss") {
                this.diagnostics.push(new Diagnostic({
                  id: "MDUI-ACT-001",
                  severity: "error",
                  category: "schema",
                  message: `Action URI '${target}' is missing an action identifier or trigger command.`,
                  explanation: "Syntax: [Label](action:actionName) or [Label](action:set:variableName=value).",
                  line: lineNum,
                  column: item.openBracket + 1,
                  snippet: full,
                  autoFixable: false
                }));
                continue;
              }

              // 4b. State Mutation: set: or action:set:
              if (scheme === "set") {
                if (!payload || !payload.includes("=")) {
                  this.diagnostics.push(new Diagnostic({
                    id: "MDUI-ACT-004",
                    severity: "error",
                    category: "schema",
                    message: `Invalid state mutation '${target}': missing assignment operator '=' and variable name.`,
                    explanation: `State mutation syntax requires a variable name and value: 'action:set:variableName=value' (e.g. 'action:set:count=1'). Received '${target}'.`,
                    line: lineNum,
                    column: item.openBracket + 1,
                    snippet: full,
                    autoFixable: false
                  }));
                } else {
                  const [varName, ...valParts] = payload.split("=");
                  const val = valParts.join("=").trim();
                  const cleanVar = varName.trim();
                  const baseVar = cleanVar.replace(/\[[\s\S]*?\]/g, "").trim();

                  if (!baseVar || !/^[a-zA-Z_$][a-zA-Z0-9_$.]*$/.test(baseVar)) {
                    this.diagnostics.push(new Diagnostic({
                      id: "MDUI-ACT-004",
                      severity: "error",
                      category: "schema",
                      message: `Invalid state variable name '${cleanVar}' in '${target}'.`,
                      explanation: "State variable names must be valid identifiers (e.g. 'count', 'isOpen', 'user.name'). Numbers alone are not valid variable names.",
                      line: lineNum,
                      column: item.openBracket + 1,
                      snippet: full,
                      autoFixable: false
                    }));
                  } else if (!val) {
                    this.diagnostics.push(new Diagnostic({
                      id: "MDUI-ACT-004",
                      severity: "error",
                      category: "schema",
                      message: `State mutation '${target}' is missing an assigned value after '='.`,
                      explanation: "Specify a value or expression to assign, e.g. 'action:set:count=1'.",
                      line: lineNum,
                      column: item.openBracket + 1,
                      snippet: full,
                      autoFixable: false
                    }));
                  } else {
                    const exprError = this.validateExpressionSyntax(val);
                    if (exprError) {
                      this.diagnostics.push(new Diagnostic({
                        id: "MDUI-ACT-010",
                        severity: "error",
                        category: "syntax",
                        message: `Invalid expression in state mutation '${target}': ${exprError}`,
                        explanation: "State mutation expressions must be valid literals or expressions. If declaring an array, use '[1, 2]'. If declaring a decimal number, use a dot '1.2'.",
                        line: lineNum,
                        column: item.openBracket + 1,
                        snippet: full,
                        autoFixable: false
                      }));
                    }
                  }
                }
              }

              // 4c. Toggle Action: toggle: or action:toggle:
              if (scheme === "toggle") {
                const toggleVar = payload.trim();
                const baseVar = toggleVar.replace(/\[[\s\S]*?\]/g, "").trim();
                if (!baseVar || !/^[a-zA-Z_$][a-zA-Z0-9_$.]*$/.test(baseVar)) {
                  this.diagnostics.push(new Diagnostic({
                    id: "MDUI-ACT-006",
                    severity: "error",
                    category: "schema",
                    message: `Invalid toggle action '${target}': missing or invalid state variable name.`,
                    explanation: "Toggle syntax: 'action:toggle:variableName' (e.g. 'action:toggle:isExpanded').",
                    line: lineNum,
                    column: item.openBracket + 1,
                    snippet: full,
                    autoFixable: false
                  }));
                }
              }

              // 4d. Clear Action: clear: or action:clear:
              if (scheme === "clear") {
                const clearVar = payload.trim();
                const baseVar = clearVar.replace(/\[[\s\S]*?\]/g, "").trim();
                if (!baseVar || !/^[a-zA-Z_$][a-zA-Z0-9_$.]*$/.test(baseVar)) {
                  this.diagnostics.push(new Diagnostic({
                    id: "MDUI-ACT-007",
                    severity: "error",
                    category: "schema",
                    message: `Invalid clear action '${target}': missing or invalid state variable name.`,
                    explanation: "Clear syntax: 'action:clear:variableName' (e.g. 'action:clear:formInput').",
                    line: lineNum,
                    column: item.openBracket + 1,
                    snippet: full,
                    autoFixable: false
                  }));
                }
              }

              // 4e. Standard event name check: action:<name>
              if (scheme === "action" && !payload.includes(":")) {
                if (/^\d+$/.test(payload)) {
                  this.diagnostics.push(new Diagnostic({
                    id: "MDUI-ACT-009",
                    severity: "error",
                    category: "schema",
                    message: `Invalid action event name '${payload}' in '${target}'.`,
                    explanation: "Action event names must start with a letter (e.g. 'action:submit', 'action:saveChanges').",
                    line: lineNum,
                    column: item.openBracket + 1,
                    snippet: full,
                    autoFixable: false
                  }));
                }
              }
            }
          }

          // 4f. Check style modifier if present
          if (style) {
            const styleParts = style.split(",").map(s => s.trim().split(":")[0].trim());
            const primaryStyle = styleParts[0];
            const recognizedStyles = [
              ...SCHEMA_DEFINITIONS.actionStyles,
              "outline",
              "cell",
              "chevron",
              "tinted",
              "plain",
              "subtle",
              "danger"
            ];
            if (primaryStyle && !recognizedStyles.includes(primaryStyle)) {
              this.diagnostics.push(new Diagnostic({
                id: "MDUI-ACT-005",
                severity: "warning",
                category: "schema",
                message: `Unrecognized button style modifier '{${primaryStyle}}'.`,
                explanation: `Standard styles: ${recognizedStyles.join(", ")}.`,
                line: lineNum,
                column: item.openBracket + full.indexOf(`{${primaryStyle}`) + 1,
                snippet: full,
                autoFixable: false
              }));
            }
          }
        }
      }

      // 5. Standalone state assignment lines: set:a=... or action:set:a=...
      const standaloneSetMatch = trimmed.match(/^(?:action:)?set:(.*)$/);
      if (standaloneSetMatch && !trimmed.startsWith("[")) {
        const setContent = standaloneSetMatch[1].trim();
        if (!setContent || !setContent.includes("=")) {
          this.diagnostics.push(new Diagnostic({
            id: "MDUI-ACT-004",
            severity: "error",
            category: "syntax",
            message: `Invalid state mutation '${trimmed}': missing assignment operator '=' and variable name.`,
            explanation: "State mutation syntax requires a variable name and value: 'set:variableName=value' (e.g. 'set:count=1').",
            line: lineNum,
            column: 1,
            snippet: line,
            autoFixable: false
          }));
        } else {
          const [varName, ...valParts] = setContent.split("=");
          const val = valParts.join("=").trim();
          const cleanVar = varName.trim();
          const baseVar = cleanVar.replace(/\[[\s\S]*?\]/g, "").trim();

          if (!baseVar || !/^[a-zA-Z_$][a-zA-Z0-9_$.]*$/.test(baseVar)) {
            this.diagnostics.push(new Diagnostic({
              id: "MDUI-ACT-004",
              severity: "error",
              category: "syntax",
              message: `Invalid state variable name '${cleanVar}' in '${trimmed}'.`,
              explanation: "State variable names must be valid identifiers (e.g. 'count', 'isOpen', 'user.name'). Numbers alone are not valid variable names.",
              line: lineNum,
              column: 1,
              snippet: line,
              autoFixable: false
            }));
          } else if (!val) {
            this.diagnostics.push(new Diagnostic({
              id: "MDUI-ACT-004",
              severity: "error",
              category: "syntax",
              message: `State mutation '${trimmed}' is missing an assigned value after '='.`,
              explanation: "Specify a value or expression to assign, e.g. 'set:count=1'.",
              line: lineNum,
              column: 1,
              snippet: line,
              autoFixable: false
            }));
          } else {
            const exprError = this.validateExpressionSyntax(val);
            if (exprError) {
              this.diagnostics.push(new Diagnostic({
                id: "MDUI-ACT-010",
                severity: "error",
                category: "syntax",
                message: `Invalid expression in '${trimmed}': ${exprError}`,
                explanation: "State expressions must be valid literals or expressions. If declaring an array, use '[1, 2]'. If declaring a decimal number, use a dot '1.2'.",
                line: lineNum,
                column: 1,
                snippet: line,
                autoFixable: false
              }));
            }
          }
        }
      }
    }
  }

  /**
   * Scans a line for markdown links and action buttons, correctly handling
   * angle brackets `<...>`, template interpolation `{{...}}`, string literals,
   * nested parentheses, and style modifiers `{...}`.
   */
  parseActionLinksOnLine(line) {
    const results = [];
    let i = 0;

    while (i < line.length) {
      const openBracket = line.indexOf("[", i);
      if (openBracket === -1) break;

      if (openBracket > 0 && line[openBracket - 1] === "\\") {
        i = openBracket + 1;
        continue;
      }

      let closeBracket = -1;
      let bDepth = 0;
      let inQuote = null;
      for (let j = openBracket + 1; j < line.length; j++) {
        const c = line[j];
        if ((c === "\"" || c === "'") && line[j - 1] !== "\\") {
          inQuote = inQuote === c ? null : (inQuote || c);
        } else if (!inQuote) {
          if (c === "[") bDepth++;
          else if (c === "]") {
            if (bDepth === 0) {
              closeBracket = j;
              break;
            }
            bDepth--;
          }
        }
      }

      if (closeBracket === -1) {
        i = openBracket + 1;
        continue;
      }

      // Must be immediately followed by '(' to be a link or action button
      if (closeBracket + 1 >= line.length || line[closeBracket + 1] !== "(") {
        i = closeBracket + 1;
        continue;
      }

      const label = line.slice(openBracket + 1, closeBracket);
      const openParen = closeBracket + 1;

      let target = "";
      let closedWith = null;
      let endIdx = -1;
      let pDepth = 0;
      let braceDepth = 0;
      let hasAngle = line[openParen + 1] === "<";
      let j = openParen + 1;

      while (j < line.length) {
        if (line.startsWith("{{", j)) {
          const closeInterp = line.indexOf("}}", j + 2);
          if (closeInterp !== -1) {
            j = closeInterp + 2;
            continue;
          } else {
            j = line.length;
            break;
          }
        }

        const ch = line[j];

        if (ch === "\\" && j + 1 < line.length) {
          j += 2;
          continue;
        }

        if (ch === "\"" || ch === "'") {
          const q = ch;
          j++;
          while (j < line.length && (line[j] !== q || line[j - 1] === "\\")) {
            j++;
          }
          if (j < line.length) j++;
          continue;
        }

        if (hasAngle && ch === ">") {
          let k = j + 1;
          while (k < line.length && /\s/.test(line[k])) k++;
          if (k < line.length && line[k] === ")") {
            target = line.slice(openParen + 1, j + 1);
            closedWith = ")";
            endIdx = k;
            j = k + 1;
            break;
          } else if (k < line.length && line[k] === "}") {
            target = line.slice(openParen + 1, j + 1);
            closedWith = "}";
            endIdx = k;
            j = k + 1;
            break;
          }
        }

        if (ch === "(") {
          pDepth++;
        } else if (ch === ")") {
          if (pDepth > 0) {
            pDepth--;
          } else {
            target = line.slice(openParen + 1, j);
            closedWith = ")";
            endIdx = j;
            j++;
            break;
          }
        } else if (ch === "{") {
          braceDepth++;
        } else if (ch === "}") {
          if (braceDepth > 0) {
            braceDepth--;
          } else if (pDepth === 0) {
            target = line.slice(openParen + 1, j);
            closedWith = "}";
            endIdx = j;
            j++;
            break;
          }
        }

        j++;
      }

      if (!closedWith) {
        results.push({
          type: "UNCLOSED_PAREN",
          openBracket,
          openParen,
          label,
          raw: line.slice(openBracket)
        });
        break;
      }

      if (closedWith === "}") {
        let styleMod = null;
        let matchEnd = endIdx + 1;
        if (endIdx + 1 < line.length && line[endIdx + 1] === "{") {
          const closeBrace = line.indexOf("}", endIdx + 2);
          if (closeBrace !== -1) {
            styleMod = line.slice(endIdx + 2, closeBrace);
            matchEnd = closeBrace + 1;
          }
        }
        results.push({
          type: "MISMATCHED_BRACKET",
          openBracket,
          openParen,
          endIdx,
          matchEnd,
          label,
          target,
          styleMod,
          fullSnippet: line.slice(openBracket, matchEnd)
        });
        i = matchEnd;
        continue;
      }

      let styleModifier = null;
      let styleEndIdx = endIdx + 1;
      let styleUnclosed = false;

      if (endIdx + 1 < line.length && line[endIdx + 1] === "{") {
        const braceStart = endIdx + 1;
        const closeBrace = line.indexOf("}", braceStart + 1);
        if (closeBrace !== -1) {
          styleModifier = line.slice(braceStart + 1, closeBrace);
          styleEndIdx = closeBrace + 1;
        } else {
          styleUnclosed = true;
          styleModifier = line.slice(braceStart + 1);
          styleEndIdx = line.length;
        }
      }

      if (styleUnclosed) {
        results.push({
          type: "UNCLOSED_BRACE",
          openBracket,
          openParen,
          label,
          target,
          styleModifier,
          raw: line.slice(openBracket)
        });
        break;
      }

      results.push({
        type: "VALID_ACTION_LINK",
        openBracket,
        openParen,
        endIdx: styleEndIdx,
        label,
        target,
        styleModifier,
        fullSnippet: line.slice(openBracket, styleEndIdx)
      });

      i = styleEndIdx;
    }

    return results;
  }

  /**
   * Splits chained trigger statements by ';' respecting quotes, parentheses, and braces.
   */
  splitChainedTriggers(cleanTarget) {
    const parts = [];
    let cur = "";
    let inQ = null;
    let pDepth = 0;
    let bDepth = 0;
    for (let c = 0; c < cleanTarget.length; c++) {
      const ch = cleanTarget[c];
      if ((ch === "\"" || ch === "'") && (c === 0 || cleanTarget[c - 1] !== "\\")) {
        inQ = inQ === ch ? null : (inQ || ch);
        cur += ch;
      } else if (!inQ) {
        if (ch === "(") pDepth++;
        else if (ch === ")") pDepth = Math.max(0, pDepth - 1);
        else if (ch === "{") bDepth++;
        else if (ch === "}") bDepth = Math.max(0, bDepth - 1);
        if (ch === ";" && pDepth === 0 && bDepth === 0) {
          if (cur.trim()) parts.push(cur.trim());
          cur = "";
          continue;
        }
      }
      cur += ch;
    }
    if (cur.trim()) parts.push(cur.trim());
    return parts;
  }

  /**
   * Validates document-level state declarations (@key(value)).
   */
  checkStateDeclarations(lines) {
    let inCode = false;
    for (let i = 0; i < lines.length; i++) {
      const lineNum = i + 1;
      const line = lines[i];
      const trimmed = line.trim();

      if (trimmed.startsWith("```")) {
        inCode = !inCode;
        continue;
      }
      if (inCode || trimmed.startsWith("//")) continue;

      // 1. Data variable missing parentheses: @a = 1,2 or @a = 5
      const equalMatch = trimmed.match(/^@([a-zA-Z0-9_$.]+)\s*=\s*(.*)$/);
      if (equalMatch) {
        this.diagnostics.push(new Diagnostic({
          id: "MDUI-STA-001",
          severity: "error",
          category: "syntax",
          message: `Data variable '@${equalMatch[1]}' should use '@key(value)' syntax instead of '='.`,
          explanation: `MarkdownUI data variables are declared using '@key(value)' (e.g. '@${equalMatch[1]}(${equalMatch[2] || "0"})').`,
          line: lineNum,
          column: 1,
          snippet: line,
          autoFixable: false
        }));
        const exprError = this.validateExpressionSyntax(equalMatch[2]);
        if (exprError) {
          this.diagnostics.push(new Diagnostic({
            id: "MDUI-STA-002",
            severity: "error",
            category: "syntax",
            message: `Invalid data variable value in '@${equalMatch[1]}': ${exprError}`,
            explanation: "Arrays must be enclosed in brackets '[1, 2]'. Decimal numbers must use a period '1.2'.",
            line: lineNum,
            column: 1,
            snippet: line,
            autoFixable: false
          }));
        }
        continue;
      }

      // 2. Data variable with @key(value)
      const stateMatch = trimmed.match(/^@([a-zA-Z0-9_$.]+)\s*\((.*)\)\s*$/);
      if (stateMatch) {
        const key = stateMatch[1];
        const val = stateMatch[2].trim();
        const exprError = this.validateExpressionSyntax(val);
        if (exprError) {
          this.diagnostics.push(new Diagnostic({
            id: "MDUI-STA-002",
            severity: "error",
            category: "syntax",
            message: `Invalid data variable value '${val}' in '@${key}(${val})': ${exprError}`,
            explanation: "Arrays must be enclosed in brackets '@key([1, 2])'. Decimal numbers must use a period '@key(1.2)'.",
            line: lineNum,
            column: 1,
            snippet: line,
            autoFixable: false
          }));
        }
      }
    }
  }

  /**
   * Validates expression and literal syntax (uncontained commas, unbalanced quotes/brackets).
   */
  validateExpressionSyntax(exprStr) {
    const trimmed = (exprStr || "").trim();
    if (!trimmed) return "Expression cannot be empty.";

    let bracketDepth = 0;
    let braceDepth = 0;
    let parenDepth = 0;
    let inSingleQuote = false;
    let inDoubleQuote = false;

    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed[i];
      const prev = i > 0 ? trimmed[i - 1] : "";

      if (ch === '"' && prev !== '\\' && !inSingleQuote) {
        inDoubleQuote = !inDoubleQuote;
      } else if (ch === "'" && prev !== '\\' && !inDoubleQuote) {
        inSingleQuote = !inSingleQuote;
      } else if (!inSingleQuote && !inDoubleQuote) {
        if (ch === '[') bracketDepth++;
        else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
        else if (ch === '{') braceDepth++;
        else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);
        else if (ch === '(') parenDepth++;
        else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
        else if (ch === ',') {
          if (bracketDepth === 0 && braceDepth === 0 && parenDepth === 0) {
            return `Uncontained comma ',' in expression '${trimmed}'. If declaring an array, wrap elements in brackets '[${trimmed}]'. If declaring a decimal number, use a dot '.' instead of a comma.`;
          }
        }
      }
    }

    if (inDoubleQuote || inSingleQuote) return `Unbalanced quote in expression '${trimmed}'.`;
    if (bracketDepth !== 0) return `Unclosed bracket '[' in array expression '${trimmed}'.`;
    if (braceDepth !== 0) return `Unclosed brace '{' in object expression '${trimmed}'.`;
    if (parenDepth !== 0) return `Unclosed parenthesis '(' in expression '${trimmed}'.`;

    return null;
  }

  checkUnclosedStacks(unclosedStacks, lines) {
    // Unclosed Groups (:::)
    for (const g of unclosedStacks.groups) {
      this.diagnostics.push(new Diagnostic({
        id: "MDUI-STR-001",
        severity: "error",
        category: "syntax",
        message: `Unclosed group container opened at line ${g.line} (missing ':::').`,
        explanation: "Every multi-line container ':::' must have a matching ':::' closing fence.",
        line: g.line,
        snippet: g.raw,
        autoFixable: true,
        fixAction: "CLOSE_GROUP_FENCE"
      }));
    }

    // Unclosed Panels (>>>)
    for (const p of unclosedStacks.panels) {
      this.diagnostics.push(new Diagnostic({
        id: "MDUI-STR-002",
        severity: "error",
        category: "syntax",
        message: `Unclosed panel definition opened at line ${p.line} (missing '>>>').`,
        explanation: "Panel definitions '>>> panelId' must be closed with a '>>>' fence.",
        line: p.line,
        snippet: p.raw,
        autoFixable: true,
        fixAction: "CLOSE_PANEL_FENCE"
      }));
    }

    // Unclosed Conditionals (|||)
    for (const c of unclosedStacks.conditionals) {
      this.diagnostics.push(new Diagnostic({
        id: "MDUI-STR-003",
        severity: "error",
        category: "syntax",
        message: `Unclosed conditional block opened at line ${c.line} (missing '|||').`,
        explanation: "Conditional blocks '||| expr' must be terminated with a matching '|||' fence.",
        line: c.line,
        snippet: c.raw,
        autoFixable: true,
        fixAction: "CLOSE_CONDITIONAL_FENCE"
      }));
    }

    // Unclosed Loops (~~~)
    for (const l of unclosedStacks.loops) {
      this.diagnostics.push(new Diagnostic({
        id: "MDUI-STR-004",
        severity: "error",
        category: "syntax",
        message: `Unclosed loop fence opened at line ${l.line} (missing '~~~').`,
        explanation: "Data loops '~~~ items as item' must be terminated with a matching '~~~' fence.",
        line: l.line,
        snippet: l.raw,
        autoFixable: true,
        fixAction: "CLOSE_LOOP_FENCE"
      }));
    }

    // Unclosed Inputs (???)
    for (const inp of unclosedStacks.inputs) {
      this.diagnostics.push(new Diagnostic({
        id: "MDUI-STR-005",
        severity: "error",
        category: "syntax",
        message: `Unclosed input block opened at line ${inp.line} (missing '???').`,
        explanation: "Multi-line input definitions '??? inputId' must be closed with a '???' fence.",
        line: inp.line,
        snippet: inp.raw,
        autoFixable: true,
        fixAction: "CLOSE_INPUT_FENCE"
      }));
    }

    // Unclosed Actions (!!!)
    for (const act of unclosedStacks.actions) {
      this.diagnostics.push(new Diagnostic({
        id: "MDUI-STR-006",
        severity: "error",
        category: "syntax",
        message: `Unclosed action button opened at line ${act.line} (missing '!!!').`,
        explanation: "Action blocks '!!! actionId' must be closed with a '!!!' fence.",
        line: act.line,
        snippet: act.raw,
        autoFixable: true,
        fixAction: "CLOSE_ACTION_FENCE"
      }));
    }
  }

  validateNode(node, stateDeclarations, inLoop) {
    if (!node) return;

    switch (node.type) {
      case "Group":
        this.validateGroupNode(node);
        break;
      case "SingleLineGroup":
        this.validateSingleLineGroup(node);
        break;
      case "Panel":
        this.validatePanelNode(node);
        break;
      case "Loop":
        this.validateLoopNode(node, stateDeclarations, inLoop);
        inLoop = true; // Nested loop flag for children
        break;
      case "InputBlock":
        this.validateInputBlock(node);
        break;
      case "SingleLineInput":
        this.validateSingleLineInput(node);
        break;
      case "ActionBlock":
        this.validateActionBlock(node);
        break;
      case "ActionButton":
        this.validateActionButton(node);
        break;
      case "UnmatchedClosingFence":
        this.diagnostics.push(new Diagnostic({
          id: "MDUI-STR-010",
          severity: "error",
          category: "syntax",
          message: `Unexpected closing fence '${node.fenceType}' with no matching open block.`,
          explanation: "Encountered a closing fence without an active container of the same type.",
          line: node.line,
          snippet: node.raw,
          autoFixable: false
        }));
        break;
    }

    // Recursively validate child nodes
    if (node.children && node.children.length > 0) {
      for (const child of node.children) {
        this.validateNode(child, stateDeclarations, inLoop);
      }
    }
  }

  validateGroupNode(node) {
    // 1. Check forbidden attributes (columns & spacing)
    for (const forbidden of SCHEMA_DEFINITIONS.forbiddenContainerAttributes) {
      if (node.attributes[forbidden.name] !== undefined) {
        this.diagnostics.push(new Diagnostic({
          id: "MDUI-SCH-001",
          severity: "warning",
          category: "schema",
          message: `Forbidden container attribute '${forbidden.name}' detected.`,
          explanation: forbidden.reason,
          line: node.line,
          snippet: `${forbidden.name}: ${node.attributes[forbidden.name]}`,
          autoFixable: true,
          fixAction: "REMOVE_FORBIDDEN_ATTR"
        }));
      }
    }

    // 2. Validate compound container if present
    if (node.isCompound) {
      const { compoundStyle, compoundLayout } = node;
      const validStyles = ["card", "neutralCard", "positiveCard", "negativeCard", "hero", "plain", "tableview"];
      if (!validStyles.includes(compoundStyle)) {
        this.diagnostics.push(new Diagnostic({
          id: "MDUI-SCH-002",
          severity: "error",
          category: "schema",
          message: `Invalid compound container style '${compoundStyle}'.`,
          explanation: `Compound containers '::: style+layout' require a container archetype on the left (${validStyles.join(", ")}).`,
          line: node.line,
          snippet: node.raw,
          autoFixable: false
        }));
      }
      if (!SCHEMA_DEFINITIONS.compoundLayoutArchetypes.includes(compoundLayout)) {
        this.diagnostics.push(new Diagnostic({
          id: "MDUI-SCH-003",
          severity: "error",
          category: "schema",
          message: `Invalid compound container layout '${compoundLayout}'.`,
          explanation: `Layout archetype on the right must be one of: ${SCHEMA_DEFINITIONS.compoundLayoutArchetypes.join(", ")}.`,
          line: node.line,
          snippet: node.raw,
          autoFixable: false
        }));
      }
    } else {
      // Direct archetype validation
      const id = node.identifier;
      const isArchetype = SCHEMA_DEFINITIONS.containerArchetypes.includes(id);
      const isNamespaced = /^[a-zA-Z0-9_-]+:[a-zA-Z0-9_-]+$/.test(id);
      const isGenericId = /^[a-zA-Z0-9_-]+$/.test(id);

      if (!isArchetype && !isNamespaced && !isGenericId) {
        this.diagnostics.push(new Diagnostic({
          id: "MDUI-SCH-004",
          severity: "error",
          category: "schema",
          message: `Malformed container identifier '${id}'.`,
          explanation: "Container identifiers must be alphanumeric or valid namespaced styles ('app:custom').",
          line: node.line,
          snippet: node.raw,
          autoFixable: false
        }));
      }
    }
  }

  validateSingleLineGroup(node) {
    if (!node.archetype) {
      this.diagnostics.push(new Diagnostic({
        id: "MDUI-SCH-005",
        severity: "error",
        category: "schema",
        message: "Single-line group is missing archetype declaration.",
        explanation: "Syntax: '::: archetype [attrs] elem1 | elem2 | ...'",
        line: node.line,
        snippet: node.raw,
        autoFixable: false
      }));
    } else {
      const cleanArchetype = node.archetype.split("+")[0].trim();
      const isValid = SCHEMA_DEFINITIONS.containerArchetypes.includes(cleanArchetype);
      if (!isValid) {
        this.diagnostics.push(new Diagnostic({
          id: "MDUI-SCH-006",
          severity: "warning",
          category: "schema",
          message: `Unrecognized single-line group archetype '${cleanArchetype}'.`,
          explanation: `Built-in archetypes: ${SCHEMA_DEFINITIONS.containerArchetypes.slice(0, 8).join(", ")}, etc.`,
          line: node.line,
          snippet: node.raw,
          autoFixable: false
        }));
      }
    }
  }

  validatePanelNode(node) {
    if (!node.panelId) {
      this.diagnostics.push(new Diagnostic({
        id: "MDUI-SCH-007",
        severity: "error",
        category: "schema",
        message: "Panel definition must specify a unique identifier.",
        explanation: "Syntax: '>>> panelId' followed by attributes and body.",
        line: node.line,
        snippet: node.raw,
        autoFixable: false
      }));
    } else {
      if (this.panelIds.has(node.panelId)) {
        this.diagnostics.push(new Diagnostic({
          id: "MDUI-SCH-008",
          severity: "error",
          category: "schema",
          message: `Duplicate panel identifier '>>> ${node.panelId}'.`,
          explanation: "Panel IDs must be unique across the document.",
          line: node.line,
          snippet: node.raw,
          autoFixable: false
        }));
      }
      this.panelIds.add(node.panelId);
    }

    // Check displayMode validity
    if (node.attributes.displayMode) {
      const mode = node.attributes.displayMode.trim();
      if (!SCHEMA_DEFINITIONS.panelDisplayModes.includes(mode)) {
        this.diagnostics.push(new Diagnostic({
          id: "MDUI-SCH-009",
          severity: "warning",
          category: "schema",
          message: `Invalid panel displayMode '${mode}'.`,
          explanation: `Supported display modes: ${SCHEMA_DEFINITIONS.panelDisplayModes.join(", ")}.`,
          line: node.line,
          snippet: `displayMode: ${mode}`,
          autoFixable: false
        }));
      }
    }
  }

  validateLoopNode(node, stateDeclarations, inLoop) {
    // 1. Prohibit nested loops
    if (inLoop) {
      this.diagnostics.push(new Diagnostic({
        id: "MDUI-LUP-001",
        severity: "error",
        category: "schema",
        message: "Forbidden nested loop detected.",
        explanation: "MarkdownUI specifications state: Loops cannot be nested — a '~~~' inside a loop template is treated as raw template text or causes parsing failure.",
        line: node.line,
        snippet: node.raw,
        autoFixable: false
      }));
    }

    // 2. Check if dataset variable is declared
    if (node.datasetKey) {
      const isDeclared = stateDeclarations.has(node.datasetKey);
      if (!isDeclared) {
        this.diagnostics.push(new Diagnostic({
          id: "MDUI-LUP-002",
          severity: "info",
          category: "state",
          message: `Loop dataset '@${node.datasetKey}' is not declared in document.`,
          explanation: "If this dataset is supplied dynamically by the host application at runtime, this can be safely ignored. Otherwise, declare it with '@" + node.datasetKey + "([ ... ])'.",
          line: node.line,
          snippet: node.raw,
          autoFixable: false
        }));
      }
    }
  }

  validateInputBlock(node) {
    if (!node.inputId) {
      this.diagnostics.push(new Diagnostic({
        id: "MDUI-INP-001",
        severity: "error",
        category: "schema",
        message: "Input block must declare an input identifier.",
        explanation: "Syntax: '??? inputId' followed by 'typeOf:' and validation rules.",
        line: node.line,
        snippet: node.raw,
        autoFixable: false
      }));
    } else {
      if (this.inputIds.has(node.inputId)) {
        this.diagnostics.push(new Diagnostic({
          id: "MDUI-INP-002",
          severity: "error",
          category: "schema",
          message: `Duplicate form input identifier '${node.inputId}'.`,
          explanation: "Every form control must have a unique identifier in the document for state binding.",
          line: node.line,
          snippet: node.raw,
          autoFixable: false
        }));
      }
      this.inputIds.add(node.inputId);
    }

    // Check typeOf attribute
    const type = node.attributes.typeOf || node.attributes.type;
    if (type && !SCHEMA_DEFINITIONS.inputTypes.includes(type.trim())) {
      this.diagnostics.push(new Diagnostic({
        id: "MDUI-INP-003",
        severity: "warning",
        category: "schema",
        message: `Unrecognized input type '${type}'.`,
        explanation: `Supported types: ${SCHEMA_DEFINITIONS.inputTypes.join(", ")}.`,
        line: node.line,
        snippet: `typeOf: ${type}`,
        autoFixable: false
      }));
    }

    // Check validation rule syntax: rule: <expr> -> "Error message"
    for (const [key, val] of Object.entries(node.attributes)) {
      if (key.startsWith("rule")) {
        if (!val.includes("->")) {
          this.diagnostics.push(new Diagnostic({
            id: "MDUI-INP-004",
            severity: "error",
            category: "syntax",
            message: "Malformed validation rule: missing '->' separator.",
            explanation: "Rule syntax: 'rule: <expr> -> \"Error message\"'",
            line: node.line,
            snippet: `${key}: ${val}`,
            autoFixable: false
          }));
        } else if (!val.includes('"') && !val.includes("'")) {
          this.diagnostics.push(new Diagnostic({
            id: "MDUI-INP-005",
            severity: "warning",
            category: "syntax",
            message: "Validation rule error message should be enclosed in quotes.",
            explanation: "Rule syntax: 'rule: <expr> -> \"Error message\"'",
            line: node.line,
            snippet: `${key}: ${val}`,
            autoFixable: false
          }));
        }
      }
    }
  }

  validateSingleLineInput(node) {
    if (!node.inputType) {
      this.diagnostics.push(new Diagnostic({
        id: "MDUI-INP-006",
        severity: "warning",
        category: "schema",
        message: "Single-line form control could not infer input type.",
        explanation: `Expected one of: ${SCHEMA_DEFINITIONS.inputTypes.slice(0, 6).join(", ")}.`,
        line: node.line,
        snippet: node.raw,
        autoFixable: false
      }));
    }
    if (!node.label) {
      this.diagnostics.push(new Diagnostic({
        id: "MDUI-INP-007",
        severity: "info",
        category: "accessibility",
        message: "Form control is missing an explicit quoted label string.",
        explanation: "Provide a human-readable label in quotes: ??? text \"Full Name\"",
        line: node.line,
        snippet: node.raw,
        autoFixable: false
      }));
    }
  }

  validateActionBlock(node) {
    if (!node.actionId) {
      this.diagnostics.push(new Diagnostic({
        id: "MDUI-ACT-001",
        severity: "error",
        category: "schema",
        message: "Action button must have an identifier on the '!!!' line.",
        explanation: "Syntax: '!!! actionId' followed by 'trigger:' and label content.",
        line: node.line,
        snippet: node.raw,
        autoFixable: false
      }));
    }

    if (!node.attributes.trigger) {
      this.diagnostics.push(new Diagnostic({
        id: "MDUI-ACT-002",
        severity: "warning",
        category: "schema",
        message: `Action button '${node.actionId || "anonymous"}' has no 'trigger:' defined.`,
        explanation: "Action buttons should specify a trigger (e.g. 'trigger: event:myEvent' or 'trigger: submit:myForm').",
        line: node.line,
        snippet: node.raw,
        autoFixable: false
      }));
    }
  }

  validateActionButton(node) {
    if (!SCHEMA_DEFINITIONS.actionSchemes.includes(node.scheme)) {
      this.diagnostics.push(new Diagnostic({
        id: "MDUI-ACT-003",
        severity: "warning",
        category: "schema",
        message: `Unrecognized action scheme '${node.scheme}:'.`,
        explanation: `Supported schemes: ${SCHEMA_DEFINITIONS.actionSchemes.join(", ")}.`,
        line: node.line,
        snippet: node.raw,
        autoFixable: false
      }));
    }
  }
}
