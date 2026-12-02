import { createFileRoute } from "@tanstack/react-router";
import { clientMetadata } from "airspace/oauth/metadata";

import { appOrigin, oauthOptions } from "@/atproto/oauth-config";

export const Route = createFileRoute("/oauth-client-metadata.json")({
	server: {
		handlers: {
			GET: () => Response.json(clientMetadata(oauthOptions(appOrigin)))
		}
	}
});
