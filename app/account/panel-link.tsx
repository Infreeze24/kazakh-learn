import Link from "next/link";
import styles from "./panel-link.module.css";

const EYE = "M4 40 C26 10 94 6 116 38 C94 70 28 72 4 40 Z";

/** Вход в пульт хозяина: тёмная плита с глазом, который следит за сайтом. */
export function PanelLink() {
  return (
    <Link href="/admin" className={styles.panel}>
      <svg viewBox="0 0 120 80" className={styles.eye} aria-hidden="true">
        <defs>
          <radialGradient id="panel-iris">
            <stop offset="0" stopColor="#ffd23f" />
            <stop offset="0.45" stopColor="#ff5a1f" />
            <stop offset="1" stopColor="#8f0d12" />
          </radialGradient>
          <clipPath id="panel-eye">
            <path d={EYE} />
          </clipPath>
        </defs>
        <g className={styles.lids}>
          <path d={EYE} fill="#1d0508" />
          <g clipPath="url(#panel-eye)">
            <g className={styles.gaze}>
              <circle cx="60" cy="39" r="25" fill="url(#panel-iris)" />
              <ellipse cx="60" cy="39" rx="6" ry="22" fill="#0b0305" className={styles.pupil} />
              <circle cx="69" cy="28" r="3.5" fill="#fff3d6" />
            </g>
          </g>
          <path d={EYE} fill="none" stroke="#ff4632" strokeWidth="3" strokeLinejoin="round" />
        </g>
      </svg>
      <span className={styles.words}>
        <span className={styles.whisper} lang="kk">
          бәрін көремін…
        </span>
        <span className={styles.title}>Пульт</span>
        <span className={styles.note}>кто на сайте и вся статистика</span>
      </span>
    </Link>
  );
}
