// Every word a client reads. Kannada and Hindi were written by machine and still need a read by someone fluent.

const en = {
  title: 'Your website', signin_h: 'Sign in to your website', signin_p: 'Use the phone number and code Bipin gave you.', phone: 'Phone number', code: 'Code', signin: 'Sign in', signing: 'Checking', lost: 'Lost your code? Message Bipin for a new one.', signout: 'Sign out', language: 'Language',
  demo: 'Preview with a made-up shop. Number {phone}, code {code}.', demo_fill: 'Fill it in',
  not_open: 'The client area is not open yet.', loading: 'Opening your dashboard', retry: 'Try again',
  home: 'Home', website: 'Website', payments: 'Payments', open_site: 'Open my website',
  needs_h: 'Bipin needs this from you', needs_answer: 'Your answer', needs_file: 'Add a photo or PDF', needs_send: 'Send', needs_sent: 'Sent. Bipin will check it.', needs_more: 'Add more',
  price_h: 'A price for you to check', price_yes: 'Yes, go ahead', price_no: 'No, thanks', price_note: 'Work starts after you say yes. You pay Bipin directly, not here.', price_sure: 'Say no to this price?', price_sure_p: 'Bipin will be told. You can ask again any time.', back: 'Go back',
  progress: 'Progress', stage_done: 'Done {date}', stage_doing: 'Happening now', updates: 'From Bipin', no_updates: 'No notes yet. Bipin writes here when something is ready to see.',
  visits_h: 'Last 30 days', visits: '{n} visits', enquiries: '{n} taps on call, WhatsApp, email or the form', visits_none: 'Visits show here once counting is set up on your site.',
  ask_h: 'Want something new?', ask_p: 'A new page, a booking form, an offer. Describe it and Bipin will reply with a price.', ask_label: 'What would you like?', ask_send: 'Ask Bipin', ask_new: 'Waiting for Bipin to reply', ask_quoted: 'Price sent, see the top of this page', ask_agreed: 'You said yes. Bipin is on it.', ask_declined: 'Not going ahead', ask_done: 'Done',
  tap_h: 'Edit on my website', tap_p: 'Open your site here and tap what you want to change.', list_h: 'Or pick from the list', list_only: 'What you can change', free: '{used} of {all} free changes used this month', free_over: 'You have used all {all} free changes this month. You can still send changes, and Bipin will reply with a price first.',
  no_fields: 'Bipin is still preparing your site. The things you can change will show here.', empty_value: 'Nothing here yet', photos_n: '{n} photos', rows_n: '{n} lines',
  draft: 'Not sent yet', waiting: 'Waiting for Bipin', going: 'Approved, going up now', live: 'On your site', declined: 'Bipin said no', priced: 'Needs your yes to a price',
  send_bar: '{n} ready to send', send_bar_1: '1 change ready to send', send: 'Send to Bipin', sent: 'Sent. Bipin will look at it before it goes on your site.',
  save: 'Save', saving: 'Saving', cancel: 'Cancel', close: 'Close', undo_draft: 'Throw this change away', take_back: 'Take this back', save_note: 'Nothing changes on your site until you send it and Bipin says yes.',
  choose_photo: 'Choose a photo', other_photo: 'Choose another photo', add_photo: 'Add a photo', uploading: 'Uploading', alt: 'What is in the photo?', alt_help: 'Read aloud to people who cannot see it', remove: 'Remove', up: 'Move up', add_line: 'Add a line', letters: '{n} of {max} letters',
  tap_hint: 'Tap anything with a dashed outline', tap_wait: 'Opening your site', tap_no: 'Your site is not ready for tapping yet. Use the list instead.', tap_list: 'Go to the list', list_after: 'This shows on your site after Bipin says yes.',
  owed: 'To pay', agreed: 'Agreed', paid: 'Paid', due: 'Due {date}', paid_on: 'Paid {date}', no_charges: 'Nothing to pay right now.', renewals: 'Renewals', renews: 'Renews {date}', pay_note: 'Pay Bipin by UPI or bank transfer, as you do now. It is marked paid here once it arrives.',
  e_wrong: 'That number and code do not match. Check both and try again.', e_locked: 'Too many tries. Wait 15 minutes, or ask Bipin for a new code.', e_offline: 'No internet connection. Check it and try again.', e_broken: 'Something went wrong here, not with you. Try again in a minute.', e_signed_out: 'You were signed out. Please sign in again.', e_empty: 'Write something first.', e_too_long: 'That is too long. Make it shorter.', e_bad_phone: 'That does not look like a phone number.', e_bad_email: 'That does not look like an email address.', e_bad_link: 'That does not look like a web address.', e_bad_photo: 'That file will not open. Use a JPG, PNG or WebP photo.', e_too_big: 'That file is too big. Use one under 4 MB.', e_too_many: 'That is the most you can add here.', e_not_found: 'That has changed since you opened this page. Refresh and try again.',
}
export type Word = keyof typeof en
type Words = Record<Word, string>

