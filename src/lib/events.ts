export interface EventDoc {
  slug: string
  event: string
  format: string
  title: string
  description: string
  href: string
  slidesHref?: string
}

// Newest first. Add future talks and workshop guides here.
export const EVENTS: EventDoc[] = [
  {
    slug: 'devfest26',
    event: 'DevFest Bali 2026',
    format: 'Hands-on workshop',
    title: 'Herding AI Agents from the Terminal',
    description:
      'Budget-friendly multi-agent orchestration with Herdr TUI, isolated Git worktrees, and Antigravity CLI (agy). Includes the Agentic setup prompt, 3-ticket parallel task plan, and starter pack.',
    href: '/e/devfest26',
    slidesHref: '/e/devfest26/slides'
  }
]
