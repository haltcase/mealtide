import { Alert, Button, Loader } from "@mantine/core";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import type { ReactNode } from "react";

import { useAccount } from "@/atproto/use-account";
import { AppContainer } from "@/components/app-container";
import { Header } from "@/components/header/header";
import { Toolbar } from "@/components/header/toolbar";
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

const renderEditor = (toolbar: ReactNode, actions?: ReactNode) => (
	<AppContainer className="pb-40">
		<Header toolbar={toolbar} />
		<main className="space-y-8 px-4 pt-24 pb-20 sm:pt-40">
			{actions}
			<OrderForm />
		</main>
	</AppContainer>
);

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
	const { account, loading, openSignIn } = useAccount();

	const onSaved = (rkey: string) => {
		if (order !== rkey) {
			void navigate({ search: { save: undefined, draft: undefined, order: rkey } });
		}
	};

	const onDeleted = () => {
		void navigate({ search: { save: undefined, order: undefined, draft: undefined } });
	};

	if (order || draft) {
		return (
			<AppContainer className="pb-40">
				<Header />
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
						(loading ? (
							<Loader aria-label="Restoring account" />
						) : (
							<Alert title="This order requires an account">
								<Button onClick={openSignIn}>Sign in</Button>
							</Alert>
						))}
				</main>
			</AppContainer>
		);
	}

	return (
		<MainStoreProvider initialSave={save}>
			{account ? (
				<Suspense fallback={renderEditor(<Loader size="xs" aria-label="Loading save options" />)}>
					<OrderSaveActions account={account} onSaved={onSaved} onDeleted={onDeleted}>
						{renderEditor}
					</OrderSaveActions>
				</Suspense>
			) : (
				renderEditor(<Toolbar />)
			)}
		</MainStoreProvider>
	);
}
