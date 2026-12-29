import { Link, NavLink } from 'react-router-dom';
import logo from '../assets/images/logo.webp';
import './Header.css';

export function Header() {
  return (
    <header className="header">
      <Link to="/" className="header__brand">
        <img src={logo} alt="" width="48" height="48" />
        De casa al cole
      </Link>
      <nav aria-label="Principal">
        <NavLink to="/" end>
          Buscar
        </NavLink>
        <NavLink to="/mapa">Mapa</NavLink>
        <NavLink to="/acerca-de">Acerca de</NavLink>
      </nav>
    </header>
  );
}
