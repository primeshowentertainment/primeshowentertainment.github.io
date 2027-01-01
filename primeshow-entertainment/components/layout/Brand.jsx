import Link from "next/link";
import Image from "next/image";

export default function Brand({ priority = false, surface = "dark" }) {
  return (
    <Link className="brand" href="/" aria-label="PrimeShow Entertainment — home">
      <Image
        className="brand-logo"
        src={surface === "light" ? "/images/primeshow-logo-black.png" : "/images/primeshow-logo-white.webp"}
        alt="PrimeShow Entertainment"
        width={900}
        height={162}
        priority={priority}
        unoptimized
      />
    </Link>
  );
}