const kn: Words = {
  title: 'ನಿಮ್ಮ ವೆಬ್‌ಸೈಟ್', signin_h: 'ನಿಮ್ಮ ವೆಬ್‌ಸೈಟ್‌ಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ', signin_p: 'ಬಿಪಿನ್ ಕೊಟ್ಟ ಫೋನ್ ನಂಬರ್ ಮತ್ತು ಕೋಡ್ ಬಳಸಿ.', phone: 'ಫೋನ್ ನಂಬರ್', code: 'ಕೋಡ್', signin: 'ಸೈನ್ ಇನ್', signing: 'ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ', lost: 'ಕೋಡ್ ಕಳೆದುಹೋಯಿತೇ? ಬಿಪಿನ್‌ಗೆ ಮೆಸೇಜ್ ಮಾಡಿ, ಹೊಸದನ್ನು ಕೊಡುತ್ತಾರೆ.', signout: 'ಸೈನ್ ಔಟ್', language: 'ಭಾಷೆ',
  demo: 'ಇದು ಕಾಲ್ಪನಿಕ ಅಂಗಡಿಯ ಮಾದರಿ. ನಂಬರ್ {phone}, ಕೋಡ್ {code}.', demo_fill: 'ತುಂಬಿಸಿ',
  not_open: 'ಗ್ರಾಹಕರ ವಿಭಾಗ ಇನ್ನೂ ತೆರೆದಿಲ್ಲ.', loading: 'ನಿಮ್ಮ ಪುಟ ತೆರೆಯುತ್ತಿದೆ', retry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
  home: 'ಮುಖಪುಟ', website: 'ವೆಬ್‌ಸೈಟ್', payments: 'ಪಾವತಿ', open_site: 'ನನ್ನ ವೆಬ್‌ಸೈಟ್ ತೆರೆಯಿರಿ',
  needs_h: 'ಬಿಪಿನ್‌ಗೆ ನಿಮ್ಮಿಂದ ಇದು ಬೇಕು', needs_answer: 'ನಿಮ್ಮ ಉತ್ತರ', needs_file: 'ಫೋಟೋ ಅಥವಾ PDF ಸೇರಿಸಿ', needs_send: 'ಕಳುಹಿಸಿ', needs_sent: 'ಕಳುಹಿಸಲಾಗಿದೆ. ಬಿಪಿನ್ ನೋಡುತ್ತಾರೆ.', needs_more: 'ಇನ್ನಷ್ಟು ಸೇರಿಸಿ',
  price_h: 'ನೀವು ನೋಡಬೇಕಾದ ಬೆಲೆ', price_yes: 'ಸರಿ, ಮುಂದುವರಿಸಿ', price_no: 'ಬೇಡ', price_note: 'ನೀವು ಸರಿ ಎಂದ ನಂತರ ಕೆಲಸ ಶುರುವಾಗುತ್ತದೆ. ಹಣವನ್ನು ಇಲ್ಲಿ ಅಲ್ಲ, ನೇರವಾಗಿ ಬಿಪಿನ್‌ಗೆ ಕೊಡಿ.', price_sure: 'ಈ ಬೆಲೆ ಬೇಡವೇ?', price_sure_p: 'ಬಿಪಿನ್‌ಗೆ ತಿಳಿಸಲಾಗುತ್ತದೆ. ಯಾವಾಗ ಬೇಕಾದರೂ ಮತ್ತೆ ಕೇಳಬಹುದು.', back: 'ಹಿಂದೆ',
  progress: 'ಕೆಲಸದ ಪ್ರಗತಿ', stage_done: '{date} ರಂದು ಮುಗಿದಿದೆ', stage_doing: 'ಈಗ ನಡೆಯುತ್ತಿದೆ', updates: 'ಬಿಪಿನ್ ಅವರಿಂದ', no_updates: 'ಇನ್ನೂ ಏನೂ ಇಲ್ಲ. ನೋಡಲು ಏನಾದರೂ ಸಿದ್ಧವಾದಾಗ ಬಿಪಿನ್ ಇಲ್ಲಿ ಬರೆಯುತ್ತಾರೆ.',
  visits_h: 'ಕಳೆದ 30 ದಿನಗಳು', visits: '{n} ಭೇಟಿಗಳು', enquiries: 'ಕರೆ, WhatsApp, ಇಮೇಲ್ ಅಥವಾ ಫಾರ್ಮ್ ಮೇಲೆ {n} ಬಾರಿ ಒತ್ತಿದ್ದಾರೆ', visits_none: 'ನಿಮ್ಮ ಸೈಟ್‌ನಲ್ಲಿ ಎಣಿಕೆ ಶುರುವಾದ ಮೇಲೆ ಭೇಟಿಗಳು ಇಲ್ಲಿ ಕಾಣುತ್ತವೆ.',
  ask_h: 'ಹೊಸದೇನಾದರೂ ಬೇಕೇ?', ask_p: 'ಹೊಸ ಪುಟ, ಬುಕಿಂಗ್ ಫಾರ್ಮ್, ಆಫರ್. ಬರೆದು ಕಳುಹಿಸಿ, ಬಿಪಿನ್ ಬೆಲೆ ತಿಳಿಸುತ್ತಾರೆ.', ask_label: 'ನಿಮಗೆ ಏನು ಬೇಕು?', ask_send: 'ಬಿಪಿನ್‌ಗೆ ಕೇಳಿ', ask_new: 'ಬಿಪಿನ್ ಉತ್ತರಕ್ಕಾಗಿ ಕಾಯಲಾಗುತ್ತಿದೆ', ask_quoted: 'ಬೆಲೆ ಕಳುಹಿಸಲಾಗಿದೆ, ಈ ಪುಟದ ಮೇಲ್ಭಾಗ ನೋಡಿ', ask_agreed: 'ನೀವು ಸರಿ ಎಂದಿದ್ದೀರಿ. ಬಿಪಿನ್ ಮಾಡುತ್ತಿದ್ದಾರೆ.', ask_declined: 'ಮುಂದುವರಿಯುತ್ತಿಲ್ಲ', ask_done: 'ಮುಗಿದಿದೆ',
  tap_h: 'ನನ್ನ ವೆಬ್‌ಸೈಟ್‌ನಲ್ಲೇ ಬದಲಿಸಿ', tap_p: 'ನಿಮ್ಮ ಸೈಟ್ ಇಲ್ಲೇ ತೆರೆದು, ಬದಲಿಸಬೇಕಾದದ್ದನ್ನು ಒತ್ತಿ.', list_h: 'ಅಥವಾ ಪಟ್ಟಿಯಿಂದ ಆರಿಸಿ', list_only: 'ನೀವು ಬದಲಿಸಬಹುದಾದವು', free: 'ಈ ತಿಂಗಳ {all} ಉಚಿತ ಬದಲಾವಣೆಗಳಲ್ಲಿ {used} ಬಳಸಲಾಗಿದೆ', free_over: 'ಈ ತಿಂಗಳ {all} ಉಚಿತ ಬದಲಾವಣೆಗಳೂ ಮುಗಿದಿವೆ. ಆದರೂ ಕಳುಹಿಸಬಹುದು, ಬಿಪಿನ್ ಮೊದಲು ಬೆಲೆ ತಿಳಿಸುತ್ತಾರೆ.',
  no_fields: 'ಬಿಪಿನ್ ನಿಮ್ಮ ಸೈಟ್ ಸಿದ್ಧಪಡಿಸುತ್ತಿದ್ದಾರೆ. ಬದಲಿಸಬಹುದಾದವು ಇಲ್ಲಿ ಕಾಣುತ್ತವೆ.', empty_value: 'ಇನ್ನೂ ಏನೂ ಇಲ್ಲ', photos_n: '{n} ಫೋಟೋಗಳು', rows_n: '{n} ಸಾಲುಗಳು',
  draft: 'ಇನ್ನೂ ಕಳುಹಿಸಿಲ್ಲ', waiting: 'ಬಿಪಿನ್ ಒಪ್ಪಿಗೆಗಾಗಿ ಕಾಯುತ್ತಿದೆ', going: 'ಒಪ್ಪಿಗೆಯಾಗಿದೆ, ಸೈಟ್‌ಗೆ ಹೋಗುತ್ತಿದೆ', live: 'ನಿಮ್ಮ ಸೈಟ್‌ನಲ್ಲಿದೆ', declined: 'ಬಿಪಿನ್ ಬೇಡ ಎಂದಿದ್ದಾರೆ', priced: 'ಬೆಲೆಗೆ ನಿಮ್ಮ ಒಪ್ಪಿಗೆ ಬೇಕು',
  send_bar: '{n} ಬದಲಾವಣೆಗಳು ಸಿದ್ಧ', send_bar_1: '1 ಬದಲಾವಣೆ ಸಿದ್ಧ', send: 'ಬಿಪಿನ್‌ಗೆ ಕಳುಹಿಸಿ', sent: 'ಕಳುಹಿಸಲಾಗಿದೆ. ನಿಮ್ಮ ಸೈಟ್‌ಗೆ ಹೋಗುವ ಮೊದಲು ಬಿಪಿನ್ ನೋಡುತ್ತಾರೆ.',
  save: 'ಉಳಿಸಿ', saving: 'ಉಳಿಸಲಾಗುತ್ತಿದೆ', cancel: 'ರದ್ದು', close: 'ಮುಚ್ಚಿ', undo_draft: 'ಈ ಬದಲಾವಣೆ ತೆಗೆದುಹಾಕಿ', take_back: 'ಇದನ್ನು ಹಿಂಪಡೆಯಿರಿ', save_note: 'ನೀವು ಕಳುಹಿಸಿ, ಬಿಪಿನ್ ಒಪ್ಪುವವರೆಗೆ ಸೈಟ್‌ನಲ್ಲಿ ಏನೂ ಬದಲಾಗುವುದಿಲ್ಲ.',
  choose_photo: 'ಫೋಟೋ ಆರಿಸಿ', other_photo: 'ಬೇರೆ ಫೋಟೋ ಆರಿಸಿ', add_photo: 'ಫೋಟೋ ಸೇರಿಸಿ', uploading: 'ಅಪ್‌ಲೋಡ್ ಆಗುತ್ತಿದೆ', alt: 'ಫೋಟೋದಲ್ಲಿ ಏನಿದೆ?', alt_help: 'ನೋಡಲಾಗದವರಿಗೆ ಇದನ್ನು ಓದಿ ಹೇಳಲಾಗುತ್ತದೆ', remove: 'ತೆಗೆಯಿರಿ', up: 'ಮೇಲೆ ಸರಿಸಿ', add_line: 'ಸಾಲು ಸೇರಿಸಿ', letters: '{max} ರಲ್ಲಿ {n} ಅಕ್ಷರಗಳು',
  tap_hint: 'ಚುಕ್ಕಿ ಗೆರೆ ಇರುವುದನ್ನು ಒತ್ತಿ', tap_wait: 'ನಿಮ್ಮ ಸೈಟ್ ತೆರೆಯುತ್ತಿದೆ', tap_no: 'ನಿಮ್ಮ ಸೈಟ್ ಇದಕ್ಕೆ ಇನ್ನೂ ಸಿದ್ಧವಾಗಿಲ್ಲ. ಪಟ್ಟಿ ಬಳಸಿ.', tap_list: 'ಪಟ್ಟಿಗೆ ಹೋಗಿ', list_after: 'ಬಿಪಿನ್ ಒಪ್ಪಿದ ನಂತರ ಇದು ಸೈಟ್‌ನಲ್ಲಿ ಕಾಣುತ್ತದೆ.',
  owed: 'ಕೊಡಬೇಕಾದದ್ದು', agreed: 'ಒಪ್ಪಿದ್ದು', paid: 'ಪಾವತಿಸಿದ್ದು', due: '{date} ಒಳಗೆ', paid_on: '{date} ರಂದು ಪಾವತಿಸಲಾಗಿದೆ', no_charges: 'ಈಗ ಕೊಡಬೇಕಾದದ್ದು ಏನೂ ಇಲ್ಲ.', renewals: 'ನವೀಕರಣ', renews: '{date} ರಂದು ನವೀಕರಣ', pay_note: 'ಈಗಿನಂತೆ UPI ಅಥವಾ ಬ್ಯಾಂಕ್ ಮೂಲಕ ಬಿಪಿನ್‌ಗೆ ಪಾವತಿಸಿ. ಹಣ ಬಂದ ಮೇಲೆ ಅವರು ಇಲ್ಲಿ ಗುರುತಿಸುತ್ತಾರೆ.',
  e_wrong: 'ನಂಬರ್ ಮತ್ತು ಕೋಡ್ ಹೊಂದುತ್ತಿಲ್ಲ. ಎರಡನ್ನೂ ನೋಡಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.', e_locked: 'ಬಹಳ ಬಾರಿ ಪ್ರಯತ್ನಿಸಿದ್ದೀರಿ. 15 ನಿಮಿಷ ಕಾಯಿರಿ, ಅಥವಾ ಬಿಪಿನ್‌ಗೆ ಹೊಸ ಕೋಡ್ ಕೇಳಿ.', e_offline: 'ಇಂಟರ್ನೆಟ್ ಇಲ್ಲ. ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.', e_broken: 'ನಮ್ಮ ಕಡೆ ಏನೋ ತಪ್ಪಾಗಿದೆ. ಒಂದು ನಿಮಿಷದ ನಂತರ ಪ್ರಯತ್ನಿಸಿ.', e_signed_out: 'ನೀವು ಸೈನ್ ಔಟ್ ಆಗಿದ್ದೀರಿ. ಮತ್ತೆ ಸೈನ್ ಇನ್ ಮಾಡಿ.', e_empty: 'ಮೊದಲು ಏನಾದರೂ ಬರೆಯಿರಿ.', e_too_long: 'ಬಹಳ ಉದ್ದವಾಗಿದೆ. ಚಿಕ್ಕದಾಗಿಸಿ.', e_bad_phone: 'ಇದು ಫೋನ್ ನಂಬರ್‌ನಂತೆ ಕಾಣುತ್ತಿಲ್ಲ.', e_bad_email: 'ಇದು ಇಮೇಲ್ ವಿಳಾಸದಂತೆ ಕಾಣುತ್ತಿಲ್ಲ.', e_bad_link: 'ಇದು ವೆಬ್ ವಿಳಾಸದಂತೆ ಕಾಣುತ್ತಿಲ್ಲ.', e_bad_photo: 'ಈ ಫೈಲ್ ತೆರೆಯುತ್ತಿಲ್ಲ. JPG, PNG ಅಥವಾ WebP ಫೋಟೋ ಬಳಸಿ.', e_too_big: 'ಫೈಲ್ ಬಹಳ ದೊಡ್ಡದು. 4 MB ಗಿಂತ ಚಿಕ್ಕದನ್ನು ಬಳಸಿ.', e_too_many: 'ಇಲ್ಲಿ ಇದಕ್ಕಿಂತ ಹೆಚ್ಚು ಸೇರಿಸಲಾಗದು.', e_not_found: 'ನೀವು ಪುಟ ತೆರೆದ ಮೇಲೆ ಇದು ಬದಲಾಗಿದೆ. ರಿಫ್ರೆಶ್ ಮಾಡಿ ಪ್ರಯತ್ನಿಸಿ.',
}

