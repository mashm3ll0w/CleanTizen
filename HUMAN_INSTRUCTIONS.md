# CleanFrame by hand: a complete setup guide

This guide takes you from a fresh Mac to CleanFrame running on your Samsung TV, with no AI assistant. It follows the exact route that worked on a 2024 Samsung Q60D (QA65Q60DAUXKE, Tizen 9.0) on 2 December 2026. Other Samsung TVs running Tizen 5.0 or later should work the same way, but menu names can differ.

**Use at your own risk.** Steps 1 to 9 only install an ordinary developer app, which you can remove at any time. Nothing here changes your TV's Home button or system settings, apart from the optional Samsung startup toggle in step 10.

Throughout this guide, replace anything in `<ANGLE_BRACKETS>` with your own value, for example `<TV_IP>` becomes `192.168.1.50`. Keep these values private: write them in a private note, not in a shared copy of this file.

| Placeholder | What it is | Where you get it |
| --- | --- | --- |
| `<TV_IP>` | Your TV's local network address | Step 4 |
| `<MAC_IP>` | Your Mac's local network address | Step 4 |
| `<PROFILE_NAME>` | Your certificate profile name, for example `CleanFrameMyTV` | Step 6 (you choose it) |
| `<PACKAGE_ID>` | A 10-character ID the SDK generates, for example `AbC12dEf34` | Step 7 |
| `<APP_ID>` | `<PACKAGE_ID>.CleanFrame` | Step 7 |

---

## What you need

- A Mac (Apple Silicon or Intel). The signing tools in this repo work on macOS and Linux; Windows needs changes and is not covered here.
- Your Samsung TV, its normal remote, and the TV and Mac on the **same home network**.
- A free Samsung account (for the signing certificates).
- About 1 to 2 hours the first time. Most of it is downloads.

---

## Step 1: Install the developer tools on your Mac

Open **Terminal** (Applications → Utilities → Terminal). Type or paste each command and press Return.

### 1.1 Xcode command-line tools (includes Git)

```sh
xcode-select --install
```

Click **Install** in the window that appears. If it says the tools are already installed, carry on.

### 1.2 Node.js 24 with nvm

CleanFrame needs Node.js 22.13+ or 24+. nvm lets you install it without admin rights.

```sh
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.41.0/install.sh | bash
```

**Close Terminal and open it again**, then:

```sh
nvm install 24
nvm alias default 24
node -v      # should print v24.something
npm -v
```

### 1.3 Python 3.10+ with uv

macOS ships Python 3.9, which is too old.

