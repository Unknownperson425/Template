TEMPLATE SWAPPER

The hosted site-builder.html page fetches index.html, service.html, doc.html,
contact.html, content.json, and cms.js from the same directory. Keep those files
beside site-builder.html when hosting the swapper.

Customers enter business details, fill template copy placeholders, upload photos
and videos, and download a ZIP containing the original four-page template with
their replacements. A default photo can fill image slots that have no individual
override. Empty video slots are removed from the exported pages.

The swapper processes form values and media in the customer's browser; it does not
upload them to a server. Upload the generated ZIP contents to the root of a
Cloudflare Pages deployment.

Without an online booking provider, the generated forms open the visitor's email
app and do not store or deliver submissions through a server. Optional Meta and
Google Ads pixels load only after a visitor accepts optional cookies. Check local
privacy and cookie rules before publishing.
