import { Package } from "lucide-react";
import { ToolShell } from "../ToolShell";
import { PantryView } from "./PantryView";
import { pantryStorage } from "./store";

export default function Pantry() {
	return (
		<ToolShell
			title="Despensa"
			description="Estoque da casa com validade e filtro de o que está acabando."
			icon={<Package className="size-6" strokeWidth={2} />}
			storage={pantryStorage}
		>
			<PantryView />
		</ToolShell>
	);
}
