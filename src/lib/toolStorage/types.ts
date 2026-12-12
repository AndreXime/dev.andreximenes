import type { JsonPersistentAtom } from "./persistentAtom";

export interface ToolStorageEntry {
	readonly toolId: string;
	readonly keys: readonly string[];
	readonly atoms: Readonly<Record<string, JsonPersistentAtom<unknown>>>;
	/** Ajusta o snapshot antes de gerar o link (ex.: omitir imagens pesadas). */
	readonly prepareExport?: (data: Readonly<Record<string, unknown>>) => Record<string, unknown>;
}
