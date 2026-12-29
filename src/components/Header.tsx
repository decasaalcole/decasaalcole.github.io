import { Link, NavLink } from 'react-router-dom';
import logo from '../assets/images/logo.webp';
import { useLanguage } from '../i18n/language';
import { LanguageSelector } from './LanguageSelector';
import './Header.css';

export function Header() {
  const { t } = useLanguage();

  return (
    <header className="header">
      <Link to="/" className="header__brand">
        <img src={logo} alt="" width="48" height="48" />
        De casa al cole
      </Link>
      <nav aria-label={t.nav.label}>
        <NavLink to="/" end>
          {t.nav.search}
        </NavLink>
        <NavLink to="/mapa">{t.nav.map}</NavLink>
        <NavLink to="/acerca-de">{t.nav.about}</NavLink>
      </nav>
      <LanguageSelector />
    </header>
  );
}
