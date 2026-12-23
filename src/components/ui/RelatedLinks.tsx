import Link from '../i18n/LocaleLink';

/** The next few entries after `current`, wrapping round, so every entry in a
 *  list is linked from several others instead of only from a numbered page. */
export function nextEntries<T>(entries: readonly T[], current: T, count = 4) {
  const start = entries.indexOf(current) + 1;
  return [...entries.slice(start), ...entries.slice(0, start - 1)].slice(
    0,
    count
  );
}

export default function RelatedLinks({
  title,
  links,
  className,
}: {
  title: string;
  links: readonly { href: string; label: string }[];
  className?: string;
}) {
  if (links.length === 0) return null;
  return (
    <nav aria-labelledby="related-links-heading" className={className}>
      <h2
        id="related-links-heading"
        className="text-xl font-bold text-section-title text-gray-950"
      >
        {title}
      </h2>
      <ul className="mt-4 grid gap-x-8 gap-y-3 text-sm leading-6 sm:grid-cols-2">
        {links.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              prefetch={false}
              className="font-semibold text-primary-700 underline decoration-primary-300 underline-offset-4 hover:text-primary-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
