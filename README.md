# CraftQuote

CraftQuote is a small, private-by-design estimate builder for independent service businesses and freelancers. It helps you turn project details and line items into a clear, branded quote you can print or save as a PDF.

## Use it

1. Open the published site, or open `index.html` in a modern browser.
2. Add your business, client, project and quote details. Use **Add a line item** to price the work.
3. Check the live preview, then choose **Print / Save PDF** and select a printer or PDF destination.
4. Your latest draft is saved automatically in local storage in that browser on that device. **Load sample** fills the form with an example quote. **Start fresh** asks before replacing your saved draft.

Discount is applied to the subtotal before tax. The optional deposit is calculated from the final total, with the remaining balance shown beneath it. Adjust tax and payment terms to fit your local rules and agreement; CraftQuote does not provide tax or legal advice.

## Privacy

Quote and client details stay in the browser's local storage on your device. This site has no application server, analytics, account, sharing, contact, or payment features. Clearing this browser's site data will remove the saved draft. Use a device and browser you trust, and save a PDF copy if you need a separate record.

## Roadmap and possible monetization

CraftQuote is free and does not currently offer paid features. If the product grows, possible future paid options could include reusable brand templates, client management, hosted quote sharing, and payment integrations. These are ideas only; they are not available today, and no client data is uploaded or payment is collected.

## Development

The app is plain HTML, CSS, and JavaScript with no build step or runtime dependencies. To run the calculation tests with Node.js:

```sh
node --test tests/quote-math.test.js
```

GitHub Pages deploys the repository root from `main` using `.github/workflows/pages.yml`.
