(() => {
const BUSINESS_THEME_PRESETS = {
	"Balanced": { primary_color: "#176b68", sidebar_style: "Minimal", sidebar_density: "Comfortable", font_family: "Inter" },
	"Ocean": { primary_color: "#2455a6", sidebar_style: "Floating", sidebar_density: "Comfortable", font_family: "Inter" },
	"Amethyst": { primary_color: "#6741a5", sidebar_style: "Glassmorphism", sidebar_density: "Comfortable", font_family: "Inter" },
	"Graphite": { primary_color: "#334155", sidebar_style: "Expanded", sidebar_density: "Comfortable", font_family: "System" },
};

function business_theme_preview(frm) {
	const { primary_color, sidebar_style, sidebar_density, sidebar_tint, font_family, heading_font_family, font_scale } = frm.doc;
	// Ace updates the model on a debounce; use the latest editor keystroke.
	const editor_value = (field) => frm.fields_dict[field]?.editor?.getValue() ?? frm.doc[field];
	return frappe.business_theme.preview({
		primary_color, sidebar_style, sidebar_density, sidebar_tint, font_family,
		heading_font_family, font_scale, custom_css: editor_value("custom_css"),
		settings_json: editor_value("settings_json"),
	});
}

frappe.ui.form.on("Workspace Theme", {
	refresh(frm) {
		frappe.business_theme.sync_locale();
		frm.trigger("sidebar_style");
		frm.add_custom_button(__("Preview Theme"), () => business_theme_preview(frm));
		frm.add_custom_button(__("Choose Preset"), () => {
			frappe.prompt({ fieldtype: "Select", fieldname: "preset", label: __("Preset"),
				options: Object.keys(BUSINESS_THEME_PRESETS).join("\n"), reqd: 1 }, async ({ preset }) => {
				const values = BUSINESS_THEME_PRESETS[preset];
				if (!values) return;
				await frm.set_value({ ...values, sidebar_tint: "" });
				await business_theme_preview(frm);
			}, __("Choose Preset"), __("Preview"));
		});
	},
	sidebar_style(frm) {
		const options = frappe.boot.business_theme?.sidebars?.[frm.doc.sidebar_style];
		if (!options) return;
		frm.toggle_display("sidebar_tint", options.tinted);
		frm.set_df_property("sidebar_density", "options", options.densities.join("\n"));
		if (!options.densities.includes(frm.doc.sidebar_density)) return frm.set_value("sidebar_density", options.densities[0]);
	},
	after_save() {
		frappe.business_theme.end_preview();
		return frappe.business_theme.refresh_active();
	},
});

})();
