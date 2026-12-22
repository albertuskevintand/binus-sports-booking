type PageTitleProps = {
  /** Kata pertama, misal "BOOKING" */
  first: string;
  /** Kata kedua (extra bold italic), misal "HISTORY" */
  second: string;
  /** "thin" untuk gaya "HELLO BINUSIAN!", "bold" untuk gaya "BOOKING HISTORY" */
  variant?: "thin" | "bold";
  size?: "md" | "lg";
  as?: "h1" | "h2";
  id?: string;
  className?: string;
};

/** Judul khas desain Figma: kata pertama tipis/bold, kata kedua extra bold italic */
export function PageTitle({
  first,
  second,
  variant = "bold",
  size = "md",
  as: Tag = "h1",
  id,
  className = "",
}: PageTitleProps) {
  const sizeClass =
    size === "lg"
      ? "text-[clamp(38px,6.2vw,70px)] leading-[1.05]"
      : "text-[clamp(24px,3.2vw,30px)] leading-tight";

  return (
    <Tag id={id} className={`text-center uppercase ${sizeClass} ${className}`}>
      <span className={variant === "thin" ? "font-extralight" : "font-bold"}>{first}</span>{" "}
      <span className="font-extrabold italic">{second}</span>
    </Tag>
  );
}
