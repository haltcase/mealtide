import { clientMetadata } from "airspace/oauth/metadata";
import type { ClientMetadata, ClientMetadataOptions } from "airspace/oauth/metadata";

import { scopes } from "./lexicons";
import { appOrigin, metadataUrl } from "./oauth-origin";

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
