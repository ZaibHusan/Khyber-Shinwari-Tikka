import { Link } from 'react-router-dom';
import { ArrowLeft, UtensilsCrossed, Tag } from 'lucide-react';
import Navbar from '../../components/Navbar/Navbar';
import Footer from '../../components/Footer/Footer';
import SeoHead from '../../components/SeoHead/SeoHead';
import './NotFound.css';

export default function NotFound({
  title = 'Dish or Page Not Found',
  message = 'The page or menu item you are looking for may have moved or is currently unavailable.',
}) {
  return (
    <div className="kst_404_page">
      <SeoHead
        title="Page Not Found"
        description={message}
        canonicalPath="/404"
        noindex
      />
      <Navbar />

      <main className="kst_404_main">
        <div className="kst_404_card">
          <span className="kst_404_code">404</span>
          <h1>{title}</h1>
          <p>{message}</p>

          <div className="kst_404_actions">
            <Link to="/" className="kst_404_btn is-primary">
              <UtensilsCrossed size={16} />
              <span>Browse Full Menu</span>
            </Link>
            <Link to="/category/deals" className="kst_404_btn">
              <Tag size={16} />
              <span>View Special Deals</span>
            </Link>
            <Link to="/about" className="kst_404_btn">
              <ArrowLeft size={16} />
              <span>Our Story &amp; Hours</span>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
