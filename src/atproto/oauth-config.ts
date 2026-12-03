import { clientMetadata } from "airspace/oauth/metadata";
import type { ClientMetadata, ClientMetadataOptions } from "airspace/oauth/metadata";

import { scopes } from "./lexicons";

const configuredOrigin: unknown = import.meta.env.VITE_MEALTIDE_ORIGIN;
const configuredMetadata: unknown = import.meta.env.VITE_MEALTIDE_OAUTH_METADATA_URL;

export const appOrigin =
	typeof configuredOrigin === "string" && configuredOrigin
		? new URL(configuredOrigin).origin
		: "https://mealtide.haltcase.dev";

export const metadataUrl =
	typeof configuredMetadata === "string" && configuredMetadata
		? new URL(configuredMetadata).href
		: undefined;

export const oauthOptions = (baseUrl: string): ClientMetadataOptions => ({
	baseUrl,
	name: "Mealtide",
	redirectPath: "/",
	scopes
});

export const publishedOAuthMetadata = (): ClientMetadata => {
	const metadata = clientMetadata(oauthOptions(appOrigin));

	return metadataUrl ? { ...metadata, client_id: metadataUrl } : metadata;
};

export const oauthAvailability = (origin: string, secure: boolean): string | undefined => {
	if (origin.startsWith("http://127.0.0.1:") || origin === "http://127.0.0.1") {
		return undefined;
	}

	if (!secure || !origin.startsWith("https://")) {
		return "Connecting to Atmosphere requires HTTPS. For local testing on the host computer, use 127.0.0.1.";
	}

	if (origin !== appOrigin) {
		return "Open Mealtide at its configured HTTPS address to connect to Atmosphere.";
	}

	return undefined;
};
