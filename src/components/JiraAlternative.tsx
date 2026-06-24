const comparisonOptions = [
  {
    title: "第一案: 自作フロントに担当者画面も持つ",
    recommended: true,
    points: [
      "利用者の問い合わせ受付と担当者の対応状況を同じ画面でつなげる",
      "担当者アサイン、ステータス変更、返信まで自作フロント上で完結する",
      "対応状況と会話を共有し、個人依存を減らす運用に寄せられる",
    ],
  },
  {
    title: "代替案: 担当者はJira Service Managementを使い続ける",
    recommended: false,
    points: [
      "自作フロントの範囲を利用者の起票と会話に絞れる",
      "担当者はJiraのキュー、ワークフロー、権限管理をそのまま使える",
      "本番運用では利用者画面とJiraコメントの同期設計が重要になる",
    ],
  },
];

export function JiraAlternative() {
  return (
    <section className="panel comparison-panel" aria-labelledby="jira-alternative-title">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Operation model</p>
          <h2 id="jira-alternative-title">担当者側の運用範囲比較</h2>
        </div>
      </div>

      <div className="comparison-grid">
        {comparisonOptions.map((option) => (
          <article
            key={option.title}
            className={option.recommended ? "comparison-card recommended" : "comparison-card"}
          >
            <header>
              <h3>{option.title}</h3>
              {option.recommended ? <span className="recommended-label">推奨</span> : null}
            </header>
            <ul>
              {option.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
