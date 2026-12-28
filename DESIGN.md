---
name: Minh Khai Field Guide (Production)
description: Practical B2B agro-supply e-commerce storefront, technical dosage guide, and operations console.
colors:
  primary: "#14452F"
  primary-strong: "#0E3323"
  primary-soft: "#EBF2EE"
  accent: "#D97706"
  accent-hover: "#B45309"
  accent-text: "#92400E"
  accent-soft: "#FEF3C7"
  background: "#FFFFFF"
  surface: "#F8F9F7"
  ink: "#1E293B"
  muted: "#475569"
  border: "#DCE3DE"
  danger: "#B91C1C"
  success: "#15803D"
  info: "#1D4ED8"
typography:
  display: { fontFamily: "Be Vietnam Pro", fontSize: 42px, fontWeight: 700, lineHeight: 1.15, letterSpacing: "-0.025em" }
  heading: { fontFamily: "Be Vietnam Pro", fontSize: 28px, fontWeight: 700, lineHeight: 1.25, letterSpacing: "-0.02em" }
  body: { fontFamily: "Be Vietnam Pro", fontSize: 15px, fontWeight: 400, lineHeight: 1.6 }
  label: { fontFamily: "Be Vietnam Pro", fontSize: 13px, fontWeight: 600, lineHeight: 1.4 }
  data: { fontFamily: "JetBrains Mono", fontSize: 13px, fontWeight: 500, lineHeight: 1.5, fontVariantNumeric: "tabular-nums" }
rounded:
  none: 0px
  sm: 3px
  md: 4px
  lg: 6px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
---

# Minh Khai BVTV — Production Visual Spec

## Overview
A grounded, high-contrast B2B e-commerce catalog and technical reference for Vietnamese plant protection products, designed for farmers, cooperatives, and agricultural input dealers.

## Color System
- **Primary (`#14452F`):** deep forest green for navigation anchor, headers, primary buttons, and structural trust cues.
- **Accent (`#D97706`):** restrained harvest amber for primary commercial CTAs (Add to Cart, Checkout, Wholesale Quote, active highlights). Use `#92400E` when amber appears as text on white/soft backgrounds for WCAG AA contrast.
- **Background & Surface (`#FFFFFF` / `#F8F9F7`):** crisp alternating bands with fine `#DCE3DE` hairline borders.
- **Ink (`#1E293B` / `#475569`):** high-legibility slate text hierarchy.

## Typography & Numeric Clarity
- `Be Vietnam Pro` for Vietnamese headings, UI controls, and articles.
- `JetBrains Mono` / `tabular-nums` on every price (VNĐ), SKU, order code, stock count, discount percentage, and dosage measurement.
- Local CSS bundle compiled cleanly with zero runtime CDN script dependency; bundled `lucide.min.js` serves icons offline.

## Interaction & Component Rules
- Flat surfaces, subtle 1px hairline borders, crisp 3–6px radii (no pill bloat, no decorative gradients, no bouncy scale lifts).
- Explicit visible focus rings (`2px solid #D97706` or `#14452F`), minimum 44px touch targets on primary controls.
- Full responsive layout from 375px mobile to 1440px desktop with accessible horizontal scroll wrappers on technical tables.
- Graceful image fallback: every product image loads from `/assets/images/...` with safe inline SVG fallback on error so broken image icons never appear.
