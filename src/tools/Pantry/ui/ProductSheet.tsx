import { Camera, ImagePlus, Trash2, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import {
	toolBtnGhostClass,
	toolBtnPrimaryClass,
	toolInputClass,
	toolLabelClass,
	toolTextareaClass,
} from "@/lib/toolUi";
import type { Product } from "../domain";
import { compressImageFile } from "../imageCompress";
import { ModalPortal } from "./ModalPortal";

export interface ProductFormValues {
	readonly name: string;
	readonly quantity: number;
	readonly minQuantity: number;
	readonly unit: string;
	readonly essential: boolean;
	readonly expiresOn: string | null;
	readonly notes: string;
	readonly imageDataUrl: string | null;
}

interface ProductSheetProps {
	readonly open: boolean;
	readonly initial?: Product | null;
	readonly onSave: (values: ProductFormValues) => void;
	readonly onCancel: () => void;
	readonly onDelete?: (() => void) | undefined;
}

export function ProductSheet({ open, initial = null, onSave, onCancel, onDelete }: ProductSheetProps) {
	const titleId = useId();
	const fileRef = useRef<HTMLInputElement>(null);
	const [name, setName] = useState("");
	const [quantity, setQuantity] = useState("0");
	const [minQuantity, setMinQuantity] = useState("1");
	const [unit, setUnit] = useState("un");
	const [essential, setEssential] = useState(false);
	const [expiresOn, setExpiresOn] = useState("");
	const [notes, setNotes] = useState("");
	const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
	const [imageBusy, setImageBusy] = useState(false);
	const [imageError, setImageError] = useState<string | null>(null);

	useEffect(() => {
		if (!open) return;
		setName(initial?.name ?? "");
		setQuantity(String(initial?.quantity ?? 0));
		setMinQuantity(String(initial?.minQuantity ?? 1));
		setUnit(initial?.unit ?? "un");
		setEssential(initial?.essential ?? false);
		setExpiresOn(initial?.expiresOn ?? "");
		setNotes(initial?.notes ?? "");
		setImageDataUrl(initial?.imageDataUrl ?? null);
		setImageBusy(false);
		setImageError(null);
	}, [open, initial]);

	useEffect(() => {
		if (!open) return;
		function onKey(e: KeyboardEvent) {
			if (e.key === "Escape") onCancel();
		}
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [open, onCancel]);

	if (!open) return null;

	const qty = Number(quantity);
	const min = Number(minQuantity);
	const canSave = name.trim() !== "" && Number.isFinite(qty) && qty >= 0 && Number.isFinite(min) && min >= 0;

	async function handleFile(file: File | null) {
		if (!file) return;
		setImageBusy(true);
		setImageError(null);
		try {
			const dataUrl = await compressImageFile(file);
			setImageDataUrl(dataUrl);
		} catch (err) {
			setImageError(err instanceof Error ? err.message : "Falha ao processar imagem.");
		} finally {
			setImageBusy(false);
			if (fileRef.current) fileRef.current.value = "";
		}
	}

	function submit() {
		if (!canSave) return;
		onSave({
			name: name.trim(),
			quantity: qty,
			minQuantity: min,
			unit: unit.trim() === "" ? "un" : unit.trim(),
			essential,
			expiresOn: /^\d{4}-\d{2}-\d{2}$/.test(expiresOn) ? expiresOn : null,
			notes,
			imageDataUrl,
		});
	}

	return (
		<ModalPortal>
			<div
				className="fixed inset-0 z-[100] flex items-stretch justify-center bg-ink/45 p-md sm:items-center sm:p-lg"
				role="presentation"
				onClick={onCancel}
			>
				<div
					role="dialog"
					aria-modal="true"
					aria-labelledby={titleId}
					className="flex h-full max-h-[min(92dvh,56rem)] w-full max-w-[min(72rem,100%)] flex-col overflow-hidden rounded-card border border-rule bg-paper shadow-lg sm:h-auto"
					onClick={(e) => e.stopPropagation()}
				>
					<div className="flex items-start justify-between gap-sm border-b border-rule px-md py-sm">
						<h2 id={titleId} className="m-0 font-display text-lg font-semibold tracking-display text-ink">
							{initial ? "Editar produto" : "Novo produto"}
						</h2>
						<button type="button" className={toolBtnGhostClass} aria-label="Fechar" onClick={onCancel}>
							<X className="size-4" strokeWidth={2} />
						</button>
					</div>

					<form
						className="flex min-h-0 flex-1 flex-col gap-sm overflow-y-auto p-md"
						onSubmit={(e) => {
							e.preventDefault();
							submit();
						}}
					>
						<div className="flex flex-col items-center gap-sm sm:flex-row sm:items-start">
							<div className="relative aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-sm border border-rule bg-paper-2">
								{imageDataUrl ? (
									<img src={imageDataUrl} alt="" className="size-full object-cover" />
								) : (
									<div className="flex size-full flex-col items-center justify-center gap-2xs text-muted">
										<ImagePlus className="size-7" strokeWidth={1.75} />
										<span className="text-xs">Sem foto</span>
									</div>
								)}
							</div>
							<div className="flex w-full flex-col gap-2xs">
								<input
									ref={fileRef}
									type="file"
									accept="image/*"
									capture="environment"
									className="sr-only"
									onChange={(e) => void handleFile(e.target.files?.[0] ?? null)}
								/>
								<button
									type="button"
									className={toolBtnGhostClass}
									disabled={imageBusy}
									onClick={() => fileRef.current?.click()}
								>
									<Camera className="size-4" strokeWidth={2} />
									{imageBusy ? "Processando…" : imageDataUrl ? "Trocar foto" : "Adicionar foto"}
								</button>
								{imageDataUrl && (
									<button type="button" className={toolBtnGhostClass} onClick={() => setImageDataUrl(null)}>
										<Trash2 className="size-4" strokeWidth={2} />
										Remover foto
									</button>
								)}
								{imageError && <p className="m-0 text-sm text-danger">{imageError}</p>}
								<p className="m-0 text-xs text-muted">Câmera ou galeria. A foto fica só no seu navegador.</p>
							</div>
						</div>

						<label className="flex flex-col gap-2xs">
							<span className={toolLabelClass}>Nome</span>
							<input
								className={toolInputClass}
								value={name}
								onChange={(e) => setName(e.target.value)}
								placeholder="Ex.: arroz"
								required
							/>
						</label>

						<div className="grid grid-cols-1 gap-sm sm:grid-cols-3">
							<label className="flex flex-col gap-2xs">
								<span className={toolLabelClass}>Quantidade</span>
								<input
									className={toolInputClass}
									type="number"
									min={0}
									step="any"
									value={quantity}
									onChange={(e) => setQuantity(e.target.value)}
								/>
							</label>
							<label className="flex flex-col gap-2xs">
								<span className={toolLabelClass}>Mínimo</span>
								<input
									className={toolInputClass}
									type="number"
									min={0}
									step="any"
									value={minQuantity}
									onChange={(e) => setMinQuantity(e.target.value)}
								/>
							</label>
							<label className="flex flex-col gap-2xs">
								<span className={toolLabelClass}>Unidade</span>
								<input
									className={toolInputClass}
									value={unit}
									onChange={(e) => setUnit(e.target.value)}
									placeholder="un"
								/>
							</label>
						</div>

						<label className="flex flex-col gap-2xs">
							<span className={toolLabelClass}>Validade</span>
							<input
								className={toolInputClass}
								type="date"
								value={expiresOn}
								onChange={(e) => setExpiresOn(e.target.value)}
							/>
						</label>

						<label className="flex items-center gap-sm text-sm text-ink">
							<input
								type="checkbox"
								checked={essential}
								onChange={(e) => setEssential(e.target.checked)}
								className="size-4 accent-accent"
							/>
							Essencial (aparece em “Estoque baixo” se ficar abaixo do mínimo)
						</label>

						<label className="flex flex-col gap-2xs">
							<span className={toolLabelClass}>Notas</span>
							<textarea
								className={toolTextareaClass}
								value={notes}
								onChange={(e) => setNotes(e.target.value)}
								placeholder="Marca, local…"
								rows={2}
							/>
						</label>

						<div className="mt-auto flex flex-col gap-2xs border-t border-rule pt-sm sm:flex-row sm:justify-between">
							{onDelete ? (
								<button
									type="button"
									className={toolBtnGhostClass}
									onClick={() => {
										if (window.confirm("Excluir este produto?")) onDelete();
									}}
								>
									<Trash2 className="size-4" strokeWidth={2} />
									Excluir
								</button>
							) : (
								<span />
							)}
							<div className="flex flex-col gap-2xs sm:flex-row">
								<button type="button" className={toolBtnGhostClass} onClick={onCancel}>
									Cancelar
								</button>
								<button type="submit" className={toolBtnPrimaryClass} disabled={!canSave || imageBusy}>
									Salvar
								</button>
							</div>
						</div>
					</form>
				</div>
			</div>
		</ModalPortal>
	);
}
