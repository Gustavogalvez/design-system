/** Date picker M3 Expressive (docked y modal). API: date-picker.d.ts. */
import {
cancelFocusFrame,
closeOthers,
focusWhenReady,
lockScroll,
syncToggles,
trapTab,
unlockScroll,
} from "./_shared.js";
const K = new Map();
const O = "m3-date-picker-modal--open";
const C = "m3-date-picker--month-change";
const B = new Date(2024, 0, 1, 12);
const Q = new Set(["dmy", "mdy", "ymd"]);
const T = {
es: {
month: "Mes",
year: "Año",
format: "Formato",
date: "Fecha",
edit: "Introducir fecha",
calendar: "Mostrar calendario",
invalid: "Fecha no válida. Usa el formato",
noDate: "Sin fecha",
},
en: {
month: "Month",
year: "Year",
format: "Format",
date: "Date",
edit: "Enter date",
calendar: "Show calendar",
invalid: "Invalid date. Use the format",
noDate: "No date",
},
ar: {
month: "الشهر",
year: "السنة",
format: "التنسيق",
date: "التاريخ",
edit: "إدخال التاريخ",
calendar: "عرض التقويم",
invalid: "تاريخ غير صالح. استخدم التنسيق",
noDate: "بلا تاريخ",
},
};
export function datePickerStrings(a = "es") {
const b = String(a || "es").toLowerCase().split("-")[0];
return T[b] || T.es;
}
export function dateInputPattern(
a = "es",
b = dateOrderForLocale(a),
) {
const c = String(a || "es").toLowerCase().startsWith("es");
const d = { d: "dd", m: "mm", y: c ? "aaaa" : "yyyy" };
return [...b].map((e) => d[e]).join("/");
}
export function msUntilNextDay(a = new Date()) {
const b = new Date(
a.getFullYear(),
a.getMonth(),
a.getDate() + 1,
0,
0,
1,
);
return Math.max(1, b.getTime() - a.getTime());
}
export function dateOrderForLocale(a = "es") {
try {
const b = new Intl.DateTimeFormat(a, {
day: "numeric",
month: "numeric",
year: "numeric",
calendar: "gregory",
})
.formatToParts(new Date(2026, 10, 23, 12))
.filter((p) => p.type === "day" || p.type === "month" || p.type === "year")
.map((p) => p.type[0])
.join("");
if (Q.has(b)) return b;
} catch {

}
return "dmy";
}
export function formatDateInput(a, b = "es", c = null) {
const d = Q.has(c) ? c : dateOrderForLocale(b);
const e = {
d: p(a.getDate()),
m: p(a.getMonth() + 1),
y: String(a.getFullYear()).padStart(4, "0"),
};
return [...d].map((f) => e[f]).join("/");
}
export function parseDateInput(a, b = "es", c = null) {
if (typeof a !== "string") return null;
const d = a.trim().split(/[/.\-\s]+/).filter(Boolean);
if (d.length !== 3 || d.some((p) => !/^\d+$/.test(p))) return null;
const e = Q.has(c) ? c : dateOrderForLocale(b);
let f;
let g;
let h;
if (d[0].length === 4) {
[f, g, h] = d.map(Number);
if (d[1].length > 2 || d[2].length > 2) return null;
} else {
if (e === "ymd" || d[2].length !== 4) return null;
if (d[0].length > 2 || d[1].length > 2) return null;
[g, h, f] = e === "mdy" ? d.map(Number) : [d[1], d[0], d[2]].map(Number);
}
if (
!Number.isInteger(f) ||
f < 1000 ||
f > 9999 ||
g < 1 ||
g > 12 ||
h < 1 ||
h > M(f, g - 1)
) {
return null;
}
return new Date(f, g - 1, h, 12);
}
export function weekStartForLocale(a = "es") {
try {
const b = new Intl.Locale(a);
const c = typeof b.getWeekInfo === "function" ? b.getWeekInfo() : b.weekInfo;
if (c && Number.isInteger(c.firstDay)) return c.firstDay % 7;
} catch {

}
return 1;
}
let U = 0;
function p(a) {
return String(a).padStart(2, "0");
}
function N(a) {
return new Date(
a.getFullYear(),
a.getMonth(),
a.getDate(),
12,
0,
0,
0,
);
}
function I(a) {
return `${a.getFullYear()}-${p(a.getMonth() + 1)}-${p(
a.getDate(),
)}`;
}
function P(a) {
if (typeof a !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(a)) {
return null;
}
const [b, c, d] = a.split("-").map(Number);
const e = new Date(b, c - 1, d, 12);
if (
e.getFullYear() !== b ||
e.getMonth() !== c - 1 ||
e.getDate() !== d
) {
return null;
}
return e;
}
function D(a, b) {
const c = new Date(a);
c.setDate(c.getDate() + b);
return N(c);
}
function M(a, b) {
return new Date(a, b + 1, 0).getDate();
}
function A(a, b) {
const c = a.getFullYear();
const d = a.getMonth();
const e = new Date(c, d + b, 1, 12);
e.setDate(
Math.min(a.getDate(), M(e.getFullYear(), e.getMonth())),
);
return N(e);
}
function R(a) {
return getComputedStyle(a).direction === "rtl";
}
function L(a) {
const b = a.ownerDocument;
return (
a.closest("[lang]")?.getAttribute("lang") ||
b?.documentElement.lang ||
"es"
);
}
function F(a, b) {
try {
return new Intl.DateTimeFormat(a, b);
} catch {
return new Intl.DateTimeFormat("es", b);
}
}
function S(a, b) {
if (!a) return;
for (const c in b) {
const d = b[c];
if (d && !a.hasAttribute(c)) a.setAttribute(c, d);
}
}
const E = (a) =>
String(a).replace(/[&<>"]/g, (b) => ({
"&": "&amp;",
"<": "&lt;",
">": "&gt;",
'"': "&quot;",
})[b]);
export class DatePicker {
constructor(a, b = {}) {
if (!(a instanceof HTMLElement)) {
throw new TypeError("DatePicker necesita un elemento raíz.");
}
const c = K.get(a);
if (c) return c;
this.grid = a.querySelector(
"[data-date-picker-grid], [role='grid']",
);
if (!this.grid) {
throw new Error(
"DatePicker: falta la rejilla [data-date-picker-grid] dentro del root.",
);
}
this.root = a;
this.modal = a.closest("[data-date-picker-modal]");
this.isModal = Boolean(this.modal);
this.nativeDialog = Boolean(
this.modal &&
typeof HTMLDialogElement !== "undefined" &&
this.modal instanceof HTMLDialogElement,
);
this.scrim =
this.modal?.querySelector("[data-date-picker-scrim]") || null;
this.periodEl = a.querySelector(
"[data-date-picker-period], .m3-date-picker__period",
);
this.selectedEl = a.querySelector(
"[data-date-picker-selected], .m3-date-picker__selected",
);
this.labelEl = a.querySelector(
"[data-date-picker-label], .m3-date-picker__label",
);
this.prevButton = a.querySelector("[data-date-picker-prev]");
this.nextButton = a.querySelector("[data-date-picker-next]");
this.confirmButton = a.querySelector("[data-date-picker-confirm]");
this.editButton = a.querySelector("[data-date-picker-edit]");
this.inputView = a.querySelector("[data-date-picker-input-view]");
this.inputEl = a.querySelector("[data-date-picker-input]");
this.inputError = a.querySelector("[data-date-picker-input-error]");
this.menuEl = null;
this._0 = null;
this._1 = null;
if (!a.id) a.id = `m3-date-picker-${++U}`;
this.id = a.id;
for (const [j, k] of [
[this.labelEl, "label"],
[this.selectedEl, "selected"],
[this.periodEl, "period"],
]) {
if (j && !j.id) j.id = `${this.id}-${k}`;
}
const d = {
"aria-labelledby": this.labelEl?.id,
"aria-describedby": this.selectedEl?.id,
};
if (this.isModal && this.nativeDialog) {
S(this.modal, d);
} else if (this.isModal) {
a.setAttribute("role", "dialog");
a.setAttribute("aria-modal", "true");
S(a, { tabindex: "-1", ...d });
} else {
S(a, { role: "group", ...d });
}
S(this.grid, {
role: "grid",
"aria-labelledby": this.periodEl?.id,
});
this.options = {
returnFocus: true,
lockScroll: true,
closeOnSelect: false,
initialFocus: null,
...b,
};
if (a.dataset.datePickerReturnFocus === "false") {
this.options.returnFocus = false;
}
if (a.dataset.datePickerLockScroll === "false") {
this.options.lockScroll = false;
}
if (a.dataset.datePickerCloseOnSelect === "true") {
this.options.closeOnSelect = true;
}
this.locale = L(a);
const e = (j) =>
F(this.locale, { calendar: "gregory", ...j });
this.fullFormatter = e({
weekday: "long",
day: "numeric",
month: "long",
year: "numeric",
});
this.longFormatter = e({
day: "numeric",
month: "long",
year: "numeric",
});
this.periodFormatter = e({ month: "long", year: "numeric" });
this.shortWeekdayFormatter = e({ weekday: "short" });
this.longWeekdayFormatter = e({ weekday: "long" });
this.monthFormatter = e({ month: "long" });
this.numberFormatter = G(this.locale);
this.strings = datePickerStrings(this.locale);
this.dateOrder = Q.has(a.dataset.datePickerInputFormat)
? a.dataset.datePickerInputFormat
: dateOrderForLocale(this.locale);
this.weekStart = weekStartForLocale(this.locale);
this.today = N(new Date());
this._2 = null;
const f =
a.dataset.date ||
a.querySelector('[aria-selected="true"][data-date]')?.dataset.date ||
a.querySelector(`[data-date="${I(this.today)}"]`)?.dataset.date ||
null;
this.value = P(f);
this.committed = this.value ? new Date(this.value) : null;
const g = this.value || this.today;
const h = Number.parseInt(a.dataset.year, 10);
const i = Number.parseInt(a.dataset.month, 10);
this.viewYear = Number.isInteger(h)
? h
: g.getFullYear();
this.viewMonth = Number.isInteger(i)
? Math.min(11, Math.max(0, i - 1))
: g.getMonth();
this.viewMode = "day";
this.inputMode = false;
this.isOpen = this.isModal
? this.nativeDialog
? this.modal.hasAttribute("open")
: this.modal.classList.contains(O)
: true;
this._3 = null;
this._4 = false;
this._5 = null;
this._6 = false;
this._7 = null;
for (const j of Object.getOwnPropertyNames(DatePicker.prototype)) {
if (j.startsWith("_") && typeof this[j] === "function") {
this[j] = this[j].bind(this);
}
}
this.grid.addEventListener("click", this._8);
this.grid.addEventListener("focusin", this._9);
this.grid.addEventListener("keydown", this._a);
a.addEventListener("keydown", this._b);
a.addEventListener("focusout", this._c);
a.addEventListener("input", this._d);
a.addEventListener("focusin", this._e);
document.addEventListener("click", this._f);
document.addEventListener("keydown", this._g);
document.addEventListener("visibilitychange", this._e);
a.ownerDocument.defaultView?.addEventListener(
"focus",
this._e,
);
this.prevButton?.addEventListener("click", this._h);
this.nextButton?.addEventListener("click", this._i);
this.scrim?.addEventListener("click", this._j);
this.modal?.addEventListener("click", this._k);
if (this.nativeDialog) {
this.modal.addEventListener("cancel", this._l);
this.modal.addEventListener("close", this._onDialogClose);
}
this._m();
this._n();
this._o();
this._p();
this._q();
if (this.isModal) {
this._r();
if (this.isOpen) {
this.committed = this.value ? new Date(this.value) : null;
this._s();
this._t(this._u());
}
}
K.set(a, this);
}
/** Abre el modal; opener recupera el foco. */
open(a = document.activeElement) {
if (!this.isModal || this._4 || this.isOpen) return this;
closeOthers(K, this, (c) => c.isModal && c.isOpen);
this._v();
this._3 = a instanceof HTMLElement ? a : null;
this.isOpen = true;
if (this.inputMode) this._w(false, { focus: false });
if (this.viewMode !== "day") this._x("day", { focus: false });
const b = this.value || this.today;
this.viewYear = b.getFullYear();
this.viewMonth = b.getMonth();
this._o();
this.modal.classList.add(O);
if (this.nativeDialog && !this.modal.open) {
this.modal.showModal();
}
this._r();
this._p();
this._s();
this._t(this._u());
this._y("date-picker:open");
return this;
}
/** Cierra el modal; opcionalmente revierte y devuelve el foco. */
close({ a = this.options.returnFocus, b = false } = {}) {
if (!this.isModal || this._4 || !this.isOpen) return this;
if (b) this._z();
this.isOpen = false;
this.modal.classList.remove(O);
if (this.nativeDialog && this.modal.open) this.modal.close();
this._p();
this._10();
this._11(a);
return this;
}
_11(a) {
const b = this._3;
this._3 = null;
if (a && b?.isConnected) {
b.focus({ preventScroll: true });
} else if (this.root.contains(document.activeElement)) {
document.activeElement.blur();
}
this._r();
this._y("date-picker:close");
}
toggle(a = document.activeElement) {
return this.isOpen ? this.close() : this.open(a);
}
/** Confirma el borrador y emite date-picker:confirm. */
confirm() {
if (this._4) return this;
if (this.inputMode && this.inputEl) {
const a = this._12();
if (!a) {
this.inputEl.focus({ preventScroll: true });
return this;
}
}
if (!this.value) return this;
this.committed = new Date(this.value);
if (this.confirmButton) this.confirmButton.disabled = false;
this._y("date-picker:confirm");
if (this.isModal && this.isOpen) {
this.close({ revert: false });
}
return this;
}
/** Descarta el borrador y vuelve al último valor confirmado. */
cancel({ restoreFocus = this.options.returnFocus } = {}) {
if (this._4) return this;
this._z();
if (this.isModal && this.isOpen) {
this.close({ restoreFocus, revert: false });
}
return this;
}
/** Selecciona una fecha sin confirmar. */
select(a, { focus = false, b = true, source = "api" } = {}) {
if (this._4) return this;
const c = typeof a === "string" ? P(a) : N(a);
if (!c || Number.isNaN(c.getTime())) return this;
const d = this.value ? new Date(this.value) : null;
const e = I(c);
if (d && I(d) === e) {
if (focus) this._t(e);
return this;
}
this.value = c;
this.root.dataset.date = e;
const f =
c.getFullYear() !== this.viewYear ||
c.getMonth() !== this.viewMonth;
if (f) {
this._13(c);
this._o({ focusIso: e, focus });
} else {
this._14();
if (focus) this._t(e);
}
if (b) {
this._y("date-picker:change", {
previousDate: d,
previousIso: d ? I(d) : null,
source,
});
}
if (this.isModal && this.isOpen && this.options.closeOnSelect) {
this.confirm();
}
return this;
}
get selectedDate() {
return this.value ? new Date(this.value) : null;
}
get confirmedDate() {
return this.committed ? new Date(this.committed) : null;
}
/** Retira listeners y DOM generado; idempotente. */
destroy() {
if (this._4) return;
this._4 = true;
clearTimeout(this._15);
clearTimeout(this._2);
this._16 = false;
this.root.classList.remove(C);
const a = this._3;
const b = this.isOpen;
this.grid.removeEventListener("click", this._8);
this.grid.removeEventListener("focusin", this._9);
this.grid.removeEventListener("keydown", this._a);
this.root.removeEventListener("keydown", this._b);
this.root.removeEventListener("focusout", this._c);
this.root.removeEventListener("input", this._d);
this.root.removeEventListener("focusin", this._e);
document.removeEventListener("click", this._f);
document.removeEventListener("keydown", this._g);
document.removeEventListener("visibilitychange", this._e);
this.root.ownerDocument.defaultView?.removeEventListener(
"focus",
this._e,
);
this.prevButton?.removeEventListener("click", this._h);
this.nextButton?.removeEventListener("click", this._i);
this.scrim?.removeEventListener("click", this._j);
this.modal?.removeEventListener("click", this._k);
if (this.nativeDialog) {
this.modal.removeEventListener("cancel", this._l);
this.modal.removeEventListener("close", this._onDialogClose);
if (this.modal.open) this.modal.close();
}
cancelFocusFrame(this);
this._10();
this.modal?.classList.remove(O);
this.modal?.removeAttribute("inert");
this.modal?.removeAttribute("aria-hidden");
if (this.menuEl) {
this.menuEl.remove();
this.menuEl = null;
}
this._1?.remove();
this._1 = null;
this.monthButton = null;
this.yearButton = null;
this._0 = null;
this.periodEl?.classList.remove("m3-date-picker__period--live-only");
const c = this.root.querySelector(".m3-date-picker__toolbar");
if (c) c.hidden = false;
const d = this.root.querySelector(".m3-date-picker__calendar");
if (d) d.hidden = false;
if (this.inputView) this.inputView.hidden = true;
if (this.editButton) {
const e = this.editButton.querySelector(".m3-icon");
if (e) e.textContent = "edit";
this.editButton.setAttribute("aria-label", this.strings.edit);
this.editButton.title = this.strings.edit;
}
this.prevButton?.removeAttribute("aria-keyshortcuts");
this.nextButton?.removeAttribute("aria-keyshortcuts");
for (const e of document.querySelectorAll("[data-date-picker-open]")) {
if (e.getAttribute("data-date-picker-open") !== this.id) continue;
e.removeAttribute("aria-expanded");
e.removeAttribute("aria-controls");
e.removeAttribute("aria-haspopup");
}
if (b && a?.isConnected) {
a.focus({ preventScroll: true });
}
this.isOpen = false;
this._3 = null;
K.delete(this.root);
}
_13(a) {
this.viewYear = a.getFullYear();
this.viewMonth = a.getMonth();
this.root.dataset.year = String(this.viewYear);
this.root.dataset.month = String(this.viewMonth + 1);
}
_z() {
const a = this.value ? new Date(this.value) : null;
this.value = this.committed ? new Date(this.committed) : null;
const previousIso = a ? I(a) : null;
const b = this.value ? I(this.value) : null;
if (previousIso === b) return;
if (b) {
this.root.dataset.date = b;
} else {
delete this.root.dataset.date;
}
if (this.value) {
this._13(this.value);
this._o({ focusIso: b });
} else {
this._o();
}
this._y("date-picker:change", {
previousDate: a,
previousIso,
source: "cancel",
});
}
_14() {
const a = this.value ? I(this.value) : null;
for (const b of this.grid.querySelectorAll("[data-date]")) {
const c = b.dataset.date === a;
b.classList.toggle("m3-date-picker__day--selected", c);
b.setAttribute("aria-selected", c ? "true" : "false");
}
if (this.selectedEl) {
this.selectedEl.textContent = this.value
? this.longFormatter.format(this.value)
: this.strings.noDate;
}
if (this.inputMode && this.inputEl) {
this.inputEl.value = this.value
? formatDateInput(this.value, this.locale, this.dateOrder)
: "";
}
if (this.confirmButton) this.confirmButton.disabled = !this.value;
}
_p() {
const a = syncToggles(
"data-date-picker-open",
this.id,
this.isOpen,
this.root.ownerDocument,
);
if (this.isOpen && !this._3) this._3 = a[0] || null;
}
_r() {
if (!this.modal || !this.options || this.nativeDialog) return;
if (this.isOpen) {
this.modal.removeAttribute("inert");
this.modal.removeAttribute("aria-hidden");
} else {
this.modal.setAttribute("inert", "");
this.modal.setAttribute("aria-hidden", "true");
}
}
_s() {
if (!this.options.lockScroll || this._6) return;
lockScroll(this.root.ownerDocument);
this._6 = true;
}
_10() {
if (!this._6) return;
unlockScroll(this.root.ownerDocument);
this._6 = false;
}
_o({ a = null, b = false } = {}) {
this.root.dataset.year = String(this.viewYear);
this.root.dataset.month = String(this.viewMonth + 1);
if (this.periodEl) {
this.periodEl.textContent = this.periodFormatter.format(
new Date(this.viewYear, this.viewMonth, 1, 12),
);
}
if (this.selectedEl) {
this.selectedEl.textContent = this.value
? this.longFormatter.format(this.value)
: this.strings.noDate;
}
this._17();
this._18();
this._19();
const c =
a ||
(this._5 && this._1a(this._5)
? this._5
: this._u());
this._1b(c);
this._14();
if (b && c) {
this._t(c);
}
}
_18() {
const a = this.grid.querySelector(
"[data-date-picker-weekdays], [role='row']",
);
if (!a) return;
a.setAttribute("role", "row");
a.dataset.datePickerWeekdays = "";
a.classList.add("m3-date-picker__weekdays");
const b = D(B, this.weekStart - 1);
let c = "";
for (let d = 0; d < 7; d += 1) {
const e = D(b, d);
const f = E(this.longWeekdayFormatter.format(e));
const g = E(this.shortWeekdayFormatter.format(e));
c += `<span class="m3-date-picker__weekday" role="columnheader" aria-label="${f}"><abbr title="${f}">${g}</abbr></span>`;
}
a.innerHTML = c;
}
_19() {
const a = this.grid.querySelector(
"[data-date-picker-weekdays], [role='row']",
);
for (const i of [...this.grid.children]) {
if (i !== a) i.remove();
}
const b = new Date(this.viewYear, this.viewMonth, 1, 12);
const c = (b.getDay() - this.weekStart + 7) % 7;
const d = D(b, -c);
const e = Math.ceil(
(c + M(this.viewYear, this.viewMonth)) / 7,
);
const f = I(this.today);
const g = this.value ? I(this.value) : null;
let h = "";
for (let i = 0; i < e; i += 1) {
h += '<div class="m3-date-picker__row" role="row">';
for (let j = 0; j < 7; j += 1) {
const k = D(d, i * 7 + j);
const l = I(k);
const m = ["m3-date-picker__day"];
if (l === f) m.push("m3-date-picker__day--today");
if (l === g) m.push("m3-date-picker__day--selected");
if (k.getMonth() !== this.viewMonth) {
m.push("m3-date-picker__day--outside");
}
h += `<button class="${m.join(" ")}" type="button" role="gridcell" data-date="${l}" aria-label="${E(this.fullFormatter.format(k))}" aria-selected="${l === g}"${l === f ? ' aria-current="date"' : ""} tabindex="-1">${this.numberFormatter.format(k.getDate())}</button>`;
}
h += "</div>";
}
this.grid.insertAdjacentHTML("beforeend", h);
}
_1a(a) {
const b = P(a);
if (!b) return false;
return (
b.getFullYear() === this.viewYear &&
b.getMonth() === this.viewMonth
);
}
_u() {
if (this.value && this._1a(I(this.value))) {
return I(this.value);
}
if (this._1a(I(this.today))) {
return I(this.today);
}
return I(new Date(this.viewYear, this.viewMonth, 1, 12));
}
_1b(a) {
if (!a) return;
const b = this.grid.querySelectorAll("[data-date]");
let c = null;
for (const d of b) {
const e = d.dataset.date === a;
d.tabIndex = e ? 0 : -1;
if (e) c = d;
}
if (c) this._5 = a;
}
_t(a) {
const b = this.grid.querySelector(`[data-date="${a}"]`);
if (!b) return;
this._1b(a);
focusWhenReady(this, b);
}
_8(a) {
const b = a.target;
if (!(b instanceof Element)) return;
const c = b.closest("[data-date]");
if (!c || !this.grid.contains(c)) return;
const d = P(c.dataset.date);
if (!d) return;
this.select(d, { focus: true, source: "pointer" });
}
_9(a) {
const b = a.target;
if (!(b instanceof Element)) return;
const c = b.closest("[data-date]");
if (!c) return;
for (const d of this.grid.querySelectorAll("[data-date]")) {
d.tabIndex = d === c ? 0 : -1;
}
this._5 = c.dataset.date;
}
_a(a) {
if (a.defaultPrevented || a.altKey || a.ctrlKey || a.metaKey) return;
const b = a.target;
if (!(b instanceof Element)) return;
const c = b.closest("[data-date]");
const d = c ? P(c.dataset.date) : null;
if (!d) return;
const e = a.key;
if (e === "Enter" || e === " ") {
a.preventDefault();
this.select(d, { focus: true, source: "keyboard" });
if (e === "Enter" && this.isModal && this.isOpen) this.confirm();
return;
}
const f = R(this.grid);
const g = (d.getDay() - this.weekStart + 7) % 7;
let h;
if (e === "ArrowLeft") h = D(d, f ? 1 : -1);
else if (e === "ArrowRight") h = D(d, f ? -1 : 1);
else if (e === "ArrowUp") h = D(d, -7);
else if (e === "ArrowDown") h = D(d, 7);
else if (e === "Home") h = D(d, -g);
else if (e === "End") h = D(d, 6 - g);
else if (e === "PageUp" || e === "PageDown") {
h = A(d, (e === "PageUp" ? -1 : 1) * (a.shiftKey ? 12 : 1));
} else return;
a.preventDefault();
this._1c(h);
}
_1c(a) {
const b = I(a);
if (a.getFullYear() !== this.viewYear || a.getMonth() !== this.viewMonth) {
this._13(a);
this._o({ focusIso: b, focus: true });
} else this._t(b);
}
_h(a) {
this._1d(a.shiftKey ? -12 : -1);
}
_i(a) {
this._1d(a.shiftKey ? 12 : 1);
}
_1d(a) {
const b = A(new Date(this.viewYear, this.viewMonth, 1, 12), a);
if (this._16) this.root.classList.remove(C);
else {
this.root.classList.add(C);
this._16 = true;
}
clearTimeout(this._15);
this._15 = setTimeout(() => {
this.root.classList.remove(C);
this._16 = false;
}, 420);
this._13(b);
const c = { year: this.viewYear, month: this.viewMonth + 1 };
if (this.viewMode !== "day") {
this._o();
this._1e(this.viewMode);
this._y("date-picker:month", c);
return;
}
const d =
P(this._5 || "") ||
this.value ||
new Date(this.viewYear, this.viewMonth, 1, 12);
const e = Math.min(d.getDate(), M(this.viewYear, this.viewMonth));
const f = new Date(this.viewYear, this.viewMonth, e, 12);
this._o({ focusIso: I(f), focus: false });
this._y("date-picker:month", c);
}

_m() {
const a = this.root.querySelector(".m3-date-picker__toolbar");
if (!a) return;
const b = (c, d) =>
`<button type="button" class="m3-date-picker__selector" data-date-picker-${c} aria-haspopup="menu" aria-controls="${this.id}-menu" aria-keyshortcuts="${d}"><span class="m3-date-picker__selector-label"></span><span class="m3-icon m3-date-picker__caret" aria-hidden="true">arrow_drop_down</span></button>`;
if (!this.monthButton || !this.yearButton) {
const c = this.root.ownerDocument.createElement("div");
c.className = "m3-date-picker__selectors";
c.innerHTML = b("month", "Shift+M") + b("year", "Shift+Y");
a.insertBefore(c, this.periodEl || a.firstChild);
this._1 = c;
this.monthButton = c.querySelector("[data-date-picker-month]");
this.yearButton = c.querySelector("[data-date-picker-year]");
}
this.periodEl?.classList.add("m3-date-picker__period--live-only");
this._1f();
this.prevButton?.setAttribute("aria-keyshortcuts", "Shift+PageUp");
this.nextButton?.setAttribute("aria-keyshortcuts", "Shift+PageDown");
this._17();
}
_17() {
if (!this.monthButton || !this.yearButton) return;
const a = this.monthFormatter.format(
new Date(this.viewYear, this.viewMonth, 1, 12),
);
const b = this.numberFormatter.format(this.viewYear);
for (const [e, f, g] of [
[this.monthButton, a, this.strings.month],
[this.yearButton, b, this.strings.year],
]) {
e.firstElementChild.textContent = f;
e.setAttribute("aria-label", `${g}: ${f}`);
}
const c = this.viewMode === "month";
const d = this.viewMode === "year";
this.monthButton.setAttribute("aria-expanded", String(c));
this.yearButton.setAttribute("aria-expanded", String(d));
this.monthButton.disabled = d;
this.yearButton.disabled = c;
}
_1f() {
if (this.menuEl) return this.menuEl;
const a = this.root.ownerDocument.createElement("div");
a.className = "m3-date-picker__menu";
a.id = `${this.id}-menu`;
a.setAttribute("role", "menu");
a.hidden = true;
const b = this.root.querySelector(".m3-date-picker__footer");
if (b) this.root.insertBefore(a, b);
else this.root.append(a);
this.menuEl = a;
return a;
}
_x(a, { b = true } = {}) {
if (!["day", "month", "year"].includes(a) || this.inputMode) return;
if (a !== "day") this._1f();
this.viewMode = a;
this.root.querySelector(".m3-date-picker__calendar").hidden = a !== "day";
if (this.menuEl) this.menuEl.hidden = a === "day";
if (a === "day") {
this._17();
if (b) this._t(this._5 || this._u());
return;
}
this._0 = a === "month" ? this.monthButton : this.yearButton;
this._1e(a);
this._17();
if (b) {
const c =
this.menuEl.querySelector('.m3-date-picker__menu-item[tabindex="0"]') ||
this.menuEl.querySelector(".m3-date-picker__menu-item");
c?.focus({ preventScroll: true });
}
}
_1g({ a = true } = {}) {
const b = this._0;
this._0 = null;
this._x("day", { focus: false });
if (a && b && !b.disabled) {
b.focus({ preventScroll: true });
}
}
_1e(a) {
const b = this._1f();
const c = a === "month";
b.hidden = false;
b.classList.toggle("m3-date-picker__menu--years", !c && this.isModal);
b.setAttribute("aria-label", c ? this.strings.month : this.strings.year);
const d = [];
const e = c ? 0 : Math.min(1900, this.viewYear - 100);
const f = c ? 11 : Math.max(2100, this.viewYear + 100);
const g = c ? this.viewMonth : this.viewYear;
for (let i = e; i <= f; i += 1) {
const j = c
? this.monthFormatter.format(new Date(this.viewYear, i, 1, 12))
: this.numberFormatter.format(i);
d.push(this._1h(a, String(i), j, i === g));
}
b.replaceChildren(...d);
const h =
d.find((i) => i.getAttribute("aria-checked") === "true") || d[0];
for (const i of d) i.tabIndex = i === h ? 0 : -1;
if (h && b.scrollHeight > b.clientHeight) {
b.scrollTop = Math.max(0, h.offsetTop - b.clientHeight / 2 + h.offsetHeight / 2);
}
}
_1h(a, b, c, d) {
const e = this.root.ownerDocument.createElement("button");
e.type = "button";
e.className = "m3-date-picker__menu-item";
e.setAttribute("role", "menuitemradio");
e.setAttribute("aria-checked", d ? "true" : "false");
e.dataset.datePickerMenuKind = a;
e.dataset.datePickerMenuValue = b;
e.innerHTML = `<span class="m3-date-picker__menu-label"></span>${
d && !(a === "year" && this.isModal)
? '<span class="m3-icon m3-date-picker__check" aria-hidden="true">check</span>'
: ""
}`;
e.firstChild.textContent = c;
return e;
}
_1i(a, b) {
const c = Number(b);
if (a === "month") {
this._13(new Date(this.viewYear, Math.min(11, Math.max(0, c)), 1, 12));
} else this._13(new Date(c, this.viewMonth, 1, 12));
const d = P(this._5 || "") || this.value;
const e = d
? Math.min(d.getDate(), M(this.viewYear, this.viewMonth))
: 1;
this._o({
focusIso: I(new Date(this.viewYear, this.viewMonth, e, 12)),
focus: false,
});
this._x("day");
this._y("date-picker:month", { year: this.viewYear, month: this.viewMonth + 1 });
}
_1j(a, b) {
const c = this.menuEl;
if (a.key === "Escape") {
a.preventDefault();
a.stopPropagation();
this._1g();
return;
}
if (a.key === "Tab") {
this._1g({ focus: false });
return;
}
const d = [...c.querySelectorAll(".m3-date-picker__menu-item")];
const e = d.indexOf(b.closest(".m3-date-picker__menu-item"));
const f = c.classList.contains("m3-date-picker__menu--years");
const g = d.length - 1;
const h = {
ArrowLeft: -1,
ArrowRight: 1,
ArrowUp: f ? -3 : -1,
ArrowDown: f ? 3 : 1,
Home: -Infinity,
End: Infinity,
}[a.key];
if (e < 0 || h === undefined) return;
a.preventDefault();
const i = e + h;
const j = d[Math.min(g, Math.max(0, i))];
for (const k of d) k.tabIndex = k === j ? 0 : -1;
j.focus({ preventScroll: true });
j.scrollIntoView?.({ block: "nearest" });
}

_n() {
if (this.editButton) {
const d = this.inputMode ? this.strings.calendar : this.strings.edit;
this.editButton.setAttribute("aria-label", d);
this.editButton.title = d;
}
if (!this.inputView || !this.inputEl) return;
const a = dateInputPattern(this.locale, this.dateOrder);
this.inputEl.placeholder = this.root.dataset.datePickerPlaceholder || a;
if (!this.inputEl.id) this.inputEl.id = `${this.id}-input`;
this.inputEl.setAttribute("inputmode", "numeric");
this.inputEl.setAttribute("autocomplete", "off");
const b = this.root.querySelector("[data-date-picker-input-hint]");
if (b) b.textContent = `${this.strings.format}: ${a}`;
const c = this.root.querySelector("[data-date-picker-input-label]");
if (c) c.textContent = this.strings.date;
}
_w(a, { b = true } = {}) {
if (!this.inputView || !this.inputEl || this.inputMode === a) return;
if (a && this.viewMode !== "day") {
this._x("day", { focus: false });
}
this.inputMode = a;
const c = this.root.querySelector(".m3-date-picker__toolbar");
const d = this.root.querySelector(".m3-date-picker__calendar");
if (c) c.hidden = a;
if (d) d.hidden = a || this.viewMode !== "day";
if (this.menuEl) this.menuEl.hidden = true;
this.inputView.hidden = !a;
if (this.editButton) {
const e = this.editButton.querySelector(".m3-icon");
if (e) e.textContent = a ? "calendar_month" : "edit";
const f = a ? this.strings.calendar : this.strings.edit;
this.editButton.setAttribute("aria-label", f);
this.editButton.title = f;
}
if (a) {
this.inputEl.value = this.value
? formatDateInput(this.value, this.locale, this.dateOrder)
: "";
this._1k(null);
if (b) this.inputEl.focus({ preventScroll: true });
} else {
this._1k(null);
if (b) this._t(this._5 || this._u());
}
}
_1k(a) {
this.inputError?.replaceChildren(a || "");
this.inputEl?.classList.toggle(
"m3-date-picker__input--invalid",
Boolean(a),
);
if (a) this.inputEl?.setAttribute("aria-invalid", "true");
else this.inputEl?.removeAttribute("aria-invalid");
}
_12() {
if (!this.inputEl) return true;
const a = parseDateInput(
this.inputEl.value.trim(),
this.locale,
this.dateOrder,
);
if (!a) {
this._1k(
`${this.strings.invalid} ${dateInputPattern(this.locale, this.dateOrder)}.`,
);
return false;
}
this._1k(null);
this.inputEl.value = formatDateInput(a, this.locale, this.dateOrder);
if (!this.value || I(this.value) !== I(a)) {
this.select(a, { focus: false, source: "input" });
}
return true;
}
_d(a) {
if (this._4 || a.target !== this.inputEl) return;
if (this.inputEl.getAttribute("aria-invalid") !== "true") return;
if (parseDateInput(this.inputEl.value.trim(), this.locale, this.dateOrder)) {
this._1k(null);
}
}
_c(a) {
if (this._4 || a.target !== this.inputEl) return;
this._12();
}
_b(a) {
if (this._4) return;
const b = a.target instanceof Element ? a.target : null;
if (b === this.inputEl) {
if (a.key === "Enter") {
a.preventDefault();
this._12();
}
return;
}
if (b?.closest(".m3-date-picker__menu")) {
this._1j(a, b);
return;
}
if (a.altKey || a.ctrlKey || a.metaKey) return;
const c = a.key.toLowerCase();
if (a.shiftKey && !this.inputMode && (c === "m" || c === "y")) {
a.preventDefault();
const d = c === "m" ? "month" : "year";
this.viewMode === d ? this._1g() : this._x(d);
return;
}
if (a.key === "Escape" && this.viewMode !== "day") {
a.preventDefault();
a.stopPropagation();
this._1g();
}
}
_q() {
clearTimeout(this._2);
this._2 = setTimeout(() => {
this._v();
this._q();
}, msUntilNextDay(new Date()));
}
_v() {
const a = N(new Date());
if (I(a) === I(this.today)) return;
this.today = a;
if (this.isModal && !this.isOpen) return;
const b = this.root.ownerDocument.activeElement;
const c =
b instanceof HTMLElement && this.root.contains(b);
const d =
b instanceof Element
? b.closest("[data-date]")?.dataset.date || null
: null;
this._o({
focusIso: d || this._5,
focus: c,
});
}
_e() {
if (!this._4) this._v();
}
_j() {
if (this.isOpen) this.cancel();
}
_l(a) {
a.preventDefault();
if (this.isModal && this.isOpen) this.cancel();
}
_onDialogClose() {
if (this._4 || !this.isModal || !this.isOpen) return;
this.isOpen = false;
this.modal.classList.remove(O);
this._p();
this._10();
this._11(this.options.returnFocus);
}
_k(a) {
if (!this.isOpen) return;
if (a.target === this.modal || a.target === this.scrim) {
this.cancel();
}
}
_f(a) {
if (this._4) return;
const b = a.target;
if (!(b instanceof Element)) return;
const c = b.closest("[data-date-picker-open]");
if (c && c.getAttribute("data-date-picker-open") === this.id) {
this.open(c);
return;
}
if (this.viewMode !== "day" && !this.root.contains(b)) {
this._1g({ focus: false });
return;
}
if (!this.root.contains(b)) return;
if (b.closest("[data-date-picker-month]")) {
this.viewMode === "month" ? this._1g() : this._x("month");
return;
}
if (b.closest("[data-date-picker-year]")) {
this.viewMode === "year" ? this._1g() : this._x("year");
return;
}
const d = b.closest("[data-date-picker-menu-value]");
if (d) {
this._1i(
d.dataset.datePickerMenuKind,
d.dataset.datePickerMenuValue,
);
return;
}
if (b.closest("[data-date-picker-edit]")) {
this._w(!this.inputMode);
return;
}
if (b.closest("[data-date-picker-close]")) {
this.cancel();
return;
}
if (b.closest("[data-date-picker-cancel]")) {
this.cancel();
return;
}
if (b.closest("[data-date-picker-confirm]")) {
this.confirm();
}
}
_g(a) {
if (this._4 || !this.isModal || !this.isOpen) return;
if (a.key === "Escape") {
if (this.viewMode !== "day") {
this._1g({ focus: true });
} else {
this.cancel();
}
a.preventDefault();
return;
}
if (a.key === "Tab") {
trapTab(this.root, a, { scrollIntoView: true });
}
}
_y(a, b = {}) {
this.root.dispatchEvent(
new CustomEvent(a, {
bubbles: true,
detail: {
picker: this,
date: this.value ? new Date(this.value) : null,
iso: this.value ? I(this.value) : null,
...b,
},
}),
);
}
}
function G(a) {
try {
return new Intl.NumberFormat(a, { useGrouping: false });
} catch {
return new Intl.NumberFormat("es", { useGrouping: false });
}
}
export function initDatePicker(a, b) {
if (!a) return null;
const c = K.get(a);
if (c) return c;
const d = new DatePicker(a, b);
K.set(a, d);
return d;
}
export function initDatePickers(a = document) {
const b = [];
if (a instanceof Element && a.hasAttribute("data-date-picker")) {
b.push(a);
}
b.push(...a.querySelectorAll("[data-date-picker]"));
return b
.map((c) => {
try {
return initDatePicker(c);
} catch (d) {
console.error("[date-picker]", d);
return null;
}
})
.filter(Boolean);
}
if (typeof document !== "undefined" && !globalThis.__M3_MANUAL_INIT__) {
const a = () => initDatePickers();
if (document.readyState === "loading") {
document.addEventListener("DOMContentLoaded", a, { once: true });
} else {
a();
}
}
