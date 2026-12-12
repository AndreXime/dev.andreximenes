import { createJsonPersistentAtom } from "@/lib/toolStorage/persistentAtom";
import type { ToolStorageEntry } from "@/lib/toolStorage/types";
import {
	adjustProductQuantity,
	emptyState,
	isDateKey,
	isImageDataUrl,
	type PantryState,
	type Product,
	removeProduct,
	upsertProduct,
} from "./domain";
import { stripProductImages } from "./imageCompress";

const STORAGE_KEY = "pantry:state_v1";

function normalizeProduct(raw: unknown): Product | null {
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
	const o = raw as Record<string, unknown>;
	if (typeof o.id !== "string" || o.id === "") return null;
	if (typeof o.name !== "string" || o.name.trim() === "") return null;
	const quantity = typeof o.quantity === "number" && Number.isFinite(o.quantity) ? Math.max(0, o.quantity) : 0;
	const minQuantity =
		typeof o.minQuantity === "number" && Number.isFinite(o.minQuantity) ? Math.max(0, o.minQuantity) : 0;
	const unit = typeof o.unit === "string" && o.unit.trim() !== "" ? o.unit.trim() : "un";
	const expiresOn = typeof o.expiresOn === "string" && isDateKey(o.expiresOn) ? o.expiresOn : null;
	const createdAt = typeof o.createdAt === "string" ? o.createdAt : new Date().toISOString();
	const updatedAt = typeof o.updatedAt === "string" ? o.updatedAt : createdAt;
	const imageRaw = typeof o.imageDataUrl === "string" ? o.imageDataUrl : null;
	return {
		id: o.id,
		name: o.name.trim(),
		quantity,
		minQuantity,
		unit,
		essential: o.essential === true,
		expiresOn,
		notes: typeof o.notes === "string" ? o.notes : "",
		imageDataUrl: imageRaw !== null && isImageDataUrl(imageRaw) ? imageRaw : null,
		createdAt,
		updatedAt,
	};
}

function normalizeState(raw: unknown): PantryState {
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) return emptyState();
	const o = raw as Record<string, unknown>;
	const products = Array.isArray(o.products)
		? o.products.map(normalizeProduct).filter((p): p is Product => p !== null)
		: [];
	return { products };
}

export const pantry$ = createJsonPersistentAtom<PantryState>({
	storageKey: STORAGE_KEY,
	defaultValue: emptyState(),
	normalize: normalizeState,
});

export const pantryStorage: ToolStorageEntry = {
	toolId: "pantry",
	keys: [STORAGE_KEY],
	atoms: { [STORAGE_KEY]: pantry$ },
	prepareExport: (data) => {
		const raw = data[STORAGE_KEY];
		if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ...data };
		return {
			...data,
			[STORAGE_KEY]: stripProductImages(raw as PantryState),
		};
	},
};

export interface ProductInput {
	readonly id?: string;
	readonly name: string;
	readonly quantity: number;
	readonly minQuantity: number;
	readonly unit: string;
	readonly essential: boolean;
	readonly expiresOn: string | null;
	readonly notes: string;
	readonly imageDataUrl: string | null;
}

export function saveProduct(input: ProductInput): string {
	const result = upsertProduct(pantry$.get(), input);
	if (!result) return "";
	pantry$.set(result.state);
	return result.id;
}

export function deleteProduct(productId: string): void {
	pantry$.set(removeProduct(pantry$.get(), productId));
}

export function bumpQuantity(productId: string, delta: number): void {
	const next = adjustProductQuantity(pantry$.get(), productId, delta);
	if (next) pantry$.set(next);
}
