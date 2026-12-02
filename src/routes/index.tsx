import { Alert, Loader } from "@mantine/core";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useState } from "react";

import { useAccount } from "@/atproto/use-account";
import { AppContainer } from "@/components/app-container";
import { Header } from "@/components/header/header";
import { OrderAccount } from "@/components/order-account";
import { OrderSaveActions, SavedOrderEditor } from "@/components/saved-order-editor";
import { SharedOrder } from "@/components/shared-order";
import { MainStoreProvider } from "@/providers/main-store-provider";
import { querySaveDataKey } from "@/stores/sync-with-url";
import { OrderForm } from "@/views/order-form";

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

	const session = useAccount(restoreLocation);

	const openOrder = (rkey: string) => {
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

	const panel = (
		<OrderAccount
			session={session}
			refresh={refresh}
			onOpen={openOrder}
			signInState={() => globalThis.location.search}
		/>
	);

	if (order || draft) {
		const { account } = session;

		return (
			<AppContainer className="pb-40">
				<Header showToolbar={false} />
				<main className="space-y-8 px-4 pt-24 pb-20 sm:pt-28">
					{panel}
					{account &&
						(draft ? (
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
						))}
					{!account &&
						(session.loading ? (
							<Loader aria-label="Restoring account" />
						) : (
							<Alert>Sign in to open this order.</Alert>
						))}
				</main>
			</AppContainer>
		);
	}

	return (
		<MainStoreProvider initialSave={save}>
			<AppContainer className="pb-40">
				<Header />
				<main className="space-y-8 px-4 pt-24 pb-20 sm:pt-40">
					{panel}
					{session.account && (
						<OrderSaveActions account={session.account} onSaved={onSaved} onDeleted={onDeleted} />
					)}
					<OrderForm />
				</main>
			</AppContainer>
		</MainStoreProvider>
	);
}
