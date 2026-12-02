/** The lines that drift along under the hero: what the shop is and how its pieces are made (the owner's own figures). */
export const MARQUEE_LINES = ['Designed by us', 'Made by us', 'Knitted in our own workshop in India', '20 years of garment making', '23 computerised flat-knitting machines', 'Men, women & kids', 'Considered materials']

/**
 * A slow line of words between the hero banners and the department photographs. The list is drawn
 * twice so the loop is seamless; it pauses under the pointer and stands still for people who ask
 * for reduced motion (then it scrolls sideways by hand). Read once by screen readers, not twice.
 */
export default function HeroMarquee({ lines = MARQUEE_LINES }: { lines?: string[] }) {
  if (!lines.length) return null
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {lines.map((l) => (
        <li key={l} className="flex items-center whitespace-nowrap font-serif text-[1.15rem] italic leading-none text-ink/80 md:text-[1.4rem]">
          <span className="px-6 md:px-9">{l}</span>
          <span aria-hidden className="h-[5px] w-[5px] rotate-45 bg-burgundy/70" />
        </li>
      ))}
    </ul>
  )
  return (
    <div className="sk-marquee-wrap no-scrollbar overflow-x-auto border-y border-ink/10 bg-bone py-4 md:py-5" aria-label="About Snug & Knot" role="region">
      <div className="sk-marquee flex w-max" style={{ ['--marquee-duration' as string]: '55s' }}>
        {row(false)}
        {row(true)}
      </div>
    </div>
  )
}
