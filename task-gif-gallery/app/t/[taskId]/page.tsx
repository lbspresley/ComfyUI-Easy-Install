import Link from "next/link";
import { notFound } from "next/navigation";
import { getConfig } from "@/lib/config";
import { listGifs, taskExists } from "@/lib/storage";
import { TASK_ID_RE } from "@/lib/validate";
import styles from "./gallery.module.css";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ taskId: string }>;
};

export default async function TaskGalleryPage({ params }: PageProps) {
  const { taskId } = await params;

  if (!TASK_ID_RE.test(taskId)) {
    notFound();
  }

  if (!(await taskExists(taskId))) {
    notFound();
  }

  const gifs = await listGifs(taskId);
  if (gifs.length === 0) {
    notFound();
  }

  const { retentionDays } = getConfig();

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Task GIF Gallery</p>
          <h1 className={styles.title}>{taskId}</h1>
          <p className={styles.meta}>{gifs.length} GIF{gifs.length === 1 ? "" : "s"}</p>
        </div>
        <a className={styles.zipBtn} href={`/api/tasks/${encodeURIComponent(taskId)}/zip`}>
          Download all (ZIP)
        </a>
      </header>

      <section className={styles.grid} aria-label={`GIF tiles for ${taskId}`}>
        {gifs.map((gif) => (
          <article key={gif.filename} className={styles.tile}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className={styles.preview}
              src={`/api/tasks/${encodeURIComponent(taskId)}/files/${gif.n}`}
              alt={`GIF ${gif.n}`}
              loading="lazy"
            />
            <div className={styles.tileMeta}>
              <span className={styles.filename}>{gif.filename}</span>
              <a
                className={styles.dl}
                href={`/api/tasks/${encodeURIComponent(taskId)}/files/${gif.n}?download=1`}
              >
                Download
              </a>
            </div>
          </article>
        ))}
      </section>

      <footer className={styles.footer}>
        <p>
          This gallery may be deleted {retentionDays} days after upload.
        </p>
        <p>
          <Link href="/">Home</Link>
        </p>
      </footer>
    </main>
  );
}
