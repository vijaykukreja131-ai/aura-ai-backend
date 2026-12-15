# AURA AI — Windows Desktop Agent (MVP)

This is the first safe desktop-control component for AURA AI.

## What it can do now
- Open Notepad, Calculator, Paint, File Explorer, Task Manager.
- Open YouTube, Google, Gmail, WhatsApp Web, ChatGPT, GitHub.
- Open a Google search for a supplied topic.

## What it deliberately cannot do yet
- Run arbitrary terminal/PowerShell commands.
- Read, edit, or delete files.
- Send messages, submit forms, or make payments.
- Control the mouse/keyboard across arbitrary apps.

## Run on Windows
1. Install Python 3 from https://www.python.org/downloads/ (enable "Add Python to PATH").
2. Open Command Prompt in this folder.
3. Run: `py agent.py`
4. Keep the window open while using the agent.
5. Health check in a browser: http://127.0.0.1:8765/health

## Example commands
- Notepad kholo
- Calculator kholo
- YouTube kholo
- Google par weather in Nagpur search karo

The service binds to 127.0.0.1 only, so it is not exposed to the internet.
This is a standalone first milestone. The next milestone is connecting AURA's authenticated chat UI to this local agent through a desktop wrapper, then adding confirmation-gated typing and file workflows.
