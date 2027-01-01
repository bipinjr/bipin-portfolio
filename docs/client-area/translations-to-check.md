# Translations to check

The Kannada, Hindi, Telugu and Tamil were written by machine. No fluent reader has seen them yet.
Everything is in [portal/client/words](../../portal/client/words), one file per language with the same 152 entries, so a fix is one line.

**Best way to check:** open the preview on a phone, pick the language, and go through every page once. Then look at the phrases below, which are the ones most likely to be wrong or to sound stiff.

## Wrong here costs money or trust: check first

| Entry | English | Kannada | Hindi | Telugu | Tamil |
|---|---|---|---|---|---|
| `price_yes` | Yes, go ahead | ಸರಿ, ಮುಂದುವರಿಸಿ | हाँ, शुरू करें | సరే, మొదలుపెట్టండి | சரி, தொடங்குங்கள் |
| `price_note` | Work starts after you say yes. You pay Bipin directly, not here. | ನೀವು ಸರಿ ಎಂದ ನಂತರ ಕೆಲಸ ಶುರುವಾಗುತ್ತದೆ. ಹಣವನ್ನು ಇಲ್ಲಿ ಅಲ್ಲ, ನೇರವಾಗಿ ಬಿಪಿನ್‌ಗೆ ಕೊಡಿ. | आपके हाँ कहने के बाद काम शुरू होगा। पैसे यहाँ नहीं, सीधे बिपिन को दें। | మీరు సరే అన్న తర్వాతే పని మొదలవుతుంది. డబ్బు ఇక్కడ కాదు, నేరుగా బిపిన్‌కు ఇవ్వండి. | நீங்கள் சரி சொன்ன பிறகே வேலை தொடங்கும். பணத்தை இங்கே அல்ல, நேரடியாக பிபினிடம் கொடுங்கள். |
| `waiting` | Waiting for Bipin | ಬಿಪಿನ್ ಒಪ್ಪಿಗೆಗಾಗಿ ಕಾಯುತ್ತಿದೆ | बिपिन की मंज़ूरी का इंतज़ार | బిపిన్ అనుమతి కోసం ఉంది | பிபின் அனுமதிக்காக உள்ளது |
| `declined` | Bipin said no | ಬಿಪಿನ್ ಬೇಡ ಎಂದಿದ್ದಾರೆ | बिपिन ने मना किया | బిపిన్ వద్దన్నారు | பிபின் வேண்டாம் என்றார் |

Also check the WhatsApp sign-in message for each language, at the bottom of [words.ts](../../portal/client/words.ts).

## May sound odd

| Entry | English | What to ask the reader |
|---|---|---|
| `p_visits` | Visitors | Hindi "देखने वाले" and Telugu "చూసినవారు" mean "those who looked". Tamil "வருகைகள்" means "visits". Is there a word shop owners really use? |
| `p_ask` | Ask for more | All four say "ask for something new". Is it polite enough, above all Tamil "புதிது கேள்"? |
| `send`, `signout` | Send to Bipin, Sign out | Tamil buttons use the short command form (அனுப்பு, வெளியேறு), and sentences use the polite form. Normal in apps, but is it right here? |
| `sent` | Sent. Bipin will look at it… | Tamil "அனுப்பியாச்சு" is spoken Tamil. Fine, or too casual? |
| `needs_h` | Bipin needs this from you | Telugu and Tamil say "these", the others say "this" |
| `built` | Built and looked after by Bipin | Word order differs in every language |
| `p_progress`, `progress` | Progress | Hindi and Telugu say "how far the work has reached" |
| `door_h` | Look after your website from your phone | The first line anyone reads |
| `s_plan` to `s_live` | The five stages | Short words with little context |

## Choices that apply everywhere

- **Bipin is spoken of respectfully,** as a client would speak of someone they hired: "बिपिन देखेंगे", "ಬಿಪಿನ್ ನೋಡುತ್ತಾರೆ", "బిపిన్ చూస్తారు", "பிபின் பார்ப்பார்". Hindi grammar gives this form a masculine ending. Bipin can say if a different form is wanted.
- **Everyday English words stay English in the local script:** website, photo, code, phone. Tamil uses "குறியீடு" for code and "தளம்" for site, because those are common in Tamil apps.
- **What Bipin and clients type is not translated.** That includes notes, prices' names and the names of things to edit. Bipin can write those in the client's language.
- **Numbers and dates** use ordinary digits, with month names in the chosen language.
