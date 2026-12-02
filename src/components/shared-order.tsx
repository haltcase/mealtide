import { Alert, Group, Loader, Paper, Stack, Text, Title } from "@mantine/core";
import { useEffect, useState } from "react";

import type { Account } from "@/atproto/account";
import { fromOrderRecord } from "@/atproto/order-record";
import { openDraftReader, parseDraftRef } from "@/atproto/shared-draft";
import { PaymentButton } from "@/components/payment-button";
import { PriceBreakdown } from "@/components/price-breakdown";
import { MainStoreProvider } from "@/providers/main-store-provider";
import type { MainStoreState } from "@/stores/main-store";
import { getPriceDetails, toDoubleString } from "@/utilities/calc";

export const SharedOrder = ({
	account,
	uri
}: {
	account: Account;
	uri: string;
}): React.JSX.Element => {
	const [draft, setDraft] = useState<{ order: MainStoreState; revision: string }>();
	const [error, setError] = useState("");

	useEffect(() => {
		const ref = parseDraftRef(uri);

		if (!ref) {
			return;
		}

		let active = true;
		let timeout: ReturnType<typeof setTimeout>;
		const reader = openDraftReader(account, ref);

		const refresh = async () => {
			try {
				const read = await reader;

				const record = await read();

				if (active) {
					setDraft({ order: fromOrderRecord(record), revision: record.updatedAt });
					setError("");
				}
			} catch {
				if (active) {
					setDraft(undefined);
					setError("This draft is unavailable. Check that the organizer invited your account.");
				}
			} finally {
				if (active) {
					timeout = setTimeout(() => void refresh(), 15_000);
				}
			}
		};

		void refresh();

		return () => {
			active = false;
			clearTimeout(timeout);
		};
	}, [account, uri]);

	if (!parseDraftRef(uri) || error) {
		return (
			<Alert color="red" role="alert">
				{error || "This draft link is invalid."}
			</Alert>
		);
	}

	if (!draft) {
		return <Loader aria-label="Loading shared draft" />;
	}

	const { order, revision } = draft;

	return (
		<Stack gap="sm">
			<Title order={2}>{order.orderTitle || "Shared order"}</Title>
			{order.lineItems.size === 0 && <Text size="sm">The organizer has yet to add items.</Text>}
			<MainStoreProvider key={revision} initialState={order} syncUrl={false}>
				{[...order.lineItems.values()].map((item) => (
					<Paper key={item.name} withBorder p="sm">
						<Group justify="space-between">
							<div>
								<Text fw={600}>{item.name}</Text>
								{item.description && <Text size="sm">{item.description}</Text>}
							</div>
							<Group gap="xs">
								<Text fw={600}>${toDoubleString(getPriceDetails(order, item).total)}</Text>
								<PriceBreakdown item={item} />
								<PaymentButton item={item} />
							</Group>
						</Group>
					</Paper>
				))}
			</MainStoreProvider>
		</Stack>
	);
};
