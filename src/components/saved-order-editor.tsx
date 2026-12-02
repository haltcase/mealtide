import { Alert, Button, Group, Loader, Stack, Text } from "@mantine/core";
import { useEffect, useRef, useState } from "react";

import { errorMessage } from "@/atproto/account";
import type { Account } from "@/atproto/account";
import { fromOrderRecord, toOrderRecord } from "@/atproto/order-record";
import { Toolbar } from "@/components/header/toolbar";
import { MainStoreProvider } from "@/providers/main-store-provider";
import { defaultInitialState } from "@/stores/main-store";
import type { MainStoreState } from "@/stores/main-store";
import { useMainStoreInstance } from "@/stores/main-store-hooks";
import { OrderForm } from "@/views/order-form";

interface OrderActionsProps {
	account: Account;
	orderKey?: string;
	createdAt?: string;
	onSaved: (rkey: string) => void;
	onDeleted: () => void;
}

export const OrderSaveActions = ({
	account,
	orderKey,
	createdAt,
	onSaved,
	onDeleted
}: OrderActionsProps): React.JSX.Element => {
	const store = useMainStoreInstance();
	const runningRef = useRef(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");
	const [confirmDelete, setConfirmDelete] = useState(false);

	const run = async (action: () => Promise<void>) => {
		if (runningRef.current) {
			return;
		}

		runningRef.current = true;
		setBusy(true);
		setError("");
		setNotice("");

		try {
			await account.ensurePersonal();
			await action();
		} catch (error_) {
			setError(errorMessage(error_));
		} finally {
			runningRef.current = false;
			setBusy(false);
		}
	};

	const save = () =>
		run(async () => {
			const order = toOrderRecord(store.getState(), createdAt);

			const { rkey } = orderKey
				? await account.personal.order.put(orderKey, order)
				: await account.personal.order.create(order);

			setNotice("Order saved.");
			onSaved(rkey);
		});

	const remove = async () => {
		if (!orderKey) {
			return;
		}

		await run(async () => {
			await account.personal.order.delete(orderKey);
			onDeleted();
		});
	};

	return (
		<Stack gap="xs">
			<Group>
				<Button loading={busy} onClick={save}>
					{orderKey ? "Save changes" : "Save to my orders"}
				</Button>
				{orderKey && (
					<Button
						color="red"
						variant="subtle"
						disabled={busy}
						onClick={() => setConfirmDelete(true)}>
						Delete order
					</Button>
				)}
			</Group>
			{confirmDelete && (
				<Group>
					<Text size="sm">Delete this saved order?</Text>
					<Button color="red" loading={busy} onClick={remove}>
						Confirm delete
					</Button>
					<Button variant="subtle" disabled={busy} onClick={() => setConfirmDelete(false)}>
						Cancel
					</Button>
				</Group>
			)}
			{notice && (
				<Text size="sm" component="output">
					{notice}
				</Text>
			)}
			{error && (
				<Alert color="red" role="alert">
					{error}
				</Alert>
			)}
		</Stack>
	);
};

type OrderEditorProps = Pick<OrderActionsProps, "account" | "onSaved" | "onDeleted"> & {
	orderKey: string;
};

export const SavedOrderEditor = ({
	account,
	orderKey,
	onSaved,
	onDeleted
}: OrderEditorProps): React.JSX.Element => {
	const [order, setOrder] = useState<{ initialState: MainStoreState; createdAt?: string }>();
	const [error, setError] = useState("");

	useEffect(() => {
		let active = true;

		const load = async () => {
			try {
				await account.ensurePersonal();

				if (orderKey === "new") {
					const settings = await account.personal.settings.get();

					if (active) {
						setOrder({
							initialState: {
								...defaultInitialState,
								venmoUsername: settings?.value.defaultVenmoUsername
							}
						});
					}

					return;
				}

				const saved = await account.personal.order.get(orderKey);

				if (active && saved) {
					setOrder({
						initialState: fromOrderRecord(saved.value),
						createdAt: saved.value.createdAt
					});
				} else if (active) {
					setError("This saved order could not be found.");
				}
			} catch (error_) {
				if (active) {
					setError(errorMessage(error_));
				}
			}
		};

		void load();

		return () => {
			active = false;
		};
	}, [account, orderKey]);

	if (error) {
		return (
			<Alert color="red" role="alert">
				{error}
			</Alert>
		);
	}

	if (!order) {
		return <Loader aria-label="Loading order" />;
	}

	return (
		<MainStoreProvider initialState={order.initialState} syncUrl={false}>
			<Toolbar privateOrder />
			<OrderSaveActions
				account={account}
				createdAt={order.createdAt}
				orderKey={orderKey === "new" ? undefined : orderKey}
				onSaved={onSaved}
				onDeleted={onDeleted}
			/>
			<OrderForm />
		</MainStoreProvider>
	);
};
