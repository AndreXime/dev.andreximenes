export type ExpiryStatus = "ok" | "expiringSoon" | "expired";

export interface Product {
	readonly id: string;
	readonly name: string;
	readonly quantity: number;
	readonly minQuantity: number;
	readonly unit: string;
	readonly essential: boolean;
	readonly expiresOn: string | null;
	readonly notes: string;
	readonly imageDataUrl: string | null;
	readonly createdAt: string;
	readonly updatedAt: string;
}

export interface PantryState {
	readonly products: readonly Product[];
}

export function emptyState(): PantryState {
	return { products: [] };
}

export function newId(): string {
	return globalThis.crypto?.randomUUID?.() ?? `pantry-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function needsRestock(product: Product): boolean {
	return product.essential && product.quantity < product.minQuantity;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isDateKey(value: string): boolean {
	return DATE_RE.test(value);
}

export function addDays(dateKey: string, days: number): string {
	const parts = dateKey.split("-").map(Number);
	const y = parts[0] ?? 0;
	const m = parts[1] ?? 1;
	const d = parts[2] ?? 1;
	const dt = new Date(Date.UTC(y, m - 1, d));
	dt.setUTCDate(dt.getUTCDate() + days);
	const yy = dt.getUTCFullYear();
	const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
	const dd = String(dt.getUTCDate()).padStart(2, "0");
	return `${yy}-${mm}-${dd}`;
}

export function localDateKey(now: Date = new Date()): string {
	const y = now.getFullYear();
	const m = String(now.getMonth() + 1).padStart(2, "0");
	const d = String(now.getDate()).padStart(2, "0");
	return `${y}-${m}-${d}`;
}

export function expiryStatus(expiresOn: string | null, today: string): ExpiryStatus {
	if (expiresOn === null || !isDateKey(expiresOn) || !isDateKey(today)) return "ok";
	if (expiresOn < today) return "expired";
	const limit = addDays(today, 7);
	if (expiresOn <= limit) return "expiringSoon";
	return "ok";
}

export function adjustProductQuantity(
	state: PantryState,
	productId: string,
	delta: number,
	nowIso: string = new Date().toISOString(),
): PantryState | null {
	if (!Number.isFinite(delta) || delta === 0) return null;
	const product = state.products.find((p) => p.id === productId);
	if (!product) return null;
	const quantity = Math.max(0, product.quantity + delta);
	const products = state.products.map((p) => (p.id === productId ? { ...p, quantity, updatedAt: nowIso } : p));
	return { products };
}

export function isImageDataUrl(value: string): boolean {
	return /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(value);
}

export function upsertProduct(
	state: PantryState,
	input: {
		readonly id?: string;
		readonly name: string;
		readonly quantity: number;
		readonly minQuantity: number;
		readonly unit: string;
		readonly essential: boolean;
		readonly expiresOn: string | null;
		readonly notes: string;
		readonly imageDataUrl: string | null;
	},
	nowIso: string = new Date().toISOString(),
): { state: PantryState; id: string } | null {
	const name = input.name.trim();
	if (name === "") return null;
	if (!Number.isFinite(input.quantity) || input.quantity < 0) return null;
	if (!Number.isFinite(input.minQuantity) || input.minQuantity < 0) return null;
	const unit = input.unit.trim() === "" ? "un" : input.unit.trim();
	const expiresOn = input.expiresOn !== null && isDateKey(input.expiresOn) ? input.expiresOn : null;
	const imageDataUrl = input.imageDataUrl !== null && isImageDataUrl(input.imageDataUrl) ? input.imageDataUrl : null;

	const id = input.id ?? newId();
	const existing = state.products.find((p) => p.id === id);
	const product: Product = {
		id,
		name,
		quantity: input.quantity,
		minQuantity: input.minQuantity,
		unit,
		essential: input.essential,
		expiresOn,
		notes: input.notes,
		imageDataUrl,
		createdAt: existing?.createdAt ?? nowIso,
		updatedAt: nowIso,
	};

	const products = existing ? state.products.map((p) => (p.id === id ? product : p)) : [...state.products, product];

	return { state: { products }, id };
}

export function removeProduct(state: PantryState, productId: string): PantryState {
	return { products: state.products.filter((p) => p.id !== productId) };
}
