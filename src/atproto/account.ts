import type { BrowserOAuthClient, OAuthSession } from "@atproto/oauth-client-browser";
import { createAirspace } from "airspace";

import { personal } from "./lexicons";
import { appOrigin, metadataUrl, oauthAvailability, oauthOptions } from "./oauth-config";

const createOAuth = async (origin: string): Promise<BrowserOAuthClient> => {
	if (metadataUrl && origin === appOrigin) {
		const { BrowserOAuthClient } = await import("@atproto/oauth-client-browser");

		const client = await BrowserOAuthClient.load({
			clientId: metadataUrl,
			handleResolver: "https://bsky.social",
			responseMode: "fragment"
		});

		if (!client.findRedirectUrl()) {
			throw new Error(
				"The published OAuth metadata must list this Mealtide address as a redirect URI."
			);
		}

		return client;
	}

	const { createBrowserOAuth } = await import("airspace/oauth/browser");
	const oauth = await createBrowserOAuth({ ...oauthOptions(origin), responseMode: "fragment" });

	return oauth.client;
};

let oauth: Promise<BrowserOAuthClient> | undefined;

export const getOAuth = async (): Promise<BrowserOAuthClient> => {
	const { origin } = globalThis.location;
	const unavailable = oauthAvailability(origin, globalThis.isSecureContext);

	if (unavailable) {
		throw new Error(unavailable);
	}

	try {
		return await (oauth ??= createOAuth(origin));
	} catch (error) {
		oauth = undefined;

		throw error;
	}
};

const personalClient = (session: OAuthSession) =>
	createAirspace({ identity: { did: session.did }, session, spaces: { personal } }).personal;

export interface Account {
	did: `did:${string}:${string}`;
	session: OAuthSession;
	personal: ReturnType<typeof personalClient>;
	ensurePersonal: () => Promise<void>;
}

export const openAccount = (session: OAuthSession): Account => {
	const space = personalClient(session);
	let ready: ReturnType<typeof space.manage.ensure> | undefined;

	const ensurePersonal = async (): Promise<void> => {
		try {
			await (ready ??= space.manage.ensure());
		} catch (error) {
			ready = undefined;

			throw error;
		}
	};

	return { did: session.did, session, personal: space, ensurePersonal };
};

export const errorMessage = (error: unknown): string =>
	error instanceof Error ? error.message : "Something went wrong. Try again.";
