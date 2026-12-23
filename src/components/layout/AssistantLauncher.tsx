'use client';

import { useEffect, useRef, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { assistantNavigation } from '../../data/navigation';
import { withoutLocalePrefix } from '../../i18n/locale';
import LocaleLink from '../i18n/LocaleLink';
import { launcherLift } from './launcherLift';

const CONTROLS = '[data-launcher-avoid] :is(a, button, input, select)';

export default function AssistantLauncher() {
  const pathname = usePathname() ?? '/';
  const { t } = useTranslation('common');
  const [isFooterVisible, setIsFooterVisible] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const linkRef = useRef<HTMLAnchorElement>(null);

  // Nothing can scroll out from under a fixed button at the end of the page,
  // so it gives way to the footer, which has its own assistant link.
  useEffect(() => {
    const footer = document.querySelector('[data-site-footer]');
    if (!footer) return;
    const observer = new IntersectionObserver(([entry]) =>
      setIsFooterVisible(entry.isIntersecting)
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  // Moves up to clear marked controls passing beneath it; hides if it can't.
  useEffect(() => {
    let frame = 0;
    const place = () => {
      frame = 0;
      const link = linkRef.current;
      if (!link) return;
      // Offsets ignore the current lift, unlike getBoundingClientRect().
      const { offsetTop: top, offsetLeft: left } = link;
      const lift = launcherLift(
        {
          top,
          left,
          right: left + link.offsetWidth,
          bottom: top + link.offsetHeight,
        },
        Array.from(document.querySelectorAll(CONTROLS), control =>
          control.getBoundingClientRect()
        )
      );
      setIsBlocked(lift === null);
      link.style.translate = lift ? `0 -${lift}px` : '';
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(place);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    // Animations, fonts and map controls move things without any event here.
    const timer = window.setInterval(schedule, 500);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.clearInterval(timer);
    };
  }, [pathname]);

  if (withoutLocalePrefix(pathname) === assistantNavigation.href) return null;

  return (
    <LocaleLink
      ref={linkRef}
      href={assistantNavigation.href}
      prefetch={false}
      data-assistant-launcher
      className={`fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 inline-flex h-12 min-w-12 items-center justify-center gap-2 rounded-md border border-white/40 bg-[#0066EB] text-sm font-semibold text-white shadow-lg transition-[background-color,opacity,visibility,translate] duration-200 hover:bg-[#0052BC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 motion-reduce:transition-none sm:px-4 print:hidden ${isFooterVisible || isBlocked ? 'invisible opacity-0' : ''}`}
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
      {/* Icon-only on phones, where a labelled pill would cover content. */}
      <span className="sr-only sm:not-sr-only">
        {t(assistantNavigation.labelKey)}
      </span>
    </LocaleLink>
  );
}
