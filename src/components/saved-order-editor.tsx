import { Alert, Button, Group, Loader, Stack, Text, TextInput } from "@mantine/core";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import type { Account } from "@/atproto/account";
import { fromOrderRecord, toOrderRecord } from "@/atproto/order-record";
import { draftRecordUri, organizerDraft, resolveInvitee } from "@/atproto/shared-draft";
import { Toolbar } from "@/components/header/toolbar";
import { MainStoreProvider } from "@/providers/main-store-provider";
import { defaultInitialState } from "@/stores/main-store";
import type { MainStoreState } from "@/stores/main-store";
import { useMainStoreInstance } from "@/stores/main-store-hooks";
import { errorMessage } from "@/utilities/helpers";
import { copyUrl } from "@/utilities/sharing";
import { OrderForm } from "@/views/order-form";

interface OrderActionsProps {
	account: Account;
	orderKey?: string;
	createdAt?: string;
	initiallyShared?: boolean;
	privateOrder?: boolean;
	children: (toolbar: ReactNode, actions: ReactNode) => ReactNode;
	onSaved: (rkey: string) => void;
	onDeleted: () => void;
}

export const OrderSaveActions = ({
	account,
	orderKey,
	createdAt,
	initiallyShared = false,
	privateOrder = false,
	children,
	onSaved,
	onDeleted
}: OrderActionsProps): ReactNode => {
	const store = useMainStoreInstance();
	const runningRef = useRef(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");
	const [confirmDelete, setConfirmDelete] = useState(false);
	const [shared, setShared] = useState(initiallyShared);
	const [handle, setHandle] = useState("");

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

			if (shared && orderKey) {
				await organizerDraft(account, orderKey).order.put(orderKey, order);
				setNotice("Shared draft updated.");

				return;
			}

			const { rkey } = orderKey
				? await account.personal.order.put(orderKey, order)
				: await account.personal.order.create(order);

			setNotice("Order saved.");
			onSaved(rkey);
		});

	const changeAccess = (grant: boolean) =>
		run(async () => {
			if (!orderKey) {
				return;
			}

			const did = await resolveInvitee(handle);

			if (did === account.did) {
				throw new Error("You already have access as the organizer.");
			}

			const draft = organizerDraft(account, orderKey);

			if (grant) {
				if (!shared) {
					await draft.manage.ensure({ policy: { type: "member" } });

					const order = toOrderRecord(store.getState(), createdAt);

					await draft.order.put(orderKey, order);
					await account.personal.order.put(orderKey, { ...order, shared: true });
					setShared(true);
					onSaved(orderKey);
				}

				await draft.manage.members.add(did, { read: true, write: false });
				setNotice("Access granted. Send the invite link to your guest.");
			} else {
				await draft.manage.members.remove(did);
				setNotice("Access removed. Existing access may take a few minutes to expire.");
			}

			setHandle("");
		});

	const copyDraftLink = () => {
		if (orderKey) {
			const url = new URL("/", globalThis.location.origin);

			url.searchParams.set("draft", draftRecordUri(account.did, orderKey));
			void copyUrl(url.href);
		}
	};

	const remove = async () => {
		if (!orderKey) {
			return;
		}

		await run(async () => {
			if (shared) {
				const draft = organizerDraft(account, orderKey);

				if (await draft.manage.exists()) {
					await draft.manage.delete();
				}
			}

			await account.personal.order.delete(orderKey);
			onDeleted();
		});
	};

	const actions = Boolean(orderKey || notice || error) && (
		<Stack gap="xs">
			{orderKey && (
				<Group>
					<Button
						color="red"
						variant="subtle"
						disabled={busy}
						onClick={() => setConfirmDelete(true)}>
						Delete order
					</Button>
				</Group>
			)}
			{orderKey && (
				<Group align="end" gap="xs">
					<TextInput
						label="Invite by AT Protocol handle"
						value={handle}
						disabled={busy}
						onChange={(event) => setHandle(event.currentTarget.value)}
					/>
					<Button
						variant="light"
						disabled={busy || !handle.trim()}
						onClick={() => changeAccess(true)}>
						Grant access
					</Button>
					{shared && (
						<>
							<Button variant="light" disabled={busy} onClick={copyDraftLink}>
								Copy invite link
							</Button>
							<Button
								variant="subtle"
								disabled={busy || !handle.trim()}
								onClick={() => changeAccess(false)}>
								Remove access
							</Button>
						</>
					)}
				</Group>
			)}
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

	return children(<Toolbar privateOrder={privateOrder} onSave={save} saving={busy} />, actions);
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
	const [order, setOrder] = useState<{
		initialState: MainStoreState;
		createdAt?: string;
		shared?: boolean;
	}>();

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

				const record = saved?.value.shared
					? await organizerDraft(account, orderKey).order.get(orderKey)
					: saved;

				if (active && record) {
					setOrder({
						initialState: fromOrderRecord(record.value),
						createdAt: record.value.createdAt,
						shared: saved?.value.shared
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
			<OrderSaveActions
				privateOrder
				account={account}
				createdAt={order.createdAt}
				initiallyShared={order.shared}
				orderKey={orderKey === "new" ? undefined : orderKey}
				onSaved={onSaved}
				onDeleted={onDeleted}>
				{(toolbar, actions) => (
					<>
						{toolbar}
						{actions}
						<OrderForm />
					</>
				)}
			</OrderSaveActions>
		</MainStoreProvider>
	);
};
