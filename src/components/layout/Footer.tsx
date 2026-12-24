import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { footerNavigation } from '../../data/navigation';
import { useLanguage } from '../../hooks/useLanguage';
import { useSeasonalTheme } from '../../hooks/useSeasonalTheme';

export default function Footer() {
  const { label, copy } = useLanguage();
  const { isChristmas } = useSeasonalTheme();
  const { t } = useTranslation();

  return (
    <footer className="bg-primary-900 text-sm text-gray-300">
      <div className="container mx-auto px-4 py-9">
        <div className="grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
          <div className="col-span-full lg:col-auto">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-lg font-bold text-white"
            >
              <img
                src={
                  isChristmas
                    ? '/better-siquijor-christmas.svg'
                    : '/better-siquijor.svg'
                }
                alt=""
                width={36}
                height={36}
              />
              {t('site_name')}
            </Link>
            <p className="mt-3 max-w-lg leading-relaxed">
              {t('site_description')}
            </p>
            <div className="mt-4 flex flex-wrap gap-4 font-medium text-white">
              <a
                href="https://facebook.com/bettersiquijor"
                className="hover:underline"
              >
                Facebook
              </a>
              <a
                href="https://github.com/BetterSiquijor/BetterSiquijor"
                className="hover:underline"
              >
                GitHub
              </a>
              <a
                href="https://bettergov.ph/join-us"
                className="hover:underline"
              >
                {copy('Join us', 'Apil kanamo')}
              </a>
            </div>
          </div>
          {footerNavigation.map(({ title, links }) => (
            <div key={title}>
              <h2 className="mb-2 font-bold text-base text-white">
                {label(title)}
              </h2>
              <ul>
                {links.map(link => (
                  <li key={link.href}>
                    <Link
                      to={link.href}
                      className="inline-block py-1.5 hover:text-white hover:underline"
                    >
                      {label(link.label)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/20 pt-5 text-xs">
          <p>{t('footer.copyright')}</p>
          <div className="flex flex-wrap gap-4">
            <Link to="/sitemap" className="hover:underline">
              {label('Sitemap')}
            </Link>
            <Link to="/accessibility" className="hover:underline">
              {label('Accessibility')}
            </Link>
            <Link to="/privacy" className="hover:underline">
              {label('Privacy')}
            </Link>
            <a href="https://www.gov.ph" className="hover:underline">
              {copy('Official Gov.ph', 'Opisyal nga Gov.ph')}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
