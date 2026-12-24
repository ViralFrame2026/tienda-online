import Image from "next/image";
import Link from "next/link";

export function Brand({ name, logo, className = "" }: { name: string; logo: string | null; className?: string }) {
  return (
    <Link href="/" className={`flex min-h-11 min-w-0 items-center ${className}`} aria-label={`${name}, ir al inicio`}>
      {logo
        ? <Image src={logo} alt="" width={220} height={44} unoptimized loading="eager" className="h-9 w-auto max-w-44 object-contain object-left" />
        : <span className="display line-clamp-2 text-lg break-words md:text-xl">{name}</span>}
    </Link>
  );
}
