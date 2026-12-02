import { useEffect, useState } from "react";

import { errorMessage, getOAuth, openAccount } from "./account";
import type { Account } from "./account";

const restoreSession = async () => {
	const oauth = await getOAuth();

	return oauth.init();
};

let initialSession: ReturnType<typeof restoreSession> | undefined;

export interface AccountSession {
	account?: Account;
	loading: boolean;
	busy: boolean;
	error: string;
	signIn: (handle: string, state?: string) => Promise<void>;
	signOut: () => Promise<void>;
}

export const useAccount = (restoreLocation: (state: string) => void): AccountSession => {
	const [account, setAccount] = useState<Account>();
	const [loading, setLoading] = useState(true);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	useEffect(() => {
		let active = true;

		const restore = async () => {
			try {
				const result = await (initialSession ??= restoreSession());

				if (active && result) {
					setAccount(openAccount(result));

					if (result.state) {
						restoreLocation(result.state);
					}
				}
			} catch (error_) {
				if (active) {
					setError(errorMessage(error_));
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
	}, [restoreLocation]);

	const signIn = async (handle: string, state?: string) => {
		setBusy(true);
		setError("");

		try {
			const client = await getOAuth();

			await client.signIn(handle.trim(), { state });
		} catch (error_) {
			setError(errorMessage(error_));
			setBusy(false);
		}
	};

	const signOut = async () => {
		if (!account) {
			return;
		}

		setBusy(true);
		setError("");

		try {
			const client = await getOAuth();

			await client.revoke(account.did);
			initialSession = Promise.resolve(null);
			setAccount(undefined);
		} catch (error_) {
			setError(errorMessage(error_));
		} finally {
			setBusy(false);
		}
	};

	return { account, loading, busy, error, signIn, signOut };
};
