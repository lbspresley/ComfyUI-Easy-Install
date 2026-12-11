import { getConfig } from "@/lib/config";
import styles from "./home.module.css";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default function HomePage() {
  const cfg = getConfig();

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <p className={styles.eyebrow}>Task GIF Gallery</p>
        <h1 className={styles.title}>Upload GIFs by task id</h1>
        <p className={styles.lead}>
          POST multipart <code>files</code> to{" "}
          <code>/api/tasks/&#123;taskId&#125;/upload</code>. Each batch must contain{" "}
          {cfg.minFiles}–{cfg.maxFiles} GIF files. Galleries live at{" "}
          <code>/t/&#123;taskId&#125;</code> and expire after {cfg.retentionDays} days.
        </p>
        <pre className={styles.code}>{`curl -X POST \\
  "${cfg.publicBaseUrl}/api/tasks/demo-task-01/upload" \\
  -F "files=@1.gif" -F "files=@2.gif" ...`}</pre>
        <ul className={styles.links}>
          <li>
            <a href="/api/health">Health</a>
          </li>
        </ul>
      </div>
    </main>
  );
}
