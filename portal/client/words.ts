// Every word a client reads. A *word* between stars is set in the italic accent, as on the portfolio.

const en = {
  title: 'Your website', signin_h: 'Sign in to your website', signin_p: 'Use the phone number and code Bipin gave you.', phone: 'Phone number', code: 'Code', signin: 'Sign in', signing: 'Checking', lost: 'Lost your code? Message Bipin for a new one.', signout: 'Sign out',
  demo: 'Preview with a made-up shop. Number {phone}, code {code}.', demo_fill: 'Fill it in',
  not_open: 'The client area is not open yet.', loading: 'Opening your dashboard', retry: 'Try again',
  home: 'Home', website: 'My website', payments: 'Payments', open_site: 'Open my website',
  needs_h: 'Bipin needs this from you', needs_answer: 'Your answer', needs_file: 'Add a photo or PDF', needs_send: 'Send', needs_sent: 'Sent. Bipin will check it.', needs_more: 'Add more',
  price_h: 'A price for you to check', price_yes: 'Yes, go ahead', price_no: 'No, thanks', price_note: 'Work starts after you say yes. You pay Bipin directly, not here.', price_sure: 'Say no to this price?', price_sure_p: 'Bipin will be told. You can ask again any time.', back: 'Go back',
  progress: 'Progress', stage_done: 'Done {date}', stage_doing: 'Happening now', updates: 'From Bipin', no_updates: 'No notes yet. Bipin writes here when something is ready to see.',
  visits_h: 'Last 30 days', visits: '{n} visits', enquiries: '{n} taps on call, WhatsApp, email or the form', visits_none: 'Visits show here once counting is set up on your site.',
  ask_h: 'Want something new?', ask_p: 'A new page, a booking form, an offer. Describe it and Bipin will reply with a price.', ask_label: 'What would you like?', ask_send: 'Ask Bipin', ask_new: 'Waiting for Bipin to reply', ask_quoted: 'Price sent, see your home page', ask_agreed: 'You said yes. Bipin is on it.', ask_declined: 'Not going ahead', ask_done: 'Done',
  tap_h: 'Edit on my website', tap_p: 'Open your site here and tap what you want to change.', list_h: 'Or pick from the list', list_only: 'What you can change', free: '{used} of {all} free changes used this month', free_over: 'You have used all {all} free changes this month. You can still send changes, and Bipin will reply with a price first.',
  no_fields: 'Bipin is still preparing your site. The things you can change will show here.', empty_value: 'Nothing here yet', photos_n: '{n} photos', rows_n: '{n} lines',
  draft: 'Not sent yet', waiting: 'Waiting for Bipin', going: 'Approved, going up now', live: 'On your site', declined: 'Bipin said no', priced: 'Needs your yes to a price',
  send_bar: '{n} ready to send', send_bar_1: '1 change ready to send', send: 'Send to Bipin', sent: 'Sent. Bipin will look at it before it goes on your site.',
  save: 'Save', saving: 'Saving', cancel: 'Cancel', close: 'Close', undo_draft: 'Throw this change away', take_back: 'Take this back', save_note: 'Nothing changes on your site until you send it and Bipin says yes.',
  choose_photo: 'Choose a photo', other_photo: 'Choose another photo', add_photo: 'Add a photo', uploading: 'Uploading', alt: 'What is in the photo?', alt_help: 'Read aloud to people who cannot see it', remove: 'Remove', up: 'Move up', add_line: 'Add a line', letters: '{n} of {max} letters',
  tap_hint: 'Tap anything with a dashed outline', tap_wait: 'Opening your site', tap_no: 'Your site is not ready for tapping yet. Use the list instead.', tap_list: 'Go to the list', list_after: 'This shows on your site after Bipin says yes.',
  owed: 'To pay', agreed: 'Agreed', paid: 'Paid', due: 'Due {date}', paid_on: 'Paid {date}', no_charges: 'Nothing to pay right now.', c_done: 'All done', inv_no: 'Invoice {n}', inv_old: 'Cancelled invoices', renewals: 'Renewals', renews: 'Renews {date}', pay_note: 'Pay Bipin by UPI or bank transfer, as you do now. It is marked paid here once it arrives.',
  e_wrong: 'That number and code do not match. Check both and try again.', e_locked: 'Too many tries. Wait 15 minutes, or ask Bipin for a new code.', e_offline: 'No internet connection. Check it and try again.', e_broken: 'Something went wrong here, not with you. Try again in a minute.', e_signed_out: 'You were signed out. Please sign in again.', e_empty: 'Write something first.', e_too_long: 'That is too long. Make it shorter.', e_bad_phone: 'That does not look like a phone number.', e_bad_email: 'That does not look like an email address.', e_bad_link: 'That does not look like a web address.', e_bad_photo: 'That file will not open. Use a JPG, PNG or WebP photo.', e_too_big: 'That file is too big. Use one under 4 MB.', e_too_many: 'That is the most you can add here.', e_not_found: 'That has changed since you opened this page. Refresh and try again.',
  hello: 'Hello, *{name}*', door_h: 'Your website, *from your phone*', door_more: 'Scroll to see what you can do',
  t1_h: 'Change it yourself', t1_p: 'New timings, a new price, a better photo. Tap it on your own site and type.', t2_h: 'See how far it has come', t2_p: 'Every step from the plan to the finished site, with notes from Bipin.', t3_h: 'No surprises about money', t3_p: 'You see the price and say yes before any extra work starts.', t4_h: 'Nothing goes up by mistake', t4_p: 'Bipin checks every change before it goes on your site.',
  site_ok: 'Your website is working', site_down: 'Your website is not opening. Bipin has been told.', next: 'Next for you', clear: 'Nothing for you to do today', see: 'Have a look',
  p_needs: 'Needed from you', p_visits: 'Visitors', p_ask: 'Ask for more', c_fields: '{n} things you can change', c_fields_1: '1 thing you can change', ai_h: 'Say what to change', ai_eg: 'For example: we now close at 9 on Sundays', ai_go: 'Make the changes', ai_busy: 'Writing', ai_done: 'Changes filled in below: {n}. Read them, then press Send.', ai_none: 'Nothing was changed.', e_ai_limit: 'This month’s automatic changes are used up. You can still change things by hand.', e_ai_slow: 'Too many requests. Wait an hour, or change things by hand.', e_ai_down: 'The writing helper is not answering. Try again in a minute, or change it by hand.', e_ai_cannot: 'It could not do that one. Change it by hand, or ask Bipin.', c_waiting: '{n} waiting for Bipin', c_needs: '{n} things needed', c_needs_1: '1 thing needed', c_needs_0: 'Nothing needed right now', c_due: '{amount} to pay', c_ask: 'A new page, a form, an offer', needs_none: 'Bipin has everything. If something is missing, it shows here.',
  s_plan: 'Plan', s_design: 'Design', s_build: 'Build', s_review: 'Your check', s_live: 'Live', per_day: 'Visits each day', busiest: 'Busiest day: {date}, {n} visits', sent_short: 'Sent', built: 'Built and looked after by Bipin', built_more: 'See more of Bipin’s work',
  h_website: 'Your *website*', h_progress: 'How far it has *come*', h_needs: 'Bipin needs this *from you*', h_visits: 'Who *came by*', h_payments: 'Money, *in the open*', h_ask: 'Want something *new*?',
  say_home: 'Welcome back! Tap any place on the island to go there.', say_home_phone: 'Welcome back! Tap a card below to go there.', say_door: 'Sign in and I will walk you around your own website.', say_website: 'Tell me what to change. Bipin checks it before it goes up.', say_progress: 'Every step, from the plan to the finished site.', say_needs: 'One small thing from you keeps the work moving.', say_visits: 'Who came by lately. I keep watch.', say_payments: 'Every price before the work. No surprises.', say_check: 'Bipin reads every change. I only open the gate when he says yes.', say_ask: 'Have an idea? Plant it here and Bipin will price it.',
  e_bad_date: 'Pick both dates, with the end on or after the start.',
  offer_pick: 'Pick a banner', offer_text: 'What the banner says', offer_from: 'From', offer_until: 'Until', offer_to: 'to', offer_none: 'No offer on', offer_stop: 'Take the offer off',
  review_h: 'How was working with Bipin?', review_label: 'In your own words', review_show: 'Bipin may show this, with my name and business name, on his website', review_send: 'Send', review_waiting: 'Thank you. Bipin has your note.', review_approved: 'Thank you. Your note is on Bipin’s website.', review_declined: 'Thank you for your note.',
  wa: 'WhatsApp Bipin', wa_text: 'Hello Bipin, this is {name}.', ok_h: 'Bipin said *yes*', ok_before: 'Before', ok_after: 'Now',
  tour_next: 'Next', tour_skip: 'Skip', tour_done: 'Got it', tour_count: '{n} of {all}',
  launch_h: 'Your website is *live*', launch_p: 'It is on the internet for everyone. Tell your customers.', launch_share: 'Share the news', launch_text: '{name} now has a website: {url}', launch_card: 'is online',
  report_open: 'Make a picture of the last 30 days', report_h: 'The last 30 days', report_visits: 'visits', report_calls: 'calls and messages', report_changes: 'changes done', report_share: 'Share or save the picture', report_by: 'Looked after by Bipin',
  qr_open: 'Poster for your counter', qr_scan: 'Scan to see our website',
  install: 'Add to your phone', install_ios: 'To add this to your phone, tap Share, then Add to Home Screen.',
  eg_was: 'Open 9 am to 6 pm', eg_now: 'Open 9 am to 8 pm', eg_site: 'Marigold Tailors', eg_field: 'Opening hours', eg_bill: 'Booking form', eg_agreed: 'You said yes', eg_paid: 'Paid', eg_label: 'An example', main: 'Sections',
}

export type Word = keyof typeof en
export type T = (w: Word, more?: Record<string, string | number>) => string
export const t: T = (w, more = {}) => en[w].replace(/\{(\w+)\}/g, (_, k) => String(more[k] ?? ''))
export const wrong = (say: T, e: unknown) => {
  const k = `e_${(e as { code?: string })?.code}` as Word
  return say(k in en ? k : 'e_broken')
}

/** The message Bipin sends with a new code. */
export const loginMessage = (name: string, code: string, link: string) =>
  `Hello ${name}, your website dashboard is ready.\n\nOpen ${link}\nSign in with this phone number and this code: ${code}\n\nPlease keep the code to yourself.`
