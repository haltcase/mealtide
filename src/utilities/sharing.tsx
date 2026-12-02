import { Text } from "@mantine/core";

import { FirefoxShareModal } from "@/components/firefox-share-modal";

import { toast } from "./toasts";

export const copyUrl = async (url = document.location.toString()): Promise<void> => {
	try {
		await navigator.clipboard.writeText(url);

		toast.success({
			message: "Copied URL to clipboard"
		});
	} catch {
		toast.error({
			message: "Could not copy URL to clipboard"
		});
	}
};

export const share = async (url = document.location.toString()): Promise<void> => {
	// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
	if (!navigator.share) {
		await navigator.clipboard.writeText(url);

		toast.error({
			message: (
				<Text>
					Your browser doesn&rsquo;t support sharing content, but the URL has been copied to your
					clipboard.
					<br />
					<FirefoxShareModal label="Using Firefox?" />
				</Text>
			),
			autoClose: false,
			withCloseButton: true
		});

		return;
	}

	const content = {
		title: `Lunch order for ${new Date().toLocaleDateString()}`,
		text: "Visit mealtide to see the details for this order",
		url
	};

	try {
		await navigator.share(content);
		toast.success({ message: "Shared" });
	} catch {
		toast.error({ message: "Failed to share" });
	}
};
