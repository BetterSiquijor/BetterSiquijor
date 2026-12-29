import { useEffect, useState } from 'react';
import { Moon, SunMedium } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';

const key = 'bettersiquijor.theme';

export default function ThemeToggle() {
  const { copy } = useLanguage();
  const [dark, setDark] = useState(
    () => document.documentElement.dataset.theme === 'dark'
  );

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#091526' : '#0066eb');
  }, [dark]);

  useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)');
    function sync() {
      let choice;
      try {
        choice = localStorage.getItem(key);
      } catch {
        return;
      }
      setDark(choice === 'dark' || (choice !== 'light' && system.matches));
    }
    system.addEventListener('change', sync);
    window.addEventListener('storage', sync);
    return () => {
      system.removeEventListener('change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  function toggle() {
    setDark(!dark);
    try {
      localStorage.setItem(key, dark ? 'light' : 'dark');
    } catch {
      // The theme still works for this visit.
    }
  }

  const Icon = dark ? SunMedium : Moon;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={copy('Dark mode', 'Ngitngit nga tema')}
      title={
        dark
          ? copy('Switch to light mode', 'Gamita ang hayag nga tema')
          : copy('Switch to dark mode', 'Gamita ang ngitngit nga tema')
      }
      onClick={toggle}
      className="grid size-10 place-items-center rounded-full hover:bg-primary-50"
    >
      <Icon className="size-5" aria-hidden="true" />
    </button>
  );
}
