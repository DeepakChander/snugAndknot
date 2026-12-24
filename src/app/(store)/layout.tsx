import StoreShell from '@/components/chrome/StoreShell'
import Analytics from '@/components/layout/Analytics'
import type { NavData, PublicSettings } from '@/components/providers/SettingsProvider'
import { getAllCategories, getCollections, getProducts, getStoreSettings } from '@/server/catalog'
import { currencies } from '@/lib/currency'
import { isValidGstin } from '@/lib/invoice'
import { codesAvailable } from '@/server/otp'
import type { CommerceSettings } from '@/types/commerce'

/**
 * Pages are pre-rendered in the base currency. For a shopper whose currency is another one (their
 * choice, or their country's, both in cookies), this hides prices until the page has switched them, so
 * they never see the wrong currency first. Nothing is emitted while the shop has a single currency.
 */
function CurrencyBootScript({ commerce }: { commerce: CommerceSettings }) {
  const all = currencies(commerce)
  if (all.length < 2) return null
  const base = all[0].code
  const extra = all.slice(1).map((c) => ({ code: c.code, countries: c.countries, other: !!c.otherCountries }))
  // The same order as currencyForCountry: the shopper's choice; a currency listing the country; the
  // base currency's own countries; the currency for every other country; else the base currency.
  const json = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c')
  const js = `(function(){try{var c=document.cookie,m=function(n){var r=c.match(new RegExp('(?:^|; )'+n+'=([^;]*)'));return r?r[1]:''};var x=${json(extra)},b=${json(all[0].countries)},ch=m('sk_currency'),co=m('sk_country'),cur='${base}';for(var i=0;i<x.length;i++){if(x[i].code===ch){cur=ch;break}}if(cur==='${base}'&&ch!=='${base}'&&/^[A-Z]{2}$/.test(co)&&co!=='ZZ'){var h='';for(var j=0;j<x.length;j++){if(x[j].countries.indexOf(co)>-1){h=x[j].code;break}}if(!h&&b.indexOf(co)<0){for(var k=0;k<x.length;k++){if(x[k].other){h=x[k].code;break}}}if(h)cur=h}if(cur!=='${base}')document.documentElement.classList.add('sk-currency-pending')}catch(e){}})()`
  // eslint-disable-next-line react/no-danger -- fixed code; the only data are currency and country codes, which the settings schema limits to A–Z, and a boolean (and `<` is escaped anyway)
  return <script dangerouslySetInnerHTML={{ __html: js }} />
}

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [settings, collections, categories, products] = await Promise.all([
    getStoreSettings(),
    getCollections(),
    getAllCategories(),
    getProducts({ sort: 'featured' }),
  ])

  const publicSettings: PublicSettings = {
    // No street address is published (the shop is online only); checkout keeps the country as its default.
    store: { ...settings.store, address: { street: '', city: '', state: '', zip: '', country: settings.store.address.country } },
    commerce: settings.commerce,
    announcement: settings.announcement,
    homepage: settings.homepage,
    reviews: settings.reviews,
    sizeGuide: settings.sizeGuide,
    signInCodes: codesAvailable(),
    images: settings.images,
    delivery: { enabled: settings.delivery.enabled, shipsFrom: settings.delivery.shipsFrom },
    gstRegistered: isValidGstin(settings.invoice.gstin),
  }

  const department = (g: 'men' | 'women' | 'kids') => {
    const list = products.filter((p) => p.gender === g || (g !== 'kids' && p.gender === 'unisex'))
    // A photograph of one of its pieces, else the first of its categories' images (a department can open before it has pieces).
    const image = list.find((p) => p.images[0])?.images[0].src ?? categories.find((c) => c.department === g && c.showInMenu && c.image)?.image ?? ''
    return { count: list.length, image }
  }

  const nav: NavData = {
    collections: collections.map(({ handle, title, subtitle, image }) => ({ handle, title, subtitle, image })),
    // The whole range, empty categories included (their page says what is coming); the admin hides one with "Show in the menu".
    categories: categories.filter((c) => c.showInMenu).map(({ slug, title, image, department, group, showInMenu }) => ({ slug, title, image, department, group, showInMenu })),
    spotlight: products.slice(0, 4).map(({ handle, title, price, compareAtPrice, prices, images, productType }) => ({ handle, title, price, compareAtPrice, prices, images: images.slice(0, 1), productType })),
    departments: { men: department('men'), women: department('women'), kids: department('kids') },
  }

  return (
    <>
      <CurrencyBootScript commerce={settings.commerce} />
      <StoreShell settings={publicSettings} nav={nav}>
        {children}
      </StoreShell>
      <Analytics />
    </>
  )
}
