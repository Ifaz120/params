import Image from "next/image";

type LogoProps = {
  /** "mark" is the square P tile; "wordmark" is the tile plus the word "params". */
  variant?: "mark" | "wordmark";
  /** Height in pixels. Width follows the artwork's shape. */
  height?: number;
  /**
   * Which background the logo sits on. "auto" follows the saved theme
   * (dark text on light, white text on dark). Use "dark" for areas that are
   * always dark (the login and register panels).
   */
  on?: "auto" | "dark";
  className?: string;
};

// The wordmark artwork is 483.4 x 120.
const WORDMARK_RATIO = 483.4 / 120;

export default function Logo({
  variant = "wordmark",
  height = 40,
  on = "auto",
  className = "",
}: LogoProps) {
  if (variant === "mark") {
    return (
      <Image
        src="/brand/params-mark.svg"
        alt="Params"
        width={height}
        height={height}
        unoptimized
        className={className}
      />
    );
  }

  const width = Math.round(height * WORDMARK_RATIO);
  const common = { width, height, unoptimized: true } as const;

  if (on === "dark") {
    return <Image src="/brand/params-logo-dark-bg.svg" alt="Params" className={className} {...common} />;
  }

  return (
    <>
      <Image
        src="/brand/params-logo-light-bg.svg"
        alt="Params"
        className={`dark:hidden ${className}`}
        {...common}
      />
      <Image
        src="/brand/params-logo-dark-bg.svg"
        alt="Params"
        className={`hidden dark:block ${className}`}
        {...common}
      />
    </>
  );
}
