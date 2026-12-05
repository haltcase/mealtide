import { Alert, Button, Group, Loader, Stack, Text, TextInput } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import type { Account } from "@/atproto/account";
import { normalizeVenmoUsername } from "@/atproto/order-record";
import { errorMessage } from "@/utilities/helpers";

interface AccountProps {
	account: Account;
}

type Orders = { rkey: string; value: { title: string } }[];

export const SavedOrders = ({ account }: AccountProps): React.JSX.Element => {
	const [orders, setOrders] = useState<Orders>();
	const [error, setError] = useState("");

	useEffect(() => {
		let active = true;

		const load = async () => {
			try {
				await account.ensurePersonal();

				const saved = await account.personal.order.list();

				if (active) {
					setOrders(saved);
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
	}, [account]);

	return (
		<Stack gap="xs">
			<Group justify="space-between">
				<Text fw={600}>Saved orders</Text>
				<Button
					renderRoot={(props) => <Link {...props} to="/" search={{ order: "new" }} />}
					size="xs">
					New private order
				</Button>
			</Group>
			{orders?.length === 0 && <Text size="sm">No saved orders yet.</Text>}
			{!orders && !error && <Loader size="xs" aria-label="Loading saved orders" />}
			{orders && orders.length > 0 && (
				<ul className="m-0 list-none space-y-1 p-0">
					{orders.map(({ rkey, value }) => (
						<li key={rkey}>
							<Button
								renderRoot={(props) => <Link {...props} to="/" search={{ order: rkey }} />}
								variant="subtle"
								size="compact-sm">
								{value.title || "Untitled order"}
							</Button>
						</li>
					))}
				</ul>
			)}
			{error && (
				<Alert color="red" role="alert">
					{error}
				</Alert>
			)}
		</Stack>
	);
};

export const AccountSettings = ({ account }: AccountProps): React.JSX.Element => {
	const [username, setUsername] = useState<string>();
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	const [notice, setNotice] = useState("");

	useEffect(() => {
		let active = true;

		const load = async () => {
			try {
				await account.ensurePersonal();

				const settings = await account.personal.settings.get();

				if (active) {
					setUsername(settings?.value.defaultVenmoUsername ?? "");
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
	}, [account]);

	const saveSettings = async () => {
		if (username === undefined || busy) {
			return;
		}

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
			<form
				onSubmit={(event) => {
					event.preventDefault();
					void saveSettings();
				}}>
				<Group align="end" gap="xs">
					<TextInput
						className="grow"
						label="Default Venmo username"
						value={username ?? ""}
						disabled={username === undefined || busy}
						onChange={(event) => setUsername(event.currentTarget.value)}
					/>
					<Button type="submit" variant="light" loading={busy} disabled={username === undefined}>
						Save preference
					</Button>
				</Group>
			</form>
			{username === undefined && !error && (
				<Loader size="xs" aria-label="Loading payment preference" />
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
