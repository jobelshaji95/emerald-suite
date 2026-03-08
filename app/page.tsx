import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/home/HeroSection";
import { PropertiesSection } from "@/components/home/PropertiesSection";
import { FeaturesBar } from "@/components/home/FeaturesBar";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";
import { CtaBanner } from "@/components/home/CtaBanner";
import { getHomepageProperties } from "@/lib/data/homepage";

export default async function HomePage() {
  const properties = await getHomepageProperties();

  return (
    <div className="bg-near-black min-h-screen">
      <Navbar />
      <HeroSection />
      <PropertiesSection properties={properties} />
      <FeaturesBar />
      <TestimonialsSection />
      <CtaBanner />
      <Footer />
    </div>
  );
}
