import { useState } from "react";
import type { FormEvent } from "react";
import { fetch, FetchError } from "void/client";
import "./style.css";

const examples = [
  "キッチンの蛇口から水が漏れています。",
  "外出先で財布をなくしました。",
  "家の鍵をなくして、家に入れません。",
];

export default function HomePage() {
  const [incident, setIncident] = useState("");
  const [pending, setPending] = useState(false);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");

  function updateIncident(value: string) {
    setIncident(value);
    setAnswer("");
    setError("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !incident.trim()) {
      return;
    }
    setPending(true);
    setAnswer("");
    setError("");
    void fetch("/api/incident", {
      method: "POST",
      body: { incident },
      timeout: 35_000,
    })
      .then(({ answer }) => setAnswer(answer))
      .catch((error_: unknown) => {
        const data: unknown = error_ instanceof FetchError ? error_.data : null;
        if (data && typeof data === "object" && "error" in data && typeof data.error === "string") {
          setError(data.error);
        } else {
          setError("通信に失敗しました。もう一度お試しください。");
        }
      })
      .finally(() => setPending(false));
  }

  return (
    <main lang="ja">
      <header>
        <strong>暮らしの相談室</strong>
        <span>Gemini</span>
      </header>
      <form onSubmit={submit}>
        <h1>
          <label htmlFor="incident">何が起きましたか？</label>
        </h1>
        <p>困っている状況を入力すると、Gemini が対処手順を提案します。</p>
        <textarea
          id="incident"
          name="incident"
          placeholder="例：洗濯機の下に水がたまっています。どこから漏れているか分かりません。"
          value={incident}
          onChange={(event) => updateIncident(event.target.value)}
          required
          maxLength={2000}
          disabled={pending}
        />
        <div className="examples">
          {examples.map((example) => (
            <button
              key={example}
              type="button"
              disabled={pending}
              onClick={() => updateIncident(example)}
            >
              {example.split("。")[0]}
            </button>
          ))}
        </div>
        <button className="submit" type="submit" disabled={pending || !incident.trim()}>
          {pending ? "対処手順を確認中…" : "対処手順を聞く"}
        </button>
      </form>
      <div aria-live="polite">
        {error && <p role="alert">{error}</p>}
        {answer && (
          <section>
            <h2>対処手順</h2>
            <p>{answer}</p>
          </section>
        )}
      </div>
    </main>
  );
}
