# Macropad web configuration

Open `index.html` from a secure context (for example, `localhost` or an HTTPS host) in a browser with Web Serial support. The page uses a 115200 baud connection.

Key identifiers are keyboard key codes, such as `KeyA` or `Enter`.

The page exposes these helpers in the browser console:

- `getBoxStates()` returns twelve `{ homeassistant, keyIdentifier }` objects.
- `setBoxStates(states)` sets all twelve boxes and validates the input.
- `onSerialData(data)` processes incoming serial text.
- `sendSerialCommand(command)` sends a newline-terminated command to the connected device.
- `testButton(buttonNumber)` sends a test request for a button numbered 1 through 12.

Serial messages use one JSON object per line. Configuration is loaded from the device, not restored from browser storage. On connection the page requests the current configuration with `{"type":"get-config"}`. The device should reply with `{"type":"config","boxes":[...]}`, where `boxes` contains twelve `{ "homeassistant": true, "keyIdentifier": "..." }` objects. Saving sends `{"type":"save-config","boxes":[...]}` to the connected device. Testing a button sends `{"type":"test-button","buttonNumber":1}` with the selected button number.

The UI also exposes overridable callback functions:

- `onSave(states)` is called when Save is used and receives all twelve button state objects.
- `onTest(buttonNumber)` is called when Test is used and receives only the selected button number.
- `onConnect()` is called when Connect is used. It may return either twelve button states as an array or an object such as `{ "boxes": [...] }`; returned states are applied to the UI automatically.
- `onDisconnect()` is called when Disconnect is used.

These callbacks default to the serial behavior described above. Assigning replacement functions to `window.onSave`, `window.onTest`, `window.onConnect`, or `window.onDisconnect` in the browser console customizes their behavior.

The Matter icon in the button toggles is from [selfhst/icons](https://github.com/selfhst/icons), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source: [matter.svg](https://cdn.jsdelivr.net/gh/selfhst/icons@main/svg/matter.svg).
