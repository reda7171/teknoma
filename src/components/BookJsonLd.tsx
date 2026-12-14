import React from 'react';
import { getSchemaAvailability } from '@/lib/product-availability';

interface BookJsonLdProps {
  book: {
    id: string;
    title: string;
    author: string;
    isbn?: string | null;
    sellerSku?: string | null;
    language: string;
    image: string;
    price: number;
    stock: number;
    active?: boolean;
    inventories?: Array<{
      quantity: number;
      warehouse?: { name: string; location?: string | null; active?: boolean } | null;
    }>;
    category?: string | null;
    numberOfPages?: number | null;
    createdAt?: Date | string;
  };
  locale: string;
  displayTitle: string;
  displayDescription: string;
  imageUrl: string;
  averageRating: number;
  reviewCount: number;
  reviews?: any[];
}

export function BookJsonLd({ book, locale, displayTitle, displayDescription, imageUrl, averageRating, reviewCount, reviews = [] }: BookJsonLdProps) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://tekno.ma';
  const bookUrl = `${baseUrl}/${locale}/books/${book.id}`;
  const barcode = book.isbn?.trim();
  const finalDescription = (displayDescription && displayDescription.trim().length > 15)
    ? displayDescription
    : `Découvrez ${displayTitle || book.title} sur Tekno Store. Achetez en ligne avec livraison rapide au Maroc (Paiement à la livraison).`;

  const ratingVal = Number(averageRating?.toFixed(1));
  const countVal = reviewCount || reviews.length;
  const localWarehouses = (book.inventories || []).filter(inventory =>
    inventory.quantity > 0 && inventory.warehouse?.active !== false
  );

  const priceValidUntil = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const validFrom = book.createdAt
    ? new Date(book.createdAt).toISOString().split('T')[0]
    : '2025-01-01';

  const formattedReviews = reviews.filter(r => r.rating >= 1 && r.rating <= 5).map(r => ({
    "@type": "Review",
    "reviewRating": {
      "@type": "Rating",
      "ratingValue": r.rating,
      "bestRating": 5,
      "worstRating": 1
    },
    "author": {
      "@type": "Person",
      "name": r.userName || (locale === 'ar' ? 'عميل' : locale === 'en' ? 'Customer' : 'Client')
    },
    "reviewBody": r.comment || undefined,
    "datePublished": r.createdAt ? new Date(r.createdAt).toISOString().split('T')[0] : undefined
  }));

  const safeImageUrl = (imageUrl && imageUrl.startsWith('http'))
    ? imageUrl
    : (imageUrl && imageUrl.startsWith('/'))
      ? `${baseUrl}${imageUrl}`
      : `${baseUrl}/images/og-books.png`;

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": bookUrl,
        "name": displayTitle || book.title || "Produit",
        "sku": (book as any).sellerSku || book.id,
        ...((book as any).sellerSku ? { "mpn": (book as any).sellerSku } : {}),
        ...(barcode && /^\d{13}$/.test(barcode) ? { "gtin13": barcode } : {}),
        "inLanguage": locale === 'ar' ? 'ar' : locale === 'en' ? 'en' : 'fr',
        "image": safeImageUrl,
        "url": bookUrl,
        "category": book.category || undefined,
        "description": finalDescription,
        "speakable": {
          "@type": "SpeakableSpecification",
          "cssSelector": ["h1", ".book-description", ".book-price"]
        },
        "brand": {
          "@type": "Brand",
          "name": book.author || "Tekno Store"
        },
        "offers": {
          "@type": "Offer",
          "price": book.price,
          "priceCurrency": "MAD",
          "validFrom": validFrom,
          "availability": getSchemaAvailability(book),
          "inventoryLevel": {
            "@type": "QuantitativeValue",
            "value": localWarehouses.length > 0
              ? localWarehouses.reduce((total, inventory) => total + inventory.quantity, 0)
              : Math.max(0, book.stock),
            "unitCode": "C62"
          },
          "areaServed": {
            "@type": "Country",
            "name": "Maroc",
            "identifier": "MA"
          },
          ...(localWarehouses.length > 0 ? {
            "availableAtOrFrom": localWarehouses.map(inventory => ({
              "@type": "Place",
              "name": inventory.warehouse?.name || "Entrepôt Tekno Store",
              "address": {
                "@type": "PostalAddress",
                "streetAddress": inventory.warehouse?.location || undefined,
                "addressCountry": "MA"
              }
            }))
          } : {}),
          "priceValidUntil": priceValidUntil,
          "itemCondition": "https://schema.org/NewCondition",
          "url": bookUrl,
          "seller": {
            "@type": "Organization",
            "name": "Tekno Store"
          },
          "deliveryLeadTime": {
            "@type": "QuantitativeValue",
            "minValue": 1,
            "maxValue": 4,
            "unitCode": "DAY"
          },
          "hasMerchantReturnPolicy": {
            "@type": "MerchantReturnPolicy",
            "applicableCountry": "MA",
            "returnPolicyCountry": "MA",
            "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",
            "merchantReturnDays": 3,
            "returnMethod": "https://schema.org/ReturnByMail",
            "returnFees": "https://schema.org/FreeReturn",
            "refundType": "https://schema.org/FullRefund",
            "merchantReturnLink": `${baseUrl}/${locale}/returns`
          },
          "shippingDetails": {
            "@type": "OfferShippingDetails",
            "shippingRate": {
              "@type": "MonetaryAmount",
              "value": 35,
              "currency": "MAD"
            },
            "shippingDestination": {
              "@type": "DefinedRegion",
              "addressCountry": "MA"
            },
            "deliveryTime": {
              "@type": "ShippingDeliveryTime",
              "handlingTime": {
                "@type": "QuantitativeValue",
                "minValue": 0,
                "maxValue": 1,
                "unitCode": "DAY"
              },
              "transitTime": {
                "@type": "QuantitativeValue",
                "minValue": 1,
                "maxValue": 3,
                "unitCode": "DAY"
              }
            }
          }
        },
        "potentialAction": {
          "@type": "BuyAction",
          "target": bookUrl
        },
        "aggregateRating": countVal > 0 && ratingVal > 0 ? {
          "@type": "AggregateRating",
          "ratingValue": ratingVal,
          "reviewCount": countVal,
          "ratingCount": countVal,
          "bestRating": 5,
          "worstRating": 1
        } : undefined,
        "review": formattedReviews.length ? formattedReviews : undefined
      }
    ]
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
    />
  );
}
