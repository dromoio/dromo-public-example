# Dromo live demo

One page that runs the real Dromo importer on a messy sample file from 12 industries, or on the visitor's own file (read in the browser, never uploaded by the page). It shows the rows `onResults` returns, the code for the chosen settings, a Your fields editor with share links, and a scripted Headless API run.

- Page: `src/demo/DemoPage.tsx`. Every value on it comes from `src/demo/demoLogic.js`, ported from the design handoff.
- Frame: `src/demo/Shell.tsx` uses dromo.io's own header, footer and stylesheets (linked in `public/index.html`).
- Tracking: `src/demo/tracking.ts`. The cookie banner matches dromo.io; events go to Google Tag Manager only after the visitor accepts analytics cookies, and only on dromo.io hosts. Events never carry file contents or row values.
- Sample files: `public/samples/`, with their schemas in `src/demo/schemas/` (a test checks the page's fields against them).
- Links: `?industry=<maintenance|finance|hr|crm|healthcare|education|logistics|sustainability|real-estate|risk|erp|insurance>`, `?mode=headless`, `?schema=` (Your fields; old Schema Builder links still open), anchors `#result`, `#build`, `#more`. The old `#builder` and `#fastTrack` anchors land on Your fields and the top.


## Useful Links

- ### [Dashboard](https://dashboard.dromo.io/) - Get your own API keys here

- ### [Developer Docs](https://developer.dromo.io/) - Everything there is to know about using Dromo

- ### [Pricing](https://www.dromo.io/pricing) - See our pricing an pick an appropriate plan

## Demo Videos + Examples

### Getting started with Dromo

- [🎥 Video](https://vimeo.com/722765552)
- [💻 Code](https://github.com/dromoio/dromo-react-example/blob/getting-started-example/src/Components/Uploader.tsx)

Covers getting the NPM package, an API key, adding the component, and configuring simple validations.

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

The page will reload if you make edits.\
You will also see any lint errors in the console.
