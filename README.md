# Open Will Register

An open standard for leaving a locked note that says where your will is. The people you choose can each open it, on their own, many years later. Anyone can use the standard, and nobody has to run a service.

**This is a draft, version 0.1. Don't use it with real people's details.** A cryptographer and a lawyer still have to review it.

- [Read the standard](spec/0.1.md)
- [See the website](https://openwillregister.org)

## How it works

1. **Create a Will Card.** You say where the will is and answer four questions about your own life. The card doesn't name you or say what's in the will.
2. **Invite openers.** You send up to four people a link. They answer the same four questions about their own lives, each on their own device, and send nothing back. You sign in with your four answers, see who has replied and approve them. Your device then locks a copy of the card for each one.
3. **Unlock a Will Card.** Years later, any one of them answers the four questions again and the card opens.

There is no key to keep. The answers make the key on the person's own device, and neither the answers nor the key is stored or sent. The locked copies are written to a public blockchain.

## What's here

| Folder | What it holds |
| --- | --- |
| `spec` | The standard: the rules, the algorithm and a worked example |
| `register` | A web page that follows the standard. `worker.js` holds the algorithm, `app.js` the screens, `messages.js` the wording you can change, and `chain.js` the reading and writing |
| `checks` | Two separate programs, in JavaScript and Python, that check the algorithm against the worked example |
| `build` | Scripts that rebuild `lib.js` from published encryption libraries, rebuild `stamp.js` from `stamp.c`, and prepare the folder for a website |

The page is in test mode. It writes to the real Arweave blockchain with its own salt and label, so test cards never mix with live ones. **Nothing written there can be deleted, so use made-up people only.**

## Try it

You need Node 20 or later, and Python 3.

```sh
node checks/check.mjs                                        # the page's own algorithm
pip install argon2-cffi cryptography kyber-py
python3 checks/check.py                                      # a separate version, with different libraries
python3 build/package.py                                     # the folder for a website, in out/register
python3 -m http.server -d out/register                       # then open http://localhost:8000
```

## Write your own

You don't need this code. Any website, app or program that follows [the standard](spec/0.1.md) can open cards made by any other. Start with the worked example: if your program gets the same values, it's compatible.

## Take part

Read [CONTRIBUTING.md](CONTRIBUTING.md). To report a security problem, read [SECURITY.md](SECURITY.md).

## Limits

A card is a hint, not a will or a legal record. Finding nothing doesn't mean there is no will.

## Licence

- **The code** is free software under the [GNU Affero General Public License, version 3 only](LICENSE). If you change it and run it for other people, you must offer them your changed code. It comes with no warranty.
- **The standard**, in `spec`, is under [CC BY 4.0](spec/LICENSE). Credit "Open Will Register", link to the licence and say what you changed. You can write your own program from it under any licence you like.
- The bundled libraries and fonts keep their own licences, listed in [register/LICENSES.txt](register/LICENSES.txt).

These licences don't give permission to use the name Open Will Register for a changed version or for a service.

Copyright 2026 Open Will Register.
