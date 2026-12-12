import { useLanguage } from '../hooks/useLanguage';
import { useTranslation } from 'react-i18next';
import pages from '../data/community.json';
import Section from '../components/ui/Section';
import { useParams, Link } from 'react-router';
import { Heading } from '../components/ui/Heading';
import { Text } from '../components/ui/Text';
import {
  governmentCategories,
  getCategorySubcategories,
  type Subcategory,
  type CategoryIndex,
} from '../data/yamlLoader';
import CategoryIcon from '../components/ui/CategoryIcon';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import GovernmentActivitySection from '../components/home/GovernmentActivitySection';
import SEO from '../components/SEO';
import { Card, CardContent } from '@bettergov/kapwa/card';
import { Banner } from '@bettergov/kapwa/banner';
import { useState, useEffect } from 'react';

const emptyIndex: CategoryIndex = { layout: 'list', pages: [] };

const Government: React.FC = () => {
  const { bisaya, label } = useLanguage();
  const { t } = useTranslation();
  const { category } = useParams();
  const [loaded, setLoaded] = useState<{
    category?: string;
    index: CategoryIndex;
  }>({ index: emptyIndex });

  const categoryData = governmentCategories.categories.find(
    c => c.slug === category
  );

  useEffect(() => {
    if (!category || !categoryData) return;
    let active = true;
    getCategorySubcategories(category)
      .then(index => {
        if (active) setLoaded({ category, index });
      })
      .catch(err => {
        console.error(err);
        if (active) setLoaded({ category, index: emptyIndex });
      });
    return () => {
      active = false;
    };
  }, [category, categoryData]);

  const loading = Boolean(
    category && categoryData && loaded.category !== category
  );
  const categoryIndex =
    loaded.category === category ? loaded.index : emptyIndex;
  const subcategories: Subcategory[] = categoryIndex.pages.map(p => {
    if (!bisaya) return p;
    const entry = pages[p.slug as keyof typeof pages];
    return {
      ...p,
      name: entry?.cebTitle || label(p.name),
      description: entry?.cebDescription || p.description,
    };
  });

  if (!category) {
    return (
      <>
        <SEO
          title="Government"
          description={t('governmentActivity.description')}
          keywords="government services, public services, local government, civic services"
        />
        <GovernmentActivitySection
          title={t('governmentActivity.title')}
          description={t('governmentActivity.description')}
        />
      </>
    );
  }
  if (!categoryData) {
    return (
      <Section className="p-3 mb-12">
        <Breadcrumbs className="mb-8" />
        <Banner
          type="error"
          title="Category not found"
          description="The category you are looking for does not exist."
          icon
        />
      </Section>
    );
  }

  return (
    <>
      <SEO
        title={label(categoryData.category || category)}
        description={t('categories.' + category, {
          defaultValue: categoryData.description,
        })}
        keywords={`${categoryData.category}, government services, public services, local government`}
      />
      <Section className="p-3 mb-12">
        <Breadcrumbs className="mb-8" />
        <CategoryIcon
          name={categoryData.icon}
          className="h-8 w-8 mb-4 text-primary-600 rounded-md"
        />
        <Heading>{label(categoryData.category || category)}</Heading>
        <Text className="text-gray-600 mb-6">
          {t('categories.' + category, {
            defaultValue: categoryData.description,
          })}
        </Text>

        {loading ? (
          <div className="flex justify-center items-center p-8">
            <Text>Loading services...</Text>
          </div>
        ) : (
          <>
            {categoryIndex.title && (
              <Heading level={3}>{label(categoryIndex.title)}</Heading>
            )}
            {categoryIndex.description && (
              <Text className="text-gray-600 mb-4">
                {categoryIndex.description}
              </Text>
            )}
            {categoryIndex.layout === 'grid' ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {subcategories.map(subcategory => (
                  <Link
                    key={subcategory.slug}
                    aria-label={subcategory.name}
                    to={`/government/${category}/${subcategory.slug}`}
                  >
                    <Card
                      hoverable
                      className="h-full border-t-4 border-primary-500"
                    >
                      <CardContent>
                        <h4 className="text-lg font-medium text-gray-900">
                          {subcategory.name}
                        </h4>
                        {subcategory.description && (
                          <p className="mt-2 text-sm text-gray-600">
                            {subcategory.description}
                          </p>
                        )}
                        <span className="inline-block px-2 py-1 mt-2 text-xs font-medium rounded-sm bg-gray-100 text-gray-800">
                          {label(categoryData.category || category)}
                        </span>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {subcategories.map(subcategory => (
                  <Link
                    key={subcategory.slug}
                    aria-label={subcategory.name}
                    to={`/government/${category}/${subcategory.slug}`}
                  >
                    <Card hoverable className="mb-4">
                      <CardContent>
                        <h4 className="text-lg font-medium text-gray-900">
                          {subcategory.name}
                        </h4>
                        {subcategory.description && (
                          <p className="mt-2 text-sm text-gray-600">
                            {subcategory.description}
                          </p>
                        )}
                        <span className="inline-block px-2 py-1 mt-2 text-xs font-medium rounded-sm bg-gray-100 text-gray-800">
                          {label(categoryData.category || category)}
                        </span>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </Section>
    </>
  );
};

export default Government;
