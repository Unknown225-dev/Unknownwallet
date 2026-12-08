interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
}

export function BrandMark({ size = 'md' }: BrandMarkProps) {
  const sizeClass =
    size === 'lg'
      ? 'text-2xl sm:text-3xl gap-2.5'
      : size === 'sm'
      ? 'text-base gap-1.5'
      : 'text-lg sm:text-xl gap-2';

  return (
    <span
      dir="ltr"
      className={`inline-flex items-center font-bold tracking-wider text-white whitespace-nowrap shrink-0 select-none ${sizeClass}`}
    >
      <span className="font-pixel lowercase tracking-[0.08em]">unknown</span>
      <span className="font-mono-num text-white/90 tracking-tighter">·‿·</span>
    </span>
  );
}
