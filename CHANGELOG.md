# Changelog

## v2.0.0 - 2026-12-12

Primary release of **Business Theme** for Frappe Framework 16 and ERPNext 16 (`>=16.62.0,<17.0.0`).

### Included Features
- **Workspace Theme DocType**: Site-wide default theme with unique `default_slot` enforcement, System Manager permissions, after-commit Redis/bootinfo cache invalidation, and realtime change notifications.
- **Tab-Local Preview & Presets**: Live unsaved preview (`Preview Theme` / `End Preview`) and starter presets (`Balanced`, `Ocean`, `Amethyst`, `Graphite`).
- **Sidebar & Palette Styling**: Four v16 `.body-sidebar` styles (`Minimal`, `Glassmorphism`, `Floating`, `Expanded`), density modes (`Comfortable`, `Compact`, `Spacious`), optional sidebar tint, primary color with automatic WCAG contrast foreground, and Espresso solid button theming.
- **Typography & RTL/Arabic Support**: `Inter`, `System`, `Cairo` (locally bundled Arabic variable font), and `Serif` font stacks, independent heading font, type scaling (`Default`, `Large`, `Extra Large`), RTL/LTR synchronization, sidebar language switcher action, and complete English/Arabic translations.
- **Constrained Custom CSS & Widget Tokens**: `tinycss2`-validated component CSS compiler and validated `settings_json` (`widget_radius`, `widget_padding`, `dashboard_gap`).
- **Personal List View Column Resizing**: Browser-local per-user/per-DocType column width resizing with pointer drag, keyboard arrows, Home/double-click reset, and RTL support.
