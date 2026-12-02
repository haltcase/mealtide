import { defineCollections, defineSpace, scopesFor } from "airspace";
import { defineLexicons, field, space } from "airspace/lexicon";

const chargeFields = {
	name: field.text(),
	description: field.text(),
	notes: field.text().optional(),
	amountCents: field.number().optional()
};

export const lexicons = defineLexicons("dev.haltcase.mealtide", {
	order: {
		title: field.text(),
		currency: field.enum(["USD"]),
		taxCents: field.number(),
		fees: field.list(field.object(chargeFields)),
		items: field.list(
			field.object({
				...chargeFields,
				addons: field.list(field.object(chargeFields))
			})
		),
		venmoUsername: field.text().optional(),
		createdAt: field.datetime(),
		updatedAt: field.datetime(),
		shared: field.boolean().optional()
	},
	settings: {
		key: "self",
		defaultVenmoUsername: field.text().optional()
	},
	personal: space(["order", "settings"], { title: "Mealtide saved orders and settings" }),
	sharedDraft: space(["order"], { key: "tid", title: "Mealtide shared drafts" })
});

export const collections = defineCollections(lexicons);
export const personal = defineSpace(lexicons.personal, { collections });

export const scopes = [
	...scopesFor({ spaces: { personal } }),
	`space:${lexicons.sharedDraft.nsid}?manage=create&manage=update&manage=delete`,
	`space:${lexicons.sharedDraft.nsid}?authority=*&action=read`
];
