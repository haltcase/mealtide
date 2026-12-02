// oxlint-disable node/no-top-level-await -- This is a standalone CLI script.
import { mkdir, writeFile } from "node:fs/promises";

import { toLexiconJson } from "airspace/lexicon";

import { lexicons } from "../src/atproto/lexicons";

const directory = new URL("../lexicons/", import.meta.url);

await mkdir(directory, { recursive: true });

await Promise.all(
	toLexiconJson(lexicons).map((lexicon) =>
		writeFile(new URL(`${lexicon.id}.json`, directory), `${JSON.stringify(lexicon, null, "\t")}\n`)
	)
);
