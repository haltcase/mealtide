import { ActionIcon, Avatar, Button, Menu } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { TbAt, TbLogout, TbSettings, TbShoppingBag, TbUserCircle } from "react-icons/tb";

import { useAccount } from "@/atproto/use-account";

import { Emoji } from "../emoji";

export interface NavProps {
	toolbar?: ReactNode;
}

const AccountAvatar = ({ did }: { did: string }): React.JSX.Element => {
	const [src, setSrc] = useState<string>();

	useEffect(() => {
		const controller = new AbortController();

		const load = async () => {
			try {
				const url = new URL("https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile");

				url.searchParams.set("actor", did);

				const response = await fetch(url, { signal: controller.signal });

				if (response.ok) {
					const { avatar } = (await response.json()) as { avatar?: string };

					if (!controller.signal.aborted) {
						setSrc(avatar);
					}
				}
			} catch {
				// Keep the account icon when the public profile is unavailable.
			}
		};

		void load();

		return () => controller.abort();
	}, [did]);

	return (
		<Avatar
			size={28}
			variant="transparent"
			color="primary"
			src={src}
			alt=""
			aria-hidden="true"
			imageProps={{ referrerPolicy: "no-referrer" }}>
			<TbUserCircle size={24} />
		</Avatar>
	);
};

export const Header: React.FC<NavProps> = ({ toolbar }) => {
	const { account, busy, signOut, signInOpen, openSignIn } = useAccount();

	return (
		<header className="fixed top-0 z-50 flex w-full flex-col items-center">
			<nav className="bg-primary-200/70 flex w-full items-center justify-between p-2 text-white backdrop-blur-md sm:p-4">
				<Link
					className="text-primary -mt-1 flex flex-row items-center gap-2 text-2xl font-light select-none sm:text-4xl sm:font-extralight"
					to="/"
					search={{ save: undefined, order: undefined, draft: undefined }}>
					<div>
						<Emoji text="🍔" label="burger" />
					</div>
					<div>mealtide</div>
				</Link>
				{account ? (
					<Menu position="bottom-end">
						<Menu.Target>
							<ActionIcon variant="subtle" size="lg" aria-label="Open account menu">
								<AccountAvatar key={account.did} did={account.did} />
							</ActionIcon>
						</Menu.Target>
						<Menu.Dropdown>
							<Menu.Item
								renderRoot={(props) => <Link {...props} to="/account" search={{ tab: "orders" }} />}
								leftSection={<TbShoppingBag size={16} />}>
								Orders
							</Menu.Item>
							<Menu.Item
								renderRoot={(props) => (
									<Link {...props} to="/account" search={{ tab: "settings" }} />
								)}
								leftSection={<TbSettings size={16} />}>
								Settings
							</Menu.Item>
							<Menu.Item
								disabled={busy}
								onClick={() => void signOut()}
								leftSection={<TbLogout size={16} />}>
								Sign out
							</Menu.Item>
						</Menu.Dropdown>
					</Menu>
				) : (
					<Button
						variant="subtle"
						px="xs"
						aria-haspopup="dialog"
						aria-expanded={signInOpen}
						onClick={openSignIn}>
						<TbAt size={24} className="sm:size-4.5" aria-hidden="true" />
						<span className="max-sm:sr-only sm:ml-2">Sign in</span>
					</Button>
				)}
			</nav>

			{toolbar && (
				<div className="bg-primary-200/70 fixed top-[initial] bottom-0 w-full backdrop-blur-md sm:static">
					<div className="flex h-12 w-full flex-row justify-center">{toolbar}</div>
				</div>
			)}
		</header>
	);
};
