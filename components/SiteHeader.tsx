import Link from 'next/link';
import styles from './SiteHeader.module.css';

const links = [
  { href: '/', label: 'Home' },
  { href: '/admin', label: 'Admin' },
  { href: '/admin/kitchen', label: 'Kitchen' },
];

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand}>
        <span className={styles.brandMark}>THOS</span>
        <span className={styles.brandName}>GroupOrder</span>
      </Link>
      <nav className={styles.nav} aria-label="Primary">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className={styles.navLink}>
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
