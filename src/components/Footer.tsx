import './Footer.css';

const currentYear = new Date().getFullYear();

export function Footer() {
  return <footer className="footer">© {currentYear} De casa al cole</footer>;
}
