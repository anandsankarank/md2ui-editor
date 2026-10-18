/**
 * MarkdownUI Parser & AST Builder
 *
 * Implements a line-by-line streaming token parser, AST generator,
 * and hierarchical schema section tree builder for MarkdownUI.
 * Tracks fence depths, line numbers, comments, single-line/compound
 * shortcuts, and section folding boundaries.
 */

import { SCHEMA_DEFINITIONS } from "./schema.js";

export class ASTNode {
  constructor(type, line, raw, id = null) {
    this.id = id;
    this.type = type;
    this.line = line;
    this.endLine = line;
    this.raw = raw;
    this.attributes = {};
    this.children = [];
    this.warnings = [];
    this.errors = [];
  }
}

export class SectionNode {
  constructor({ id, type, title, startLine, endLine, icon, canCollapse = true, depth = 0 }) {
    this.id = id;
    this.type = type;
    this.title = title;
    this.startLine = startLine;
    this.endLine = endLine;
    this.icon = icon;
    this.canCollapse = canCollapse;
    this.depth = depth;
    this.isCollapsed = false;
    this.children = [];
  }
}

export class MarkdownUIParser {
  constructor() {
    this.reset();
  }

  reset() {
    this.lines = [];
    this.nodeCounter = 0;
    this.root = new ASTNode("Document", 1, "", "doc-root");
    this.containerStack = []; // Unified chronological hierarchy stack
    this.groupStack = [];
    this.panelStack = [];
    this.conditionalStack = [];
    this.loopStack = [];
    this.inputStack = [];
    this.actionStack = [];
    this.accordionStack = [];
    this.stateDeclarations = new Map(); // @key -> value
    this.inCodeFence = false;
    this.inCommentBlock = false;
    this.diagnostics = [];
  }

  generateId(prefix = "sec") {
    return `${prefix}-${++this.nodeCounter}`;
  }

