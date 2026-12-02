import { createAirspace, defineSpace, parseAtUri, spaceUri } from "airspace";

import type { Account } from "./account";
import { collections, lexicons } from "./lexicons";
import type { SavedOrder } from "./order-record";

const organizerClient = (account: Account, rkey: string) =>
	createAirspace({
		identity: { did: account.did },
		session: account.session,
		spaces: {
			draft: defineSpace(lexicons.sharedDraft, {
				skey: rkey,
				collections: { order: collections.order }
			})
		}
	}).draft;

export const organizerDraft: typeof organizerClient = organizerClient;

export const draftRecordUri = (authority: Account["did"], key: string): string =>
	`${spaceUri(authority, lexicons.sharedDraft.nsid, key)}/${authority}/${collections.order.nsid}/${key}`;

interface DraftRef {
	authority: Account["did"];
	key: string;
}

export const parseDraftRef = (value: string): DraftRef | undefined => {
	if (!value.startsWith("at:space/")) {
		return undefined;
	}

	try {
		const { author, authority, collection, rkey, space } = parseAtUri(value);

		if (
			space?.type === lexicons.sharedDraft.nsid &&
			/^[234567a-z]{13}$/.test(space.skey) &&
			authority === author &&
			rkey === space.skey &&
			collection === collections.order.nsid
		) {
			return { authority, key: space.skey };
		}
	} catch {
		return undefined;
	}

	return undefined;
};

export const openDraftReader = async (
	account: Account,
	ref: DraftRef
): Promise<() => Promise<SavedOrder>> => {
	const [{ Client, l }, { SpaceClient }] = await Promise.all([
		import("@atproto/lex"),
		import("@atproto/lex-space")
	]);

	const sharedSchema = l.space("tid", lexicons.sharedDraft.nsid, []);
	const client = new Client(account.session);

	const space = SpaceClient.openSpace(
		sharedSchema,
		{ authority: ref.authority, skey: ref.key },
		{ agent: client.agent }
	);

	return async () => {
		const response = await space.getRecord(collections.order.nsid, ref.key, {
			repo: ref.authority
		});

		return collections.order.schema.parse(response.body.value);
	};
};

export const resolveInvitee = async (handle: string): Promise<Account["did"]> => {
	const client = createAirspace({ identity: handle.trim().replace(/^@/, "") });
	const { did } = await client.identity();

	return did;
};
