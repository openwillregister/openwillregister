# Open Will Register

When someone dies, their family can't always find the will. A Will Card says where it is, and it's locked so that only the people you choose can open it, each on their own, many years later. This is the free, open standard for Will Cards, with the code to add them to any website. Nobody has to run a service.

**This is version 1.0 beta.** Anyone can use it, and it hasn't been independently reviewed. Cards can't be deleted. The [list for version 2](spec/1.0.md#for-version-2) says what comes next.

## Put it on your site

1. Download [will-card.zip](https://github.com/openwillregister/openwillregister/releases/latest/download/will-card.zip) and unzip it.
2. Open `settings.js` and choose your site's name, logo, colours and fonts.
3. Upload the `will-card` folder, then link to it.

You don't need a database, a plugin or an account. It works beside WordPress. [INSTALL.md](INSTALL.md) has every step, and a chatbot can follow it too:

> Install Will Cards on my website. Follow the instructions at https://openwillregister.org/code/install.txt and start by asking me the questions in step 1.

You can also [read the standard](spec/1.0.md) or [use Will Cards on openwillregister.org](https://openwillregister.org).

## How it works

1. **Create a Will Card.** You say where the will is and answer four questions about your own life. The card doesn't name you or say what's in the will.
2. **Manage openers.** You send up to four people a link. They answer the same four questions about their own lives, each on their own device, and send nothing back. You sign in with your four answers, see who has replied and approve them. Your device then locks a copy of the card for each one.
3. **Unlock a Will Card.** Years later, any one of them answers the four questions again and the card opens.

There is no key to keep. The answers make the key on the person's own device, and neither the answers nor the key is stored or sent. The card is encrypted on that device, and only the locked copies are written to Arweave, a public blockchain.

## Why Arweave

A Will Card may have to wait 20 years or more before anyone needs it. Will Cards can wait that long because of [Arweave](https://arweave.org), and we're grateful to the people who built it.

Most blockchains are built to move money. Arweave is built to keep data. Its "blockweave" gives the people who run it a reason to look after old records as well as new ones: to earn rewards, they have to prove that they still hold data from the past.

That suits a Will Card well:

- **It's built to last.** Storage is paid for once, up front. The price is set to cover 20 copies for 200 years at today's costs.
- **Nobody has to keep a service running.** If this website closed, the cards would still be on Arweave, and any site that follows the standard could open them.
- **Anyone can read it,** free and without an account. The cards are locked, so only the people you choose can open them.

Arweave's [lightpaper](https://www.arweave.org/files/arweave-lightpaper.pdf) explains how it works. Thanks also to [ar.io](https://ar.io), whose free allowance for small records means that writing a Will Card costs nothing today.

## What's here

| Folder | What it holds |
| --- | --- |
| `spec` | The standard: the rules, the algorithm and a worked example |
| `register` | A web page that follows the standard. `worker.js` holds the algorithm, `app.js` the screens, `look.js` the colours and fonts, `settings.js` and `messages.js` the parts each site can change, and `chain.js` the reading and writing |
| `checks` | Two separate programs, in JavaScript and Python, that check the algorithm against the worked example |
| `INSTALL.md` | How to put it on a website, for people and chatbots |
| `build` | Scripts that rebuild `lib.js` from published encryption libraries, rebuild `stamp.js` from `stamp.c`, and make `will-card.zip` |

The page in `register` is the live version, so cards made with it go in the real register. To try it out, build the test version as shown below. It also writes to the real Arweave blockchain, but with its own salt and label, so test cards never mix with live ones. **Nothing written there can be deleted, so use made-up people only.**

## Try it

You need Node 20 or later, and Python 3.

```sh
node checks/check.mjs                                        # the page's own algorithm
pip install argon2-cffi cryptography kyber-py
python3 checks/check.py                                      # a separate version, with different libraries
python3 build/package.py test                                # the test version, in out/will-card
python3 -m http.server -d out/will-card                      # then open http://localhost:8000
```

Without the word `test`, `package.py` makes the live version, the same as the one on the [Releases page](https://github.com/openwillregister/openwillregister/releases). GitHub runs both check programs on every change.

## Write your own

You don't need this code. Any website, app or program that follows [the standard](spec/1.0.md) can open cards made by any other. Start with the worked example: if your program gets the same values, it's compatible.

## Take part

Read [CONTRIBUTING.md](CONTRIBUTING.md). To report a security problem, read [SECURITY.md](SECURITY.md).

## Limits

A card is a hint, not a will or a legal record. Finding nothing doesn't mean there is no will.

## Licence

- **The code** is free software under the [GNU Affero General Public License, version 3 only](LICENSE). If you change it and run it for other people, you must offer them your changed code. It comes with no warranty.
- **The standard**, in `spec`, is under [CC BY 4.0](spec/LICENSE). Credit "Open Will Register", link to the licence and say what you changed. You can write your own program from it under any licence you like.
- The bundled libraries and fonts keep their own licences, listed in [register/LICENSES.txt](register/LICENSES.txt).

## The name

If your copy is unchanged apart from `settings.js` and `messages.js`, you may call it Will Cards and say that it follows the Open Will Register standard. If you wrote your own program, you may say that it follows the standard once it opens the worked example. Don't use the names for a changed version of the standard, and don't suggest that Open Will Register runs or approves your service.

Copyright 2026 Open Will Register.
