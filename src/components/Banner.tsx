import bannerImg from '../assets/images/banner1.webp';
import './Banner.css';

export function Banner() {
  return (
    <img
      src={bannerImg}
      alt="Per una educació pública, de qualitat i en valencià"
      lang="ca-valencia"
      className="banner"
    />
  );
}
