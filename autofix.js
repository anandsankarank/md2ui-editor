/**
 * MarkdownUI Auto-Fix Remediation Engine
 *
 * Implements deterministic automatic code refactoring for auto-fixable
 * schema diagnostics and GFM divergences.
 */

export class AutoFixEngine {
  static fixAll(source, diagnostics) {
    let lines = source.split(/\r?\n/);
    const fixable = diagnostics.filter(d => d.autoFixable && d.fixAction);

    // Sort descending by line number so edits do not shift earlier lines
    fixable.sort((a, b) => b.line - a.line);

    for (const diag of fixable) {
      lines = this.applyFix(lines, diag);
    }

    return lines.join("\n");
  }

  static applyFix(lines, diag) {
    const lineIdx = diag.line - 1;
    if (lineIdx < 0 || lineIdx >= lines.length) return lines;

    const currentLine = lines[lineIdx];

    switch (diag.fixAction) {
      case "FIX_PLUS_LIST":
        // Replace leading + with -
        lines[lineIdx] = currentLine.replace(/^(\s*)\+\s+/, "$1- ");
        break;

      case "FIX_PAREN_ORDERED_LIST":
        // Replace 1) with 1.
        lines[lineIdx] = currentLine.replace(/^(\s*\d+)\)\s+/, "$1. ");
        break;

      case "FIX_TABLE_PIPES": {
        let trimmed = currentLine.trim();
        if (!trimmed.startsWith("|")) trimmed = "| " + trimmed;
        if (!trimmed.endsWith("|")) trimmed = trimmed + " |";
        lines[lineIdx] = trimmed;
        break;
      }

      case "FIX_DIVIDER":
        lines[lineIdx] = currentLine.replace(/-\s+-\s+-/, "---");
        break;

      case "FIX_DEPRECATED_LOOP_TOKEN":
        lines[lineIdx] = currentLine
          .replace(/\{\{\s*_index\s*\}\}/g, "{{$loop.index}}")
          .replace(/\{\{\s*_count\s*\}\}/g, "{{$loop.count}}");
        break;

      case "REMOVE_FORBIDDEN_ATTR":
        // Remove forbidden attribute lines like 'columns: 3' or 'spacing: 16'
        lines.splice(lineIdx, 1);
        break;

      case "CLOSE_GROUP_FENCE":
        lines.push(":::");
        break;

      case "CLOSE_PANEL_FENCE":
        lines.push(">>>");
        break;

      case "CLOSE_CONDITIONAL_FENCE":
        lines.push("|||");
        break;

      case "CLOSE_LOOP_FENCE":
        lines.push("~~~");
        break;

      case "CLOSE_INPUT_FENCE":
        lines.push("???");
        break;

      case "CLOSE_ACTION_FENCE":
        lines.push("!!!");
        break;

      case "FIX_ACTION_MISMATCHED_BRACKET": {
        if (diag.snippet && currentLine.includes(diag.snippet)) {
          const openParen = diag.snippet.lastIndexOf("(", diag.snippet.indexOf("}"));
          if (openParen !== -1) {
            const beforeParen = diag.snippet.slice(0, openParen + 1);
            const afterParen = diag.snippet.slice(openParen + 1);
            const fixedSnippet = beforeParen + afterParen.replace(/\}(\{|$)/, ")$1");
            lines[lineIdx] = currentLine.replace(diag.snippet, fixedSnippet);
            break;
          }
        }
        lines[lineIdx] = currentLine.replace(
          /\[([^\]]*)\]\(([^)]*?)\}(\{([^}]*)\})?/,
          (match, label, target, fullBrace, style) => {
            return `[${label}](${target})${fullBrace || ""}`;
          }
        );
        break;
      }

      default:
        break;
    }

    return lines;
  }
}
