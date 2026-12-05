import Image from 'next/image';

export default function Hero({ onScroll }: { onScroll: () => void }) {
  return <section className="hero" aria-label="monopo london introduction">
    <div className="hero-inner container">
      <h1 className="hero-title"><span>We are a brand</span><span>of collective</span><span>creativity</span></h1>
      <div className="hero-foot"><div className="row">
        <div className="col col-6 hero-circles"><Image src="/images/footer-circles.svg" alt="" width={36} height={18} unoptimized /></div>
        <div className="col col-16 hero-manifesto"><div className="manifesto">
          <div className="manifesto-item"><strong>Based in London</strong><span>Born in Tokyo</span></div>
          <div className="manifesto-item"><strong>Design-driven</strong><span>creative agency</span></div>
          <div className="manifesto-item"><strong>Branding, digital</strong><span>and communications</span></div>
        </div></div>
        <div className="col col-2 hero-arrow"><button className="scroll-arrow" onClick={onScroll} aria-label="Scroll down to recent work"><Image src="/images/arrow-scroll.png" alt="" width={34} height={105} /></button></div>
      </div></div>
    </div>
  </section>;
}
