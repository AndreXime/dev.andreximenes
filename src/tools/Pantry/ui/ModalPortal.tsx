import { type ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";

interface ModalPortalProps {
	readonly children: ReactNode;
}

/** Renderiza o overlay na raiz do documento, fora do overflow/transform do app. */
export function ModalPortal({ children }: ModalPortalProps) {
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		setMounted(true);
	}, []);

	if (!mounted) return null;
	return createPortal(children, document.body);
}
