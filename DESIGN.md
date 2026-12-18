---
name: MedFiles — Connected Care
description: Calm, low-saturation clinical healthcare design system for patients and care teams.
colors:
  bg: "#f8fbfd"
  bg-subtle: "#f1f6fb"
  surface: "#ffffff"
  surface-hover: "#f5f9fd"
  border: "#e4edf6"
  border-strong: "#cad8e7"
  text: "#092242"
  text-secondary: "#31465e"
  muted: "#556b82"
  brand-navy: "#071A3D"
  brand-blue: "#0b448e"
  brand-blue-hover: "#072a5c"
  teal: "#0c6ca3"
  teal-soft: "#e7f5fc"
  teal-border: "#c9e4f5"
  logo-cyan: "#5fb8e8"
  logo-ice: "#e8f5fc"
  med-card-bg: "#f1f7fc"
  med-card-hover: "#e8f2fa"
  med-card-border: "#e2eef8"
  med-card-done-bg: "#f6f9fc"
  quick-card-bg: "#ffffff"
  quick-icon-bg: "#eaf4fc"
  quick-icon-color: "#0e4f91"
  nav-active-bg: "#e7f5fc"
  nav-active-text: "#092242"
  nav-active-icon: "#0f70a6"
  bottom-nav-bg: "#ffffff"
  ok-bg: "#e9f4fc"
  ok-text: "#0d4a8a"
  warn-bg: "#fef5e3"
  warn-text: "#8a5205"
  err-bg: "#fdeeee"
  err-text: "#a62630"
  info-bg: "#f1f6fb"
  info-border: "#e1ebf5"
  info-text: "#3b536b"
  neutral-bg: "#eff3f8"
  neutral-text: "#44596e"
typography:
  body:
    fontFamily: "\"IBM Plex Sans\", system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
rounded:
  sm: "8px"
  md: "12px"
  lg: "14px"
  card: "18px"
  pill: "999px"
---

# Design System: MedFiles — Connected Care

## Overview
**Creative North Star: "Calm Clinical Clarity"**
An airy, low-saturation healthcare workspace built around crisp white surfaces, gentle ice-blue medication cards, and deep navy accents reserved for primary actions and appointment reminders.

## Colors
Desaturated medical blues and clean neutrals keep clinical reading effortless while maintaining WCAG AA contrast across light and dark modes.

### Light Mode (`:root`)
- **Canvas & Surfaces:** `--bg` (`#f8fbfd`), `--bg-subtle` (`#f1f6fb`), `--surface` (`#ffffff`), `--surface-hover` (`#f5f9fd`), `--bottom-nav-bg` (`#ffffff`).
- **Borders & Ink:** `--border` (`#e4edf6`), `--border-strong` (`#cad8e7`), `--text` (`#092242`), `--text-secondary` (`#31465e`), `--muted` (`#556b82`).
- **Brand & Interactive Blues:** `--brand-navy` (`#071A3D`), `--brand-blue` (`#0b448e`), `--teal` (`#0c6ca3`), `--logo-cyan` (`#5fb8e8`), `--logo-ice` (`#e8f5fc`).
- **Cards & Navigation:** `--med-card-bg` (`#f1f7fc`), `--med-card-border` (`#e2eef8`), `--quick-card-bg` (`#ffffff`), `--quick-icon-bg` (`#eaf4fc`), `--quick-icon-color` (`#0e4f91`), `--nav-active-bg` (`#e7f5fc`), `--nav-active-text` (`#092242`), `--nav-active-icon` (`#0f70a6`).
- **Appointment Reminder Cards:** `--appt-gradient` (`linear-gradient(135deg, #092447 0%, #0d417a 58%, #115396 100%)`), `--appt-surface` (soft radial light-blue glow concentrated at bottom-right `96% 112%` layered over `--appt-gradient`), `--appt-border` (`rgba(255, 255, 255, 0.12)`), `--appt-glow` (`0 8px 20px rgba(9, 34, 66, 0.14)`).
- **Semantic Pills & Banners:** `--ok-bg` (`#e9f4fc`) / `--ok-text` (`#0d4a8a`), `--warn-bg` (`#fef5e3`) / `--warn-text` (`#8a5205`), `--err-bg` (`#fdeeee`) / `--err-text` (`#a62630`), `--info-bg` (`#f1f6fb`) / `--info-text` (`#3b536b`), `--neutral-bg` (`#eff3f8`) / `--neutral-text` (`#44596e`).

### Dark Mode (`body.dark`)
- **Canvas & Surfaces:** `--bg` (`#0c1623`), `--bg-subtle` (`#122032`), `--surface` (`#142336`), `--surface-hover` (`#1a2d44`), `--bottom-nav-bg` (`#1c314a`).
- **Borders & Ink:** `--border` (`#22354c`), `--border-strong` (`#324c6b`), `--text` (`#f0f5fa`), `--text-secondary` (`#c2d2e2`), `--muted` (`#98afc6`).
- **Cards, Navigation & Appointment Surface:** `--med-card-bg` (`#16273c`), `--med-card-border` (`#243952`), `--nav-active-bg` (`rgba(56, 189, 248, 0.14)`), `--nav-active-icon` (`#7dd3fc`), `--appt-surface` (soft bottom-right celeste radial sheen over dark `--appt-gradient`), `--appt-border` (`rgba(255, 255, 255, 0.1)`), `--appt-glow` (`0 8px 22px rgba(0, 0, 0, 0.35)`).

## Typography
Self-hosted `IBM Plex Sans` (`400`–`700`) in `proyecto/aplicacion/frontend/fonts/` with `tabular-nums` enabled for dates, hours, doses, and table columns.

## Shapes
Soft rounded geometry: `8px` (`--radius-sm`) for inputs, `12px`–`14px` (`--radius`, `--radius-lg`) for standard cards, `18px` for patient hero/medication/appointment cards, `22px` for floating bottom navigation, and `999px` for pills and primary CTA buttons.

## Components
- **Medication Cards (`.pt-med-card`):** Soft ice-blue surface (`--med-card-bg`) with crisp white icon tile and cerulean action pill (`#0b84c4`).
- **Appointment Reminder Cards (`.pt-appt-card`, `.hero-appt`, `.context-strip`):** Deep navy-sapphire gradient with a subtle luminous light-blue radial highlight in the bottom-right corner (`--appt-surface`, `--appt-border`, `--appt-glow`).
- **Sidebar & Bottom Nav (`.nav-link.active`, `.pt-bottom-nav`):** Pastel ice highlight (`--nav-active-bg`) with dark navy text and calm blue icon; lifted light bottom bar (`--bottom-nav-bg`).
