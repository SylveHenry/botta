import Script from 'next/script';

interface SEOStructuredDataProps {
  page: 'home' | 'tokenomics' | 'roadmap' | 'faqs' | 'bottawall';
  title: string;
  description: string;
  url: string;
}

export default function SEOStructuredData({ page, title, description, url }: SEOStructuredDataProps) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL!;
  
  // Organization structured data
  const organizationData = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Botta",
    "description": "Rewarding your X and Kaito yapping Crypto journey. Connect, engage, and earn.",
    "url": baseUrl,
    "logo": `${baseUrl}/images/preview.jpg`,
    "sameAs": [
      "https://twitter.com/bottacoin",
      "https://t.me/Botta_Announcements"
    ],
    "foundingDate": "2024",
    "industry": "Cryptocurrency",
    "keywords": "cryptocurrency, token rewards, X integration, Kaito, blockchain, DeFi"
  };

  // Website structured data
  const websiteData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "Botta",
    "description": "Rewarding your X and Kaito yapping Crypto journey. Connect, engage, and earn.",
    "url": baseUrl,
    "potentialAction": {
      "@type": "SearchAction",
      "target": `${baseUrl}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string"
    }
  };

  // Page-specific structured data
  const getPageSpecificData = () => {
    const basePageData = {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "name": title,
      "description": description,
      "url": url,
      "isPartOf": {
        "@type": "WebSite",
        "name": "Botta",
        "url": baseUrl
      },
      "inLanguage": "en-US",
      "datePublished": "2024-04-20",
      "dateModified": new Date().toISOString().split('T')[0],
      "author": {
        "@type": "Organization",
        "name": "Botta Team"
      },
      "publisher": {
        "@type": "Organization",
        "name": "Botta",
        "logo": {
          "@type": "ImageObject",
          "url": `${baseUrl}/images/preview.jpg`
        }
      }
    };

    switch (page) {
      case 'home':
        return {
          ...basePageData,
          "@type": "WebPage",
          "mainEntity": {
            "@type": "SoftwareApplication",
            "name": "Botta",
            "description": "Rewarding your X and Kaito yapping Crypto journey. Connect, engage, and earn.",
            "applicationCategory": "DefiApplication",
            "operatingSystem": "Web Browser",
            "offers": {
              "@type": "Offer",
              "price": "0",
              "priceCurrency": "USD"
            }
          }
        };
      
      case 'tokenomics':
        return {
          ...basePageData,
          "@type": "WebPage",
          "about": {
            "@type": "Thing",
            "name": "Botta Tokenomics",
            "description": "Token distribution, allocation, and economic model"
          },
          "keywords": "tokenomics, token distribution, cryptocurrency economics, blockchain economics"
        };
      
      case 'roadmap':
        return {
          ...basePageData,
          "@type": "WebPage",
          "about": {
            "@type": "Thing",
            "name": "Botta Development Roadmap",
            "description": "Future development plans and milestones"
          },
          "keywords": "roadmap, development plan, milestones, future features"
        };
      
      case 'faqs':
        return {
          ...basePageData,
          "@type": "FAQPage",
          "about": {
            "@type": "Thing",
            "name": "Botta Frequently Asked Questions",
            "description": "Common questions and answers about Botta platform"
          },
          "keywords": "FAQ, questions, answers, help, support"
        };
      
      case 'bottawall':
        return {
          ...basePageData,
          "@type": "WebPage",
          "about": {
            "@type": "Thing",
            "name": "Botta Community Wall",
            "description": "Community showcase and member contributions"
          },
          "keywords": "community, wall, showcase, members, contributions"
        };
      
      default:
        return basePageData;
    }
  };

  const breadcrumbData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": baseUrl
      },
      ...(page !== 'home' ? [{
        "@type": "ListItem",
        "position": 2,
        "name": title.replace(' - Botta', ''),
        "item": url
      }] : [])
    ]
  };

  return (
    <>
      <Script
        id="organization-structured-data"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationData)
        }}
      />
      <Script
        id="website-structured-data"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteData)
        }}
      />
      <Script
        id="page-structured-data"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(getPageSpecificData())
        }}
      />
      <Script
        id="breadcrumb-structured-data"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbData)
        }}
      />
    </>
  );
}