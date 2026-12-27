# Request Lab

One product search, built two ways, on the same bad connection.

**[Open the live page](https://hrrt-f.github.io/request-lab/)**

The **common version** sends a request on every key and shows whatever arrives. Type "lamp" quickly and it ends up showing the results for "l". The **protected version** uses [`useResilientQuery`](src/lib/useResilientQuery.ts), a React hook that:

- waits 120 ms after each key before sending;
- aborts the previous request, so an old answer never replaces a newer one;
- tries up to three times, with a longer wait before each retry, and gives up on a hanging request after 8 seconds;
- keeps the search text and the last good list on screen while loading and after a failure.

Every request is drawn on a timeline, so each cancellation, late answer and retry is visible. The page is in English and Portuguese.

## Run it

Needs Node 22.12 or newer.

```sh
npm ci
npm run dev
npm test
npm run build
```

## Where things are

| File | What it holds |
| --- | --- |
| `src/lib/useResilientQuery.ts` | The protected hook, with no dependencies besides React |
| `src/lib/useCommonQuery.ts` | The common version, wrong on purpose |
| `src/lib/network.ts` | The simulated search API and its request log |
| `src/lib/scenarios.ts` | The three scripted scenarios |
| `tests/` | Races, debounce, retries, timeout, cancellation and the full page |

## Limits

The shop, its products and its server are simulated in the browser. There is no backend, and the delays are chosen to make the problems easy to see, not measured from a real service.
