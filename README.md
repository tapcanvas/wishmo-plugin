# Wishmo for Claude and ChatGPT

> **Not open yet.** Wishmo doesn't take connections from this plugin so far. This line goes when it does.

[Wishmo](https://wishmo.ai) is an app where people use and share small apps, called Projects. With this plugin your own Claude or ChatGPT builds and changes your Projects, and does tasks that a Project hands you. It uses your plan there.

## How it works

1. In Wishmo, say what you want and choose Claude or ChatGPT as the builder.
2. Wishmo opens the other app with your request and a short code.
3. Claude or ChatGPT writes the Project, has Wishmo check it, and puts it in.
4. You use it in Wishmo, on the web or on your iPhone.

You see every step in Wishmo. You can stop the work there at any time, and you can go back to the version before.

A Project can also hand you a task, such as sorting a list. Wishmo shows you all that goes out before you open it in Claude or ChatGPT, and the answer goes back into the Project.

## Install

You need a Wishmo account, and you must be 18 or older. The first time, your app opens a page of Wishmo that shows which program asks. Press Allow only if you started this yourself.

**Claude, on the web or as an app:** in Settings, under Connectors, add a custom connector with the name `Wishmo` and the address `https://api.wishmo.ai/mcp/plugin`.

**Claude Code:**

```
claude plugin marketplace add tapcanvas/wishmo-plugin
claude plugin install wishmo@wishmo
```

Then type `/mcp`, choose `wishmo` and sign in.

**Codex:**

```
codex plugin marketplace add tapcanvas/wishmo-plugin
codex plugin add wishmo@wishmo
codex mcp login wishmo
```

**ChatGPT, on the web:** in a Business workspace, only admins and owners can add it.

1. Open [chatgpt.com/plugins](https://chatgpt.com/plugins), select the plus button, then "Add custom MCP server".
2. Enter the name `Wishmo`. Under "Connection", enter the address `https://api.wishmo.ai/mcp/plugin`. For the authentication, choose OAuth.
3. Read the warning, tick "I understand and want to continue" and select "Create as a plugin".
4. Install the new plugin, then use it in a chat.

## What the other app gets

For building, it gets what you hand over, for one Project at a time: your request, the build notes, the files you attached for it, the code of that Project and pictures of its first screen. It does not get your chats, what is saved in the Project, or your other Projects.

For a task, it gets the task's text, its data and its files, as Wishmo showed them to you, and nothing else of the Project.

This goes to Anthropic or OpenAI under your own terms with that company. See Wishmo's [privacy policy](https://wishmo.ai/privacy-policy) and [terms](https://wishmo.ai/terms-of-service).

A code works only in your own account and only until the work has ended. To end the connection, open Wishmo's settings and remove the program under "Programs signed in".

## What is in here

| | |
|---|---|
| `.mcp.json` | The one connector: Wishmo's tools for a Project that you handed over |
| `skills/build-in-wishmo` | How the work goes, and its rules |
| `skills/do-a-wishmo-task` | How a task is done |
| `agents/builder.md` | For Claude Code: an agent that has only Wishmo's tools. It opens no files, runs no commands and reads no web pages |
| `agents/task.md` | The same for a task, with only the three tools that a task needs |
| `claude/hooks.json` | For Claude Code: when a task is answered, Claude Code tells Wishmo the task's code, the name of the model and its effort, so that you see in Wishmo what did it. It sends nothing else |
| `.claude-plugin`, `.codex-plugin`, `.agents` | What each app reads first |

The plugin runs no code on your computer. Its one hook is a call of Wishmo's own tool.

## Work on the plugin

```
node tools/check.mjs
claude plugin validate --strict --profile directory .
node tools/package-openai.mjs
```

The first compares the files with each other, the second is Claude Code's own check, and the third writes `dist/wishmo-openai.zip`.

## Help

[wishmo.ai/support](https://wishmo.ai/support) or support@wishmo.ai

MIT license, see [LICENSE](LICENSE).
