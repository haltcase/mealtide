import {
	Alert,
	Anchor,
	Avatar,
	Button,
	Combobox,
	Divider,
	Stack,
	Text,
	TextInput,
	useCombobox
} from "@mantine/core";
import { useCallback, useEffect, useState } from "react";

import type { AccountSession } from "@/atproto/use-account";

const bluesky = "https://bsky.social";

interface HandleSuggestion {
	handle: string;
	displayName?: string;
	avatar?: string;
}

export const AtmosphereSignIn = ({ session }: { session: AccountSession }): React.JSX.Element => {
	const [handle, setHandle] = useState("");
	const [searching, setSearching] = useState(false);
	const [results, setResults] = useState<{ query: string; actors: HandleSuggestion[] }>();
	const [connectingWithBluesky, setConnectingWithBluesky] = useState(false);
	const [dialog, setDialog] = useState<HTMLElement>();
	const identifier = handle.trim().replace(/^@/, "");
	const query = identifier.toLowerCase();
	const suggestions = results?.query === query ? results.actors : [];
	const disabled = session.loading || session.busy;

	const dropdownBounds = { boundary: dialog, padding: 8 };

	const setDialogBoundary = useCallback((content: HTMLDivElement | null) => {
		setDialog(content?.closest<HTMLElement>('[role="dialog"]') ?? undefined);
	}, []);

	const combobox = useCombobox({
		opened: searching && !disabled && suggestions.length > 0,
		onOpenedChange: setSearching,
		onDropdownClose: () => combobox.resetSelectedOption()
	});

	useEffect(() => {
		if (!searching || disabled || query.length < 2) {
			return;
		}

		const controller = new AbortController();

		const lookup = async () => {
			try {
				const url = new URL(
					"https://public.api.bsky.app/xrpc/app.bsky.actor.searchActorsTypeahead"
				);

				url.search = new URLSearchParams({ q: query, limit: "5" }).toString();

				const response = await fetch(url, { signal: controller.signal });
				const actors = new Map<string, HandleSuggestion>();

				if (response.ok) {
					const result = (await response.json()) as { actors: HandleSuggestion[] };

					for (const actor of result.actors) {
						if (actor.handle !== "handle.invalid") {
							actors.set(actor.handle, actor);
						}
					}
				}

				if (!controller.signal.aborted) {
					setResults({ query, actors: [...actors.values()] });
				}
			} catch {
				// Users can still enter their full handle if suggestions are unavailable.
				if (!controller.signal.aborted) {
					setResults({ query, actors: [] });
				}
			}
		};

		const timer = globalThis.setTimeout(() => void lookup(), 300);

		return () => {
			globalThis.clearTimeout(timer);
			controller.abort();
		};
	}, [disabled, query, searching]);

	const connect = (input: string) => {
		const { pathname, search } = globalThis.location;

		setConnectingWithBluesky(input === bluesky);

		void session.signIn(input, pathname + search);
	};

	return (
		<Stack ref={setDialogBoundary} gap="md">
			<Stack className="gap-y-2">
				<Text>Connect your Atmosphere account to save and share orders.</Text>
				<Anchor href="https://atmosphereaccount.com/" size="sm" target="_blank" rel="noreferrer">
					What is an Atmosphere account?
				</Anchor>
			</Stack>

			<form
				onSubmit={(event) => {
					event.preventDefault();

					if (identifier && !disabled) {
						connect(identifier);
					}
				}}>
				<Stack gap="sm">
					<Combobox
						store={combobox}
						withinPortal={false}
						floatingStrategy="fixed"
						middlewares={{ flip: dropdownBounds, size: dropdownBounds }}
						onOptionSubmit={(value) => {
							setHandle(value);
							combobox.closeDropdown();
						}}>
						<Combobox.Target withExpandedAttribute>
							<TextInput
								aria-label="Atmosphere handle"
								aria-autocomplete="list"
								data-autofocus
								name="handle"
								placeholder="alice.example.com"
								autoCapitalize="none"
								autoComplete="off"
								spellCheck={false}
								disabled={disabled}
								value={handle}
								onChange={(event) => {
									setHandle(event.currentTarget.value);
									combobox.resetSelectedOption();
									combobox.openDropdown();
								}}
								onFocus={() => combobox.openDropdown()}
								onClick={() => combobox.openDropdown()}
								onBlur={() => {
									setSearching(false);
									combobox.resetSelectedOption();
								}}
							/>
						</Combobox.Target>
						<Combobox.Dropdown className="overflow-y-auto overscroll-contain">
							<Combobox.Options aria-label="Suggested handles">
								{suggestions.map(({ handle: suggestedHandle, displayName, avatar }) => (
									<Combobox.Option
										key={suggestedHandle}
										value={suggestedHandle}
										className="flex items-center gap-2">
										<Avatar
											className="shrink-0"
											size={32}
											src={avatar}
											alt=""
											aria-hidden="true"
											imageProps={{ referrerPolicy: "no-referrer" }}
										/>
										<div className="min-w-0">
											{displayName && (
												<Text size="sm" truncate>
													{displayName}
												</Text>
											)}
											<Text size="sm" truncate>
												@{suggestedHandle}
											</Text>
										</div>
									</Combobox.Option>
								))}
							</Combobox.Options>
						</Combobox.Dropdown>
					</Combobox>
					<Button
						type="submit"
						disabled={!identifier || disabled}
						loading={session.busy && !connectingWithBluesky}>
						Connect
					</Button>
					<Button
						variant="default"
						disabled={disabled}
						loading={session.busy && connectingWithBluesky}
						onClick={() => connect(bluesky)}>
						Connect with Bluesky
					</Button>
				</Stack>
			</form>
			{session.error && (
				<Alert color="red" role="alert">
					{session.error}
				</Alert>
			)}
			<Divider />
			<div>
				<Text fw={600}>Don&apos;t have an Atmosphere account?</Text>
				<Text size="sm">
					Mealtide uses the{" "}
					<Anchor href="https://atproto.com/" target="_blank" rel="noreferrer">
						AT Protocol
					</Anchor>{" "}
					to power its social features. You own your data, and you can sign in with the same account
					to other apps like{" "}
					<Anchor href="https://teal.fm" target="_blank" rel="noreferrer">
						Teal.fm
					</Anchor>
					. If you&apos;re not sure, you can start with{" "}
					<Anchor href="https://bsky.app" target="_blank" rel="noreferrer">
						Bluesky
					</Anchor>
					.
				</Text>
			</div>
		</Stack>
	);
};