```sh
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Close and reopen Terminal, then:

```sh
uv python install 3.12 --default
python3 --version    # should print Python 3.12.x
```

If `python3 --version` still shows 3.9, make sure `~/.local/bin` comes before `/usr/bin` in your PATH. Add this line to the end of `~/.zshrc`, then reopen Terminal:

```sh
export PATH="$HOME/.local/bin:$PATH"
```

### 1.4 Tizen Studio and Samsung's TV extensions

1. Download **Tizen Studio** (the version with IDE) for macOS from <https://developer.tizen.org/development/tizen-studio/download>.
2. Install it to your home folder, so it ends up at `~/tizen-studio`. This guide assumes that path.
3. Open **Package Manager** (`~/tizen-studio/package-manager/package-manager.app`).
4. On the **Main SDK** tab, install **Tizen SDK tools** if it isn't already.
5. On the **Extension SDK** tab, install both:
   - **TV Extensions** (the latest version; it includes the Tizen TV platform files)
   - **Samsung Certificate Extension**
6. Wait for both to say **Installed**. Restart Package Manager if it asks.

Check from Terminal:

```sh
~/tizen-studio/tools/sdb version
~/tizen-studio/tools/ide/bin/tizen version
```

Both should print a version number.

---

## Step 2: Get the code and try it in your browser

```sh
mkdir -p ~/Projects && cd ~/Projects
git clone <REPOSITORY_URL> CleanTizen
cd CleanTizen
npm ci
npx playwright install chromium
```

Replace `<REPOSITORY_URL>` with the GitHub address of the copy you are using.

Start the preview:

```sh
npm run dev:public
```

Open <http://localhost:4795/home/> in your browser. Use the **arrow keys**, **Enter** and **Escape** as the remote. Opening an app only shows a message, because launching apps needs the TV. Press **Control-C** in Terminal to stop the preview.

### Run the checks

These never contact the TV.

```sh
npm run check
npm run check:tools
CLEANFRAME_PUBLIC_FONTS=1 npm run check:browser
```

Each should finish with no failures. The browser check takes several minutes and writes a report to `.local/qa/checks.json`.

---

## Step 3: Enable Developer Mode on the TV

You need your Mac's address for this, so find it first.

### 3.1 Find your Mac's address (`<MAC_IP>`)

Open **System Settings → Wi-Fi** (or **Network**), click **Details…** next to your network, and read **IP address**. Or in Terminal:

```sh
ipconfig getifaddr en0
```

**Turn off any VPN** before you continue. A VPN can give your Mac a different address, and the TV won't be able to reach it.

### 3.2 Turn on Developer Mode

1. On the TV, press **Home** and open **Apps**.
2. Open **App Settings**. On some TVs it's a gear icon on the Apps screen.
3. Press the remote's **123** button to bring up the on-screen number pad. On Samsung Smart Remotes, keep pressing it until the numbers appear.
4. Enter **1 2 3 4 5**. A **Developer Mode** box appears. There is no text box and no keyboard: you must use the number pad.
5. Set **Developer Mode** to **On**.
6. In **Host PC IP**, enter `<MAC_IP>`: your **Mac's** address, not the TV's.
7. Select **OK**, then restart the TV when it asks.
8. Reopen **Apps**. It should say **Developer Mode** at the top.

If the connection in step 5 is later refused, the restart wasn't enough on some TVs: switch the TV **off at the wall**, wait 10 seconds, and switch it back on.

---

## Step 4: Find your TV's details

1. On the TV, open **Settings → Support → About This TV**. Note the **Model Code** and **Software Version** in your private note.
2. Open **Settings → General & Privacy → Network → Network Status** (or **IP Settings**) and note the TV's **IP address**. This is `<TV_IP>`.

Tip: in your router's settings, reserve these addresses for the TV and Mac so they don't change. If either address changes later, update Developer Mode (step 3.2) and `.local/device.json` (step 8).

---

## Step 5: Connect your Mac to the TV

```sh
~/tizen-studio/tools/sdb connect <TV_IP>:26101
~/tizen-studio/tools/sdb devices
```

You should see `connected to <TV_IP>:26101`, and `devices` should list your TV's model code.

Check it is real (read-only):

```sh
~/tizen-studio/tools/sdb -s <TV_IP>:26101 capability | grep -E "platform_version|cpu_arch"
~/tizen-studio/tools/sdb -s <TV_IP>:26101 shell 0 applist > ~/Desktop/tv-apps.txt
```

`platform_version` should be 5.0 or higher. `tv-apps.txt` is the list of apps on your TV with their **launch IDs**, which you need if you add apps to the dock in code.

**If the connection is refused:** check both IP addresses, turn off any VPN, make sure both devices are on the same network, and do the wall power cycle from step 3.2. A port check alone is not enough: `sdb devices` must list the TV.

---

## Step 6: Create your signing certificates

Samsung TVs only install apps signed with certificates that name **your TV**. Keep the TV connected from step 5 so the tools can find its device ID.

1. Open **Certificate Manager**: `~/tizen-studio/tools/certificate-manager/certificate-manager.app`.
2. Click **+**. Choose **Samsung**, then **TV**. If **Samsung** isn't offered, restart Certificate Manager; if it's still missing, the Samsung Certificate Extension from step 1.4 isn't installed.
3. Enter a profile name, `<PROFILE_NAME>`, for example `CleanFrameMyTV`.
4. **Author certificate:** choose **Create a new author certificate**. Enter your name and a password. Sign in to your Samsung account when the browser window opens. Finish.
5. **Distributor certificate:** choose the **Public** privilege level. On the device ID screen, your connected TV should appear; select it. If it doesn't, find **Unique Device ID** on the TV (Settings → Support → About This TV, or Contact Samsung) and type it in exactly.
6. Finish. The profile should show **both** an author and a distributor certificate.

The certificates are saved in `~/SamsungCertificate/<PROFILE_NAME>/`.

### Protect and back up your certificates

```sh
chmod 600 ~/SamsungCertificate/<PROFILE_NAME>/*.p12 ~/SamsungCertificate/<PROFILE_NAME>/*.pri
```

**Back up the whole `~/SamsungCertificate/<PROFILE_NAME>/` folder and its password somewhere safe** (an encrypted drive or password manager). Without the author certificate, you can't update the installed app later: you'd have to install it again as a new app and lose its saved settings. The certificates expire after about a year; renew them in Certificate Manager.

---

## Step 7: Create your own app identity

Every installed app needs a unique identity. **Don't reuse anyone else's.** Let the Tizen tools generate one:

```sh
cd ~/Projects/CleanTizen
mkdir -p .local
~/tizen-studio/tools/ide/bin/tizen create web-project -p tv-samsung-9.0 -t BasicEmptyProject -n CleanFrame -- "$PWD/.local/identity-project"
grep "tizen:application" .local/identity-project/CleanFrame/config.xml
```

If `tv-samsung-9.0` isn't accepted, list the options with `~/tizen-studio/tools/ide/bin/tizen list web-project` and use a `tv-samsung-` profile from it.

The last command prints a line like:

```xml
<tizen:application id="AbC12dEf34.CleanFrame" package="AbC12dEf34" required_version="2.3"/>
```

Here `package` is your `<PACKAGE_ID>` and `id` is your `<APP_ID>`. Note both. Keep using the same identity for every future update.

---

## Step 8: Tell the build tools about your setup

The `.local/` folder is ignored by Git, so these files stay private.

### 8.1 Signing settings

Create `.local/signing.json`:

```sh
cat > .local/signing.json <<'EOF'
{
  "sdk_path": "~/tizen-studio",
  "profile": "<PROFILE_NAME>",
  "package_id": "<PACKAGE_ID>",
  "app_id": "<APP_ID>",
  "password_file": null
}
EOF
```

Then open `.local/signing.json` in a text editor and replace the three placeholders with your real values.

`"password_file": null` uses the password Certificate Manager already saved. Leave it like that unless signing later fails with a password-prompt error.

### 8.2 TV address

```sh
printf '{"host": "<TV_IP>"}\n' > .local/device.json
```

Again, replace `<TV_IP>` with the real address (inside the quotes).

---

## Step 9: Build, install and run on the TV

### 9.1 Build and sign

```sh
npm run package
```

It should end with `Signed widget created: …/dist/CleanFrame.wgt`. Check that the package uses your identity:

```sh
unzip -p dist/CleanFrame.wgt config.xml | grep "tizen:application"
```

The `id` and `package` must match `.local/signing.json`.

### 9.2 Install

Make sure the TV is on and connected (step 5), then:

```sh
npm run tv:install
```

You should see `install completed`, then `CleanFrame installation confirmed`.

### 9.3 Launch

This takes over the TV screen:

```sh
npm run tv:launch
```

CleanFrame appears on the TV. Check that the arrow keys move the highlight, OK opens things, and Back closes panels. From now on, you can also open **CleanFrame** from the TV's **Apps** list without the Mac.

### 9.4 Set up your dock

On the TV, open **Settings → Apps on Home** in CleanFrame. Remove apps you don't have, add the ones you want and reorder them. Your choices are saved on the TV and survive updates.

---

## Step 10 (optional): Open CleanFrame when the TV turns on

Samsung can't pin a specific app to power-on, but it can resume the **last app you used**:

1. Press **Home**, then open **Settings → All Settings → General & Privacy → Start Screen Options** (names vary; look for **Start Screen** or **Power On**).
2. Set **Start with Smart Hub Home** to **Off**.
3. Set **Autorun Last App** to **On**.
4. Test: open CleanFrame, turn the TV off, wait a few seconds, turn it on.

If CleanFrame was the last app you used, it comes back. If you finish on Netflix, the TV resumes Netflix. To undo this, switch the two toggles back.

**About the physical Home button:** making it open CleanFrame needs an undocumented, firmware-specific change that this repo only supports on one particular Frame TV. On other TVs it can break the normal Home button and power-on. This guide deliberately doesn't cover it; read `docs/agent-tv-setup-guide.md` and `scripts/native-home/README.md` to understand the risks before considering it.

---

## Making changes and updating the TV

After editing anything in `app/`:

```sh
npm run check
CLEANFRAME_PUBLIC_FONTS=1 npm run check:browser
npm run package
npm run tv:install
npm run tv:launch
```

Because you use the same identity and author certificate, each install updates the app in place and keeps your saved settings.

Commit your work with Git as you go:

```sh
git switch -c my-change        # once, before your first edit
git add -A
git commit -m "Describe the change"
```

### Common customisations

| To change | Edit |
| --- | --- |
| Show or hide the Art Mode button (only The Frame has Art Mode) | `SHOW_ART_MODE` in `app/main.js` |
| Apps on Home for a fresh install | `DEFAULT_HOME` in `app/main.js`. Existing installs keep their saved dock; use the on-TV editor instead. |
| Built-in app launch IDs | `PRIMARY_APPS` in `app/main.js` and `IDS` in `app/device.js`, using IDs from `tv-apps.txt` |
| The date format under the clock | `dateText` in `app/main.js` |
| The app's icon in the TV's Apps row | `scripts/app-icon.html`, then regenerate it. See "Change the app icon" below. |
| Wallpapers | Follow `docs/assets.md`. In short: add the file to `PERSONAL` in `scripts/prepare-wallpapers.py`, run `uv run --no-project --with pillow python scripts/prepare-wallpapers.py <PHOTO_FOLDER> --ids <ID>`, copy the results into `app/assets/wallpapers/`, add entries to `SOURCES.json` and `catalog.js`, run `node scripts/build-materials.mjs <ID>`, and copy those results into place. |

**Images you don't have the rights to** (most downloaded wallpapers) must not go into a public copy of this repo. Don't push them to a public GitHub fork.

### Change the app icon

The icon the TV shows in its Apps row is `app/icon.png`, declared in `app/config.xml`. It is the word **CleanFrame** in the app's own font (Manrope) on a dark background, made from a small HTML page so it's easy to edit.

1. Open `scripts/app-icon.html` in a text editor. You can change:
   - the background colour: `background: #242722`
   - the text colour: `color: #e2e5d4`
   - the text size: `font-size: 38px`
   - the wording: the two `<span>` texts, `Clean` and `Frame`
2. Regenerate the PNG:

   ```sh
   node scripts/build-app-icon.mjs
   ```

   It prints `Wrote app/icon.png` and the title's width. It refuses to write the file if the font didn't load or the text is too wide; make the text shorter or the `font-size` smaller and run it again.
3. Open `app/icon.png` to check it (in Finder, select it and press Space).
4. Build, install and launch as usual:

   ```sh
   npm run check
   npm run package
   npm run tv:install
   npm run tv:launch
   ```

5. Look at the TV's **Apps** row. If it still shows the old icon, turn the TV off and on again to clear Samsung's icon cache.

Tips:

- **Keep it 256 x 256 pixels.** That size is known to display correctly. A 512-pixel, picture-style version looked like a broken-image symbol on the reference TV; it's not known whether the size or the design caused that, so avoid both.
- **Avoid picture-style icons** such as a frame around a landscape. They look like the standard "image not found" symbol. Plain text or a simple shape works best.
- To use your own image instead, save a 256 x 256 PNG as `app/icon.png` and skip steps 1 to 2.

---

## Troubleshooting

| Problem | What to try |
| --- | --- |
| `sdb connect` refused or times out | Same network? VPN off? Is `<MAC_IP>` in Developer Mode still your Mac's address? Switch the TV off at the wall for 10 seconds. |
| `sdb devices` shows nothing after the TV was in standby | Run `sdb connect` again. Some TVs need a wall power cycle after deep standby. |
| Certificate Manager has no **Samsung** option | Install the **Samsung Certificate Extension** in Package Manager (step 1.4), then restart Certificate Manager. |
| `npm run package` fails with a password-prompt error | Open Certificate Manager, select your profile and re-enter the certificate passwords so they're saved. Or create a password file as described in `docs/development.md`. |
| Install fails with a signature or certificate error | The distributor certificate must include **this** TV's device ID. Recreate the distributor certificate with the TV connected. |
| `npm run tv:install` complains about identity | `package_id` and `app_id` in `.local/signing.json` must match each other and the generated project from step 7. |
| `python3` is still 3.9 | Put `~/.local/bin` first in your PATH (step 1.3). |
| `node` or `npm` not found in a new Terminal | Run `nvm use 24`, or `nvm alias default 24` once. |
| The TV's IP address changed | Update `.local/device.json`, then run `sdb connect` with the new address. If your Mac's address changed, update Host PC IP in Developer Mode too. |
| The Apps row still shows the old icon after an install | Turn the TV off and on again; Samsung caches app icons. |
| The Apps row shows a broken-image symbol for CleanFrame | Make sure `app/icon.png` is a 256 x 256 PNG and isn't a picture-style image, then package and install again. See "Change the app icon". |

## Removing CleanFrame

On the TV, open **Apps**, select **CleanFrame**, press and hold **OK** (or press **Down**) and choose **Delete**. If you changed the startup toggles in step 10, switch them back. Developer Mode can be turned off in **Apps → App Settings → 12345**.