const hi: Words = {
  title: 'आपकी वेबसाइट', signin_h: 'अपनी वेबसाइट में साइन इन करें', signin_p: 'बिपिन का दिया फ़ोन नंबर और कोड डालें।', phone: 'फ़ोन नंबर', code: 'कोड', signin: 'साइन इन', signing: 'जाँच हो रही है', lost: 'कोड खो गया? बिपिन को मैसेज करें, वे नया दे देंगे।', signout: 'साइन आउट', language: 'भाषा',
  demo: 'यह एक काल्पनिक दुकान का नमूना है। नंबर {phone}, कोड {code}।', demo_fill: 'भर दें',
  not_open: 'ग्राहकों का हिस्सा अभी खुला नहीं है।', loading: 'आपका पेज खुल रहा है', retry: 'फिर कोशिश करें',
  home: 'होम', website: 'वेबसाइट', payments: 'भुगतान', open_site: 'मेरी वेबसाइट खोलें',
  needs_h: 'बिपिन को आपसे यह चाहिए', needs_answer: 'आपका जवाब', needs_file: 'फ़ोटो या PDF जोड़ें', needs_send: 'भेजें', needs_sent: 'भेज दिया। बिपिन देख लेंगे।', needs_more: 'और जोड़ें',
  price_h: 'एक कीमत देख लीजिए', price_yes: 'हाँ, शुरू करें', price_no: 'नहीं, रहने दें', price_note: 'आपके हाँ कहने के बाद काम शुरू होगा। पैसे यहाँ नहीं, सीधे बिपिन को दें।', price_sure: 'इस कीमत को मना करें?', price_sure_p: 'बिपिन को बता दिया जाएगा। आप कभी भी दोबारा पूछ सकते हैं।', back: 'वापस',
  progress: 'काम कहाँ पहुँचा', stage_done: '{date} को पूरा', stage_doing: 'अभी चल रहा है', updates: 'बिपिन की ओर से', no_updates: 'अभी कुछ नहीं। जब कुछ देखने लायक तैयार होगा, बिपिन यहाँ लिखेंगे।',
  visits_h: 'पिछले 30 दिन', visits: '{n} बार साइट देखी गई', enquiries: 'कॉल, WhatsApp, ईमेल या फ़ॉर्म पर {n} बार टैप', visits_none: 'आपकी साइट पर गिनती शुरू होने के बाद आँकड़े यहाँ दिखेंगे।',
  ask_h: 'कुछ नया चाहिए?', ask_p: 'नया पेज, बुकिंग फ़ॉर्म, कोई ऑफ़र। लिखकर भेजें, बिपिन कीमत बताएँगे।', ask_label: 'आपको क्या चाहिए?', ask_send: 'बिपिन से पूछें', ask_new: 'बिपिन के जवाब का इंतज़ार', ask_quoted: 'कीमत भेज दी है, इस पेज में सबसे ऊपर देखें', ask_agreed: 'आपने हाँ कहा। बिपिन काम कर रहे हैं।', ask_declined: 'आगे नहीं बढ़ रहे', ask_done: 'पूरा हुआ',
  tap_h: 'अपनी वेबसाइट पर ही बदलें', tap_p: 'अपनी साइट यहीं खोलें और जो बदलना है उस पर टैप करें।', list_h: 'या सूची से चुनें', list_only: 'आप क्या बदल सकते हैं', free: 'इस महीने के {all} मुफ़्त बदलावों में से {used} हो चुके', free_over: 'इस महीने के सभी {all} मुफ़्त बदलाव हो चुके हैं। फिर भी भेज सकते हैं, बिपिन पहले कीमत बताएँगे।',
  no_fields: 'बिपिन आपकी साइट तैयार कर रहे हैं। जो आप बदल सकते हैं वह यहाँ दिखेगा।', empty_value: 'अभी कुछ नहीं', photos_n: '{n} फ़ोटो', rows_n: '{n} लाइनें',
  draft: 'अभी भेजा नहीं', waiting: 'बिपिन की मंज़ूरी का इंतज़ार', going: 'मंज़ूर, साइट पर जा रहा है', live: 'आपकी साइट पर है', declined: 'बिपिन ने मना किया', priced: 'कीमत पर आपकी हाँ चाहिए',
  send_bar: '{n} बदलाव भेजने को तैयार', send_bar_1: '1 बदलाव भेजने को तैयार', send: 'बिपिन को भेजें', sent: 'भेज दिया। साइट पर जाने से पहले बिपिन देखेंगे।',
  save: 'सेव करें', saving: 'सेव हो रहा है', cancel: 'रद्द करें', close: 'बंद करें', undo_draft: 'यह बदलाव हटाएँ', take_back: 'इसे वापस लें', save_note: 'जब तक आप भेजें और बिपिन हाँ कहें, साइट पर कुछ नहीं बदलता।',
  choose_photo: 'फ़ोटो चुनें', other_photo: 'दूसरी फ़ोटो चुनें', add_photo: 'फ़ोटो जोड़ें', uploading: 'अपलोड हो रही है', alt: 'फ़ोटो में क्या है?', alt_help: 'जो देख नहीं सकते उन्हें यह पढ़कर सुनाया जाता है', remove: 'हटाएँ', up: 'ऊपर करें', add_line: 'लाइन जोड़ें', letters: '{max} में से {n} अक्षर',
  tap_hint: 'बिंदीदार घेरे वाली चीज़ पर टैप करें', tap_wait: 'आपकी साइट खुल रही है', tap_no: 'आपकी साइट इसके लिए अभी तैयार नहीं है। सूची से बदलें।', tap_list: 'सूची पर जाएँ', list_after: 'बिपिन की हाँ के बाद यह साइट पर दिखेगा।',
  owed: 'बाकी', agreed: 'तय हुआ', paid: 'चुकाया', due: '{date} तक', paid_on: '{date} को चुकाया', no_charges: 'अभी कुछ देना नहीं है।', renewals: 'नवीनीकरण', renews: '{date} को नवीनीकरण', pay_note: 'जैसे अभी देते हैं, वैसे ही UPI या बैंक से बिपिन को दें। पैसे आने पर वे यहाँ दर्ज करेंगे।',
  e_wrong: 'नंबर और कोड मेल नहीं खाते। दोनों जाँचकर फिर कोशिश करें।', e_locked: 'बहुत बार कोशिश हुई। 15 मिनट रुकें या बिपिन से नया कोड लें।', e_offline: 'इंटरनेट नहीं है। जाँचकर फिर कोशिश करें।', e_broken: 'हमारी ओर कुछ गड़बड़ हुई। एक मिनट बाद फिर कोशिश करें।', e_signed_out: 'आप साइन आउट हो गए। फिर से साइन इन करें।', e_empty: 'पहले कुछ लिखें।', e_too_long: 'यह बहुत लंबा है। छोटा करें।', e_bad_phone: 'यह फ़ोन नंबर नहीं लगता।', e_bad_email: 'यह ईमेल पता नहीं लगता।', e_bad_link: 'यह वेब पता नहीं लगता।', e_bad_photo: 'यह फ़ाइल नहीं खुल रही। JPG, PNG या WebP फ़ोटो लें।', e_too_big: 'फ़ाइल बहुत बड़ी है। 4 MB से छोटी लें।', e_too_many: 'यहाँ इससे ज़्यादा नहीं जोड़ सकते।', e_not_found: 'पेज खोलने के बाद यह बदल गया है। रिफ़्रेश करके फिर कोशिश करें।',
}

