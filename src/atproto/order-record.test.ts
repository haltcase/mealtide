import { expect, test } from "vite-plus/test";

import { createAddon } from "@/models/addon";
import { createFee } from "@/models/fee";
import { createLineItem } from "@/models/line-item";
import { createMainStore } from "@/stores/main-store";
import { getPriceDetails } from "@/utilities/calc";
import { getPaymentUrl } from "@/utilities/venmo";

import { lexicons } from "./lexicons";
import { fromOrderRecord, toOrderRecord } from "./order-record";

test("private order records preserve item order, split amounts and the Venmo recipient", () => {
	const store = createMainStore();
	const editor = store.getState();

	editor.setOrderTitle("Lunch");
	editor.setVenmoUsername("organizer");
	editor.setTaxAmount(2.71);

	const first = createLineItem("Sam", "12.50");

	editor.setLineItem(first);
	editor.setLineItem(createLineItem("Ari", 16));
	editor.setLineItemAddon(first, createAddon("Side", 3.75));
	editor.setFee(createFee("Discount", -1.25));
	editor.setFee(createFee("Free delivery", 0));

	const original = store.getState();

	const record = { $type: lexicons.order.$type, ...toOrderRecord(original) };
	const loaded = fromOrderRecord(lexicons.order.parse(record));
	const loadedItem = loaded.lineItems.get("Sam");
	const originalItem = original.lineItems.get("Sam");

	expect(record).toMatchObject({
		taxCents: 271,
		fees: [{ amountCents: -125 }, { amountCents: 0 }]
	});

	expect([...loaded.lineItems.keys()]).toEqual(["Sam", "Ari"]);
	expect(loadedItem?.subitems.get("Side")?.amount).toBe(3.75);
	expect(loadedItem).toBeDefined();
	expect(originalItem).toBeDefined();

	if (loadedItem && originalItem) {
		expect(getPriceDetails(loaded, loadedItem)).toEqual(getPriceDetails(original, originalItem));
		expect(getPaymentUrl(loaded, loadedItem)).toBe(getPaymentUrl(original, originalItem));
	}
});
