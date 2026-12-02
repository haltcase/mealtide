import { ButtonGroup } from "@mantine/core";
import { TbArrowBackUp, TbArrowForwardUp, TbLink, TbNewSection, TbShare } from "react-icons/tb";

import {
	useMainStore,
	useMainStoreInstance,
	useTemporalMainStore
} from "@/stores/main-store-hooks";
import { encodeSave } from "@/stores/sync-with-url";
import { copyUrl, share } from "@/utilities/sharing.tsx";

import { ToolbarAction } from "./toolbar-action";

export const Toolbar: React.FC<{ privateOrder?: boolean }> = ({ privateOrder = false }) => {
	const store = useMainStoreInstance();

	const snapshotUrl = (): string | undefined => {
		if (!privateOrder) {
			return undefined;
		}

		const url = new URL("/", globalThis.location.origin);

		url.searchParams.set("save", encodeSave(store.getState()));

		return url.href;
	};

	const reset = useMainStore((state) => state.reset);
	const { undo, redo, pastStates, futureStates } = useTemporalMainStore((state) => state);

	return (
		<ButtonGroup className="items-center max-sm:w-full max-sm:py-1">
			{!privateOrder && <ToolbarAction name="New" icon={TbNewSection} onClick={reset} />}
			<ToolbarAction
				name="Undo"
				icon={TbArrowBackUp}
				disabled={pastStates.length === 0}
				onClick={() => undo()}
			/>
			<ToolbarAction
				name="Redo"
				icon={TbArrowForwardUp}
				disabled={futureStates.length === 0}
				onClick={() => redo()}
			/>
			<ToolbarAction
				name={privateOrder ? "Copy snapshot" : "Copy link"}
				icon={TbLink}
				onClick={() => copyUrl(snapshotUrl())}
			/>
			<ToolbarAction
				name={privateOrder ? "Share snapshot" : "Share"}
				icon={TbShare}
				onClick={() => share(snapshotUrl())}
			/>
		</ButtonGroup>
	);
};
