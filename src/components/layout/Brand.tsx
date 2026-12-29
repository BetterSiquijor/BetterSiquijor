export default function Brand() {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[1.125rem] max-[359px]:text-[1rem] font-[800] tracking-[-0.055em] sm:gap-2.5 sm:text-[1.4rem]">
      <img
        src="/better-siquijor.svg"
        alt=""
        width="44"
        height="44"
        className="site-logo size-9 max-[359px]:size-8 sm:size-11"
      />
      {import.meta.env.VITE_GOVERNMENT_NAME || 'BetterSiquijor'}
    </span>
  );
}
