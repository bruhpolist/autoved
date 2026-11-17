import type { LeadIntent, LeadSource } from './types'

export type LeadAnalyticsEvent =
  | 'lead_modal_opened'
  | 'lead_submission_started'
  | 'lead_submission_succeeded'
  | 'lead_submission_failed'

export function trackLeadEvent(event: LeadAnalyticsEvent, payload: { source: LeadSource; intent: LeadIntent }) {
  if (process.env.NODE_ENV === 'development') {
    console.debug('lead_event', { event, ...payload })
  }
}
