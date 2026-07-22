import Link from 'next/link';
import styles from './page.module.css';

export default function LandingPage() {
  return (
    <div className={styles.hero}>
      <div className={styles.heroCopy}>
        <p className={styles.eyebrow}>Enterprise event catering</p>
        <h1 className={styles.brand}>THOS GroupOrder</h1>
        <p className={styles.lede}>
          Orchestrate venue events, guest menus, and kitchen fulfillment from one secure ordering
          spine.
        </p>
        <div className={styles.ctas}>
          <Link href="/admin" className={styles.primary}>
            Open Admin
          </Link>
          <Link href="/admin/kitchen" className={styles.secondary}>
            Kitchen Board
          </Link>
        </div>
      </div>

      <div className={styles.heroVisual} aria-hidden="true">
        <div className={styles.plate}>
          <span>Live event</span>
          <strong>Floor & kitchen in sync</strong>
          <p>Guests order by private link. Tickets flow straight to prep.</p>
        </div>
      </div>
    </div>
  );
}