  parse(source) {
    this.reset();
    this.lines = source.split(/\r?\n/);

    for (let i = 0; i < this.lines.length; i++) {
      const lineNum = i + 1;
      const rawLine = this.lines[i];
      const trimmed = rawLine.trim();

      // 1. Handle Multi-line comment blocks
      if (this.inCommentBlock) {
        if (trimmed.includes("-->")) {
          this.inCommentBlock = false;
        }
        continue;
      }
      if (trimmed.startsWith("<!--")) {
        if (!trimmed.endsWith("-->")) {
          this.inCommentBlock = true;
        }
        continue;
      }

      // 2. Handle Single-line comments
      if (trimmed.startsWith("//")) {
        continue;
      }

      // 3. Handle Code Fences (```)
      if (trimmed.startsWith("```")) {
        this.inCodeFence = !this.inCodeFence;
        const codeNode = new ASTNode("CodeFence", lineNum, rawLine, this.generateId("code"));
        this.getCurrentContainer().children.push(codeNode);
        continue;
      }
      if (this.inCodeFence) {
        continue;
      }

      // 4. Data Variables: @key(val) or multi-line @key([ ... ])
      if (trimmed.startsWith("@") && trimmed.includes("(")) {
        const startMatch = trimmed.match(/^@([a-zA-Z0-9_-]+)\s*\(([\s\S]*)$/);
        if (startMatch) {
          const key = startMatch[1];
          let valStr = startMatch[2];
          let endLineNum = lineNum;

          if (!valStr.endsWith(")")) {
            // Multi-line accumulation
            while (i + 1 < this.lines.length) {
              i++;
              const nextLine = this.lines[i];
              valStr += "\n" + nextLine;
              if (nextLine.trim().endsWith(")")) {
                endLineNum = i + 1;
                break;
              }
            }
            if (valStr.endsWith(")")) {
              valStr = valStr.substring(0, valStr.length - 1);
            }
          } else {
            valStr = valStr.substring(0, valStr.length - 1);
          }

          const stateNode = new ASTNode("StateDeclaration", lineNum, rawLine, this.generateId("state"));
          stateNode.endLine = endLineNum;
          stateNode.key = key;
          stateNode.valueRaw = valStr.trim();
          try {
            stateNode.parsedValue = JSON.parse(valStr.trim());
          } catch {
            stateNode.parsedValue = valStr.trim();
          }
          this.stateDeclarations.set(key, stateNode);
          this.getCurrentContainer().children.push(stateNode);
          continue;
        }
      }

      // 5. Container Groups (:::)
      if (trimmed.startsWith(":::")) {
        this.handleGroupLine(trimmed, rawLine, lineNum);
        continue;
      }

      // 6. Panels (>>>)
      if (trimmed.startsWith(">>>")) {
        this.handlePanelLine(trimmed, rawLine, lineNum);
        continue;
      }

      // 7. Accordions (^^^)
      if (trimmed.startsWith("^^^")) {
        this.handleAccordionLine(trimmed, rawLine, lineNum);
        continue;
      }

      // 8. Conditionals (|||)
      if (trimmed.startsWith("|||")) {
        this.handleConditionalLine(trimmed, rawLine, lineNum);
        continue;
      }

      // 9. Loops (~~~)
      if (trimmed.startsWith("~~~")) {
        this.handleLoopLine(trimmed, rawLine, lineNum);
        continue;
      }

      // 10. Inputs (???)
      if (trimmed.startsWith("???")) {
        this.handleInputLine(trimmed, rawLine, lineNum);
        continue;
      }

      // 11. Actions (!!!)
      if (trimmed.startsWith("!!!")) {
        this.handleActionLine(trimmed, rawLine, lineNum);
        continue;
      }

      // 12. Check attribute lines within open block headers (before '---')
      if (this.tryParseBlockAttribute(trimmed, lineNum, rawLine)) {
        continue;
      }

      // 13. Metric KPI Headings (### $128k {+14.2%}) & Standard Headings
      const headingMatch = rawLine.match(/^(\#{1,6})\s+(.*)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const text = headingMatch[2];
        const headingNode = new ASTNode("Heading", lineNum, rawLine, this.generateId("heading"));
        headingNode.level = level;
        headingNode.text = text;

        // Check for delta modifier e.g. {+14.2%} or {-0.4% good}
        const deltaMatch = text.match(/\{([+-]?\d+(?:\.\d+)?%?[^}]*)\}/);
        if (deltaMatch) {
          headingNode.isMetric = true;
          headingNode.delta = deltaMatch[1].trim();
        }

        this.getCurrentContainer().children.push(headingNode);
        continue;
      }

      // 14. Standalone Action Buttons & Links: [Label](action:...){style}
      const actionLinkMatch = trimmed.match(/^\[(.*?)\]\(((?:[^()]+|\([^()]*\))*)\)(?:\{([^}]*)\})?$/);
      if (actionLinkMatch) {
        let rawTarget = actionLinkMatch[2].trim();
        if (rawTarget.startsWith("<") && rawTarget.endsWith(">")) {
          rawTarget = rawTarget.slice(1, -1).trim();
        }
        let scheme = "";
        let target = rawTarget;
        const colonIdx = rawTarget.indexOf(":");
        if (colonIdx !== -1) {
          scheme = rawTarget.slice(0, colonIdx).trim();
          target = rawTarget.slice(colonIdx + 1).trim();
        }
        const recognizedSchemes = [
          ...SCHEMA_DEFINITIONS.actionSchemes,
          "http",
          "https",
          "openExample"
        ];
        if (scheme && recognizedSchemes.includes(scheme)) {
          const btnNode = new ASTNode("ActionButton", lineNum, rawLine, this.generateId("btn"));
          btnNode.label = actionLinkMatch[1];
          btnNode.scheme = scheme;
          btnNode.target = target;
          btnNode.styleModifier = actionLinkMatch[3] || "secondary";
          this.getCurrentContainer().children.push(btnNode);
          continue;
        }
      }

      // 15. Tables
      const isListItemOrQuote = /^\s*(?:[-*+]|\d+[.)])\s/.test(rawLine) || trimmed.startsWith(">");
      if (!isListItemOrQuote) {
        const cleanTableLine = trimmed
          .replace(/\\\|/g, "")
          .replace(/\{\{[\s\S]*?\}\}/g, "")
          .replace(/`[^`]*`/g, "");

        if (trimmed.startsWith("|") || (cleanTableLine.includes("|") && cleanTableLine.split("|").length >= 3)) {
          const tableNode = new ASTNode("TableRow", lineNum, rawLine, this.generateId("table"));
          tableNode.isStrict = trimmed.startsWith("|") && trimmed.endsWith("|");
          tableNode.cells = this.splitTableCells(trimmed);
          this.getCurrentContainer().children.push(tableNode);
          continue;
        }
      }

      // 16. Fallback general content
      if (trimmed.length > 0) {
        const textNode = new ASTNode("Text", lineNum, rawLine, this.generateId("text"));
        textNode.content = rawLine;
        this.getCurrentContainer().children.push(textNode);
      }
    }

    this.root.endLine = this.lines.length;

    // Build the hierarchical Schema Section Tree
    const { sectionTree, collapsibleMap } = this.buildSectionTree();

    return {
      ast: this.root,
      sections: sectionTree,
      collapsibleMap,
      stateDeclarations: this.stateDeclarations,
      unclosedStacks: {
        groups: [...this.groupStack],
        panels: [...this.panelStack],
        conditionals: [...this.conditionalStack],
        loops: [...this.loopStack],
        inputs: [...this.inputStack],
        actions: [...this.actionStack],
        accordions: [...this.accordionStack]
      }
    };
  }

  getCurrentContainer() {
    if (this.containerStack.length > 0) {
      return this.containerStack[this.containerStack.length - 1];
    }
    return this.root;
  }

  splitTableCells(str) {
    let s = str.trim();
    if (s.startsWith("|")) s = s.slice(1);
    if (s.endsWith("|")) s = s.slice(0, -1);
    const cells = [];
    let current = "";
    let inInterp = false;
    let inCode = false;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      const next = s[i + 1];
      if (ch === "\\" && next === "|") {
        current += "\\|";
        i++;
        continue;
      }
      if (ch === "`") {
        inCode = !inCode;
        current += ch;
        continue;
      }
      if (!inCode && ch === "{" && next === "{") {
        inInterp = true;
        current += "{{";
        i++;
        continue;
      }
      if (!inCode && inInterp && ch === "}" && next === "}") {
        inInterp = false;
        current += "}}";
        i++;
        continue;
      }
      if (!inCode && !inInterp && ch === "|") {
        cells.push(current.trim());
        current = "";
        continue;
      }
      current += ch;
    }
    if (current.trim().length > 0 || cells.length > 0) {
      cells.push(current.trim());
    }
    return cells.filter(c => c.length > 0);
  }

  popFromContainerStack(type) {
    for (let i = this.containerStack.length - 1; i >= 0; i--) {
      if (this.containerStack[i].type === type) {
        const [removed] = this.containerStack.splice(i, 1);
        return removed;
      }
    }
    return null;
  }

  handleGroupLine(trimmed, rawLine, lineNum) {
    if (trimmed === ":::") {
      // Closing fence
      if (this.groupStack.length > 0) {
        const closed = this.groupStack.pop();
        this.popFromContainerStack("Group");
        closed.endLine = lineNum;
      } else {
        const errNode = new ASTNode("UnmatchedClosingFence", lineNum, rawLine, this.generateId("err"));
        errNode.fenceType = ":::";
        this.getCurrentContainer().children.push(errNode);
      }
      return;
    }

    const rest = trimmed.substring(3).trim();

    // Check Single-Line Group (contains pipe '|' for child separation)
    if (rest.includes("|") && !rest.startsWith("if=") && !rest.startsWith("unless=")) {
      const parts = rest.split("|").map(p => p.trim());
      const headerPart = parts[0];
      const singleLineNode = new ASTNode("SingleLineGroup", lineNum, rawLine, this.generateId("sl-group"));
      singleLineNode.isSelfClosing = true;

      const spaceIdx = headerPart.indexOf(" ");
      let archetypePart = headerPart;
      let firstEl = "";
      if (spaceIdx !== -1) {
        archetypePart = headerPart.substring(0, spaceIdx).trim();
        firstEl = headerPart.substring(spaceIdx + 1).trim();
      }

      // Check for inline condition on single-line group, e.g. ::: positiveCard if:"isDone" Content | ...
      const slCondMatch = firstEl.match(/^(if|unless)[:=]\s*(?:(["'])(.*?)\2|(\S+))\s*(.*)$/i);
      if (slCondMatch) {
        singleLineNode.conditionType = slCondMatch[1].toLowerCase();
        singleLineNode.conditionExpr = (slCondMatch[3] !== undefined ? slCondMatch[3] : slCondMatch[4]).trim();
        firstEl = (slCondMatch[5] || "").trim();
      }

      // Check style modifier on archetypePart e.g. card {plain}
      const slModMatch = archetypePart.match(/^(.*?)\s*\{([a-zA-Z0-9_-]+)\}\s*$/);
      if (slModMatch) {
        singleLineNode.archetype = slModMatch[1].trim();
        singleLineNode.styleModifier = slModMatch[2].trim();
      } else {
        singleLineNode.archetype = archetypePart;
      }

      singleLineNode.firstElement = firstEl;
      singleLineNode.pipelineElements = [singleLineNode.firstElement, ...parts.slice(1)].filter(Boolean);
      this.getCurrentContainer().children.push(singleLineNode);
      return;
    }

    // Standard Multi-Line Group
    const groupNode = new ASTNode("Group", lineNum, rawLine, this.generateId("group"));
    const parsedGroup = this.parseGroupFenceTokens(rest);

    groupNode.identifier = parsedGroup.identifier;
    if (parsedGroup.styleModifier) groupNode.styleModifier = parsedGroup.styleModifier;
    if (parsedGroup.conditionType) groupNode.conditionType = parsedGroup.conditionType;
    if (parsedGroup.conditionExpr) groupNode.conditionExpr = parsedGroup.conditionExpr;
    if (parsedGroup.isCompound) {
      groupNode.isCompound = true;
      groupNode.compoundStyle = parsedGroup.compoundStyle;
      groupNode.compoundLayout = parsedGroup.compoundLayout;
    }
    Object.assign(groupNode.attributes, parsedGroup.attributes);

    this.getCurrentContainer().children.push(groupNode);
    this.groupStack.push(groupNode);
    this.containerStack.push(groupNode);
  }

  parseGroupFenceTokens(rest) {
    const tokens = [];
    let curToken = "";
    let inQuote = null;
    for (let ci = 0; ci < rest.length; ci++) {
      const ch = rest[ci];
      if ((ch === '"' || ch === "'") && (inQuote === null || inQuote === ch)) {
        inQuote = inQuote === null ? ch : null;
        curToken += ch;
      } else if (/\s/.test(ch) && !inQuote) {
        if (curToken) {
          tokens.push(curToken);
          curToken = "";
        }
      } else {
        curToken += ch;
      }
    }
    if (curToken) tokens.push(curToken);

    if (tokens.length === 0) {
      return { identifier: "anonymous", attributes: {}, isCompound: false };
    }

    const rawFirst = tokens[0];
    let identifier = rawFirst;
    let styleModifier = null;
    let conditionType = null;
    let conditionExpr = null;
    const attributes = {};

    // Check modifier capsule on first token e.g. card{plain}
    const modMatch = identifier.match(/^(.*?)\{([a-zA-Z0-9_-]+)\}$/);
    if (modMatch) {
      identifier = modMatch[1].trim() || "anonymous";
      styleModifier = modMatch[2].trim();
    }

    let isCompound = false;
    let compoundStyle = null;
    let compoundLayout = null;

    if (identifier.includes("+")) {
      const [s, l] = identifier.split("+").map(x => x.trim());
      isCompound = true;
      compoundStyle = s;
      compoundLayout = l;
    }

    let startIdx = 1;
    const isArchetype = SCHEMA_DEFINITIONS.containerArchetypes.includes(identifier);
    if ((isArchetype || isCompound) && tokens[1] && /^[a-zA-Z0-9_-]+$/.test(tokens[1]) && 
        !tokens[1].includes(":") && !tokens[1].includes("=") && !tokens[1].startsWith("{")) {
      const knownFlags = ["interactive", "loop", "autoplay", "bleed", "full", "reverse", "muted"];
      if (!knownFlags.includes(tokens[1])) {
        attributes["id"] = tokens[1];
        startIdx = 2;
      }
    }

    for (let ti = startIdx; ti < tokens.length; ti++) {
      let token = tokens[ti];
      if (token.startsWith("{") && token.endsWith("}")) {
        styleModifier = token.slice(1, -1);
        continue;
      }

      if (token.startsWith("if:") || token.startsWith("if=") || token === "if") {
        conditionType = "if";
        let expr = token.replace(/^(if[:=]?)/, "").trim();
        if (!expr && ti + 1 < tokens.length) {
          if (tokens[ti + 1].startsWith('"') || tokens[ti + 1].startsWith("'")) {
            expr = tokens[++ti].trim();
          } else {
            expr = tokens.slice(ti + 1).join(" ");
            ti = tokens.length;
          }
        }
        conditionExpr = expr.replace(/^['"]|['"]$/g, "");
        continue;
      }

      if (token.startsWith("unless:") || token.startsWith("unless=") || token === "unless") {
        conditionType = "unless";
        let expr = token.replace(/^(unless[:=]?)/, "").trim();
        if (!expr && ti + 1 < tokens.length) {
          if (tokens[ti + 1].startsWith('"') || tokens[ti + 1].startsWith("'")) {
            expr = tokens[++ti].trim();
          } else {
            expr = tokens.slice(ti + 1).join(" ");
            ti = tokens.length;
          }
        }
        conditionExpr = expr.replace(/^['"]|['"]$/g, "");
        continue;
      }

      if (token.endsWith(":") && ti + 1 < tokens.length) {
        const k = token.slice(0, -1);
        const v = tokens[++ti].replace(/^['"]|['"]$/g, "");
        attributes[k] = v;
        continue;
      }

      if (token.includes("=")) {
        const eq = token.indexOf("=");
        const k = token.slice(0, eq);
        const v = token.slice(eq + 1).replace(/^['"]|['"]$/g, "");
        attributes[k] = v;
        continue;
      }

      if (token.includes(":")) {
        const colon = token.indexOf(":");
        const k = token.slice(0, colon);
        const v = token.slice(colon + 1).replace(/^['"]|['"]$/g, "");
        attributes[k] = v;
        continue;
      }

      // Bare flag e.g. interactive, loop, autoplay
      attributes[token] = "true";
    }

    return { identifier, styleModifier, conditionType, conditionExpr, attributes, isCompound, compoundStyle, compoundLayout };
  }

  handlePanelLine(trimmed, rawLine, lineNum) {
    if (trimmed === ">>>") {
      if (this.panelStack.length > 0) {
        const closed = this.panelStack.pop();
        this.popFromContainerStack("Panel");
        closed.endLine = lineNum;
      } else {
        const errNode = new ASTNode("UnmatchedClosingFence", lineNum, rawLine, this.generateId("err"));
        errNode.fenceType = ">>>";
        this.getCurrentContainer().children.push(errNode);
      }
      return;
    }

    const panelId = trimmed.substring(3).trim();
    const panelNode = new ASTNode("Panel", lineNum, rawLine, this.generateId("panel"));
    panelNode.panelId = panelId;
    this.getCurrentContainer().children.push(panelNode);
    this.panelStack.push(panelNode);
    this.containerStack.push(panelNode);
  }

  handleAccordionLine(trimmed, rawLine, lineNum) {
    if (trimmed === "^^^") {
      if (this.accordionStack.length > 0) {
        const closed = this.accordionStack.pop();
        this.popFromContainerStack("AccordionItem");
        closed.endLine = lineNum;
      }
      return;
    }

    if (this.accordionStack.length > 0) {
      const closed = this.accordionStack.pop();
      this.popFromContainerStack("AccordionItem");
      closed.endLine = lineNum - 1;
    }

    const rest = trimmed.substring(3).trim();
    const accNode = new ASTNode("AccordionItem", lineNum, rawLine, this.generateId("accordion"));
    if (rest.endsWith("open")) {
      accNode.isOpen = true;
      accNode.itemId = rest.replace(/\s+open$/, "").trim();
    } else {
      accNode.isOpen = false;
      accNode.itemId = rest;
    }

    this.getCurrentContainer().children.push(accNode);
    this.accordionStack.push(accNode);
    this.containerStack.push(accNode);
  }

  handleConditionalLine(trimmed, rawLine, lineNum) {
    if (trimmed === "|||") {
      if (this.conditionalStack.length > 0) {
        const closed = this.conditionalStack.pop();
        this.popFromContainerStack("Conditional");
        closed.endLine = lineNum;
      } else {
        const errNode = new ASTNode("UnmatchedClosingFence", lineNum, rawLine, this.generateId("err"));
        errNode.fenceType = "|||";
        this.getCurrentContainer().children.push(errNode);
      }
      return;
    }

    const rest = trimmed.substring(3).trim();
    const condNode = new ASTNode("Conditional", lineNum, rawLine, this.generateId("conditional"));

    if (rest.startsWith("switch ")) {
      condNode.isSwitch = true;
      condNode.switchVariable = rest.substring(7).trim();
    } else {
      condNode.expression = rest;
    }

    this.getCurrentContainer().children.push(condNode);
    this.conditionalStack.push(condNode);
    this.containerStack.push(condNode);
  }

  handleLoopLine(trimmed, rawLine, lineNum) {
    if (trimmed === "~~~") {
      if (this.loopStack.length > 0) {
        const closed = this.loopStack.pop();
        this.popFromContainerStack("Loop");
        closed.endLine = lineNum;
      } else {
        const errNode = new ASTNode("UnmatchedClosingFence", lineNum, rawLine, this.generateId("err"));
        errNode.fenceType = "~~~";
        this.getCurrentContainer().children.push(errNode);
      }
      return;
    }

    const rest = trimmed.substring(3).trim();
    const loopNode = new ASTNode("Loop", lineNum, rawLine, this.generateId("loop"));

    const asMatch = rest.match(/^(\S+)\s+as\s+(\S+)$/i);
    if (asMatch) {
      loopNode.datasetKey = asMatch[1];
      loopNode.alias = asMatch[2];
    } else {
      loopNode.datasetKey = rest;
      loopNode.alias = null;
    }

    this.getCurrentContainer().children.push(loopNode);
    this.loopStack.push(loopNode);
    this.containerStack.push(loopNode);
  }

  handleInputLine(trimmed, rawLine, lineNum) {
    if (trimmed === "???") {
      if (this.inputStack.length > 0) {
        const closed = this.inputStack.pop();
        this.popFromContainerStack("InputBlock");
        closed.endLine = lineNum;
      } else {
        const errNode = new ASTNode("UnmatchedClosingFence", lineNum, rawLine, this.generateId("err"));
        errNode.fenceType = "???";
        this.getCurrentContainer().children.push(errNode);
      }
      return;
    }

    const rest = trimmed.substring(3).trim();
    const isSingleLine = rest.includes('"') || rest.split(/\s+/).length > 2;

    if (isSingleLine) {
      const singleNode = new ASTNode("SingleLineInput", lineNum, rawLine, this.generateId("input-sl"));
      singleNode.isSelfClosing = true;
      this.parseSingleLineInputTokens(rest, singleNode);
      this.getCurrentContainer().children.push(singleNode);
      return;
    }

    const inputNode = new ASTNode("InputBlock", lineNum, rawLine, this.generateId("input-block"));
    inputNode.inputId = rest;
    this.getCurrentContainer().children.push(inputNode);
    this.inputStack.push(inputNode);
    this.containerStack.push(inputNode);
  }

  parseSingleLineInputTokens(rest, node) {
    let text = rest;
    const colonIdMatch = text.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (colonIdMatch) {
      node.inputId = colonIdMatch[1];
      text = colonIdMatch[2];
    }

    const quoteMatches = [...text.matchAll(/"([^"]*)"/g)];
    if (quoteMatches.length > 0) {
      node.label = quoteMatches[0][1];
    }

    if (/\brequired\b/i.test(text)) node.isRequired = true;
    if (/\bsecure\b/i.test(text)) node.isSecure = true;
    if (/\bdisabled\b/i.test(text)) node.isDisabled = true;

    const types = [
      "text", "email", "password", "number", "phone", "date",
      "toggle", "slider", "textarea", "datepicker", "selections",
      "singleSelection", "segmented", "progress", "searchablePicker"
    ];
    let detectedType = null;
    for (const t of types) {
      const regex = new RegExp(`\\b${t}\\b`, "i");
      if (regex.test(text)) {
        detectedType = t;
        break;
      }
    }
    node.inputType = detectedType || "text";
  }

  handleActionLine(trimmed, rawLine, lineNum) {
    if (trimmed === "!!!") {
      if (this.actionStack.length > 0) {
        const closed = this.actionStack.pop();
        this.popFromContainerStack("ActionBlock");
        closed.endLine = lineNum;
      } else {
        const errNode = new ASTNode("UnmatchedClosingFence", lineNum, rawLine, this.generateId("err"));
        errNode.fenceType = "!!!";
        this.getCurrentContainer().children.push(errNode);
      }
      return;
    }

    const rest = trimmed.substring(3).trim();
    const actionNode = new ASTNode("ActionBlock", lineNum, rawLine, this.generateId("action"));
    actionNode.actionId = rest;
    this.getCurrentContainer().children.push(actionNode);
    this.actionStack.push(actionNode);
    this.containerStack.push(actionNode);
  }

  tryParseBlockAttribute(trimmed, lineNum, rawLine) {
    const active = this.getCurrentContainer();
    if (!active || active === this.root) return false;

    if (trimmed.startsWith("---")) {
      active.headerEnded = true;
      return true;
    }

    if (!active.headerEnded) {
      const kvMatch = trimmed.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/);
      if (kvMatch) {
        const key = kvMatch[1];
        const val = kvMatch[2];
        active.attributes[key] = val;
        return true;
      }
    }

    return false;
  }

  /**
   * Builds the structured Section Tree for document outline,
   * code folding, and interactive section collapse in the preview.
   */
  buildSectionTree() {
    const sectionTree = [];
    const collapsibleMap = new Map(); // startLine -> SectionNode

    const processChildren = (astChildren, depth = 0, parentEndLine = this.lines.length) => {
      const sections = [];

      for (let i = 0; i < astChildren.length; i++) {
        const node = astChildren[i];

        if (node.type === "Heading") {
          const icon = node.isMetric ? "📈" : (node.level === 1 ? "📑" : (node.level === 2 ? "📂" : "📄"));
          const title = `${"#".repeat(node.level)} ${node.text}`;

          const sec = new SectionNode({
            id: node.id || this.generateId("heading"),
            type: `Heading H${node.level}`,
            title,
            startLine: node.line,
            endLine: node.line,
            icon,
            canCollapse: false, // Explicitly non-collapsible: headings are not part of expand/collapse
            depth
          });

          // Headers must NOT be added to collapsibleMap
          sections.push(sec);
          continue;
        }

        if (node.type === "Group") {
          const isCollapsible = node.endLine > node.line;
          let icon = "🗂️";
          let typeDesc = "Container Card";

          if (node.identifier.includes("grid")) { icon = "⊞"; typeDesc = "Grid Layout"; }
          else if (node.identifier.includes("row")) { icon = "↔️"; typeDesc = "Row Flex"; }
          else if (node.identifier.includes("positive")) { icon = "🟢"; typeDesc = "Positive Card"; }
          else if (node.identifier.includes("negative")) { icon = "🔴"; typeDesc = "Negative Card"; }
          else if (node.identifier.includes("neutral")) { icon = "◽"; typeDesc = "Neutral Card"; }
          else if (node.identifier.includes("skeleton")) { icon = "⚡"; typeDesc = "Loading Shimmer"; }
          else if (node.identifier.toLowerCase().includes("chart")) { icon = "📊"; typeDesc = "Chart Container"; }

          const sec = new SectionNode({
            id: node.id || this.generateId("group"),
            type: typeDesc,
            title: `::: ${node.identifier}`,
            startLine: node.line,
            endLine: node.endLine,
            icon,
            canCollapse: isCollapsible,
            depth
          });

          // Recursively process nested container children bounded by container endLine
          if (node.children && node.children.length > 0) {
            sec.children = processChildren(node.children, depth + 1, node.endLine);
          }

          if (isCollapsible) {
            collapsibleMap.set(node.line, sec);
          }
          sections.push(sec);
          continue;
        }

        if (node.type === "SingleLineGroup") {
          const sec = new SectionNode({
            id: node.id || this.generateId("sl-group"),
            type: "Single-line Tile",
            title: `::: ${node.archetype} | ${node.firstElement || ""}`,
            startLine: node.line,
            endLine: node.line,
            icon: "💳",
            canCollapse: false,
            depth
          });
          sections.push(sec);
          continue;
        }

        if (node.type === "Panel") {
          const sec = new SectionNode({
            id: node.id || this.generateId("panel"),
            type: "Modal Panel",
            title: `>>> ${node.panelId}`,
            startLine: node.line,
            endLine: node.endLine,
            icon: "🪟",
            canCollapse: node.endLine > node.line,
            depth
          });
          if (node.children && node.children.length > 0) {
            sec.children = processChildren(node.children, depth + 1, node.endLine);
          }
          if (sec.canCollapse) collapsibleMap.set(node.line, sec);
          sections.push(sec);
          continue;
        }

        if (node.type === "AccordionItem") {
          const sec = new SectionNode({
            id: node.id || this.generateId("acc"),
            type: "Accordion Item",
            title: `^^^ ${node.itemId}`,
            startLine: node.line,
            endLine: node.endLine,
            icon: "🪗",
            canCollapse: node.endLine > node.line,
            depth
          });
          if (node.children && node.children.length > 0) {
            sec.children = processChildren(node.children, depth + 1, node.endLine);
          }
          if (sec.canCollapse) collapsibleMap.set(node.line, sec);
          sections.push(sec);
          continue;
        }

        if (node.type === "Conditional") {
          const title = node.isSwitch ? `switch ${node.switchVariable}` : node.expression;
          const sec = new SectionNode({
            id: node.id || this.generateId("cond"),
            type: "Conditional View",
            title: `||| ${title}`,
            startLine: node.line,
            endLine: node.endLine,
            icon: "🔀",
            canCollapse: node.endLine > node.line,
            depth
          });
          if (node.children && node.children.length > 0) {
            sec.children = processChildren(node.children, depth + 1, node.endLine);
          }
          if (sec.canCollapse) collapsibleMap.set(node.line, sec);
          sections.push(sec);
          continue;
        }

        if (node.type === "Loop") {
          const title = `~~~ ${node.datasetKey}${node.alias ? ` as ${node.alias}` : ""}`;
          const sec = new SectionNode({
            id: node.id || this.generateId("loop"),
            type: "Data Loop",
            title,
            startLine: node.line,
            endLine: node.endLine,
            icon: "🔁",
            canCollapse: node.endLine > node.line,
            depth
          });
          if (node.children && node.children.length > 0) {
            sec.children = processChildren(node.children, depth + 1, node.endLine);
          }
          if (sec.canCollapse) collapsibleMap.set(node.line, sec);
          sections.push(sec);
          continue;
        }

        if (node.type === "InputBlock") {
          const sec = new SectionNode({
            id: node.id || this.generateId("inp"),
            type: "Form Input Block",
            title: `??? ${node.inputId}`,
            startLine: node.line,
            endLine: node.endLine,
            icon: "📝",
            canCollapse: node.endLine > node.line,
            depth
          });
          if (sec.canCollapse) collapsibleMap.set(node.line, sec);
          sections.push(sec);
          continue;
        }

        if (node.type === "ActionBlock") {
          const sec = new SectionNode({
            id: node.id || this.generateId("act"),
            type: "Action Button",
            title: `!!! ${node.actionId}`,
            startLine: node.line,
            endLine: node.endLine,
            icon: "⚡",
            canCollapse: node.endLine > node.line,
            depth
          });
          if (sec.canCollapse) collapsibleMap.set(node.line, sec);
          sections.push(sec);
          continue;
        }

        if (node.type === "StateDeclaration") {
          const sec = new SectionNode({
            id: node.id || this.generateId("state"),
            type: "State Variable",
            title: `@${node.key}(...)`,
            startLine: node.line,
            endLine: node.endLine,
            icon: "💾",
            canCollapse: false,
            depth
          });
          sections.push(sec);
          continue;
        }
      }

      return sections;
    };

    const sectionTreeRoots = processChildren(this.root.children, 0);
    return { sectionTree: sectionTreeRoots, collapsibleMap };
  }
}
