/**
 * MarkdownUI Live Visual Preview Adapter
 * 
 * Powered by the official @markdown-ui/web Web Component library (/Users/anand/Desktop/web).
 * Translates MarkdownUI syntax and AST into interactive, responsive, native-style Web UI.
 */

import {
  MarkdownView,
  darkTheme,
  defaultTheme,
  fintechTheme,
  createBrandTheme,
  applyTheme
} from "./markdown-ui.js";

export const THEME_PRESETS = {
  dark: { key: "dark", name: "Cyberpunk Dark", color: "#3b82f6" },
  default: { key: "default", name: "Default Indigo", color: "#2563eb" },
  fintech: { key: "fintech", name: "Fintech Emerald", color: "#059669" },
  sunset: { key: "sunset", name: "Sunset Coral", color: "#f97316" },
  nordic: { key: "nordic", name: "Nordic Slate", color: "#475569" },
  amethyst: { key: "amethyst", name: "Royal Amethyst", color: "#8b5cf6" }
};

export function resolveTheme(key = "dark", isDark = true, customPrimary) {
  const cfg = THEME_PRESETS[key] || THEME_PRESETS.dark;
  const primaryColor = customPrimary || cfg.color;

  if (key === "default") {
    return isDark ? createBrandTheme(primaryColor, true) : defaultTheme;
  }
  if (key === "dark") {
    return isDark ? darkTheme : createBrandTheme(primaryColor, false);
  }
  if (key === "fintech") {
    return isDark ? createBrandTheme(primaryColor, true) : fintechTheme;
  }
  return createBrandTheme(primaryColor, isDark);
}

export class MarkdownUIPreview {
  static viewInstance = null;
  static currentSource = null;
  static isDark = true;
  static currentPreset = "dark";
  static _toastTimeout = null;

  /**
   * Initializes or returns the existing <markdown-view> custom element inside the container.
   */
  static init(containerEl, isDark = true) {
    if (!containerEl) return null;
    this.isDark = isDark;

    let mv = containerEl.querySelector("markdown-view");
    if (!mv) {
      let wrapper = containerEl.querySelector(".preview-viewport-wrapper");
      if (!wrapper) {
        wrapper = document.createElement("div");
        wrapper.className = "preview-viewport-wrapper";
        wrapper.id = "previewViewportWrapper";
        containerEl.innerHTML = "";
        containerEl.appendChild(wrapper);
      }
      mv = document.createElement("markdown-view");
      mv.id = "appMarkdownView";
      mv.setAttribute("markdown-padding", "");
      wrapper.appendChild(mv);
    }

    this.viewInstance = mv;
    this.attachListeners(mv);
    this.applyCurrentTheme();
    return mv;
  }

