import { useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { createMainStore } from "@/stores/main-store";
import type { MainStoreState } from "@/stores/main-store";
import { MainStoreContext } from "@/stores/main-store-hooks";
import { parseEncodedData, syncWithUrl } from "@/stores/sync-with-url";

export interface MainStoreProviderProps {
	children: ReactNode;
	initialSave?: string;
	initialState?: MainStoreState;
	syncUrl?: boolean;
}

export const MainStoreProvider: React.FC<MainStoreProviderProps> = ({
	children,
	initialSave,
	initialState,
	syncUrl = true
}) => {
	const { history } = useRouter();
	// oxlint-disable-next-line react/hook-use-state -- Keep one store instance for the provider's lifetime.
	const [store] = useState(() => createMainStore(initialState ?? parseEncodedData(initialSave)));

	useEffect(() => (syncUrl ? syncWithUrl(store, history) : undefined), [store, history, syncUrl]);

	return <MainStoreContext value={store}>{children}</MainStoreContext>;
};
