import { createAirspace } from "airspace";
import { createBrowserOAuth } from "airspace/oauth/browser";
import type { BrowserOAuthResult } from "airspace/oauth/browser";

import { personal } from "./lexicons";
import { appOrigin, oauthOptions } from "./oauth-config";

let oauth: ReturnType<typeof createBrowserOAuth> | undefined;

export const getOAuth = async (): ReturnType<typeof createBrowserOAuth> => {
	const { origin, hostname } = globalThis.location;

	if (hostname !== "127.0.0.1" && origin !== appOrigin) {
		throw new Error("Sign-in is available on the configured Mealtide domain or on 127.0.0.1.");
	}

	try {
		return await (oauth ??= createBrowserOAuth(oauthOptions(origin)));
	} catch (error) {
		oauth = undefined;

		throw error;
	}
};

const personalClient = ({ did, session }: BrowserOAuthResult) =>
	createAirspace({ identity: { did }, session, spaces: { personal } }).personal;

export interface Account {
	did: BrowserOAuthResult["did"];
	session: BrowserOAuthResult["session"];
	personal: ReturnType<typeof personalClient>;
	ensurePersonal: () => Promise<void>;
}

export const openAccount = (result: BrowserOAuthResult): Account => {
	const space = personalClient(result);
	let ready: ReturnType<typeof space.manage.ensure> | undefined;

	const ensurePersonal = async (): Promise<void> => {
		try {
			await (ready ??= space.manage.ensure());
		} catch (error) {
			ready = undefined;

			throw error;
		}
	};

	return { did: result.did, session: result.session, personal: space, ensurePersonal };
};

export const errorMessage = (error: unknown): string =>
	error instanceof Error ? error.message : "Something went wrong. Try again.";
