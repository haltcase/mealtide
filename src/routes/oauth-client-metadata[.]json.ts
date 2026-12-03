import { createFileRoute } from "@tanstack/react-router";

import { publishedOAuthMetadata } from "@/atproto/oauth-config";

export const Route = createFileRoute("/oauth-client-metadata.json")({
	server: {
		handlers: {
			GET: () =>
				Response.json(publishedOAuthMetadata(), {
					headers: { "Access-Control-Allow-Origin": "*" }
				})
		}
	}
});
