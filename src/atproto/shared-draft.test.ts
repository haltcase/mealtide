import { expect, test } from "vite-plus/test";

import { parseDraftRef } from "./shared-draft";

test("accepts the organizer's canonical shared draft and rejects other Space records", () => {
	const did = "did:plc:abcdefghijklmnopqrstuvwx";
	const key = "3lpy7myhw3d2d";
	const prefix = `at:space/${did}/dev.haltcase.mealtide.sharedDraft/${key}`;

	expect(parseDraftRef(`${prefix}/${did}/dev.haltcase.mealtide.order/${key}`)).toEqual({
		authority: did,
		key
	});

	expect(
		parseDraftRef(`${prefix}/did:plc:zyxwvutsrqponmlkjihgfedc/dev.haltcase.mealtide.order/${key}`)
	).toBeUndefined();

	expect(parseDraftRef(`${prefix}/${did}/dev.haltcase.mealtide.settings/${key}`)).toBeUndefined();

	expect(
		parseDraftRef(`${prefix}/${did}/dev.haltcase.mealtide.order/3lpy7myhw3d2e`)
	).toBeUndefined();
});
