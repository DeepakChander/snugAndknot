import type { ShowcaseReview } from '@/types/commerce'

/**
 * Sample reviews for the home page's reviews section before the shop has real ones (Admin →
 * Settings → Home page → Client showcase). They are never stored as reviews and never count towards
 * a rating or the structured data; every card is tagged Sample. They show through the secret
 * showcase link, and on the live home page while "Show on the live site" is on, until the first
 * real review is approved. These are the starting set, written for the pieces on sale; the admin
 * can rewrite, add or remove them there (up to SHOWCASE_MAX).
 */
export const SHOWCASE_MAX = 12

export const SAMPLE_REVIEWS: ShowcaseReview[] = [
  { id: 'sample-1', author: 'Aarav Mehta', rating: 5, title: 'Softer than I expected', body: 'The black half-zip feels premium in hand and really soft on the skin. I wear it over a plain tee to the office most weeks and it still looks new.', daysAgo: 3, productHandle: 'men-s-premium-black-cotton-half-zip-knit-jumper' },
  { id: 'sample-2', author: 'Priya Sharma', rating: 5, title: 'Gifted it to my husband', body: 'Bought the navy cable knit for his birthday. The colour is rich, the zip is smooth and it came neatly packed. He has worn it three times this week.', daysAgo: 5, productHandle: 'men-s-navy-blue-cable-knit-quarter-zip-sweate' },
  { id: 'sample-3', author: 'Rohan Iyer', rating: 4, title: 'Great fit, size up for layering', body: 'True to size and the ribbing holds its shape. I like a roomier fit over shirts, so I would take one size up next time.', daysAgo: 8, productHandle: 'men-s-grey-ribbed-quarter-zip-knitted-jumper' },
  { id: 'sample-4', author: 'Sneha Kapoor', rating: 5, title: 'That maroon is gorgeous', body: 'Ordered it for my brother and ended up stealing it. The maroon is deeper and nicer than the photos, and it is warm without being heavy.', daysAgo: 11, productHandle: 'men-s-maroon-ribbed-quarter-zip-knitted-jumper' },
  { id: 'sample-5', author: 'Karan Malhotra', rating: 5, title: 'Perfect for Delhi winters', body: 'Warm enough for the evenings and light enough for the office. The yellow gets compliments every single time I wear it.', daysAgo: 14, productHandle: 'snug-and-knot-men-s-yellow-cotton-half-zip-ribbed-knit-jumper' },
  { id: 'sample-6', author: 'Vikram Reddy', rating: 4, title: 'Still like new after washing', body: 'Washed it four times on a gentle cycle and it has not pilled or lost its shape. Delivery to Hyderabad took five days.', daysAgo: 19, productHandle: 'men-s-navy-blue-ribbed-quarter-zip-knitted-jumper' },
  { id: 'sample-7', author: 'Ananya Nair', rating: 5, title: 'Ordered a second colour', body: 'Liked the brown one so much that I ordered the black for my father too. Easy size exchange on WhatsApp, very polite team.', daysAgo: 24, productHandle: 'men-s-brown-ribbed-quarter-zip-knitted-jumper' },
]
