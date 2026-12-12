# Business Theme for Frappe / ERPNext 16

A Desk styling app adapted from [Business Theme for v15](https://github.com/gihadalgahmi2025/Business-Theme), source commit `edf61821fbb645cf09e88bcf4f3d26dea43f2e64`. Targets **Frappe Framework 16.62.0 and ERPNext 16.62.0**. Version `2.0.0a1` is a staging-quality v16 port, not a certified production release or a promise of exact v15 feature parity.

**Fresh installations only:** the app and DocType retain the `business_theme` and `Workspace Theme` identities. Do not install alongside the v15 app; no migration of existing v15 themes, list preferences, or Property Setters is included. Back up first and test on a separate staging bench.

## Features

- Site-wide default Workspace Theme, permission-restricted editing and server-compiled **unsaved, tab-local preview**, with an explicit end-preview control. With no default, native Desk is restored. Saved changes are announced through Frappe realtime when configured; reload is the fallback.
- Four sidebar treatments: Minimal and Glassmorphism (Comfortable/Compact), Floating and Expanded (Comfortable/Spacious); tint available for Glassmorphism and Floating. Native v16 sidebar and mobile navigation are retained.
- **Choose Preset** offers Balanced, Ocean, Amethyst and Graphite as editable starting points and immediately previews them. Presets change the form but are not published until saved as the default.
- Primary color with calculated black/white text, widget radius/padding and dashboard gap, and constrained component CSS. Selected Espresso solid buttons and legacy primary buttons use the theme color; semantic destructive buttons retain their own styling. Frappe's light, dark and automatic switcher remains in control.
- Body and heading stacks: Inter, System, Cairo and Serif; heading can also follow body. Default/Large/Extra Large type profiles affect compatible Desk tokens, not all fixed-size elements. Cairo is locally hosted and contains Arabic glyphs only; Latin uses fallback fonts.
- English/Arabic labels, direction synchronization and a user language action in the v16 sidebar settings. Switching saves the current user's language and reloads; it refuses while a form has unsaved changes.
- Desktop List View: personal browser-local column widths, pointer drag, keyboard arrows (Shift for larger steps), Home and double-click reset, RTL-aware direction, accessible separator labels and focus. Settings are stored per browser origin, user and DocType; not shared across devices. This avoids modifying Frappe's shared List View Settings. Disabled for mobile and lists with scrolling disabled. Frappe controls which fields are selectable, its native limit, and other list behavior.

## Installation on a separate staging bench

These commands use the extracted checkout directly, not the upstream v15 GitHub repository. The source folder must remain in place for the editable installation. Replace the paths and site, and use your bench's environment and supported Node/Python versions. This manual registration approach was used for the disposable test bench; deployment conventions may differ on managed hosting.

```bash
cd ~/frappe-bench
SITE=staging.example.com
THEME_SRC=/absolute/path/to/extracted/business_theme
# Confirm no existing app with the same name before continuing.
test ! -e apps/business_theme || { echo 'business_theme already exists; stop'; exit 1; }
ln -s "$THEME_SRC" apps/business_theme
bench pip install -e apps/business_theme
grep -qxF business_theme sites/apps.txt || echo business_theme >> sites/apps.txt
bench --site "$SITE" install-app business_theme
bench --site "$SITE" migrate
bench build --apps business_theme
bench --site "$SITE" clear-cache
```

Restart web/workers as appropriate to your bench, then hard-refresh Desk. `tinycss2` is a Python dependency installed with the package. A Git-hosted copy of this v16 checkout can instead be installed using the usual `bench get-app` workflow. The original reference URL points to the v15 app, **not** this port. The local `bench get-app --soft-link` path was not reliable in the tested bench, hence the explicit steps above.

## Use

1. As System Manager, search for **Workspace Theme** in Desk and create a record.
2. Choose a preset or configure color, sidebar, fonts and type scale. Click **Preview Theme** to compile the current unsaved values in this tab. End the preview to restore the latest saved default.
3. Check **Default Desk Theme** and save to apply site-wide. To restore native Desk, unset/delete the default and reload if realtime is unavailable. Only one default is allowed; selecting another replaces the former default.
4. Check workspaces, real forms and list/report pages in both languages and light/dark. Frappe's User settings can also set the language if the menu integration is not available.

### Advanced settings

**Widget and Dashboard Settings** accepts an optional JSON object of integer pixels:

```json
{"widget_radius": 12, "widget_padding": 12, "dashboard_gap": 16}
```

Radius is 0–32; padding and gap are 4–32. Custom CSS is parsed and restricted to allowed properties and the selectors `.widget`, `.widget-title`, `.desk-sidebar`, `.standard-sidebar-item`, `.page-head`, `.navbar`. At-rules, URLs, arbitrary selectors and `!important` are rejected. `.desk-sidebar` is an editor alias translated to v16 `.body-sidebar`. This parser is not a substitute for a security or CSP review. Runtime inline style elements and properties require a compatible Content Security Policy; a short flash of native styling is possible.

## Verification and known limitations

On a disposable local site with Frappe **16.62.0** and ERPNext **16.62.0** installed, seven Frappe integration tests passed; the app-only JavaScript/CSS and RTL bundles built; and headless Chromium logged into real Desk and checked publishing/preview of all four sidebar styles, preset selection, light/dark switching, English/Arabic reload and RTL, User list keyboard and pointer resizing, reset and reload persistence. A separate browser run confirmed Cairo font asset delivery. Six mock Desk tests and five standalone compiler tests also passed. The original full Frappe build exceeded the constrained test environment's resources; exact-commit prebuilt Frappe/ERPNext assets were used instead.

The disposable site's ERPNext setup wizard was bypassed, so company setup, business workflows, reports and realtime socket delivery were **not** validated. The integration tests cover post-commit cache invalidation and permission checks, not the whole operational deployment. Mobile/docked sidebar appearance, responsive behavior, browser/screen-reader accessibility, contrast across all custom palettes, multi-site isolation, CSP, extensive list/virtual-row scenarios, and end-to-end realtime across sessions still need verification on your own fully configured staging site. Visual results can vary; no WCAG certification is claimed.

No website/login, print/PDF, independent frontend-app theming, font uploads, or v15 data migration is provided. The app does not claim every v15 list feature or perfect component coverage. Review and test other installed custom apps and v16 updates before deployment.

## Run tests

```bash
python -m unittest discover -s tests/unit -v
npm ci --prefix tests/desk
npm test --prefix tests/desk
python -m compileall -q business_theme
bench --site staging.example.com run-tests --app business_theme
```

The default JS tests mock Desk; the live browser test is skipped unless explicitly enabled. It **creates and deletes a default theme, changes the test user's language and theme, and changes browser-local list widths**; use a disposable site and privileged disposable user only. Install Chromium separately, then:

```bash
BT_TEST_DISPOSABLE=1 \
BT_TEST_BASE_URL=http://localhost:8000 \
BT_TEST_USER=Administrator BT_TEST_PASSWORD='your-test-password' \
CHROMIUM_PATH=/usr/bin/chromium \
node --test tests/desk/live-bench.test.cjs
```

Do not put production credentials in commands or run the live test on production. Its cleanup is best effort if interrupted. Configure the site and realtime services normally when testing those separately.

## License

Adapted from the MIT-licensed reference; `license.txt` is retained as supplied, including its placeholder copyright fields. The bundled Cairo Arabic font is under the [SIL OFL](business_theme/public/fonts/Cairo-OFL.txt).
