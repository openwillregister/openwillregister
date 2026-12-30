# Taking part

Everyone is welcome: people who have looked for a will, cryptographers, lawyers, designers and developers.

## Ways to help

- **Put it on your site** and tell us which part of [the guide](INSTALL.md) wasn't clear.
- **Point out a problem.** Open an issue. Plain words are fine.
- **Suggest a change to the standard.** Open an issue first, and say what goes wrong today and who it affects. Wording fixes can go straight to a pull request.
- **Review the algorithm.** Part 2 of [the standard](spec/1.0.md) hasn't been reviewed by a cryptographer. The shared salt and how hard the four answers are to guess matter most.
- **Answer a legal question.** The standard lists the open ones.
- **Write your own version** and tell us whether it opens cards made by this one.

## Rules

1. **Never post real details.** No real answers to the four questions, names, addresses or will references, in issues, code or tests. Use made-up people.
2. The standard says what an app must do, not how its screens look.
3. Nothing in the standard may depend on one company's service.
4. No firm can pay to appear, and no app may suggest one.
5. No analytics or other outside scripts in `register`. People type private answers there.

## Changing the code

Run both programs in `checks` before you open a pull request. GitHub runs them too. If your change alters the algorithm, it changes the standard too, so the worked example in `spec` and `checks/v.json` have to change with it.

## Versions

Cards can't be deleted, so the rules they were made with don't change. New rules go in a new version, which must still open version 1.0 cards.

## Licences

The code is published under the AGPL, version 3, and the standard under CC BY 4.0. By contributing, you agree to these terms:

1. Your work is published under the same licences as the rest of the project.
2. You also allow the project's owner to publish it, or license it to others, under different terms, including paid ones. This is permanent, worldwide and free of charge.
3. You wrote it yourself, or you have the right to contribute it on these terms.

You keep the copyright in your own work.

Say "I agree to the terms in CONTRIBUTING.md" in your first pull request.
