import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import ShapeWaves from './ui/ShapeWaves';
import './LandingPage.css';

export default function LandingPage({ onStart }) {
  return (
    <main className="sable-landing">
      <div className="sable-landing__field">
        <ShapeWaves
          text="SABLE"
          fontFamily='Arial, system-ui, sans-serif'
          fontWeight={900}
          textSize={0.396}
          textY={0.44}
          cellSize={9}
          color="#a8a4ab"
          hoverColor="#ffffff"
          backgroundColor="#050505"
          speed={0.75}
          contrast={1.08}
          brightness={0.48}
          fade={0.16}
          splashRadius={48}
          glow={0.28}
        />
      </div>

      <img className="sable-landing__mark" src="/favicon.svg" alt="" />
      <h1 className="sable-landing__title">SABLE</h1>
      <Link className="sable-landing__start" to="/app" onClick={onStart} replace>
        Get Started
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </main>
  );
}
