import type { ShowcaseReview } from '@/types/commerce'

/**
 * Sample reviews for the private client showcase (Admin → Settings → Home page → Client showcase):
 * a design preview of the home page's reviews section before the shop has real ones. They are
 * never stored as reviews, never count towards a rating, and only appear through the secret
 * showcase link, every card tagged Sample. These are the starting set; the admin can rewrite,
 * add or remove them there (up to SHOWCASE_MAX).
 */
export const SHOWCASE_MAX = 12

export const SAMPLE_REVIEWS: ShowcaseReview[] = [
  { id: 'sample-1', author: 'Ananya R.', rating: 5, title: 'Softer than I expected', body: 'The cable knit is beautiful in person and it is really soft against the skin. I wear it over a plain tee to work almost every week.', daysAgo: 4, productHandle: 'ivory-cable-knit-cardigan' },
  { id: 'sample-2', author: 'Rohan M.', rating: 5, title: 'Great fit', body: 'Fits true to size and the red trim looks sharp. The fabric has a nice weight to it, not thin like most tees.', daysAgo: 6, productHandle: 'black-red-contrast-knit-tee' },
  { id: 'sample-3', author: 'Arjun P.', rating: 5, title: 'My new favourite tee', body: 'Comfortable all day and the colour blocking gets compliments. Delivery took four days and it came well packed.', daysAgo: 12, productHandle: 'navy-tan-colorblock-knit-tee' },
  { id: 'sample-4', author: 'Sneha K.', rating: 4, title: 'Lovely colour', body: 'The terracotta shade is even nicer than the photos. Slightly roomy on the shoulders, so size down if you like a closer fit.', daysAgo: 9, productHandle: 'terracotta-textured-cardigan' },
  { id: 'sample-5', author: 'Pooja D.', rating: 5, title: 'Perfect for evenings', body: 'Light enough for evenings out and warm enough for the office AC. The texture looks premium.', daysAgo: 21, productHandle: 'terracotta-textured-cardigan' },
  { id: 'sample-6', author: 'Vikram N.', rating: 4, title: 'Ordered a second one', body: 'Liked the first one so much I ordered another for my brother. Easy return process for a size swap too.', daysAgo: 26, productHandle: 'navy-tan-colorblock-knit-tee' },
  { id: 'sample-7', author: 'Meera S.', rating: 5, title: 'Still like new after washing', body: 'I have washed it four times on a gentle cycle and it has not pilled or lost its shape. The buttons feel sturdy too.', daysAgo: 15, productHandle: 'ivory-cable-knit-cardigan' },
  { id: 'sample-8', author: 'Karan T.', rating: 4, title: 'Good everyday tee', body: 'Breathes well in the afternoon heat and the knit holds its shape. I would like one more colour option.', daysAgo: 18, productHandle: 'black-red-contrast-knit-tee' },
  { id: 'sample-9', author: 'Divya A.', rating: 5, title: 'Gifted it to my mother', body: 'She loved it. The colour is warm without being loud and it came in a neat box, ready to give.', daysAgo: 31, productHandle: 'terracotta-textured-cardigan' },
  { id: 'sample-10', author: 'Nikhil B.', rating: 4, title: 'Nice weight, runs a little long', body: 'The fabric feels solid and the stitching is neat. It is a bit long on me, so I tuck it in at the front.', daysAgo: 38, productHandle: 'navy-tan-colorblock-knit-tee' },
]
