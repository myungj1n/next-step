import { supabase } from '../lib/supabaseClient.js'
import { SupabaseApplicationItemRepository } from '../repositories/SupabaseApplicationItemRepository.js'
import { SupabaseApplicationLinkRepository } from '../repositories/SupabaseApplicationLinkRepository.js'
import { SupabaseApplicationRepository } from '../repositories/SupabaseApplicationRepository.js'
import { SupabaseProfileRepository } from '../repositories/SupabaseProfileRepository.js'
import { SupabaseReminderStateRepository } from '../repositories/SupabaseReminderStateRepository.js'
import { ApplicationItemService } from './applicationItemService.js'
import { ApplicationLinkService } from './applicationLinkService.js'
import { ApplicationService } from './applicationService.js'
import { ProfileService } from './profileService.js'
import { ReminderService } from './reminderService.js'

// Wires each service to its concrete repository. The UI imports services from here.
export const applicationItemService = new ApplicationItemService(new SupabaseApplicationItemRepository(supabase))
export const applicationLinkService = new ApplicationLinkService(new SupabaseApplicationLinkRepository(supabase))
export const applicationService = new ApplicationService(new SupabaseApplicationRepository(supabase), {
  keyDates: applicationItemService,
  links: applicationLinkService,
})
export const profileService = new ProfileService(new SupabaseProfileRepository(supabase))
export const reminderService = new ReminderService({
  applications: applicationService,
  keyDates: applicationItemService,
  states: new SupabaseReminderStateRepository(supabase),
})
