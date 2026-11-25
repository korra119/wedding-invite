# Varshini & Pei’s wedding invitation

A static invitation for Friday, December 4, 2026. The site uses vanilla HTML, CSS, and JavaScript and serves directly from the repository root.

## Run locally

From the repository root, run:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/. Press Ctrl+C in the server terminal to stop it.

## Update wedding details

Edit `wedding.js`.

- Use `YYYY-MM-DD` for the date and 24-hour `HH:MM` for ceremony and reception times in `America/Los_Angeles`. While the ceremony time is blank, the countdown targets midnight Pacific at the start of the wedding date and the calendar download creates an all-day event. With a ceremony time, guests receive a timed calendar entry.
- Add a venue name and address to each event. The site builds a Google Maps search link automatically. Supply `mapsUrl` to use a specific pin instead.
- Store web-sized photos in `assets/`. Use relative paths such as `./assets/hero.jpg` and provide descriptive alt text. Hero and gallery entries can use `position` to control the crop. An optional 900px-wide `hero.mobile` pairs with the 2000px-wide hero image. Gallery entries can use `full` for a larger image in the viewer.
- The HTML has a readable fallback date and page description. Update those in `index.html` if the wedding date changes.

## Set up RSVP storage in Google Sheets

1. Create a spreadsheet for RSVPs. In **Share**, keep general access **Restricted** and give access only to the wedding organizers.
2. Create a standalone project at [script.google.com](https://script.google.com/). Replace its `Code.gs` contents with [apps-script/Code.gs](apps-script/Code.gs).
3. In **Project Settings → Script Properties**, set `RSVP_SHEET_ID` to the segment between `/d/` and `/edit` in the spreadsheet URL.
4. In the Apps Script editor, select `setupRsvpSheet` and click **Run**. Authorize access as the spreadsheet owner or an organizer with edit access. This creates the `RSVPs` tab and headers. Keep the header row and column order intact.
5. Choose **Deploy → New deployment → Web app**. Set **Execute as** to **Me** and **Who has access** to **Anyone** so guests can submit without signing into Google. Your Google Workspace administrator may restrict anonymous web apps. The sheet remains restricted. [Google’s deployment guide](https://developers.google.com/apps-script/guides/web)
6. Copy the deployment URL ending in `/exec` into `rsvpEndpoint` in `wedding.js`. The URL is public. Keep the spreadsheet ID, access tokens, and guest information in Google’s private settings and sheet.
7. From a signed-out browser, open the invitation and send an RSVP using a test email. Confirm the row appears, then submit the same email again with different capitalization and confirm there is still one row. Delete the test row afterward.
8. To update the script, use **Deploy → Manage deployments**, edit the existing deployment, choose **New version**, then deploy. This keeps the same `/exec` URL.

The endpoint validates the fields, checks a hidden bot trap, and serializes writes so simultaneous requests cannot create duplicates. It keeps the first RSVP for each email address, compared case-insensitively. An organizer can edit a guest’s reply in the private sheet after confirming the request. The endpoint returns a status without returning guest data. There is no public guest list or read endpoint.

## Deploy to GitHub Pages after approval

1. Push the site files and assets to the GitHub repository.
2. In the repository’s **Settings → Pages**, choose **Deploy from a branch**, select the branch containing the site, and choose **/ (root)**.
3. Open the URL shown in Pages. For project sites it generally looks like `https://USERNAME.github.io/REPOSITORY/`. The assets use relative paths so they work at that subpath.
4. Verify the countdown, venue links, calendar download, and RSVP on the deployed URL before sharing it.

The site requests that search engines exclude it from indexing. Anyone with access to the Pages URL can view the invitation and published photos.
