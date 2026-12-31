# WardrobeIQ

A local-first, personal menswear wardrobe and explainable outfit recommendation app. WardrobeIQ is designed as a responsive Progressive Web App, with no paid AI dependency for daily use.

## Features

- Take garment photos using the phone camera or select them from the gallery; client-side compression and dominant-color estimation.
- Manage garment category, type, color, pattern, fabric, fit, warmth, formality, cost, availability and favorites.
- Fifteen curated style definitions and six original AI-generated editorial reference photos. Upload your own inspiration photos and confirm aesthetic/palette tags.
- C++20 compatibility scoring compiled to WebAssembly; TypeScript candidate enumeration, adaptive feedback, multi-item ranking and equivalent fallback scoring.
- Explainable outfit ranking using occasion, temperature, compatibility, freshness, style and proportion preferences.
- Compatibility graph with weighted pairwise relationships; utilization and cost-per-wear analytics.
- Calendar, planned and worn outfits, ratings through stylist feedback and saved outfits.
- Greedy constrained travel capsule planner and counterfactual shopping impact estimator.
- Email/password authentication, account-separated IndexedDB persistence, private Supabase image storage and revision-aware cloud synchronization.
- Responsive light/dark interface, app-shell offline caching, JSON backup and restore.

## Production setup (one-time)

1. **Rotate your database password** if it has ever been shared. The frontend does not use it. Never commit database passwords, service-role keys, API secrets or personal photographs.
2. Open the Supabase project dashboard. In **SQL Editor**, create a new query and paste the complete contents of [supabase/schema.sql](supabase/schema.sql), then run it. This creates the account-specific state table and private image bucket with row-level policies. Do not disable RLS.
3. In **Authentication → Providers**, ensure email authentication is enabled. Retain email confirmation if you want verified accounts.
4. In **Authentication → URL Configuration**, set the Site URL to `https://kshiteesh28.github.io/WardrobeIQ/` and add that exact URL to redirect URLs. For local testing, add `http://localhost:5173/` or your local development URL.
5. On GitHub, review and merge the development pull request. In **Settings → Pages**, set Source to **GitHub Actions**. Run **Deploy WardrobeIQ to GitHub Pages** from the main branch if it did not start automatically. The deploy workflow compiles the C++ engine and publishes the static build.
6. Open the GitHub Pages URL once the deployment is green. Create an account with your email and password; confirm your email if required. For first-time setup, load the starter wardrobe in Wardrobe or import the existing local-device wardrobe under Settings.
7. On Android Chrome, open the app and select **Install app / Add to Home screen**. No Mac or local server needs to run after deployment.

The default public project URL and publishable key are configured in `src/storage.ts`. Publishable keys are intended for client apps and do not grant access to private rows or objects without a valid authenticated session and applicable access policies. To use another Supabase project, copy `.env.example` to `.env.local` and change the two values, or provide them at build time.

## Local development

Requirements: Node.js 24, npm, a C++20 compiler for native tests, optionally Emscripten (3.1.74 or compatible). GitHub Actions installs Emscripten automatically.

```sh
npm ci
npm run test:native
npm test
npm run build:wasm  # optional locally; required for production CI
npm run dev
```

```sh
npm run build
npx playwright install chromium
npm run test:e2e
```

The app is intentionally usable without authentication. In local mode the wardrobe is held on the current browser only; sign in and import local-device data if you want synchronization. The production build adds a service worker; after the first successful online load, the app shell, fonts, local records and cached photos work offline. Weather and cloud sync require connectivity. If an account's schema has not been configured, local changes remain on the device and the sync indicator reports the error. Do not remove the local browser cache before exporting a backup.

## Architecture

```text
React / TypeScript UI and candidate search
      ↓
C++20 scoring (Emscripten → JavaScript glue + WASM)
      ↓
IndexedDB local state + private Supabase rows and photos
```

The engine scores colors, formality, patterns, silhouette, occasion, warmth, style, feedback and recent usage. TypeScript assembles candidate outfits from available tops, bottoms, shoes and suitable outerwear, then ranks them using the native scoring functions. Bounded candidate sets keep browser work manageable. The fallback matches native scoring formulas, and the UI displays which engine is loaded. The packing planner seeks additional unique outfits under an item cap; it uses bounded occasion-coverage search followed by greedy filling, not a guarantee of mathematical optimality. Shopping results are approximate under the current style and occasion, and capped search.

