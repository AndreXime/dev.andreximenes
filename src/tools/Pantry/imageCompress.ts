const MAX_EDGE_PX = 512;
const JPEG_QUALITY = 0.72;

function loadImage(file: File): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const url = URL.createObjectURL(file);
		const img = new Image();
		img.onload = () => {
			URL.revokeObjectURL(url);
			resolve(img);
		};
		img.onerror = () => {
			URL.revokeObjectURL(url);
			reject(new Error("Não foi possível ler a imagem."));
		};
		img.src = url;
	});
}

/** Redimensiona e comprime para JPEG data URL (lado maior ~512px). */
export async function compressImageFile(file: File): Promise<string> {
	if (!file.type.startsWith("image/")) {
		throw new Error("Arquivo não é uma imagem.");
	}

	const img = await loadImage(file);
	const longest = Math.max(img.naturalWidth, img.naturalHeight);
	const scale = longest > MAX_EDGE_PX ? MAX_EDGE_PX / longest : 1;
	const width = Math.max(1, Math.round(img.naturalWidth * scale));
	const height = Math.max(1, Math.round(img.naturalHeight * scale));

	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("Canvas indisponível neste navegador.");
	ctx.drawImage(img, 0, 0, width, height);

	const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
	if (!dataUrl.startsWith("data:image/jpeg")) {
		throw new Error("Falha ao comprimir a imagem.");
	}
	return dataUrl;
}

/** Remove fotos dos produtos para export em link (estado menor). */
export function stripProductImages<T extends { products: readonly { imageDataUrl: string | null }[] }>(state: T): T {
	return {
		...state,
		products: state.products.map((p) => ({ ...p, imageDataUrl: null })),
	};
}
