# A-MarkdownUI Editor (`md2ui-editor`)

An interactive, 4-pane developer workbench and visual schema studio for authoring, validating, inspecting, and previewing **A-MarkdownUI** (short form: **`a-mdui`**) documents (`.amdui` / `.mdui`).

Part of the [**MD2UI Master Workspace**](https://github.com/anandsankarank/MD2UI).

---

## 🌟 Key Features

1. **Intelligent Code Editor (CodeMirror 5)**:
   - **Syntax Highlighting**: Full grammar highlighting for A-MDUI sigils (`:::`, `???`, `!!!`, `|||`, `~~~`, `>>>`, `///`, `^^^`).
   - **Smart Autocomplete**: Context-aware autocompletion for all 29+ container archetypes (`card`, `row`, `column`, `grid`, `hero`, `flow`, `carousel`, `chart`, etc.), form input widgets, action styles, and loop helpers.
   - **Bidirectional Code Folding**: Fold sections by headings, containers, panels, and loops directly in the gutter.

2. **Real-Time Schema Outline & AST Inspector**:
   - Visual hierarchical tree representing the parsed document structure.
   - Click any tree node to jump directly to the corresponding line in the editor and highlight the rendered component.

3. **Live Component Preview**:
   - High-fidelity reactive rendering powered directly by the official `@a-mdui/web` Web Component runtime (`<a-mdui>`).
   - Real-time simulation of two-way state bindings, action triggers, and responsive layout adaptations.

4. **Real-Time Validator & One-Click Auto-Fix**:
   - Continuous conformance linting against the [**A-MDUI Specification (RFC.md)**](https://github.com/anandsankarank/MD2UI/blob/main/spec/RFC.md).
   - Highlights malformed syntax, unbalanced fences, missing mandatory fields, and deprecated aliases with single-click automated remediation.

5. **Built-in Presets & Showcase Gallery**:
   - Instant loading of curated templates including Retail Checkout, Executive KPI Dashboards, Interactive Charts, and Survey Forms.

---

## 🚀 Quick Start

### 1. Installation
Install dependencies inside the `tools/editor` submodule:

```bash
cd tools/editor
npm install
```

### 2. Run Local Development Server
Start the lightweight static file server:

```bash
npm start
# or
npm run dev
```

Navigate to **`http://localhost:3000`** in your browser.

---

## 🛠️ Rebuilding Web Library Bundle

The editor consumes the standalone distribution files `markdown-ui.js` and `markdown-ui.css`, which are compiled from the sibling `@a-mdui/web` package:

```bash
npm run build:web
```

This runs `esbuild` against `../../packages/web/packages/web/src/index.ts` and concatenates all CSS token and component stylesheets into `markdown-ui.css`.

---

## 📂 Architecture & Directory Layout

```
tools/editor/
├── index.html          # Master 4-pane workbench layout (Editor, Outline, Preview, Diagnostics)
├── app.js              # Application controller, keyboard shortcuts, autocomplete catalog
├── parser.js           # Client-side fast AST and outline generator
├── validator.js        # Schema validation engine adhering to A-MDUI RFC
├── autofix.js          # Automated syntax repair and modernization engine
├── schema.js           # Schema definitions and archetype metadata
├── presets.js          # Showcase documents and template catalog
├── preview.js          # Live preview manager and DOM event bridge
├── server.js           # Minimal zero-dependency Node HTTP dev server
├── style.css           # Workbench layout, split-panes, and dark theme
├── markdown-ui.js      # Bundled @a-mdui/web component runtime
├── markdown-ui.css     # Bundled @a-mdui/web CSS design tokens and layout styles
├── package.json        # Project metadata and build scripts
└── .gitignore          # Excludes node_modules, logs, and OS caches
```

---

## 📖 Specifications & Cross-References

- **Normative Language Specification**: [RFC.md](https://github.com/anandsankarank/MD2UI/blob/main/spec/RFC.md)
- **Syntax Guide & Cheatsheet**: [Syntax.md](https://github.com/anandsankarank/MD2UI/blob/main/spec/Syntax.md)
- **Master Repository**: [MD2UI](https://github.com/anandsankarank/MD2UI)
- **Web Component Package**: [`@a-mdui/web`](../../packages/web)