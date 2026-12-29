// WORDS YOU CAN CHANGE
// Each line is a name, a colon and the words. Change only the words after the colon, and keep each one on a single line.
// If you delete a line, the page uses its own words. **Two stars** make bold. Keep {name} where you see it.
// Don't type a backtick (`) or the characters ${ anywhere below.
// The four questions, the warnings and the error messages aren't here, because the service depends on them.
self.MESSAGES = String.raw`

# THE OFF SWITCH. To stop new Will Cards, change "on" to "off" and save this file. Any card already made can still be unlocked.
# To start again, change it back to "on". Then reload the page and check it shows what you expect.
new-cards: on
paused-heading: New Will Cards are paused
paused-text: You can’t make a new card or answer an invitation at the moment. Any card already made can still be unlocked.

# Texts to copy. The page adds the link by itself.
copy-invitation: I’ve made a locked card that says where my will is. Would you be one of the people who can open it? Press the link and answer four questions about yourself. I won’t see your answers.
copy-answered: I’ve answered my four questions for your Will Card. Please sign in and approve me.
copy-approved: You’re approved. Please test my Will Card once by answering the same four questions.
copy-tested: I’ve tested your Will Card and it opened. We’re both finished.

# Create a Will Card
create-heading: Where is the will?
create-text: A Will Card says where to look. It never says whose will it is.
your-answers-heading: Your four answers
lock-button: Lock my Will Card
check-heading: Check it opens
check-text: Your Will Card is locked, and your answers have been cleared. Answer the four questions again to see it open.
check-button: Unlock my Will Card
works-heading: It opened
works-text: This was read back from the blockchain with your four answers. You’re the first person who can open it.
works-next: If only you can open it, nobody can find it after you. Next, invite the people who should.
tidy-heading: Your key will be made from exactly this:
tidy-note: Capitals, spaces and punctuation don’t matter. Every letter does.
go-openers-button: Go to your openers
invite-openers-button: Manage openers

# Manage openers and their status. {name} is what the creator calls that opener.
signin-heading: Sign in with your four answers
signin-text: Then you can invite openers, see who has answered and approve them. Use the answers you made your Will Card with. There’s no account or password, so this works on any device.
signin-button: Sign in
status-heading: Status of your openers
status-text: An opener can unlock your Will Card alone, with their own four answers. Send each one a link. When they’ve answered, you approve them here.
openers-limit: You can have up to four openers. You can’t swap one later, so keep a space spare for now.
look-button: Check for answers now
invite-button: Invite them
new-card-button: Make a new Will Card
signout-button: Sign out
status-approved: {name} can open your Will Card. Thank you, your part is done. Please let them know:
status-waiting: {name} hasn’t answered the four questions yet.
status-not-sent: Copy this and send it to {name}, by text, WhatsApp or email.
status-found: {name} was invited from another device, and has answered the four questions. If you’ve approved them there, there’s nothing more to do. If not, approve them to finish. Once approved, they can always open your card, and you can’t replace them.
name-label: Who is this?
name-button: Save the name
approve-button: Approve {name}
hide-message-button: Hide the message
show-message-button: Show the message again
cancel-button: Cancel this invitation

# What an invited person sees
cut-link-heading: That link isn’t complete
cut-link-text: Ask the person who invited you to send it again.
answered-heading: This link has been answered
answered-text: If that was you, you’re finished. Once the person who asked has approved you, you can test that their card opens.
asked-heading: Someone trusts you to find their will
asked-text: They’ve made a locked Will Card that says where their will is. They’d like you to be able to open it, perhaps many years from now. It’s fine to say no: just close this page.
finished-button: I’m finished
thanks-heading: Thank you. Your part is done.
thanks-tell: Please let the person who asked you know. They can’t finish until they’ve approved you.
thanks-later: When the time comes, go to this website, choose **Unlock a Will Card** and answer the same four questions. Your answers have been cleared from this page.

# Unlock a Will Card
unlock-heading: Unlock a Will Card
unlock-text: Answer four questions about yourself. If someone made you an opener, or the card is your own, your answers open it.
unlock-unsure: If you’re unsure of one, add every answer it might be. Each combination is tried.
unlock-tidy-heading: We’ll try what you typed:
unlock-button: Unlock
another-button: Add another possible answer
see-openers-button: See your openers
tested-thanks: Is this a test for the person who asked you? Thank you, your part is done. Please let them know:

# Everywhere
beta-line: This is a beta.
beta-paper: Keep a paper Will Card as well.
feedback-heading: Help make this better
feedback-text: Was anything confusing, or did something not work? This service gets better with your help.
feedback-button: Copy the address
feedback-copied: Copied. Paste it into a new email.
numbers-heading: How many people use it?
numbers-text: Anyone can count the entries on a public blockchain, with no tracking. These are counted from it now.
copy-button: Copy this text
copied-button: Copied
copied-note: Paste it into a message to them, then come back here.
`;
