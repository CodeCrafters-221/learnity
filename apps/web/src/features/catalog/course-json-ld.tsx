import type { CoursePage } from "@learnity/core";

import { coursePath } from "@/lib/routes";

/**
 * CAT-04 : données structurées schema.org `Course` (résultats enrichis Google). `<` est échappé
 * pour qu'un titre ne puisse jamais fermer la balise <script>.
 */
export function CourseJsonLd({ course, siteUrl }: { course: CoursePage; siteUrl: string }) {
  const url = new URL(coursePath(course.slug), siteUrl).toString();
  const data = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.summary || course.title,
    url,
    inLanguage: "fr",
    educationalLevel: course.level,
    ...(course.technology ? { about: course.technology.name } : {}),
    provider: { "@type": "Organization", name: "Learnity", sameAs: siteUrl },
    ...(course.publishedAt ? { datePublished: course.publishedAt } : {}),
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "online",
      inLanguage: "fr",
    },
    ...(course.lifetimePrice !== null
      ? {
          offers: {
            "@type": "Offer",
            category: "Paid",
            price: course.lifetimePrice,
            priceCurrency: "XOF",
            url,
          },
        }
      : {}),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
