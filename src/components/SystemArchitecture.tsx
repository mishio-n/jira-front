import { Database, FolderArchive, ServerCog, Workflow } from "lucide-react";

const layers = [
  {
    title: "Reactユーザーフロント",
    body: "利用者の問い合わせ入口と、インフラ担当者の対応コンソールを同じアプリで提供します。",
    icon: Workflow,
  },
  {
    title: "Hono API",
    body: "問い合わせ、返信、担当者、ステータス、添付ダウンロードをAPIとして集約します。",
    icon: ServerCog,
  },
  {
    title: "PostgreSQL + Drizzle",
    body: "問い合わせ番号、会話、既読状態、担当者情報をローカル永続化します。",
    icon: Database,
  },
  {
    title: "ローカル添付ストレージ",
    body: "デモではDocker volumeに保存し、将来はS3へ差し替えられる境界にしています。",
    icon: FolderArchive,
  },
];

export function SystemArchitecture() {
  return (
    <section className="panel" aria-labelledby="architecture-title">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Architecture</p>
          <h2 id="architecture-title">ローカル完結構成</h2>
        </div>
      </div>

      <div className="comparison-grid">
        {layers.map((layer) => {
          const Icon = layer.icon;
          return (
            <article key={layer.title} className="comparison-card">
              <Icon aria-hidden="true" size={22} />
              <h3>{layer.title}</h3>
              <p>{layer.body}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

