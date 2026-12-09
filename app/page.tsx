import { ArrowDownRight, ArrowRight, ArrowUpRight, CircleDot, Laptop, Search, Waypoints } from "lucide-react";
import Link from "next/link";
import { CosineDemo } from "@/components/angle";
import { Header, Wordmark } from "@/components/header";
import { HeroPlot } from "@/components/hero-plot";
import { Button } from "@/components/ui/button";

export default function Home() {
  return <>
    <Header />
    <main>
      <section className="landing-hero">
        <div className="editorial hero hero-grid">
          <div className="hero-copy">
            <p className="hero-tagline"><span className="group-dot" /> Words have coordinates. Meaning has direction.</p>
            <h1>Meaning has <span>a shape.</span></h1>
            <p>Discover how artificial intelligence transforms language into mathematical space. Explore relationships, compare meanings, and interact with real embeddings — entirely on your machine.</p>
            <div className="actions hero-actions">
              <Button asChild><Link href="/studio">Start exploring <ArrowUpRight size={18} /></Link></Button>
              <Button asChild variant="ghost"><Link href="/learn">Learn how embeddings work <ArrowDownRight size={17} /></Link></Button>
            </div>
          </div>
          <HeroPlot />
        </div>
      </section>
      <div className="editorial landing-content">
        <section className="landing-section story-grid">
          <div>
            <Waypoints size={24} className="section-icon" />
            <h2>From words to vectors</h2>
            <p>An embedding encodes a word or sentence as a list of numbers. Its direction gives a model a way to compare it to other text. Studio projects those vectors onto a 2D canvas so you can explore the relationships.</p>
            <Link className="text-link" href="/studio?tab=explorer">Open the Explorer <ArrowRight size={16} /></Link>
          </div>
          <div className="embedding-flow" aria-label="Text goes through the local model and becomes an embedding">
            <span>“Writing software”</span><ArrowRight size={18} /><span className="mono">all-minilm</span><ArrowRight size={18} /><strong>384 dimensions</strong>
          </div>
        </section>
        <section className="landing-section story-grid">
          <div>
            <CircleDot size={24} className="section-icon" />
            <h2>Compare directions</h2>
            <p>Turn one unit vector and watch the cosine respond. A right angle gives zero. Vectors that point in the same direction give one.</p>
            <Link className="text-link" href="/studio?tab=similarity">Compare two texts <ArrowRight size={16} /></Link>
          </div>
          <div className="editorial-demo"><CosineDemo /></div>
        </section>
        <section className="landing-section feature-grid">
          <div>
            <Search size={24} className="section-icon" /><h2>Two ways to search</h2>
            <p>A keyword search for “affordable transportation” looks for those words. A semantic search can surface a sentence about a low-cost bus because its embedding is similar.</p>
            <Link className="text-link" href="/studio?tab=search&experiment=retrieval">Try both methods <ArrowRight size={16} /></Link>
          </div>
          <div>
            <Laptop size={24} className="section-icon" /><h2>On your machine</h2>
            <p>Ollama runs the model on your Mac. VectorVerse stores your workspace in this browser and can run offline after setup.</p>
          </div>
        </section>
        <section className="landing-cta">
          <h2>See where your words land.</h2>
          <Button asChild><Link href="/studio">Open Studio <ArrowUpRight size={18} /></Link></Button>
        </section>
      </div>
    </main>
    <footer className="editorial site-footer"><Wordmark /><Link href="/learn">Learn</Link></footer>
  </>;
}
