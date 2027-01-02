# TechQivik Realestate mobile app

Buyer app for Android and iOS, in English and Tamil. Ionic 9, Angular 22 and Capacitor 9, as in section 18 of the design document.

A buyer can search approved homes, open one, look around in 360°, save it, create an account and send an enquiry.

## Run it on a computer

Needs Node 24.15 or newer and the backend on `http://localhost:5000` with a **local** MongoDB.

```
npm ci
MONGO_URL=mongodb://127.0.0.1:27017/realestate npm run seed   # made-up homes; deletes what is in that local database
npm run build:dev     # or build:v1, see below
npm run preview       # http://localhost:8100
```

`npm test` runs the unit tests. `CHROME=/path/to/chrome npm run journey -- legacy` (or `v1`) walks through the whole buyer journey and saves screenshots in `dev/screenshots`. For work on the code, use `npm start`.

## Run it on a phone

```
npm run sync
npx cap open android   # Android Studio 2026.1.4 or newer
npx cap open ios       # a Mac with Xcode 27 or newer
```

`npm run sync` uses the production settings in `src/environments/environment.prod.ts`, which point at the **live** backend.

## Browser version

Cloudflare builds this repository and publishes the browser version when `main` changes (`wrangler.jsonc`). It uses the production settings. `worker/index.js` passes its `/api` calls on to the backend, so the browser only talks to one address. Preview builds do the same, so they also use the **live** backend.

## 360°, VR and AR

| | What it does | Needs |
|---|---|---|
| 360° | Drag, zoom or move the phone to look around. Blue signs lead to linked rooms. | A full 360° photo (equirectangular, twice as wide as high) |
| VR | One picture for each eye, for a phone viewer such as Cardboard. Looking at a sign for two seconds walks there. | A phone with motion sensors |
| AR | Places real-size furniture in the buyer's room. Falls back to turning the 3D model on the screen. | Android: an ARCore phone with the Google app. iPhone: AR Quick Look |
| Floor plan | A 3D model of the home with a button for each room. | A GLB model |

A real listing has one 360° photo today, because the backend stores no linked rooms, floor plans or 3D models. `tourOf()` in `src/app/features/tour/tour.ts` is the one place to map them once it does.

The sample flat (`/sample`) and the furniture are made up, and the app says so. `dev/sample-home/build.py` makes them.

On Android, Google's AR viewer downloads the furniture from `publicUrl` in `src/environments`, so AR works there only after Cloudflare has published `public/sample`. On iPhone the models are inside the app.

## Two backends, one switch

Screens only use `BuyerApi` (`src/app/core/api/buyer-api.ts`). `apiMode` in `src/environments` picks the version behind it:

| | `legacy`: live today | `v1`: the new `/api/v1` |
|---|---|---|
| More than 50 matches | Stand-in: only 50 can be shown, and the app says so | Pages from the server |
| One property | Stand-in: looked up in the search lists | `GET /properties/:id` |
| Saved homes | Stand-in: on the phone only | In the account, and they also work offline |
| Session | Ends after 7 days | Renewed automatically |

After `/api/v1` is deployed, set `apiMode: 'v1'` in `environment.prod.ts`. Then `legacy-buyer-api.ts` can be deleted. Search the code for `STAND-IN` to find every one.

## To confirm before a release

- **Backend address.** `environment.prod.ts` has the address the website uses. The document says "to be confirmed".
- **Backend address.** It is set in `src/environments/environment.prod.ts` and in `worker/index.js`. No `CORS_ORIGIN` entry is needed: the installed app calls the server with the phone's own network code (`core/api/native-backend.ts`).
- **App id.** `com.techqivik.realestate` is a guess, and it is fixed after the first store release.
- **Tamil.** `src/app/core/i18n/ta.ts` needs a native speaker's check.
- **Account deletion.** App stores require a way to delete an account made in the app. The backend has none yet.
- **Consent.** The enquiry form asks for consent, but the current enquiry route has no field to store it.

## Not in this version

The earlier app's tools (AI assistant, EMI comparison, rental ROI, RERA check, Home Fit and Post property) were dropped on purpose. The website has them.

Phone OTP login (needs an SMS provider), chat, visits, map search, comparing homes, push notifications, linked rooms, floor plans and 3D models for real listings. Shared links open the website's front page, because the website has no page per property.
