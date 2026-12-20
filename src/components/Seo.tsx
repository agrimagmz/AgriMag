import { useEffect } from 'react';

type SeoType = 'website' | 'article';

type ArticleSeo = {
  datePublished: string;
  dateModified?: string;
  author?: string;
};

type SeoProps = {
  title: string;
  description: string;
  path?: string;
  image?: string;
  type?: SeoType;
  article?: ArticleSeo;
  indexable?: boolean;
};

const SITE_NAME = 'AgriMag';
const SITE_ORIGIN = 'https://agrimag.co.mz';
const DEFAULT_IMAGE = `${SITE_ORIGIN}/og-image.jpg`;
const LOGO_URL = `${SITE_ORIGIN}/Images/logo-agrimag-cropped.png`;
const DEFAULT_AUTHOR = 'AgriMag';

function absoluteUrl(value: string) {
  return value.startsWith('http://') || value.startsWith('https://')
    ? value
    : `${SITE_ORIGIN}${value.startsWith('/') ? value : `/${value}`}`;
}

function setMeta(name: string, content: string, attribute: 'name' | 'property' = 'name') {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${name}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, name);
    document.head.appendChild(element);
  }
  element.content = content;
}

function setLink(rel: string, href: string) {
  let element = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!element) {
    element = document.createElement('link');
    element.rel = rel;
    document.head.appendChild(element);
  }
  element.href = href;
}

export function Seo({
  title,
  description,
  path = '/',
  image = DEFAULT_IMAGE,
  type = 'website',
  article,
  indexable = true,
}: SeoProps) {
  useEffect(() => {
    const canonical = absoluteUrl(path);
    const socialImage = absoluteUrl(image);

    document.title = title;
    setMeta('description', description);
    setMeta('robots', indexable ? 'index, follow' : 'noindex, nofollow');
    setLink('canonical', canonical);

    setMeta('og:type', type, 'property');
    setMeta('og:site_name', SITE_NAME, 'property');
    setMeta('og:title', title, 'property');
    setMeta('og:description', description, 'property');
    setMeta('og:url', canonical, 'property');
    setMeta('og:image', socialImage, 'property');
    setMeta('og:locale', 'pt_MZ', 'property');
    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:title', title);
    setMeta('twitter:description', description);
    setMeta('twitter:image', socialImage);

    const existingArticleSchema = document.head.querySelector<HTMLScriptElement>('#agrimag-jsonld-article');
    if (type === 'article' && article) {
      const schema = {
        '@context': 'https://schema.org',
        '@type': 'NewsArticle',
        headline: title,
        description,
        image: [socialImage],
        url: canonical,
        datePublished: article.datePublished,
        dateModified: article.dateModified || article.datePublished,
        author: { '@type': 'Person', name: article.author || DEFAULT_AUTHOR },
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: SITE_ORIGIN,
          logo: { '@type': 'ImageObject', url: LOGO_URL },
        },
        mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
      };
      const script = existingArticleSchema || document.createElement('script');
      script.id = 'agrimag-jsonld-article';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(schema);
      if (!existingArticleSchema) document.head.appendChild(script);
    } else if (existingArticleSchema) {
      existingArticleSchema.remove();
    }

    return () => {
      document.head.querySelector<HTMLScriptElement>('#agrimag-jsonld-article')?.remove();
    };
  }, [article, description, image, indexable, path, title, type]);

  return null;
}