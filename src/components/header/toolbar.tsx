import { Button, ButtonGroup, Menu } from "@mantine/core";
import {
	TbArrowBackUp,
	TbArrowForwardUp,
	TbChevronDown,
	TbDeviceFloppy,
	TbLink,
	TbNewSection,
	TbShare
} from "react-icons/tb";

import {
	useMainStore,
	useMainStoreInstance,
	useTemporalMainStore
} from "@/stores/main-store-hooks";
import { encodeSave } from "@/stores/sync-with-url";
import { copyUrl, share } from "@/utilities/sharing.tsx";

import { ToolbarAction } from "./toolbar-action";

interface ToolbarProps {
	privateOrder?: boolean;
	onSave?: () => void;
	saving?: boolean;
}

export const Toolbar: React.FC<ToolbarProps> = ({ privateOrder = false, onSave, saving }) => {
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
			{onSave ? (
				<Button.Group className="max-sm:mr-2 max-sm:shrink-0 sm:ml-2">
					<ToolbarAction
						name="Save"
						icon={TbDeviceFloppy}
						className="rounded-e-none max-sm:w-auto max-sm:px-2 sm:mx-0 sm:pe-3"
						loading={saving}
						onClick={onSave}
					/>
					<Menu position="bottom-end">
						<Menu.Target>
							<Button
								variant="transparent"
								className="text-primary hover:bg-primary-200 border-s-primary-300 rounded-s-none rounded-e-lg px-2"
								aria-label="More order actions">
								<TbChevronDown size={18} aria-hidden="true" />
							</Button>
						</Menu.Target>
						<Menu.Dropdown>
							<Menu.Item leftSection={<TbLink size={16} />} onClick={() => copyUrl(snapshotUrl())}>
								Copy link
							</Menu.Item>
							<Menu.Item leftSection={<TbShare size={16} />} onClick={() => share(snapshotUrl())}>
								Share
							</Menu.Item>
						</Menu.Dropdown>
					</Menu>
				</Button.Group>
			) : (
				<>
					<ToolbarAction name="Copy link" icon={TbLink} onClick={() => copyUrl()} />
					<ToolbarAction name="Share" icon={TbShare} onClick={() => share()} />
				</>
			)}
		</ButtonGroup>
	);
};
