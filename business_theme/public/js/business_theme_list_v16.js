/* v16 list enhancement: browser-local widths; never change shared List Settings. */
(() => {
	const MIN = 80, MAX = 800;
	const installed = Symbol.for("business_theme.list_v16");
	const clamp = (n) => Math.max(MIN, Math.min(MAX, Math.round(n)));
	const rootFor = (view) => view?.$result?.[0];
	const keyFor = (view) => `business_theme:v16:widths:${location.host}:${frappe.session.user}:${view.doctype}`;
	function savedWidths(view) {
		if (!view._btLocalWidths) {
			view._btLocalWidths = Object.create(null);
			try {
				const raw = JSON.parse(localStorage.getItem(keyFor(view)) || "{}");
				if (raw && typeof raw === "object" && !Array.isArray(raw)) {
					for (const [key, value] of Object.entries(raw)) {
						if (key !== "__proto__" && Number.isFinite(value) && value >= MIN && value <= MAX)
							view._btLocalWidths[key] = value;
					}
				}
			} catch (_) { /* storage can be blocked */ }
		}
		return view._btLocalWidths;
	}
	function save(view) {
		try { localStorage.setItem(keyFor(view), JSON.stringify(savedWidths(view))); } catch (_) { /* temporary only */ }
	}
	function cells(root, name) {
		return Array.from(root.querySelectorAll(".level-left .list-row-col[data-fieldname]"))
			.filter((cell) => cell.getAttribute("data-fieldname") === name);
	}
	function apply(view) {
		const root = rootFor(view);
		if (!root || view.list_view_settings?.disable_scrolling || frappe.is_mobile?.()) return;
		for (const [name, width] of Object.entries(savedWidths(view))) {
			for (const cell of cells(root, name)) {
				cell.style.width = `${width}px`;
				cell.style.flex = `0 0 ${width}px`;
			}
		}
		view.toggle_right_border?.();
	}
	function setWidth(view, name, value) {
		const root = rootFor(view);
		if (!root) return;
		if (value === null) {
			delete savedWidths(view)[name];
			for (const cell of cells(root, name)) {
				cell.style.removeProperty("width");
				cell.style.removeProperty("flex");
			}
			view.apply_column_widths?.();
		} else {
			savedWidths(view)[name] = clamp(value);
			apply(view);
		}
	}
	function addHandles(view) {
		const root = rootFor(view);
		if (!root || view.view_name !== "List" || view.list_view_settings?.disable_scrolling || frappe.is_mobile?.()) return;
		const header = root.querySelector(".list-row-head .list-header-subject");
		if (!header) return;
		root.classList.add("bt-personal-columns");
		for (const cell of header.querySelectorAll(":scope > .list-row-col[data-fieldname]")) {
			const name = cell.getAttribute("data-fieldname");
			if (!name || name === "undefined" || cell.querySelector(".bt-column-resize")) continue;
			const handle = document.createElement("span");
			handle.className = "bt-column-resize";
			handle.tabIndex = 0;
			handle.setAttribute("role", "separator");
			handle.setAttribute("aria-orientation", "vertical");
			const column = view.columns?.find((col) => (col.type === "Status" ? "status_field" : col.df?.fieldname) === name);
			const label = __(column?.df?.label || column?.type || name);
			handle.setAttribute("aria-label", __("Resize {0} column", [label]));
			handle.setAttribute("aria-valuemin", MIN);
			handle.setAttribute("aria-valuemax", MAX);
			handle.title = __("Drag or use arrow keys to resize; double-click or press Home to reset");
			const current = () => savedWidths(view)[name] ?? clamp(cell.getBoundingClientRect().width || 150);
			const updateAria = () => handle.setAttribute("aria-valuenow", current());
			const direction = () => getComputedStyle(root).direction === "rtl" ? -1 : 1;
			const reset = () => { setWidth(view, name, null); save(view); updateAria(); };
			updateAria();
			handle.addEventListener("focus", updateAria);
			for (const event of ["mousedown", "click"]) handle.addEventListener(event, (e) => e.stopPropagation());
			handle.addEventListener("dblclick", (e) => { e.preventDefault(); e.stopPropagation(); reset(); });
			handle.addEventListener("keydown", (e) => {
				if (!["ArrowLeft", "ArrowRight", "Home"].includes(e.key)) return;
				e.preventDefault(); e.stopPropagation();
				if (e.key === "Home") return reset();
				setWidth(view, name, current() + (e.key === "ArrowRight" ? 1 : -1) * direction() * (e.shiftKey ? 40 : 10));
				save(view); updateAria();
			});
			let drag;
			handle.addEventListener("pointerdown", (e) => {
				if (e.button !== 0) return;
				e.preventDefault(); e.stopPropagation();
				drag = { id: e.pointerId, x: e.clientX, width: current(), direction: direction() };
				handle.setPointerCapture(e.pointerId);
			});
			handle.addEventListener("pointermove", (e) => {
				if (!drag || e.pointerId !== drag.id) return;
				setWidth(view, name, drag.width + (e.clientX - drag.x) * drag.direction); updateAria();
			});
			const end = (e) => {
				if (!drag || e.pointerId !== drag.id) return;
				if (e.type === "pointercancel") setWidth(view, name, drag.width);
				drag = null; save(view); updateAria();
			};
			handle.addEventListener("pointerup", end); handle.addEventListener("pointercancel", end);
			cell.appendChild(handle);
		}
		apply(view);
	}
	function install() {
		const proto = frappe.views?.ListView?.prototype;
		if (!proto || Object.prototype.hasOwnProperty.call(proto, installed)) return;
		if (!["render_header", "apply_column_widths", "after_render"].every((name) => typeof proto[name] === "function")) return;
		proto[installed] = true;
		for (const name of ["render_header", "apply_column_widths", "after_render"]) {
			const original = proto[name];
			proto[name] = function (...args) {
				const result = original.apply(this, args);
				if (this.view_name === "List") {
					if (name === "render_header") addHandles(this);
					else apply(this);
				}
				return result;
			};
		}
	}
	frappe.business_theme_list = { install, diagnostics() {
		const view = window.cur_list, root = rootFor(view);
		return { version: "16.1", patched: !!frappe.views?.ListView?.prototype?.[installed],
			active: !!root?.classList.contains("bt-personal-columns"),
			handles: root?.querySelectorAll(".bt-column-resize").length || 0,
			clientWidth: root?.parentElement?.clientWidth || 0, scrollWidth: root?.parentElement?.scrollWidth || 0 };
	} };
	install();
	document.addEventListener("DOMContentLoaded", install, { once: true });
	if (typeof $ === "function") $(document).on("app_ready", install);
	frappe.router?.on?.("change", install);
})();
