import { Alert, Button, Drawer, Loader } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useCallback, useState } from "react";

import { useAccount } from "@/atproto/use-account";
import { AppContainer } from "@/components/app-container";
import { Header } from "@/components/header/header";
import { OrderAccount } from "@/components/order-account";
import { MainStoreProvider } from "@/providers/main-store-provider";
import { querySaveDataKey } from "@/stores/sync-with-url";
import { OrderForm } from "@/views/order-form";

const OrderSaveActions = lazy(async () => {
	const editor = await import("@/components/saved-order-editor");

	return { default: editor.OrderSaveActions };
});

const SavedOrderEditor = lazy(async () => {
	const editor = await import("@/components/saved-order-editor");

	return { default: editor.SavedOrderEditor };
});

const SharedOrder = lazy(async () => {
	const order = await import("@/components/shared-order");

	return { default: order.SharedOrder };
});

const validateSearch = (search: Record<string, unknown>) => ({
	save: typeof search[querySaveDataKey] === "string" ? search[querySaveDataKey] : undefined,
	order:
		typeof search.order === "string" && /^(?:new|[234567a-z]{13})$/.test(search.order)
			? search.order
			: undefined,
	draft: typeof search.draft === "string" && search.draft.length <= 2048 ? search.draft : undefined
});

export const Route = createFileRoute("/")({ component: Home, validateSearch });

// oxlint-disable-next-line react/function-component-definition func-style
function Home(): React.JSX.Element {
	const { save, order, draft } = Route.useSearch();
	const navigate = useNavigate({ from: "/" });
	const [refresh, setRefresh] = useState(0);
	const [menuOpen, { open: openMenu, close: closeMenu }] = useDisclosure(false);

	const restoreLocation = useCallback(
		(state: string) => {
			const params = new URLSearchParams(state);

			void navigate({
				search: validateSearch({
					save: params.get("save"),
					order: params.get("order"),
					draft: params.get("draft")
				}),
				replace: true
			});
		},
		[navigate]
	);

	const session = useAccount(restoreLocation, openMenu, Boolean(order || draft));

	const openOrder = (rkey: string) => {
		closeMenu();
		void navigate({ search: { save: undefined, draft: undefined, order: rkey } });
	};

	const onSaved = (rkey: string) => {
		setRefresh((value) => value + 1);

		if (order !== rkey) {
			openOrder(rkey);
		}
	};

	const onDeleted = () => {
		setRefresh((value) => value + 1);
		void navigate({ search: { save: undefined, order: undefined, draft: undefined } });
	};

	const menu = (
		<Drawer opened={menuOpen} onClose={closeMenu} position="right" size="sm" title="Menu">
			<OrderAccount
				session={session}
				refresh={refresh}
				onOpen={openOrder}
				signInState={() => globalThis.location.search}
			/>
		</Drawer>
	);

	if (order || draft) {
		const { account } = session;

		return (
			<AppContainer className="pb-40">
				<Header showToolbar={false} menuOpen={menuOpen} onMenuOpen={openMenu} />
				{menu}
				<main className="space-y-8 px-4 pt-24 pb-20 sm:pt-28">
					{account && (
						<Suspense fallback={<Loader aria-label="Loading order" />}>
							{draft ? (
								<SharedOrder key={`${account.did}/${draft}`} account={account} uri={draft} />
							) : (
								order && (
									<SavedOrderEditor
										key={`${account.did}/${order}`}
										account={account}
										orderKey={order}
										onSaved={onSaved}
										onDeleted={onDeleted}
									/>
								)
							)}
						</Suspense>
					)}
					{!account &&
						(session.loading ? (
							<Loader aria-label="Restoring account" />
						) : (
							<Alert title="This order requires an account">
								<Button onClick={openMenu}>Open account menu</Button>
							</Alert>
						))}
				</main>
			</AppContainer>
		);
	}

	return (
		<MainStoreProvider initialSave={save}>
			<AppContainer className="pb-40">
				<Header menuOpen={menuOpen} onMenuOpen={openMenu} />
				{menu}
				<main className="space-y-8 px-4 pt-24 pb-20 sm:pt-40">
					{session.account && (
						<Suspense fallback={<Loader size="xs" aria-label="Loading save options" />}>
							<OrderSaveActions account={session.account} onSaved={onSaved} onDeleted={onDeleted} />
						</Suspense>
					)}
					<OrderForm />
				</main>
			</AppContainer>
		</MainStoreProvider>
	);
}
