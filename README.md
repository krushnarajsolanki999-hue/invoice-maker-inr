# Invoice Maker INR

Create professional Indian Rupee invoices in your browser with a live, A4-ready preview.

**[Live Demo](https://krushnarajsolanki999-hue.github.io/invoice-maker-inr/)**

## Features

- Business and client details, optional GSTIN and business logo.
- Add and remove line items, with quantities and INR rates.
- Percentage discount before GST, optional GST from 0%, 5%, 12%, 18% or 28% and equal-rate CGST/SGST breakdown.
- Indian currency grouping (₹1,23,456.00), with line amounts and tax rounded to the nearest paise. An odd tax paise is assigned to SGST so the split always reconciles.
- Save and load a draft, including the logo as a data URL, using browser localStorage.
- Print only the invoice or save it as an A4 PDF using your browser.
- Responsive dark editor with a white print preview. No dependencies, account, server or paid API.

## How to use

1. Open the live demo or download this repository and open `index.html`.
2. Fill in the invoice information and add line items.
3. Set a discount and enable CGST/SGST if applicable. The GST calculation is designed for invoices using the intra-state split.
4. Select **Save draft** to keep your details in this browser, then **Load draft** to restore them later.
5. Select **Print / Save as PDF** and choose your printer or Save as PDF. Use A4 paper and disable browser headers and footers if shown.

Drafts stay on the current browser and origin. Clearing site data or resetting the invoice removes the saved copy. Logo uploads support PNG, JPEG, WebP and GIF files up to 2 MB.

## Development

Open `index.html` directly or use a local static server. Edit `style.css` for the layout and print styles, and `app.js` for calculations and interactions.

Check JavaScript syntax with `node --check app.js`.

## License

[MIT](LICENSE) © 2026 Krushnaraj Solanki
