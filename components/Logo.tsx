import Image from 'next/image';
import Link from 'next/link';

interface LogoProps {
  href?: string;
  /** 'dark' for light backgrounds, 'light' for dark backgrounds. */
  tone?: 'dark' | 'light';
  subtitle?: string;
  size?: 'sm' | 'md';
}

export function Logo({ href = '/', tone = 'dark', subtitle, size = 'md' }: LogoProps) {
  const dim = size === 'sm' ? 34 : 40;
  return (
    <Link href={href} className="group flex shrink-0 items-center gap-2.5" aria-label="HOTBEE home">
      <span
        className="relative overflow-hidden rounded-full bg-ink ring-1 ring-black/10 transition-transform duration-300 group-hover:rotate-[-6deg]"
        style={{ width: dim, height: dim }}
      >
        <Image src="/logo-256.jpg" alt="" width={dim} height={dim} className="h-full w-full object-cover" priority />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display text-[19px] font-extrabold tracking-tight ${
            tone === 'light' ? 'text-white' : 'text-ink'
          }`}
        >
          HOT<span className="text-honey">BEE</span>
        </span>
        {subtitle && (
          <span
            className={`mt-1 text-[9px] font-semibold uppercase tracking-[0.22em] ${
              tone === 'light' ? 'text-white/50' : 'text-ink-muted'
            }`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </Link>
  );
}
