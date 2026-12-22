import Link from "next/link";
import { HeroBackground } from "@/components/hero-background";
import { CONTACT_URL } from "@/lib/constants";

// Halaman Home (desain: assets/design/01-home.png)
export default function HomePage() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden">
      <HeroBackground src="/images/hero-home.jpg" />

      <section className="flex flex-1 flex-col items-center justify-center px-5 pb-10 pt-32 text-center">
        <h1 className="text-[clamp(24px,4.3vw,40px)] uppercase leading-[1.25] drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]">
          <span className="font-light">WELCOME TO </span>
          <span className="whitespace-nowrap font-extrabold italic">BINUS @MALANG</span>
          <br />
          <span className="font-bold">MULTIFUNCTION SPORTS HALL</span>
        </h1>
        <Link
          href="/book"
          className="btn-pill mt-9 h-[52px] px-10 text-[17px] font-semibold tracking-wide backdrop-blur-sm"
        >
          Book Now
        </Link>
      </section>

      <footer className="flex flex-col gap-6 px-6 pb-10 sm:flex-row sm:items-end sm:justify-between sm:px-[60px] lg:px-[99px] lg:pb-[72px]">
        <figure className="max-w-[440px] text-[clamp(15px,1.5vw,20px)] leading-snug">
          <blockquote className="font-light italic">
            &ldquo;Talent wins games, but teamwork and intelligence win championships.&rdquo;
          </blockquote>
          <figcaption className="mt-1 font-bold">Michael Jordan</figcaption>
        </figure>
        <a
          href={CONTACT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="self-start text-[15px] font-medium tracking-wide hover:underline sm:self-auto"
        >
          CONTACT US
        </a>
      </footer>
    </main>
  );
}
