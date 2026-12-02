import type { ClientMetadataOptions } from "airspace/oauth/metadata";

import { scopes } from "./lexicons";

const configuredOrigin: unknown = import.meta.env.VITE_MEALTIDE_ORIGIN;

export const appOrigin =
	typeof configuredOrigin === "string" && configuredOrigin
		? new URL(configuredOrigin).origin
		: "https://mealtide.haltcase.dev";

export const oauthOptions = (baseUrl: string): ClientMetadataOptions => ({
	baseUrl,
	name: "Mealtide",
	redirectPath: "/",
	scopes
});
