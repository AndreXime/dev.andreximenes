import { describe, expect, it } from "vitest";
import { addDays, emptyState, expiryStatus, isImageDataUrl, needsRestock, type Product, upsertProduct } from "./domain";

function product(partial: Partial<Product> & Pick<Product, "id" | "name">): Product {
	return {
		quantity: 0,
		minQuantity: 1,
		unit: "un",
		essential: true,
		expiresOn: null,
		notes: "",
		imageDataUrl: null,
		createdAt: "2026-01-01T00:00:00.000Z",
		updatedAt: "2026-01-01T00:00:00.000Z",
		...partial,
	};
}

describe("needsRestock", () => {
	it("só essenciais abaixo do mínimo", () => {
		expect(needsRestock(product({ id: "1", name: "Arroz", essential: true, quantity: 0, minQuantity: 1 }))).toBe(true);
		expect(needsRestock(product({ id: "1", name: "Arroz", essential: true, quantity: 1, minQuantity: 1 }))).toBe(false);
		expect(needsRestock(product({ id: "1", name: "Snack", essential: false, quantity: 0, minQuantity: 1 }))).toBe(
			false,
		);
	});
});

describe("expiryStatus", () => {
	it("classifica vencido, próximo e ok", () => {
		expect(expiryStatus(null, "2026-09-25")).toBe("ok");
		expect(expiryStatus("2026-09-24", "2026-09-25")).toBe("expired");
		expect(expiryStatus("2026-09-25", "2026-09-25")).toBe("expiringSoon");
		expect(expiryStatus(addDays("2026-09-25", 7), "2026-09-25")).toBe("expiringSoon");
		expect(expiryStatus(addDays("2026-09-25", 8), "2026-09-25")).toBe("ok");
	});
});

describe("isImageDataUrl / upsertProduct image", () => {
	it("aceita jpeg data url e rejeita lixo", () => {
		expect(isImageDataUrl("data:image/jpeg;base64,/9j/abc")).toBe(true);
		expect(isImageDataUrl("https://example.com/x.jpg")).toBe(false);
	});

	it("persiste imageDataUrl no upsert", () => {
		const img = "data:image/jpeg;base64,/9j/abc";
		const result = upsertProduct(emptyState(), {
			name: "Arroz",
			quantity: 1,
			minQuantity: 1,
			unit: "kg",
			essential: true,
			expiresOn: null,
			notes: "",
			imageDataUrl: img,
		});
		expect(result?.state.products[0]?.imageDataUrl).toBe(img);
	});
});
