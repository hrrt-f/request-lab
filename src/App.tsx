import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { HookSource } from "./components/HookSource";
import { Results } from "./components/Results";
import { Trace, useNow } from "./components/Trace";
import { copy, type Lang } from "./copy";
import { createNetwork, type Network, type Server, type Settings, type Speed } from "./lib/network";
import { play, scenarios, type ScenarioId } from "./lib/scenarios";
import { useCommonQuery } from "./lib/useCommonQuery";
import { useResilientQuery } from "./lib/useResilientQuery";

const QUIET_MS = 1500;
/** Time for both panels to load the full list before a scenario begins. */
const RESET_MS = 500;

export function App({ network: provided }: { network?: Network }) {
  const network = useMemo(() => provided ?? createNetwork(), [provided]);
  const [lang, setLang] = useState<Lang>("en");
  const [query, setQuery] = useState("");
  const [settings, setSettings] = useState<Settings>({ speed: "uneven", server: "ok" });
  const stop = useRef<() => void>(() => {});
  const t = copy[lang];

  const records = useSyncExternalStore(network.subscribe, network.records);
  // Each scenario gets new fetchers, so both panels reload even if the text is the same.
  const [round, setRound] = useState(0);
  const fetchers = useMemo(
    () => ({
      round,
      common: (key: string) => network.search("common", key),
      protected: (key: string, signal: AbortSignal) => network.search("protected", key, signal),
    }),
    [network, round],
  );
  const common = useCommonQuery(query, fetchers.common);
  const guarded = useResilientQuery(query, fetchers.protected);

  const pending = records.some((r) => r.outcome === "pending") || guarded.status === "retrying";
  const now = useNow(pending);
  const lastEnd = Math.max(network.origin(), ...records.map((r) => r.end ?? now));
  const span = Math.max(3200, lastEnd - network.origin());

  useEffect(() => {
    document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
  }, [lang]);
  useEffect(() => () => stop.current(), []);

  function configure(change: Partial<Settings>) {
    network.configure(change);
    setSettings((s) => ({ ...s, ...change }));
  }

  function type(value: string) {
    stop.current();
    // Typing after a quiet moment starts a fresh timeline.
    if (!pending && performance.now() - lastEnd > QUIET_MS) network.clear();
    setQuery(value);
  }

  function run(id: ScenarioId) {
    stop.current();
    const scenario = scenarios[id];
    configure({ speed: "fast", server: "ok" });
    network.clear();
    setQuery("");
    setRound((n) => n + 1);
    const begin = setTimeout(() => {
      configure(scenario.settings);
      network.clear();
      stop.current = play(scenario.steps, (step) => {
        if (step.settings) configure(step.settings);
        if (step.type !== undefined) setQuery(step.type);
      });
    }, RESET_MS);
    stop.current = () => clearTimeout(begin);
  }

  const name = (q = "") => (q.trim() ? `“${q.trim()}”` : t.everything);
  const isWrong = !common.loading && !common.failed && common.dataKey !== query;
  const commonStatus = common.failed
    ? t.failedCommon
    : isWrong
      ? t.wrong(name(query), name(common.dataKey))
      : common.loading
        ? t.loading
        : t.count(common.data?.total ?? 0, name(query));
  const isOld = guarded.dataKey !== query;
  const guardedStatus =
    guarded.status === "success" && !isOld
      ? t.count(guarded.data?.total ?? 0, name(query))
      : guarded.status === "error"
        ? t.failed
        : guarded.status === "retrying"
          ? t.retrying
          : guarded.data && isOld
            ? t.updating
            : t.loading;
  const trace = { origin: network.origin(), span, now, t };

  return (
    <>
      <header>
        <div className="wrap">
          <div className="title">
            <h1>Request Lab</h1>
            <button type="button" className="lang" lang={lang === "en" ? "pt-BR" : "en"} onClick={() => setLang(lang === "en" ? "pt" : "en")}>
              {t.other}
            </button>
          </div>
          <p>{t.intro}</p>
          <div className="scenarios">
            {(Object.keys(scenarios) as ScenarioId[]).map((id) => (
              <button key={id} type="button" onClick={() => run(id)}>
                {t.scenarios[id]}
              </button>
            ))}
          </div>
          <div className="controls">
            <label className="search">
              {t.search}
              <input id="search" type="search" autoComplete="off" value={query} placeholder={t.placeholder} onChange={(e) => type(e.target.value)} />
            </label>
            <label>
              {t.speed}
              <select id="speed" value={settings.speed} onChange={(e) => configure({ speed: e.target.value as Speed })}>
                {Object.entries(t.speeds).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <label>
              {t.server}
              <select id="server" value={settings.server} onChange={(e) => configure({ server: e.target.value as Server })}>
                {Object.entries(t.servers).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </header>
      <main>
        <div className="wrap panels">
          <section className="common" aria-labelledby="common-title">
            <h2 id="common-title">{t.common}</h2>
            <p>{t.commonNote}</p>
            <div className="shop">
              <p className={isWrong || common.failed ? "status bad" : "status"}>{commonStatus}</p>
              {!common.failed && <Results data={common.data} t={t} />}
            </div>
            <Trace records={records.filter((r) => r.lane === "common")} {...trace} />
          </section>
          <section className="protected" aria-labelledby="protected-title">
            <h2 id="protected-title">{t.protected}</h2>
            <p>{t.protectedNote}</p>
            <div className="shop">
              <div className="status">
                <p role="status">{guardedStatus}</p>
                {guarded.status === "error" && (
                  <button type="button" onClick={guarded.retry}>{t.again}</button>
                )}
              </div>
              <Results data={guarded.data} old={isOld} t={t} />
            </div>
            <Trace records={records.filter((r) => r.lane === "protected")} {...trace} />
          </section>
        </div>
        <section className="how">
          <div className="wrap">
            <div>
              <h2>{t.how}</h2>
              <dl>
                {t.rules.map(([term, detail]) => (
                  <div key={term}>
                    <dt>{term}</dt>
                    <dd>{detail}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <HookSource t={t} />
          </div>
        </section>
      </main>
      <footer>
        <p className="wrap">{t.foot}</p>
      </footer>
    </>
  );
}
