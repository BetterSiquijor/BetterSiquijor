import { useEffect } from 'react';
import { useLocation } from 'react-router';

export default function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const main = document.getElementById('main-content');
    if (!hash || !main) {
      window.scrollTo(0, 0);
      main?.focus({ preventScroll: true });
      return;
    }
    // Routes and Markdown guides load asynchronously. Wait for the linked section.
    function goToAnchor() {
      const target = document.getElementById(hash.slice(1));
      target?.scrollIntoView();
      return Boolean(target);
    }
    if (goToAnchor()) return;
    const observer = new MutationObserver(() => {
      if (goToAnchor()) observer.disconnect();
    });
    observer.observe(main, { childList: true, subtree: true });
    const timeout = setTimeout(() => observer.disconnect(), 5000);
    return () => {
      observer.disconnect();
      clearTimeout(timeout);
    };
  }, [pathname, hash]);

  return null;
}
