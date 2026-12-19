---
title: "Discord: Enabling Project Phoenix"
date: 2026-12-18
author: ["Ashwin Naren"]
tags: []
summary: "A quick guide on enabling the new Discord Rust Client"
---

This will probably be obsolete before I write a proper post, but Project Phoenix is being rolled out to Nitro users.
For us poors who don't pay, it's still on the device -- we only need to enable it.

> [!WARNING]
> Yes, this probably violates the TOS.

On Macs it is located in `$HOME/Library/Application Support/discord/phoenix-*/Discord.app`.
On Windows, I suspect it's in `%APPDATA%\discord\`..

## Enabling Phoenix

Launching Phoenix instantly redirects you to the legacy app. 

On Macs you can bypass this by creating `~/Library/Application Support/discord/launcher_settings.toml` (I'm guessing Windows and Linux have the same relative path) with the following contents:

```toml
distribution = "phoenix"
```

This points the launcher at Phoenix rather than the regular client.

## Disabling experiment check

Now Phoenix will open but kick you out unless your account has access.

If you're reading this post, it's a fair assumption that you very much do not have access.

![Discord denying you access](./access_denied.png)

To fix this, you can use a network interceptor of your choice; I went with Proxyman.

On Macs:
```sh
brew install --cask proxyman
```

You will want to install and trust the root CA and turn on SSL proxying for `gateway.discord.gg`. This is required for the script to see any traffic.

Go to `Tools -> Scripting` with the URL rule in the comments and select the options as specified in the comments.

```js
// Made for: Proxyman
// URL: ANY wss://gateway.discord.gg/*
// Select: "Use wildcard"
// Check: "Modify WebSocket Messages"

const PHOENIX_ACCESS_ID = 3746822912;

function onRequest(context, url, request) {
    if (request.host === "gateway.discord.gg") {
        delete request.queries["compress"];
    }
    return request;
}

function onWebsocket(context, url, request, response, message) {
    if (
        request.host !== "gateway.discord.gg" ||
        message.from !== "server" ||
        message.type !== "text"
    ) {
        return message;
    }

    let event;
    try {
        event = JSON.parse(message.data);
    } catch {
        return message;
    }

    if (event.op !== 0 || event.t !== "READY") {
        return message;
    }

    const accountId = event.d?.user?.id;
    const record =
        event.d?.apex_experiments?.assignments?.["1"]?.[accountId];

    if (!Array.isArray(record?.assignments)) {
        console.log("Phoenix override: account assignments not found");
        return message;
    }

    const existing = record.assignments.find(
        row => Array.isArray(row) && row[0] === PHOENIX_ACCESS_ID
    );

    if (existing) {
        existing[1] = 1;
    } else {
        record.assignments.push([PHOENIX_ACCESS_ID, 1]);
    }

    message.data = JSON.stringify(event);
    console.log("Phoenix override: applied to READY");
    return message;
}
```

Gist: https://gist.github.com/arihant2math/ee62893acd2ccc7b7cadee377b165e48

What this does:
- Disable zstd compression so we can mess with the messages
- Look for the "READY" event
- Push the assignment for Phoenix into the server event


The experiment ID was obtained by searching the binary with astra. If it changes in the future, it should be relatively easy to track down.

The wire format of a assignment list is:
```
[experiment_id, variant, flags, revision, tracked_variant?, config?]
```

The enabling variant is `1`.

![Discord Phoenix](./it_works.png)

## Limitations

- Proxyman will have to remain running every time your client connects.
- I only tested this on macOS.