export type Lang = 'en' | 'kn' | 'hi'
export const WORDS: Record<Lang, Words> = { en, kn, hi }
export const LANGS: [Lang, string][] = [['en', 'English'], ['kn', 'ಕನ್ನಡ'], ['hi', 'हिन्दी']]
export type T = (w: Word, more?: Record<string, string | number>) => string
export const speak = (lang: Lang): T => (w, more = {}) => WORDS[lang][w].replace(/\{(\w+)\}/g, (_, k) => String(more[k] ?? ''))
export const wrong = (t: T, e: unknown) => {
  const k = `e_${(e as { code?: string })?.code}` as Word
  return t(k in en ? k : 'e_broken')
}
/** The message Bipin sends with a new code. */
export const loginMessage = (lang: string, name: string, code: string, link: string) => ({
  kn: `ನಮಸ್ಕಾರ ${name}, ನಿಮ್ಮ ವೆಬ್‌ಸೈಟ್ ಪುಟ ಸಿದ್ಧವಾಗಿದೆ.\n\n${link} ತೆರೆಯಿರಿ\nಈ ಫೋನ್ ನಂಬರ್ ಮತ್ತು ಈ ಕೋಡ್ ಬಳಸಿ: ${code}\n\nಈ ಕೋಡ್ ಯಾರಿಗೂ ಕೊಡಬೇಡಿ.`,
  hi: `नमस्ते ${name}, आपकी वेबसाइट का पेज तैयार है।\n\n${link} खोलें\nयही फ़ोन नंबर और यह कोड डालें: ${code}\n\nयह कोड किसी को न दें।`,
}[lang] ?? `Hello ${name}, your website dashboard is ready.\n\nOpen ${link}\nSign in with this phone number and this code: ${code}\n\nPlease keep the code to yourself.`)
