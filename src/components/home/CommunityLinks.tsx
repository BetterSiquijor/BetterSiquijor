import { Link } from 'react-router';
import { CalendarDays, GraduationCap, Landmark, Ship } from 'lucide-react';
import { Card, CardContent } from '@bettergov/kapwa/card';
import pages from '../../data/community.json';
import { useLanguage } from '../../hooks/useLanguage';
import Section from '../ui/Section';
import { Heading } from '../ui/Heading';

export default function CommunityLinks() {
  const { copy } = useLanguage();
  const groups = [
    [
      CalendarDays,
      copy('Everyday services', 'Adlaw-adlaw nga serbisyo'),
      ['brownouts', 'public-markets', 'events'],
    ],
    [Ship, copy('Getting around', 'Pagbiyahe'), ['ferries', 'local-fares']],
    [
      GraduationCap,
      copy('Students and training', 'Pagtuon ug pagbansay'),
      ['scholarships', 'tesda', 'student-opportunities'],
    ],
    [
      Landmark,
      copy('Local government', 'Lokal nga gobyerno'),
      ['barangay-officials', 'compare', 'ordinances', 'infrastructure'],
    ],
  ] as const;
  return (
    <Section id="community">
      <Heading level={2}>
        {copy('Life in Siquijor', 'Kinabuhi sa Siquijor')}
      </Heading>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {groups.map(([Icon, title, slugs]) => (
          <Card key={title} className="border-t-4 border-primary-500">
            <CardContent className="p-5">
              <h3 className="flex items-center gap-2 font-bold text-lg mb-3">
                <Icon
                  className="h-5 w-5 text-primary-600 shrink-0"
                  aria-hidden="true"
                />
                {title}
              </h3>
              <ul className="divide-y divide-gray-100">
                {slugs.map(slug => {
                  const p = pages[slug];
                  return (
                    <li key={slug}>
                      <Link
                        className="flex justify-between items-center gap-3 py-2 text-sm text-primary-700 hover:underline"
                        to={'/' + p.category + '/' + slug}
                      >
                        {copy(p.title, p.cebTitle)}
                        <span aria-hidden="true">→</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </Section>
  );
}
