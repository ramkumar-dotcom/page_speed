import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Home.css';

const Home = () => {
  const { user } = useAuth();

  return (
    <div className="home">
      <section className="hero">
        <h1>⚡ SpeedBoost</h1>
        <p className="hero-subtitle">
          Supercharge your website's loading speed with our intelligent optimization tool
        </p>
        <div className="hero-actions">
          {user ? (
            <Link to="/dashboard" className="btn btn-primary">Go to Dashboard</Link>
          ) : (
            <>
              <Link to="/signup" className="btn btn-primary">Get Started Free</Link>
              <Link to="/login" className="btn btn-secondary">Login</Link>
            </>
          )}
        </div>
      </section>

      <section className="features">
        <h2>Features</h2>
        <div className="features-grid">
          <div className="feature-card">
            <span className="feature-icon">🖼️</span>
            <h3>Lazy Load Images</h3>
            <p>Defer loading of images until they're needed, reducing initial page load time.</p>
          </div>
          <div className="feature-card">
            <span className="feature-icon">🎬</span>
            <h3>Video Optimization</h3>
            <p>Optimize video loading for faster page rendering and better user experience.</p>
          </div>
          <div className="feature-card">
            <span className="feature-icon">📜</span>
            <h3>Script Deferring</h3>
            <p>Intelligently defer non-critical JavaScript to speed up page rendering.</p>
          </div>
          <div className="feature-card">
            <span className="feature-icon">🔗</span>
            <h3>Preconnect Hints</h3>
            <p>Add preconnect hints for faster connections to external resources.</p>
          </div>
          <div className="feature-card">
            <span className="feature-icon">⚙️</span>
            <h3>Easy Integration</h3>
            <p>Just add a single script tag to your website. No complex setup required.</p>
          </div>
          <div className="feature-card">
            <span className="feature-icon">📊</span>
            <h3>Dashboard Control</h3>
            <p>Manage all settings from an intuitive dashboard. Enable or disable features instantly.</p>
          </div>
        </div>
      </section>

      <section className="cta">
        <h2>Ready to Speed Up Your Website?</h2>
        <p>Join thousands of websites already using SpeedBoost</p>
        <Link to="/signup" className="btn btn-primary btn-large">Start Optimizing Now</Link>
      </section>
    </div>
  );
};

export default Home;
