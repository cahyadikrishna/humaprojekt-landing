// Who the site is about. The one place for the name, the contact address and the profiles.
import { canonicalUrl } from './app-paths'

export const PERSON = {
  name: 'Cahyadi Krishna',
  email: 'cahyadikrishna.ck@gmail.com',
  jobTitle: 'Fullstack developer',
  profiles: [
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/cahyadikrishna' },
    { label: 'GitHub', url: 'https://github.com/cahyadikrishna' },
    { label: 'Instagram', url: 'https://www.instagram.com/cahyadikrishnaw' }
  ]
}

// Other structured data points at the person by this id
export const PERSON_ID = `${canonicalUrl('/')}#person`

export const personJsonLd = () => ({
  '@type': 'Person',
  '@id': PERSON_ID,
  name: PERSON.name,
  url: canonicalUrl('/'),
  jobTitle: PERSON.jobTitle,
  homeLocation: { '@type': 'Place', name: 'Bali, Indonesia' },
  sameAs: PERSON.profiles.map((p) => p.url)
})
