## Project
Search 600 fictional companies by registered name, former name or CIN. The directory and its search engine run in the browser. No server, API key, account or live registry connection is required.

## Five-minute walkthrough

1. Search **Manthan Logsitics**. The adjacent transposition recovers Manthan Logistics.
2. Select Telangana and Active. Compare the 1997 and 2000 companies. The two CINs are different even though their names, states and statuses agree.
3. Clear filters and search **Everline Foods Pvt Ltd**. The current name is Quillon Agro India Private Limited. The highlighted former name explains the result.
4. Choose Delhi. Use Show match to recover the company hidden by the filter.
5. Compare **U91543WB1991PTC100411** with **U91543WB1991PTC100412**. The latter is a possible match and needs verification.
6. Try **Taranxxx Infra** for a suggested correction, then **Xyzqwerty999** for a genuine miss. Press Escape in the field to clear it.

## Where to change things

The original CSV has 424 different current names and 90 former-name entries. A name is never a primary key. Search first, filter second, then paginate. This lets the UI show how many matches a filter hides. The default shows 20 alphabetical records and supports browsing all 600 without a query.

### Tradeoffs

- For 600 companies a linear scan over precomputed keys is easy to inspect. Index building and query costs can be rerun with npm run bench. Reassess indexing for a materially larger directory.
- Short prefixes are conservative. Name tokens use zero edits below four characters, one through seven and two thereafter, with a two-edit total budget. Split or joined words can match through compact comparison. Approximate full CINs allow one edit. Partial numeric searches require at least three characters and match literally.
- Only the first 500 input characters are retained. Scoring uses at most 160 after trimming. An inline warning explains the limit. Data is ASCII and the matcher does not transliterate non-Latin names.
- State and status combine with AND. A user-selected ordering overrides relevance. Remaining ties use name and CIN.
- Only bookmarked CINs persist in local storage. Committed query text can appear in browser history and shared URLs. No analytics or search API is used.
- The dataset is fictional. For this snapshot the validation contract expects exactly 600 rows. Review the state and class rules and count before changing the data source.

## Verification record

44 Vitest cases passed, including 34 relevance fixtures, sweeping all CINs, all registered names including duplicates, every former name and a mutation of each, plus the 40 state/status combinations. The 11 Playwright cases are provided for reruns. The independent CLI browser binary was missing during development, so those cases could not run as a standalone suite.

Connected Chrome checks covered alias lookup, filtering, clearing, bookmark persistence, shortcuts, long pastes and Show more. A temporary browser harness checked 360, 375, 390, 430, 768, 1024, 1280 and 1440 px with four input states. Initial-view axe checks at 360 and 1280 returned no violations for the selected WCAG 2.0 A/AA and 2.1 AA rules. Manual assistive-technology and cross-browser certification remain outstanding.

On the development machine using Node 24, one run built the index in 7.90 ms. Across 100 calls per query, P95 was 0.15 ms for the sample exact CIN, 2.28 ms for the Manthan typo and 3.27 ms for 10,000 repeated letters. These measure engine time only. The worst sample across the nine benchmark cases was 32.21 ms. Production JavaScript including data was about 94 KB zipped.
