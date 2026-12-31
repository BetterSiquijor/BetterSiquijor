import Brand from './Brand';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { footerNavigation, socialLinks } from '../../data/navigation';
import { MUNICIPAL_PORTALS } from '../../data/municipalPortals';
import { useLanguage } from '../../hooks/useLanguage';

export default function Footer() {
  const { label, copy } = useLanguage();
  const { t } = useTranslation();

  return (
    <footer className="bg-primary-900 text-sm text-primary-100">
      <div className="container mx-auto py-12">
        <div className="grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
          <div className="col-span-full lg:col-auto">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-lg font-bold text-white [&_img]:rounded-lg [&_img]:bg-white [&_img]:p-1"
            >
              <Brand />
            </Link>
            <p className="mt-3 max-w-lg leading-relaxed">
              {t('site_description')}{' '}
              {copy(
                'This is not an official government website.',
                'Dili kini opisyal nga website sa gobyerno.'
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-4 font-medium text-white">
              {socialLinks.map(link => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  {link.label}
                </a>
              ))}
              <a
                href="https://bettergov.ph/join-us"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                {copy('Join us', 'Apil kanamo')}
              </a>
            </div>
            {MUNICIPAL_PORTALS.length > 0 && (
              <p className="mt-3 text-xs text-primary-200">
                {copy('Municipal portals:', 'Mga portal sa lungsod:')}{' '}
                {MUNICIPAL_PORTALS.map((portal, idx) => (
                  <span key={portal.slug}>
                    {idx > 0 && ' · '}
                    <a
                      href={portal.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-white hover:underline"
                    >
                      {portal.name}
                    </a>
                  </span>
                ))}
              </p>
            )}
          </div>
          {footerNavigation.map(({ title, links }) => (
            <div key={title}>
              <h2 className="mb-3 font-bold text-base text-white">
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
