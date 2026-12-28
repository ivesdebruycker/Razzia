# Manager Accounts

By default everyone who knows `MANAGER_PASSWORD` shares the same quizzes, results and media. With accounts, each manager logs in with a username and password and only sees their own.

## Managing accounts

```bash
docker exec -it razzia node /app/users.mjs set alice     # add, or change the password
docker exec -it razzia node /app/users.mjs list
docker exec -it razzia node /app/users.mjs remove alice
```

Changes apply right away, without a restart. Usernames take 1 to 32 lowercase letters, digits, `-` or `_`. The login page shows the username field as soon as one account exists.

`MANAGER_PASSWORD` keeps working: leave the username empty. That login only sees the quizzes in the root of the `config` folder, not those of the accounts.

## Where the data lives

```
config/
  users.json             accounts, with hashed passwords (scrypt)
  quizz/ results/ media/ the MANAGER_PASSWORD login
  users/alice/quizz/
  users/alice/results/
  media/alice/
```

To hand an existing quiz to an account, move its file from `config/quizz/` to `config/users/<username>/quizz/`. Media files can stay where they are: the quiz keeps showing them.

## Good to know

- Uploaded media are private in the library only. Players have to load them, so anyone with the exact URL can open them.
- Removing an account closes its open sessions, and keeps its files. A changed password does not close them: they last up to 12 hours.
- Logging out gives up the control over a running game, so finish it first.
- The theme in `config/branding/` is shared by everyone.
- Login attempts are not rate limited. Use long passwords, or limit them in your reverse proxy.
