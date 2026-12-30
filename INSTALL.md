# Install Will Cards on your site

Version 1.0 beta, 30 December 2026

These instructions are for people, and for chatbots helping them. You download one folder, fill in one settings file, upload the folder and add three links.

Visitors to your site can then create a Will Card, manage their openers and unlock a card. A Will Card is a short, locked note that says where a will is. It follows the [Open Will Register standard](https://openwillregister.org/spec/1.0/), so a card made on your site can be opened on any other site that follows it.

You don't need a database, a plugin or an account. Everything runs in the visitor's own browser. Your site hands over the files and never receives anyone's answers or keys.

## Never do this

- **Never ask anyone for their four answers,** in a chat or anywhere else. The answers are the key to their card. People type them only into the page itself.
- **Don't make a card to test the page.** Every card is real, and nobody can delete it. The checks in step 7 don't need one.
- **Don't change the locking files.** Change only `settings.js` and `messages.js`.
- **Don't add anything to the folder that runs a script,** such as analytics, adverts or a chat box. People type private answers there.
- **Don't remove the Open Will Register line** at the foot of the page, the notice that a card is only a hint, or the warning that a card can't be deleted.
- **Don't suggest firms,** or take payment for listing them.

If you're a chatbot, also show the owner the finished settings and say where the folder will go before you put anything on a live site.

## 1. Ask the owner

| Question | If they don't know |
| --- | --- |
| What is the site's name and web address? | You need this one |
| Is there a logo? Where is the picture? | Show the name instead |
| Which three colours: background, main and accent? | Take them from the site's own design, or leave them empty |
| Which fonts does the site use? | Leave them empty |
| Where is the site's privacy page? | Leave it empty, but one is needed before launch (step 6) |
| What address should the page have? Settle this before launch (step 5) | `/will-card/`, or `/locked-will-card/` if you'll also have a guide page (step 6) |
| Which company hosts the site, and is it WordPress? | Look for a file manager in the hosting account |

## 2. Check that the site can have it

It needs two things: an address that starts with `https://`, and a way to upload a folder of files.

Many website builders don't let you upload a folder. If yours doesn't, you can still offer Will Cards with ordinary links:

| For | Link to |
| --- | --- |
| Someone who has made a will | `https://openwillregister.org/register/#create` |
| Someone managing their openers | `https://openwillregister.org/register/#invite` |
| Someone looking for a will | `https://openwillregister.org/register/#unlock` |

## 3. Get the code

Download [will-card.zip](https://github.com/openwillregister/openwillregister/releases/latest/download/will-card.zip) from GitHub and unzip it. You get one folder called `will-card`, ready to upload.

Use that file, not GitHub's green "Code" button. The button gives you the working files for developers.

To check that your copy is genuine, compare it with [the list of fingerprints](https://openwillregister.org/code/#compare).

## 4. Choose the look

Open `settings.js` in a plain text editor. Type between the quote marks, and leave a line empty to keep the page's own look.

| Setting | What it does | What you can put |
| --- | --- | --- |
| `siteName` | The name at the top left | Any words. If it's empty, the page shows your web address |
| `siteLink` | Where the name leads | A full address. If it's empty, it leads to your front page |
| `logo` | A picture instead of the name, shown 44 pixels high and up to 220 wide. It sits on the `background` colour | A picture on your own site: `logo.png` in this folder, or `/images/logo.svg` |
| `title` | The heading | Any words. If it's empty: "Will Cards" |
| `intro` | The text under the heading | One or two sentences |
| `privacy` | The privacy link at the foot | A full address |
| `colours` | `background` is behind the menu and heading, `main` is for buttons and links, `accent` marks the chosen menu item | All three, each as `#` and six characters |
| `fonts` | `text`, `bold` and `headings` | A font file on your own site (`.woff2`, `.woff`, `.ttf` or `.otf`), or the name of a font most devices have, such as `Georgia` |
| `links` | More links at the foot of the page | A list, as in the example |

- **Colours:** words on a colour turn black or white by themselves. If a button or link would be hard to read, the page darkens or lightens it. People whose device is in dark mode get a dark version.
- **Fonts:** the file must be on your own site, because the page refuses anything from elsewhere, including Google Fonts. If one file holds every weight, name it in both `text` and `bold`. Check that your font's licence allows it.
- **Logo:** use one that shows up on your background colour. A see-through PNG, 660 by 132 pixels, stays sharp.
- **Apostrophes:** use a curly one (’) inside the quote marks. A straight one (') ends the line early, and the page then ignores your settings.

A complete example:

```js
self.SETTINGS = {
  siteName: 'Example Advice Centre',
  siteLink: 'https://www.example.org/',
  logo: '/images/logo.svg',
  title: 'Say where your will is',
  intro: 'Leave a locked note that the people you choose can open, many years from now.',
  privacy: 'https://www.example.org/privacy/',
  colours: {
    background: '#12355b',
    main: '#1d6fa5',
    accent: '#f4c95d',
  },
  fonts: {
    text: '/fonts/lato-regular.woff2',
    bold: '/fonts/lato-bold.woff2',
    headings: 'Georgia',
  },
  links: [['Contact us', 'https://www.example.org/contact/']],
};
```

You can also change most of the page's wording in `messages.js`. Change only the words after each colon. The four questions and the warnings aren't in there, because every site has to use the same ones.

## 5. Upload the folder

**Choose the address before you launch,** because every invitation carries it. The folder's name becomes the address, so `will-card` appears at `yoursite.com/will-card/`. Rename the folder first if you want a different one, and don't use the address of a page you already have.

If you also want a page that explains Will Cards (step 6), give the two clearly different addresses, such as `/will-card/` for the guide and `/locked-will-card/` for the form.

- **WordPress:** open your hosting company's file manager and find the folder that holds `wp-content`. It's often called `public_html`. Put `will-card` next to `wp-content`, not inside it. WordPress itself isn't changed, and your theme and plugins don't load on this page. That keeps other scripts away from people's answers.
- **Other hosting:** put the folder where your site's front page is.
- **Hosts that publish a folder of files,** such as Netlify, Cloudflare Pages or GitHub Pages: add `will-card` to the folder you publish.

If you upload the zip and unpack it there, some hosts put one folder inside another. `index.html` must be directly inside `will-card`.

Some file managers hide the file called `.htaccess`. It adds extra protection on hosts that use it, so upload it too if you can see it.

## 6. Add the links

From your own pages or menu, link to each thing people can do:

| For | Link to |
| --- | --- |
| Someone who has made a will | `/will-card/#create` |
| Someone managing their openers | `/will-card/#invite` |
| Someone looking for a will | `/will-card/#unlock` |
| Someone who'd like paper cards to print | `/will-card/paper/` |

If you chose a different address, use that instead of `/will-card/`.

**Add a guide page if you can.** The form opens straight onto questions, which is a lot for a first-time visitor. A page of your own can explain it first, then link to Create, Manage and Unlock. It should cover:

- what a Will Card is, with a made-up example
- how it works
- that a card can't be deleted
- that it hasn't been independently reviewed
- how to choose between a locked card and a paper one

[Affairs in Hand](https://affairsinhand.com/will-card/) has an example. Its form is at [a separate address](https://affairsinhand.com/locked-will-card/).

**Credit the standard.** On the page that holds those links, please credit the standard, so people know what they're using:

> Will Cards follow the [Open Will Register](https://openwillregister.org/), a free, open standard for saying where a will is.

**Update your privacy page.** Add this, and change the words in square brackets.

> **Will Cards.** Your four answers are used on your own device to make a key, then cleared. We never receive or store them. Your Will Card is locked on your device, then written to Arweave, a public blockchain. Anyone can see that an entry exists and when it was written, but not what it says. Nobody can change or delete it, including us. If you're someone's opener, your reply is locked and written there too. Your browser remembers the names you give your openers and which invitations you sent. To remove that, clear this site's data in your browser. [Your hosting company] and the services that read and write the blockchain (upload.ardrive.io, turbo-gateway.com and ardrive.net) can see your internet address.

**Check your own promises.** If your site says that nothing people type is stored, add an exception for locked Will Cards.

You're responsible for your own site, including the privacy rules where you are.

## 7. Check that it works

Open `yoursite.com/will-card/` on a computer and on a phone. You're finished when all of these are true:

- [ ] The address starts with `https://`.
- [ ] Your name or logo is at the top, and it leads back to your site.
- [ ] The menu shows Create a Will Card, Manage openers and Unlock a Will Card, and each one opens.
- [ ] Your colours and fonts show, and everything is easy to read.
- [ ] Near the foot, under "The blockchain", it gives a number of locked boxes or says there are none. It doesn't say that it couldn't reach the blockchain.
- [ ] The privacy link goes to your own page.
- [ ] The Open Will Register line is at the foot.
- [ ] `/will-card/paper/` opens.
- [ ] Each link from your own pages goes to the right place.

**Optional: check the extra protection.** `worker.js` is the file that handles answers and keys. It has no code that sends anything. As a second safeguard, `.htaccess` tells the browser to stop that file contacting any address. Some hosts skip that rule. To check, run this with your own address:

```
curl -sI https://yoursite.com/will-card/worker.js
```

Look for a line that starts with `content-security-policy`. If it's missing, Will Cards still work, but without the second safeguard. To add it:

- **SiteGround:** in Site Tools, open Speed, then Caching, and switch off NGINX Direct Delivery for your site. It affects the whole site, so pictures and other files may load a little more slowly.
- **Other hosts:** ask them to send this header with `worker.js`:

```
Content-Security-Policy: default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'none'
```

## If something goes wrong

| What you see | What to do |
| --- | --- |
| "Page not found" | `index.html` isn't directly inside the folder, or the folder is in the wrong place |
| A plain page with no colours or menu | Some files didn't upload. Upload the whole folder again, including `fonts` and `paper` |
| None of your settings show | There's a mistake in `settings.js`, often a straight apostrophe or a missing comma. Compare it with the example |
| Your colours don't show | All three are needed, each as `#` and six characters |
| Your font doesn't show | The file isn't on the same web address as the page, or its name is spelled differently |
| It can't reach the blockchain | Try again later. If it never works, your host may add its own security rule (a Content-Security-Policy header). Allow the three services named in step 6 for this folder |
| A fingerprint doesn't match | The file was changed. Some hosts shrink or "optimise" files, so turn that off for this folder. Otherwise, download it again |

If you're still stuck, write to hello@openwillregister.org. Say what you see, and never include anyone's answers or where a will is.

## Updating it

Choose Watch, then Custom, then Releases on [GitHub](https://github.com/openwillregister/openwillregister) to hear about new versions. To update, download the new folder, copy your own `settings.js` and `messages.js` into it, and replace the old folder. Cards that have already been made aren't affected.

## Moving it later

Invitations that people have already sent lead to the old address, so keep it working. Everything after the `#` in a link, such as `#unlock` or the code in `#ask=`, stays in the browser and never reaches your server.

**If nothing else will use the old address,** redirect it. Browsers carry the part after the `#` to the new address by themselves. On hosting that uses `.htaccess`, add this line at the top of the file in your site's main folder, with your own two addresses:

```
Redirect 302 /will-card/ /locked-will-card/
```

**If another page will take over the old address,** don't redirect it. Put this script near the top of that page, with the form's new address:

```
<script>
if (/^#(create|invite|unlock|numbers|ask=.+)$/.test(location.hash)) {
  location.replace('/locked-will-card/' + location.hash);
}
</script>
```

That page then can't use those words for its own `#` links. Test it by opening the old address with `#unlock` on the end.

## Taking it down

Cards made on your site stay on the blockchain, and still open on any other site that follows the standard. But invitations people have already sent lead to your page. So send visitors to Open Will Register instead of just deleting the folder. Then those invitations still work.

On hosting that uses `.htaccess`, delete everything in `will-card` and put in one new `.htaccess` file with this line:

```
RedirectMatch 302 ^ https://openwillregister.org/register/
```

Test it by opening your old address.

## Licence and name

The code is free software under the [GNU Affero General Public License, version 3](https://www.gnu.org/licenses/agpl-3.0.html). You can use it on any site, including a business's. If you change any file other than `settings.js` and `messages.js`, you must offer your visitors your changed code.

While the other files are unchanged, you may call the page Will Cards and say that it follows the Open Will Register standard. Don't suggest that Open Will Register runs or approves your site.
