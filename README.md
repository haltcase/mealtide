# mealtide

Mealtide is a simple bill-splitting app designed for easy sharing and payment.

## Features

- Shareable links &mdash; copy the URL or share the link with friends
- Payment links &mdash; given a username, friends get links making it easy to pay (currently
  supports Venmo)

## Contributing

This project is tested with BrowserStack.

## AT Protocol draft

Guest orders still work through snapshot links. Sign in with a Spaces-enabled account to save
private orders and set a default Venmo username for new private orders.

1. Run `vp install` and `vp run dev`. Open `http://127.0.0.1:3000` for loopback OAuth. For a
   deployed app, set `VITE_MEALTIDE_ORIGIN` at build time if the HTTPS origin differs from
   `https://mealtide.haltcase.dev`. The app serves its public OAuth client metadata at
   `/oauth-client-metadata.json`.
2. To regenerate the checked-in schemas after editing the model, run
   `vpx ./scripts/export-lexicons.ts` and `vp fmt lexicons`. Publish the JSON Lexicons from the
   `lexicons/` directory under an account you control and point the TXT record at
   `_lexicon.mealtide.haltcase.dev` to `did=<publishing account DID>`. For example, use
   `pnpm exec airspace lexicons publish --identity <handle> --authority dev.haltcase.mealtide --lexicons ./lexicons`.
   The CLI reads the publishing account's app password from `AIRSPACE_APP_PASSWORD`. Mealtide users
   sign in through OAuth. See the
   [Lexicon publication spec](https://atproto.com/specs/lexicon#lexicon-publication-and-resolution).
3. Save an order, grant access by handle, and send its invite link. Invited accounts see the
   organizer's latest saved changes at the same link. The read-only view refreshes every 15 seconds.
   The personal order entry points to the shared draft after the first invite. Saved history retains
   the title from when the draft was shared. Remove access with the same handle.

Saves within one editor are serialized. If the organizer saves from two devices, the last completed
write wins. A guest snapshot contains the order as it appeared when the link was copied. Removing a
member stops new access and outstanding Space credentials can remain usable until they expire.

### Test sign-in on another device

Open the header menu and choose **Connect to Atmosphere**. The guest editor and menu also work on
plain HTTP LAN and Tailscale addresses. OAuth in the browser requires a trusted HTTPS origin, with
an exception for local loopback, and an OAuth client metadata document that the provider can fetch.

Use a public HTTPS preview, or keep the app on your tailnet and host just its metadata publicly:

1. With [Tailscale Serve](https://tailscale.com/docs/reference/tailscale-cli/serve), serve the Vite
   dev server at your device's HTTPS MagicDNS name. For the dev process, set
   `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS` to that specific hostname and `VITE_MEALTIDE_ORIGIN` to
   its HTTPS origin. Restart with `vp run dev --host`.
2. For a private preview, also set `VITE_MEALTIDE_OAUTH_METADATA_URL` to a separate public HTTPS URL
   where you can host JSON. Copy the JSON from the restarted dev server's
   `/oauth-client-metadata.json` endpoint to that URL and serve it with
   `Content-Type: application/json` and `Access-Control-Allow-Origin: *`. The document uses the
   public URL as its client ID and the private HTTPS Mealtide URL as its callback. Open Mealtide at
   that callback origin from the test device. For a public HTTPS preview that serves its own
   metadata, leave `VITE_MEALTIDE_OAUTH_METADATA_URL` unset.

The account's provider must also be able to discover the published Mealtide Lexicons.
