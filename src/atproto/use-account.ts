import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { errorMessage } from "@/utilities/helpers";
import { toast } from "@/utilities/toasts";

import type { Account } from "./account";
import { oauthAvailability } from "./oauth-origin";

const sessionKey = "mealtide:atmosphere-session";

const rememberedSession = (): boolean => {
	try {
		return globalThis.localStorage.getItem(sessionKey) === "1";
	} catch {
		return false;
	}
};

const rememberSession = (connected: boolean): void => {
	try {
		if (connected) {
			globalThis.localStorage.setItem(sessionKey, "1");
		} else {
			globalThis.localStorage.removeItem(sessionKey);
		}
	} catch {
		// Protected order links can still attempt session restoration.
	}
};

const restoreSession = async () => {
	const { getOAuth, openAccount } = await import("./account");
	const oauth = await getOAuth();
	const result = await oauth.init();

	return result && { account: openAccount(result.session), state: result.state };
};

let initialSession: ReturnType<typeof restoreSession> | undefined;

export interface AccountSession {
	account?: Account;
	loading: boolean;
	busy: boolean;
	error: string;
	signIn: (identifier: string, state?: string) => Promise<void>;
	signOut: () => Promise<void>;
}

export const useAccountSession = (
	restoreLocation: (state: string) => void,
	openSignIn: () => void,
	restoreExisting: boolean
): AccountSession => {
	const [account, setAccount] = useState<Account>();
	const [loading, setLoading] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const restoredRef = useRef(false);

	useEffect(() => {
		if (restoredRef.current) {
			return;
		}

		const callback = new URLSearchParams(globalThis.location.hash.slice(1));
		const returning = callback.has("state") && (callback.has("code") || callback.has("error"));

		if (
			(!returning && !restoreExisting && !rememberedSession()) ||
			oauthAvailability(globalThis.location.origin, globalThis.isSecureContext)
		) {
			return;
		}

		let active = true;

		const restore = async () => {
			setLoading(true);

			try {
				const result = await (initialSession ??= restoreSession());

				if (active) {
					restoredRef.current = true;
					rememberSession(Boolean(result));

					if (result) {
						setAccount(result.account);

						if (result.state) {
							initialSession = Promise.resolve({ account: result.account, state: undefined });
							restoreLocation(result.state);
						}
					}
				}
			} catch (error_) {
				initialSession = undefined;

				if (active) {
					rememberSession(false);
					setError(errorMessage(error_));

					if (returning) {
						openSignIn();
					}
				}
			} finally {
				if (active) {
					setLoading(false);
				}
			}
		};

		void restore();

		return () => {
			active = false;
		};
	}, [openSignIn, restoreExisting, restoreLocation]);

	const signIn = useCallback(async (identifier: string, state?: string) => {
		setBusy(true);
		setError("");

		try {
			const { getOAuth } = await import("./account");
			const client = await getOAuth();

			await client.signInRedirect(identifier, { state });
		} catch (error_) {
			setError(errorMessage(error_));
			setBusy(false);
		}
	}, []);

	const signOut = useCallback(async () => {
		if (!account) {
			return;
		}

		setBusy(true);
		setError("");

		try {
			const { getOAuth } = await import("./account");
			const client = await getOAuth();

			await client.revoke(account.did);
			rememberSession(false);
			initialSession = undefined;
			setAccount(undefined);
		} catch (error_) {
			toast.error({ title: "Could not sign out", message: errorMessage(error_) });
		} finally {
			setBusy(false);
		}
	}, [account]);

	return useMemo(
		() => ({ account, loading, busy, error, signIn, signOut }),
		[account, loading, busy, error, signIn, signOut]
	);
};

interface AccountContextValue extends AccountSession {
	signInOpen: boolean;
	openSignIn: () => void;
}

export const AccountContext = createContext<AccountContextValue | null>(null);

export const useAccount = (): AccountContextValue => {
	const context = use(AccountContext);

	if (!context) {
		throw new Error("AccountProvider is required");
	}

	return context;
};
