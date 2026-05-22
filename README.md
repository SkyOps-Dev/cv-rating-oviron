# CV Quality Analyzer SPA

Single-page web app that:
- uploads a CV in PDF format,
- extracts text in-browser,
- sends CV + target position to an AI model,
- returns a fit score and improvement guidance.

## Run locally

```bash
npm install
npm run start
```

Then open `http://localhost:4173`.

## Validation

```bash
npm run lint
npm test
npm run build
```

Build output is generated in `dist/`.

## Notes

- The app currently calls the OpenAI API directly from the browser using a user-provided API key.
- For production, use a backend proxy to protect API credentials.
