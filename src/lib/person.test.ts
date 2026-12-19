import { describe, expect, it } from 'vitest'
import { PERSON, personJsonLd } from './person'

describe('personJsonLd', () => {
  it('names the person, their page and their profiles', () => {
    expect(personJsonLd()).toMatchObject({
      '@type': 'Person',
      '@id': 'https://www.cahyadikrishna.com/#person',
      name: 'Cahyadi Krishna',
      url: 'https://www.cahyadikrishna.com/',
      sameAs: [
        'https://www.linkedin.com/in/cahyadikrishna',
        'https://github.com/cahyadikrishna',
        'https://www.instagram.com/cahyadikrishnaw'
      ]
    })
  })
  it('leaves the email address out of the data for search engines', () => {
    expect(PERSON.email).toContain('@')
    expect(JSON.stringify(personJsonLd())).not.toContain(PERSON.email)
  })
})
