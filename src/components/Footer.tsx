import logo from '../assets/images/logo.png';
import './Footer.css';

const currentYear = new Date().getFullYear();

export function Footer() {
    return (
        <footer className="footer">
            <img src={logo} alt="Decasaalcole logo" width={28} height={28} />
            <span>© {currentYear} Decasaalcole</span>
        </footer>
    );
}
