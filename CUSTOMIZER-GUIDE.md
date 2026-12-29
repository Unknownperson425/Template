# Clinic website customizer

The browser-based customizer turns the starter site into a clinic-specific static website ZIP. It does not need a CMS login, GitHub token, or auth Worker.

## Set up the seller link once

1. Deploy this repository as a public HTTPS static site. The current customizer reads the four starter HTML pages from the same site, so host `customize.html`, `customize.js`, `index.html`, `service.html`, `doc.html`, and `contact.html` together.
2. Share `https://YOUR-TEMPLATE-SITE/customize.html` with buyers. They open it in a browser, fill in clinic details, add their media, and download their own ZIP. The generator processes their form and media locally in their browser.
3. Give them the Cloudflare deployment steps below. Their generated site is separate from the template site.

## Buyer: generate and deploy your own site

1. Open the customizer link and replace all sample clinic details. Enter a real HTTPS booking URL and phone numbers with the country code.
2. Add the clinic photos, approved dentist/team photos, real before-and-after images where used, and optional video/caption files. Empty image slots are removed from the generated site. Do not publish patient media without written permission.
3. Choose **Build and download my website ZIP**. Save the downloaded ZIP.
4. In your own Cloudflare account, create a **Pages** project and choose **Direct Upload**. Upload the generated ZIP (or extract it and upload the site folder if the dashboard asks for a folder).
5. Open the `pages.dev` URL Cloudflare gives you. Test all pages, phone/WhatsApp links, maps and booking before sharing the site. Add your own domain in the Pages project's **Custom domains** settings if desired.
6. To change the site later, open the customizer again, generate a fresh ZIP with the updated details/media, then upload it as a new deployment of your Pages project.

The template's `/admin/` Git-based CMS is not used by generated ZIP sites. This workflow lets the buyer own their Cloudflare account and deployments without GitHub or CMS sign-in setup. The template and customizer themselves still need to be updated and republished by the seller when the starter design changes.

The customizer builds the ZIP in the browser with built-in browser APIs and no ZIP-library dependency. Clinic details and selected files are processed in the buyer's browser and are not submitted to the seller by the customizer.
