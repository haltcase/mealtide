import type { Infer, Plain } from "airspace";

import type { Item } from "@/models/item";
import type { DomNumber } from "@/models/types";
import type { MainStoreState } from "@/stores/main-store";
import { parseDomFloat } from "@/utilities/helpers";

import type { lexicons } from "./lexicons";

export type SavedOrder = Omit<Plain<Infer<typeof lexicons.order>>, "$type">;

export const normalizeVenmoUsername = (value?: string): string | undefined => {
	const username = value?.trim().replace(/^@/, "");

	if (!username) {
		return undefined;
	}

	if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
		throw new Error("Enter a Venmo username using letters, numbers, hyphens or underscores.");
	}

	return username;
};

const toCents = (amount: DomNumber): number => {
	const value = parseDomFloat(amount);
	const cents = Math.sign(value) * Math.round(Math.abs(value) * 100 + 1e-8);

	if (!Number.isSafeInteger(cents)) {
		throw new TypeError("An amount is too large to save.");
	}

	return cents || 0;
};

const toCharge = ({ name, description, amount, notes }: Item) => ({
	name,
	description,
	notes,
	amountCents: amount === "" || amount === undefined ? undefined : toCents(amount)
});

export const toOrderRecord = (
	state: MainStoreState,
	createdAt = new Date().toISOString()
): SavedOrder => ({
	title: state.orderTitle,
	currency: "USD",
	taxCents: toCents(state.taxAmount),
	venmoUsername: normalizeVenmoUsername(state.venmoUsername),
	fees: [...state.fees.values()].map((charge) => toCharge(charge)),
	items: [...state.lineItems.values()].map((item) =>
		Object.assign(toCharge(item), {
			addons: [...item.subitems.values()].map((charge) => toCharge(charge))
		})
	),
	createdAt,
	updatedAt: new Date().toISOString()
});

const fromCharge = ({ name, description, notes, amountCents }: SavedOrder["fees"][number]) => ({
	name,
	description,
	notes,
	amount: amountCents === undefined ? "" : amountCents / 100
});

export const fromOrderRecord = (record: SavedOrder): MainStoreState => ({
	version: 2,
	orderTitle: record.title,
	taxAmount: record.taxCents / 100,
	venmoUsername: record.venmoUsername,
	fees: new Map(record.fees.map((fee) => [fee.name, { ...fromCharge(fee), type: "Fee" }])),
	lineItems: new Map(
		record.items.map((item) => [
			item.name,
			{
				...fromCharge(item),
				type: "LineItem",
				subitems: new Map(
					item.addons.map((addon) => [addon.name, { ...fromCharge(addon), type: "Addon" }])
				)
			}
		])
	)
});
