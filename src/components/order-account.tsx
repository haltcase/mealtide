import { Alert, Button, Group, Loader, Stack, Text, TextInput, Title } from "@mantine/core";
import { useCallback, useEffect, useState } from "react";

import type { Account } from "@/atproto/account";
import { oauthAvailability } from "@/atproto/oauth-origin";
import { normalizeVenmoUsername } from "@/atproto/order-record";
import type { AccountSession } from "@/atproto/use-account";
import { errorMessage } from "@/utilities/helpers";

interface AccountPanelProps {
	session: AccountSession;
	onOpen: (key: string) => void;
	signInState: () => string;
	refresh: number;
}

type Orders = { rkey: string; value: { title: string } }[];

const SavedOrders = ({
	account,
	onOpen,
	refresh
}: Pick<AccountPanelProps, "onOpen" | "refresh"> & { account: Account }): React.JSX.Element => {
	const [orders, setOrders] = useState<Orders>();
	const [username, setUsername] = useState("");
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	const [notice, setNotice] = useState("");

	useEffect(() => {
		let active = true;

		const load = async () => {
			try {
				await account.ensurePersonal();

				const [saved, settings] = await Promise.all([
					account.personal.order.list(),
					account.personal.settings.get()
				]);

				if (active) {
					setOrders(saved);
					setUsername(settings?.value.defaultVenmoUsername ?? "");
					setError("");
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
		// oxlint-disable-next-line react/exhaustive-effect-dependencies -- Reload after order writes.
	}, [account, refresh]);

	const saveSettings = async () => {
		setBusy(true);
		setError("");
		setNotice("");

		try {
			await account.personal.settings.put({
				defaultVenmoUsername: normalizeVenmoUsername(username)
			});

			setNotice("Payment preference saved.");
		} catch (error_) {
			setError(errorMessage(error_));
		} finally {
			setBusy(false);
		}
	};

	return (
		<Stack gap="xs">
			<Group justify="space-between">
				<Text fw={600}>Saved orders</Text>
				<Button size="xs" disabled={!orders} onClick={() => onOpen("new")}>
					New private order
				</Button>
			</Group>
			{orders?.length === 0 && <Text size="sm">No saved orders yet.</Text>}
			{!orders && !error && <Loader size="xs" aria-label="Loading saved orders" />}
			{orders && orders.length > 0 && (
				<ul className="max-h-44 list-none overflow-y-auto p-0">
					{orders.map(({ rkey, value }) => (
						<li key={rkey}>
							<Button variant="subtle" size="compact-sm" onClick={() => onOpen(rkey)}>
								{value.title || "Untitled order"}
							</Button>
						</li>
					))}
				</ul>
			)}
			<form
				onSubmit={(event) => {
					event.preventDefault();
					void saveSettings();
				}}>
				<Group align="end" gap="xs">
					<TextInput
						className="grow"
						label="Default Venmo username"
						value={username}
						disabled={!orders || busy}
						onChange={(event) => setUsername(event.currentTarget.value)}
					/>
					<Button type="submit" variant="light" loading={busy} disabled={!orders}>
						Save preference
					</Button>
				</Group>
			</form>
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

export const OrderAccount = ({
	session,
	onOpen,
	signInState,
	refresh
}: AccountPanelProps): React.JSX.Element => {
	const [handle, setHandle] = useState("");
	const [connecting, setConnecting] = useState(false);
	const [unavailable, setUnavailable] = useState<string>();

	const handleRef = useCallback((input: HTMLInputElement | null) => {
		input?.focus();
	}, []);

	const handleConnect = () => {
		const message = oauthAvailability(globalThis.location.origin, globalThis.isSecureContext);

		setUnavailable(message);
		setConnecting(!message);
	};

	return (
		<Stack gap="md">
			<Title order={2} size="h4">
				Account
			</Title>
			{session.loading && <Loader size="xs" aria-label="Restoring account" />}
			{session.account && (
				<>
					<SavedOrders
						key={session.account.did}
						account={session.account}
						onOpen={onOpen}
						refresh={refresh}
					/>
					<Button
						variant="subtle"
						size="sm"
						loading={session.busy}
						onClick={() => session.signOut()}>
						Sign out
					</Button>
				</>
			)}
			{!session.account &&
				(connecting ? (
					<form
						onSubmit={(event) => {
							event.preventDefault();

							if (!session.loading && !session.busy) {
								void session.signIn(handle, signInState());
							}
						}}>
						<Stack gap="sm">
							<TextInput
								ref={handleRef}
								label="Atmosphere handle"
								placeholder="you.bsky.social"
								required
								autoCapitalize="none"
								autoCorrect="off"
								value={handle}
								onChange={(event) => setHandle(event.currentTarget.value)}
							/>
							<Button type="submit" loading={session.busy} disabled={session.loading}>
								Continue
							</Button>
						</Stack>
					</form>
				) : (
					<Button onClick={handleConnect}>Connect to Atmosphere</Button>
				))}
			{unavailable && <Alert>{unavailable}</Alert>}
			{session.error && (
				<Alert color="red" role="alert">
					{session.error}
				</Alert>
			)}
		</Stack>
	);
};
