import Image from "next/image";

/** Foto latar penuh + lapisan gradasi biru gelap (Home & Login) */
export function HeroBackground({ src }: { src: string }) {
  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
      <Image
        src={src}
        alt=""
        fill
        preload
        fetchPriority="high"
        sizes="100vw"
        className="object-cover object-center"
      />
      <div className="hero-overlay absolute inset-0" />
    </div>
  );
}
