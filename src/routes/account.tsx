import { Alert, Button, Loader, Stack, Tabs, Title } from "@mantine/core";
import { createFileRoute } from "@tanstack/react-router";

import { useAccount } from "@/atproto/use-account";
import { AppContainer } from "@/components/app-container";
import { Header } from "@/components/header/header";
import { AccountSettings, SavedOrders } from "@/components/order-account";

type AccountTab = "orders" | "settings";

export const Route = createFileRoute("/account")({
	component: AccountPage,
	validateSearch: (search: Record<string, unknown>): { tab: AccountTab } => ({
		tab: search.tab === "settings" ? "settings" : "orders"
	})
});

// oxlint-disable-next-line react/function-component-definition func-style
function AccountPage(): React.JSX.Element {
	const { tab } = Route.useSearch();
	const navigate = Route.useNavigate();
	const { account, loading, openSignIn } = useAccount();

	const accessPrompt = loading ? (
		<Loader aria-label="Restoring account" />
	) : (
		<Alert title="Sign in to view your account">
			<Button onClick={openSignIn}>Sign in</Button>
		</Alert>
	);

	return (
		<AppContainer>
			<Header />
			<main className="mx-auto max-w-2xl px-4 pt-24 pb-20 sm:pt-28">
				<Stack gap="lg">
					<Title order={1}>Account</Title>
					{account ? (
						<Tabs
							value={tab}
							keepMounted={false}
							onChange={(value) => {
								void navigate({ search: { tab: value === "settings" ? "settings" : "orders" } });
							}}>
							<Tabs.List>
								<Tabs.Tab value="orders">Orders</Tabs.Tab>
								<Tabs.Tab value="settings">Settings</Tabs.Tab>
							</Tabs.List>
							<Tabs.Panel value="orders" pt="md">
								<SavedOrders key={account.did} account={account} />
							</Tabs.Panel>
							<Tabs.Panel value="settings" pt="md">
								<AccountSettings key={account.did} account={account} />
							</Tabs.Panel>
						</Tabs>
					) : (
						accessPrompt
					)}
				</Stack>
			</main>
		</AppContainer>
	);
}
