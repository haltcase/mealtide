import { Modal } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useCallback, useMemo } from "react";
import type { PropsWithChildren } from "react";

import { AccountContext, useAccountSession } from "@/atproto/use-account";
import { AtmosphereSignIn } from "@/components/atmosphere-sign-in";

export const AccountProvider: React.FC<PropsWithChildren> = ({ children }) => {
	const navigate = useNavigate();

	const restoreExisting = useLocation({
		select: ({ pathname, searchStr }) => {
			const search = new URLSearchParams(searchStr);

			return pathname === "/account" || search.has("order") || search.has("draft");
		}
	});

	const [signInOpen, { open: openSignIn, close: closeSignIn }] = useDisclosure(false);

	const restoreLocation = useCallback(
		(state: string) => {
			const { pathname, searchParams } = new URL(state, globalThis.location.origin);

			closeSignIn();

			if (pathname === "/account") {
				void navigate({
					to: "/account",
					search: { tab: searchParams.get("tab") === "settings" ? "settings" : "orders" },
					replace: true
				});

				return;
			}

			void navigate({
				to: "/",
				search: {
					save: searchParams.get("save") ?? undefined,
					order: searchParams.get("order") ?? undefined,
					draft: searchParams.get("draft") ?? undefined
				},
				replace: true
			});
		},
		[closeSignIn, navigate]
	);

	const session = useAccountSession(restoreLocation, openSignIn, restoreExisting);

	const context = useMemo(
		() => ({ ...session, signInOpen, openSignIn }),
		[session, signInOpen, openSignIn]
	);

	return (
		<AccountContext value={context}>
			{children}
			<Modal opened={signInOpen && !session.account} onClose={closeSignIn} centered title="Sign in">
				<AtmosphereSignIn session={session} />
			</Modal>
		</AccountContext>
	);
};