The Supabase table uses owner-based RLS and compare-and-swap revisions. Photos are stored under a user-ID folder in a private bucket and downloaded with authenticated requests. No service-role key is present. A locally cached account remains on that device after sign-out; use the explicit device-clear option in Settings on shared devices. Users can export their state with available cached photos as JSON and restore it. Cloud conflict resolution is explicit: back up first, then choose local or cloud state. Uploaded objects are immutable by content-derived path; superseded and orphaned images may consume storage until manually cleaned up in Supabase.

## Intelligence limitations

WardrobeIQ is a rule-based recommender with adaptive preference scores, not a pretrained fashion/vision model. Camera color estimation is heuristic and should be confirmed. Inspiration matching uses user-confirmed tags and colors; it does not infer individual garments from arbitrary screenshots. No automated virtual try-on, paid LLM calls, or automatic calendar access are included. Weather comes from Open-Meteo, with a manual temperature fallback. Body-proportion suggestions are general optional heuristics, not an assessment of physical appearance. The generated editorial reference contact sheet is an illustration of style aesthetics, not photographs of your actual garments.

## License

MIT — see LICENSE.

## Earth-tone edit photo credits

The Inspiration page includes ten curated real-life outfits from Pexels, with source links and photographer names on each card. The photographs are used under the [Pexels License](https://www.pexels.com/license/); the people depicted do not endorse WardrobeIQ. Reference images are served with the app and cached offline, while saving a look synchronizes its metadata rather than uploading duplicate public images. Recreate uses confirmed style, occasion and palette tags, not automatic image recognition.

## 312-look outfit library

The Inspiration page now includes 312 original outfit formulas: 63 each for Casual, Date, Party and Vacation, and 60 Winter. These are structured garment recipes rather than photographs; the ten credited photos remain in the separate earth-tone edit. Filter or search the recipes, sort by the proportion of pieces you own, save a reference, or recreate a formula with your wardrobe. The recommender prioritizes role-specific color and garment type while retaining C++ climate, occasion and compatibility scoring. Matches are approximate and based on your garment metadata. Winter recipes include outerwear and boots; actual protection depends on temperature, wind, precipitation and the garments you own.

### Photo-first wardrobe
Choose **Add garment → Camera or Gallery** to import individual garments without entering data. The original appearance is retained in a compressed WebP image. A background-aware color sampler records up to five colors from a 58-shade palette and maps the main shade to the original styling color families. The optional, lazy-loaded quantized CLIP model (`Xenova/clip-vit-base-patch32`, Transformers.js 3.8.1) runs in a local Web Worker with WebAssembly; it predicts garment category, type, graphic/printed patterns and visually plausible fabric. Model weights download from Hugging Face on first use and are cached by the library; there is no per-photo AI API charge or photo upload to the model provider. A large first download, device memory, internet availability and visual ambiguity can limit recognition. Unknown types are saved as Unclassified with color swatches and a retry button rather than invented. Fit, warmth, formality and fabric are visual estimates/defaults, not measurements; price is not inferred. Photograph one garment at a time, not a full outfit. Tap any wardrobe photo to style that garment, or its pencil to correct optional details.

### Pattern recognition guard
Graphic artwork needs a strong, separated model score, confirmation against plain garments/small logos/other patterns, and distributed interior contrast in the photograph. Smooth lighting changes, background edges and isolated details should no longer trigger a Graphic label by themselves. Ambiguous results remain Unknown instead of forcing a print. Existing automatic Graphic tags on photographed tops are checked as part of **Settings → Saved photo analysis**. The graphic-specific check only revises pattern labels and automatically generated names; uncertain old labels are retained, along with the original images and garment details. Results remain approximate, especially for subtle tonal prints.

### Fashion intelligence v2

The engine now uses continuous shade harmony, earth-tone and neutral coordination, pattern intensity/scale, silhouette, material contrast, semantic style evidence and occasion-specific constraints. It supports optional winter midlayers and coordinated accessories; insufficient winter protection or strict dress-code pieces are explicitly flagged and scores capped. These are stylistic heuristics, not measured fit or a guarantee of comfort or attractiveness. Individual garment and feature preferences update when you rate an outfit. Expand an outfit's score breakdown to see the ten weighted factors.

**No new photographs required:** after sign-in and successful cloud sync, opening Wardrobe starts a versioned photo enrichment scan on the existing hydrated photos. Pause, resume or reanalyze using **Settings → Saved photo analysis**; the Wardrobe view stays focused on garments. Completed metadata is saved progressively through normal local/cloud synchronization. The scan never replaces known garment names, types, colors, photos, paths or history. Previously unclassified photo imports may be recognized when the model can identify them; otherwise the original data remains. Changed photos or garment types invalidate pending results. Missing photos can be downloaded by syncing again. Existing data remains compatible with the JSON payload; no new Supabase migration is needed.

The same cached on-device CLIP model extracts relative semantic attributes (with abstention on ambiguous visual votes) and a compact style signature. This is not an independently trained type-aware compatibility model; visual matching combines these estimates with category-aware style and palette rules. Private and curated reference photos can be analyzed to complement palette matching. Detailed fallbacks remain usable without the model. Real-world accuracy, model download time, and device performance should be measured using the user's wardrobe after deployment.

### Role-aware style layering

Stylist → Layering offers **Auto**, **Layered**, and **Minimal layers**. Auto includes well-ranked style layers even on mild days; Layered requests multi-piece upper-body looks; Minimal layers keeps the upper-body combination simple while retaining necessary weather protection. Recommendations show base, midlayer, outer layer and how to wear each. Shirts, overshirts, cardigans, knit vests and lightweight knits can play different roles without changing existing wardrobe records. Open button-down over a plain tee, collared shirt under pullover or knit vest, polo under an overshirt, turtleneck under blazer, and hoodie under roomy jacket are supported by the rule engine. Fit, bulk, pattern, occasion and temperature constraints reduce unsuitable combinations. Fit and actual thermal protection remain estimates.

Design references: [MR PORTER layering guide](https://www.mrporter.com/en-ae/journal/fashion/essentials-layers-winter-clothing-sweater-jacket-shirt-1575976), [Permanent Style knitwear layering](https://www.permanentstyle.com/2019/01/how-to-layer-knitwear.html), [Reiss overshirt guide](https://www.reiss.com/us/en/the-guide/mens-overshirts), and [The Rake layering guide](https://therake.com/us/stories/the-art-of-layering-the-ultimate-men-s-styling-trick). Rules are original and do not copy reference images or text.

### Weather-first styling and dressing instructions
Outdoor recommendations now apply hard eligibility checks before ranking. Below 15°C, shorts and sandals are excluded; below 5°C, recommendations require long pants, closed shoes, a warm jacket/coat and adequate estimated upper-body insulation. At or below −10°C, the conservative defaults additionally require boots and an insulating midlayer. Missing suitable pieces result in no recommendation rather than a high-scoring unsafe-looking outfit. These thresholds are deliberately conservative app heuristics, not certified thermal protection; check actual fabric, wind, wet conditions and exposure. The weather client uses Open-Meteo's current apparent and air temperatures, auto-refreshes every 15 minutes, and labels manual/offline values. The colder reading governs cool-weather eligibility.
 
The stylist now defaults to **Auto (recommended)**: choose an occasion and let the engine select a familiar style profile. The existing 15 profiles remain available with clearer names; internal IDs and saved references are unchanged. Names such as smart casual, streetwear, minimalist and old money are established fashion terms, while campus casual and winter layering are WardrobeIQ practical groupings. The rule weights, palettes and editorial imagery are original to the app. Each newly generated recommendation includes shirt tuck, collar/cuff, layering, trouser hem, shoes/socks and accessory directions based on its selected garments, occasion, temperature, and optional height preference. These are guidance, not measured fit. Design references: [Open-Meteo weather API](https://open-meteo.com/en/docs), [NBC Select shirt styling guide](https://www.nbcnews.com/select/shopping/best-untucked-men-s-button-down-shirts-according-style-experts-ncna1195586), and [Menswear Online smart-casual guide](https://www.menswearonline.co.uk/smart-casual-menswear-faqs/).

### Unique looks, sensible layering and thermal underwear
Stylist and Today rank candidates, then keep only materially distinct visible clothing combinations. The visible upper stack (base, midlayer and outer layer) defines a primary look. Identical or visually equivalent upper stacks are grouped even when pants, footwear, accessories, hidden insulation or occasion differ. A genuinely different top or layer may reuse the same pants. Pants-only alternatives remain in the outfit details. Alternate pieces are separately scored single-item substitutions, not arbitrary combinations; pick one substitution at a time. Adding a genuine open-shirt or outer-layer structure may still be shown as a distinct look. Packing also avoids near-identical looks, while shopping estimates still count viable underlying garment combinations.

Layering rules no longer enumerate regular T-shirts or collarless shirts under sweatshirts, hoodies, knit pullovers or vests as a fashion look; those pullovers can be worn independently. A collared shirt under a knit, open shirt over a slim tee, and coat over a sweatshirt are retained when compatible. Reject stacked bulky, competing statement and constricted layers. Hidden thermal tops and thermal pants are separately selected from available wardrobe items in cold weather (or explicitly requested in cool weather), displayed as underwear, included in packing, and excluded from visible style and pattern matching. Existing explicitly named thermal pieces are normalized without changing their photos. Thermal pants are now a distinct import and editor type. The engine credits known coat and thermal warmth without requiring extra visible fashion layers unnecessarily; actual insulation, fit, activity, exposure, and footwear remain user-dependent.

A deliberate preppy exception allows a compatible full-sleeve collared shirt underneath a crew-neck sweatshirt in cool, casual or smart-casual settings. The wearing guide recommends a tidy tucked shirt, an untucked sweatshirt, visible collar and approximately 1–2 cm of shirt cuff (or one neat cuff fold). Collarless tops, short sleeves, bulky fits, hot weather and formal dress codes remain excluded from this particular pairing.

### Personalized wardrobe and travel planning

The 200 additional formulas use curated earth-tone, tonal, statement-color and layered menswear combinations, with exact-shade garment matching prioritized at runtime. References for general styling principles: [earth-tone combinations](https://www.menswearhouse.com/blog/guidelines/earth-tone-outfits-men/) and [summer outfit guidance](https://magazine.printyourwear.com/blogs/fashion/men-summer-fashion). Formulas are original, not copied images. Winter footwear remains a real wardrobe requirement, not a presumed owned item.

Packing accepts multiple occasions, uses a bounded search for coverage within a shared garment cap, and offers same-occasion replacements using packed items only. **Mandatory clothing → Choose clothing** allows multi-select from the actual wardrobe photos. Fixed garments reserve slots before planning, remain in the capsule even if no suitable outfit uses them, and are prioritized in compatible outfit generation. Over-cap selections are reported rather than silently dropped; weather and occasion safety still apply. Unused fixed items are named explicitly. Like the existing trip settings, the selection is retained while the application is open. Recommendation cards group equivalent upper stacks globally across selected trip occasions; Next option uses the next unused ranked candidate, preserving other displayed choices. When alternatives run out, the control is disabled. Likes/dislikes learn preferences without reranking the active plan; use Refresh suggestions/Replan trip or change context to apply them. Each garment has a Replace action that validates an exact single-piece swap (or safe optional layer removal) and keeps neighboring cards unchanged. Packing outfit swaps use the current capsule only. Capsule Replace locks the new selected garment and excludes the old one before replanning. Exclude is session-scoped and reversible; it does not delete wardrobe garments.

### Trench coat styling

Outerwear includes a distinct Trench coat type. Existing explicitly named trench coats are migrated from Coat without changing any photo or warmth metadata. The recognition model includes a trench prompt with an estimated warmth rating. Trench outfits use full-length bottoms, appropriate shoes, and fit-aware layering. Light trenches are excluded below 5°C and all trenches above 22°C. Insulated trenches follow the same warmth and layering rules as coats and jackets, including at or below −10°C if rated 4/4 and accompanied by insulating layers and suitable footwear. Photo recognition can estimate a substantial trench as 3/4 rather than always 2/4, but does not infer maximum insulation from an image. If a warm trench is selected and winter boots are unavailable at or below −10°C, Stylist offers clearly marked indoor-only combinations with a missing outdoor footwear warning; packing and regular outdoor recommendations remain strict. Twelve charcoal trench outfit formulas complement the existing lookbook. General styling principles: [trench outfit and fit guide](https://www.hockerty.com.au/en-au/blog/how-to-wear-trench-coat) and [proportion and layering](https://bowties.com/blogs/the-gentlemans-guide/layering-for-cold-weather-outerwear-that-complements-your-style).

### Shirt type, sleeves and dress code

A button-front shirt is a Top with type Shirt, not a sleeve-dependent garment type. Sleeve length is a separate Full sleeve / Half sleeve / Unknown attribute. Old shirt labels migrate without touching garment IDs or photos; lookbook formulas retain their sleeve requirements. Recognition checks shirt versus overshirt independently using garment role and outerwear construction; an ordinary full-sleeve button shirt defaults to Shirt unless both tests strongly confirm shirt-jacket construction. Existing overshirts are prioritized by the saved-photo scan, correcting only when the evidence supports Shirt. Uncertain legacy overshirts remain marked for review. The dress-code tag is estimated from garment type, pattern, fit, sleeve and existing formality, and can be overridden. Formal denotes dress/office-appropriate, not a guarantee of compliance with formal event dress codes. The existing 0–4 scoring remains available for nuance; filters and ranking use the new attributes. All automatic recognition remains on-device.

### Editorial outfit boards and photo quality

Today, Stylist, Packing, saved outfits, and Calendar display one Canvas-rendered outfit board from actual garment photos, with role-specific wearing instructions alongside it (below on phones). Hidden thermal layers remain in the instructions. The board is recomposed locally when recommendations change; no model inference or cloud image generation is used for outfit composition.

Background removal uses the optional on-device, quantized [ormbg ONNX model](https://huggingface.co/onnx-community/ormbg-ONNX) (Apache-2.0, roughly 44 MB of weights plus runtime assets). It runs sequentially in a Web Worker when the wardrobe is ready and synced; model weights can be cached. The cutout is cropped to a maximum 640px lossless transparent PNG and reused until its original photo changes. Originals remain intact, and previous photos or color placeholders are displayed when cutouts are unavailable. Cutouts sync in the existing private Supabase bucket under the user's own cutouts folder, with only paths and quality metadata in the wardrobe JSON. No new database schema or API key is required. Additional storage and initial download time depend on image sizes and device performance. The original model inference has not been benchmarked on all devices.

**Settings → Outfit boards & photo quality** shows preparation progress, pause/retry, and names/photos of garments with potentially difficult backgrounds, cropped edges, small subjects, or low resolution. Use Replace photo to recapture only those you decide need it. These checks are approximate, not a guarantee of perfect segmentation; a failed model download is never a reason to recapture an otherwise good photograph. New garment photos automatically get new cutouts. Earlier Calendar logs do not invent missing historic wearing instructions; new logs retain them.

Cutout version 3 selectively audits saved cutouts from the original photos using the existing model in two views (original and padded/mirrored). Shoes are prioritized: connected mask recovery, separate shoes, small enclosed holes and original RGB protect the full footwear silhouette; uncertain results use the original photo. Other existing clothes keep their exact PNG and cloud path unless the scan confirms meaningful, background-colored peripheral leakage and matches the previous crop. Ambiguous changes are flagged for review instead of overwriting good shirts or outerwear. This one-time audit runs on the signed-in device, stores the new version, and syncs privately; no recapture is required. The Settings quality list can display the existing cutout and switch to the original photo. These are heuristic checks, not a guarantee that every difficult image is fixed.


### Cross-device saved looks and outfit calendar

Authenticated devices refresh on foreground, focus, reconnect, and every 15 seconds while visible; Stylist and Calendar expose a manual account refresh and sync status. Pending edits record their last synchronized ancestor. If another device advances the revision, a three-way merge preserves independent garment, saved outfit and calendar-record changes (including deletions); a conflicting edit to the same record remains explicit. A conditional revision write still protects against simultaneous pushes, with bounded retries. Older dirty snapshots without a common ancestor require manual conflict resolution; export a backup before choosing either version. No Supabase schema migration is required.


### Current-location weather

By default, the browser requests device location and obtains current conditions from Open-Meteo using coordinates rounded to two decimal places. It refreshes on opening, returning to the app, reconnecting and periodically while visible. No location history or device coordinates are saved in Supabase. The dashboard identifies device-based weather as “Current location”; the saved city is a clearly labeled fallback, not assumed to be the current location. In Settings, switch off device location to use the fallback city by choice. If neither live source is available, the manual temperature is used. The Stylist uses the colder air/apparent reading in cool conditions and retains intentional manual overrides; Packing retains its independent destination temperature.


### Saved outfits

Saved outfits have their own navigation destination directly below Inspiration in the sidebar (open More on phones). The main mobile navigation remains Today, Wardrobe, Stylist, Calendar and More. The page reads the existing saved-look collection, shows the compact outfit boards, and supports detail/plan/log actions and removal. The newest saved outfits appear first. Removing a saved reference does not delete clothes or previously scheduled calendar entries. Signed-in users can refresh the saved collection from their account, and the local collection remains available offline.