  /**
   * Attaches interactive event listeners to <markdown-view>.
   */
  static attachListeners(mv) {
    if (!mv || mv._listenersAttached) return;
    mv._listenersAttached = true;

    // Apply native padding method matching iOS .markdownPadding()
    if (typeof mv.markdownPadding === "function") {
      mv.markdownPadding();
    }

    // Event listener for user actions (buttons, links, triggers)
    mv.addEventListener("action", (e) => {
      const detail = e.detail || {};
      const actionLabel = detail.label || detail.id || "Action";
      const triggerType = detail.trigger?.type || detail.type || "trigger";
      const triggerPayload = detail.trigger?.payload || detail.payload || "";

      console.log("MarkdownUI Action Triggered:", detail);

      // Handle variable state assignments if provided in trigger
      if (detail.trigger?.assignments && typeof mv.values === "object") {
        try {
          mv.values = { ...(mv.values || {}), ...detail.trigger.assignments };
        } catch (err) {
          console.warn("Could not assign values:", err);
        }
      }

      this.updateActionToast(`Fired [${actionLabel}] (${triggerType}${triggerPayload ? ': ' + triggerPayload : ''})`);

      const toast = document.getElementById("toast");
      if (toast) {
        toast.textContent = `Action: [${actionLabel}] → ${triggerType}${triggerPayload ? ' (' + triggerPayload + ')' : ''}`;
        toast.className = "toast toast-success toast-visible";
        setTimeout(() => {
          toast.className = "toast";
        }, 2200);
      }
    });

    // Event listener for form submissions
    mv.addEventListener("submit", (e) => {
      const detail = e.detail || {};
      console.log("MarkdownUI Form Submitted:", detail);
      if (detail.valid) {
        this.updateActionToast("✓ Form submitted successfully!");
        const toast = document.getElementById("toast");
        if (toast) {
          toast.textContent = "✓ Form Valid: Submission successful!";
          toast.className = "toast toast-success toast-visible";
          setTimeout(() => {
            toast.className = "toast";
          }, 2400);
        }
      } else {
        this.updateActionToast("⚠️ Missing required fields", true);
        const toast = document.getElementById("toast");
        if (toast) {
          toast.textContent = "⚠️ Form Incomplete: Please check required fields.";
          toast.className = "toast toast-error toast-visible";
          setTimeout(() => {
            toast.className = "toast";
          }, 2400);
        }
      }
    });

    // Event listener for live reactive state updates
    mv.addEventListener("valuesChange", (e) => {
      const detail = e.detail || {};
      console.log("MarkdownUI Values Changed:", detail);
      if (detail.key !== undefined) {
        this.updateActionToast(`State: ${detail.key} = ${JSON.stringify(detail.value)}`);
      }
    });

    // Panel open event
    mv.addEventListener("openPanel", (e) => {
      const panelId = e.detail?.panelId || "Panel";
      this.updateActionToast(`Sheet opened: ${panelId}`);
    });
  }

  /**
   * Updates real-time inline action feedback badge in the preview header.
   */
  static updateActionToast(message, isError = false) {
    const el = document.getElementById("previewActionToast");
    if (!el) return;
    el.textContent = message;
    el.className = `preview-action-toast active ${isError ? "error" : ""}`;
    clearTimeout(this._toastTimeout);
    this._toastTimeout = setTimeout(() => {
      if (el) {
        el.className = "preview-action-toast";
        el.textContent = "Ready for interaction";
      }
    }, 3200);
  }

  /**
   * Changes the active theme preset ('dark', 'default', 'fintech', 'sunset', etc.).
   */
  static setPreset(presetKey) {
    if (THEME_PRESETS[presetKey]) {
      this.currentPreset = presetKey;
      this.applyCurrentTheme();
    }
  }

  /**
   * Updates the surface mode (dark or light).
   */
  static setTheme(isDark) {
    this.isDark = isDark;
    this.applyCurrentTheme();
  }

  /**
   * Applies the resolved theme to the active MarkdownView instance.
   */
  static applyCurrentTheme() {
    if (!this.viewInstance) return;
    try {
      const resolved = resolveTheme(this.currentPreset, this.isDark);
      this.viewInstance.theme = resolved;
    } catch (err) {
      console.warn("Could not set theme on MarkdownView:", err);
    }
  }

  /**
   * Sets preview viewport width constraint ('100%', '768px', '375px').
   */
  static setViewportWidth(width) {
    const wrapper = document.getElementById("previewViewportWrapper");
    if (wrapper) {
      wrapper.style.maxWidth = width;
    }
  }

  /**
   * Renders the markdown source into the live <markdown-view> component.
   */
  static render(source, containerEl, isDark = true) {
    if (!containerEl) return;

    let mv = this.viewInstance;
    if (!mv || !containerEl.contains(mv)) {
      mv = this.init(containerEl, isDark);
    } else {
      this.attachListeners(mv);
    }

    if (mv) {
      this.setTheme(isDark);
      if (this.currentSource !== source) {
        this.currentSource = source;
        try {
          mv.content = source;
        } catch (err) {
          console.warn("MarkdownView render notice:", err);
        }
      }
    }
  }
}

