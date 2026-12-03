import { expect, test, vi } from "vite-plus/test";

import { appOrigin, oauthAvailability } from "./oauth-origin";

test("allows loopback OAuth and the configured HTTPS origin", () => {
	expect(oauthAvailability("http://127.0.0.1:3000", true)).toBeUndefined();
	expect(oauthAvailability(appOrigin, true)).toBeUndefined();
});

test("requires HTTPS for a LAN or Tailscale connection and checks the configured origin", () => {
	expect(oauthAvailability("http://192.168.0.150:3000", false)).toContain("requires HTTPS");
	expect(oauthAvailability("http://100.71.74.109:3000", false)).toContain("requires HTTPS");
	expect(oauthAvailability("https://other.example.test", true)).toContain("configured HTTPS");
});

test("lists the private HTTPS callback in separately hosted client metadata", async () => {
	vi.stubEnv("VITE_MEALTIDE_ORIGIN", "https://workstation.tailnet.ts.net");

	vi.stubEnv(
		"VITE_MEALTIDE_OAUTH_METADATA_URL",
		"https://preview.example.com/oauth-client-metadata.json"
	);

	vi.resetModules();

	try {
		const { oauthAvailability: availability } = await import("./oauth-origin");
		const { publishedOAuthMetadata } = await import("./oauth-config");

		expect(availability("https://workstation.tailnet.ts.net", true)).toBeUndefined();

		expect(publishedOAuthMetadata()).toMatchObject({
			client_id: "https://preview.example.com/oauth-client-metadata.json",
			redirect_uris: ["https://workstation.tailnet.ts.net/"]
		});
	} finally {
		vi.unstubAllEnvs();
		vi.resetModules();
	}
});
