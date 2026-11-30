import { SerialConnection } from "./serial.js";

const BOX_COUNT = 12;
const boxGrid = document.querySelector("#box-grid");
const statusMessage = document.querySelector("#status-message");
const connectButton = document.querySelector("#connect-button");
const saveButton = document.querySelector("#save-button");
const themeSelect = document.querySelector("#theme-select");
const themeCustomizeButton = document.querySelector("#theme-customize-button");
const themeDialog = document.querySelector("#theme-dialog");
const themeForm = document.querySelector("#theme-form");
const themeDialogClose = document.querySelector("#theme-dialog-close");
const themeApplyButton = document.querySelector("#theme-apply-button");
const customSlot = document.querySelector("#custom-slot");
const customName = document.querySelector("#custom-name");
const customPage = document.querySelector("#custom-page");
const customPanel = document.querySelector("#custom-panel");
const customText = document.querySelector("#custom-text");
const customAccent = document.querySelector("#custom-accent");
const exportButton = document.querySelector("#export-button");
const importButton = document.querySelector("#import-button");
const importFile = document.querySelector("#import-file");
const connectionLabel = document.querySelector("#connection-label");
const connectionIndicator = document.querySelector("#connection-indicator");
let incomingBuffer = "";
let isDirty = false;
let customThemes = [];
let callbackConnected = false;
const VALID_KEY_PATTERN = /^(?:Key[A-Z]|Digit[0-9]|Numpad(?:[0-9]|Add|Subtract|Multiply|Divide|Decimal|Enter|Equal|Comma)|Arrow(?:Up|Down|Left|Right)|Enter|Escape|Backspace|Tab|Space|Shift(?:Left|Right)|Control(?:Left|Right)|Alt(?:Left|Right)|Meta(?:Left|Right)|CapsLock|NumLock|ScrollLock|F(?:[1-9]|1[0-9]|2[0-4])|Insert|Delete|Home|End|PageUp|PageDown|ContextMenu|PrintScreen|Pause|IntlBackslash|Equal|Minus|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Comma|Period|Slash|Backquote)$/;

function validateKeyIdentifier(value) {
  if (value === "") {
    return "";
  }
  if (!VALID_KEY_PATTERN.test(value)) {
    throw new TypeError(`"${value}" is not a valid keyboard key identifier.`);
  }
  return value;
}

function createBoxCard(index) {
  const card = document.createElement("article");
  card.className = "box-card";
  card.dataset.boxIndex = String(index);

  const header = document.createElement("div");
  header.className = "box-card-header";

  const number = document.createElement("span");
  number.className = "box-number";
  number.textContent = String(index + 1).padStart(2, "0");

  const homeassistantToggle = document.createElement("button");
  homeassistantToggle.className = "button button-secondary assignment-control homeassistant-toggle";
  homeassistantToggle.type = "button";
  homeassistantToggle.name = "Homeassistant";
  homeassistantToggle.setAttribute("aria-label", `Toggle Home Assistant for button ${index + 1}`);
  homeassistantToggle.setAttribute("aria-pressed", "false");
  homeassistantToggle.title = "Home Assistant";
  const matterIcon = document.createElement("span");
  matterIcon.className = "matter-icon";
  matterIcon.setAttribute("aria-hidden", "true");
  homeassistantToggle.append(matterIcon);
  homeassistantToggle.addEventListener("click", () => {
    const enabled = homeassistantToggle.getAttribute("aria-pressed") !== "true";
    homeassistantToggle.setAttribute("aria-pressed", String(enabled));
    setDirty(true);
  });

  const keyId = `key-identifier-${index + 1}`;
  const keyLabel = document.createElement("div");
  keyLabel.className = "text-field";
  const keyLabelRow = document.createElement("div");
  keyLabelRow.className = "key-label-row";
  const keyLabelText = document.createElement("label");
  keyLabelText.htmlFor = keyId;
  keyLabelText.textContent = "Key identifier";

  const keyHelp = document.createElement("span");
  keyHelp.className = "key-help-wrap";
  const keyHelpButton = document.createElement("button");
  keyHelpButton.className = "key-help";
  keyHelpButton.type = "button";
  keyHelpButton.textContent = "i";
  keyHelpButton.setAttribute("aria-label", "Help for key identifiers");
  keyHelpButton.setAttribute("aria-describedby", `key-help-tooltip-${index + 1}`);
  const keyHelpTooltip = document.createElement("span");
  keyHelpTooltip.id = `key-help-tooltip-${index + 1}`;
  keyHelpTooltip.className = "key-help-tooltip";
  keyHelpTooltip.setAttribute("role", "tooltip");
  keyHelpTooltip.textContent = "Use KeyboardEvent.code values (case-sensitive), e.g. KeyA, Digit1, Enter, Space, ArrowUp, Escape, or F1. Supported groups include letters, digits, F1–F24, modifiers, navigation, punctuation, and numpad keys. Capture records the code automatically.";
  keyHelp.append(keyHelpButton, keyHelpTooltip);
  const alignKeyHelpTooltip = () => {
    keyHelpTooltip.classList.remove("align-right");
    if (keyHelpTooltip.getBoundingClientRect().right > window.innerWidth - 8) {
      keyHelpTooltip.classList.add("align-right");
    }
  };
  keyHelpButton.addEventListener("pointerenter", alignKeyHelpTooltip);
  keyHelpButton.addEventListener("focus", alignKeyHelpTooltip);
  keyLabelRow.append(keyLabelText, keyHelp);
  keyLabel.append(keyLabelRow);

  const keyInput = document.createElement("input");
  keyInput.id = keyId;
  keyInput.name = "Key identifier";
  keyInput.type = "text";
  keyInput.autocomplete = "off";
  keyInput.spellcheck = false;
  keyInput.maxLength = 16;
  keyInput.addEventListener("input", () => {
    keyInput.value = keyInput.value.trim();
    setDirty(true);
    try {
      validateKeyIdentifier(keyInput.value);
      keyInput.removeAttribute("aria-invalid");
    } catch {
      keyInput.setAttribute("aria-invalid", "true");
    }
  });
  const keyCaptureRow = document.createElement("div");
  keyCaptureRow.className = "key-capture-row";
  const captureButton = document.createElement("button");
  captureButton.className = "button button-secondary assignment-control capture-button";
  captureButton.type = "button";
  captureButton.textContent = "Capture";
  captureButton.setAttribute("aria-label", `Capture key for button ${index + 1}`);
  captureButton.addEventListener("click", () => captureKey(keyInput, captureButton));
  keyCaptureRow.append(keyInput, captureButton);
  keyLabel.append(keyCaptureRow);

  const testAction = document.createElement("button");
  testAction.className = "button button-secondary assignment-control test-button";
  testAction.type = "button";
  testAction.disabled = true;
  testAction.textContent = "Test";
  testAction.setAttribute("aria-label", `Test button ${index + 1}`);
  testAction.addEventListener("click", () => testButton(index + 1));

  const actions = document.createElement("div");
  actions.className = "box-card-actions";
  actions.append(homeassistantToggle, testAction);

  header.append(number, actions);
  card.append(header, keyLabel);
  return card;
}

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("is-error", isError);
}

function captureKey(keyInput, captureButton) {
  captureButton.textContent = "Press key...";
  captureButton.disabled = true;
  setStatus("Press a key to assign it. Press Escape to cancel.");

  const finishCapture = (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (event.code === "Escape") {
      setStatus("Key capture cancelled.");
    } else {
      keyInput.value = event.code;
      keyInput.dispatchEvent(new Event("input", { bubbles: true }));
      setStatus(`Captured ${event.code}.`);
    }

    document.removeEventListener("keydown", finishCapture, true);
    captureButton.textContent = "Capture";
    captureButton.disabled = false;
  };

  document.addEventListener("keydown", finishCapture, true);
}

function setDirty(dirty) {
  if (dirty && !isDirty) {
    setStatus("Unsaved configuration changes.");
  }
  isDirty = dirty;
  saveButton.textContent = dirty ? "Save changes" : "Save configuration";
  saveButton.disabled = !serial.connected || !dirty;
}

function updateConnectionUi(connected) {
  connectionLabel.textContent = connected ? "Connected" : "Not connected";
  connectionIndicator.classList.toggle("is-connected", connected);
  connectButton.textContent = connected ? "Disconnect" : "Connect device";
  saveButton.disabled = !connected || !isDirty;
  boxGrid.querySelectorAll(".test-button").forEach((button) => {
    button.disabled = !connected;
  });
}

function testButton(buttonNumber) {
  if (!Number.isInteger(buttonNumber) || buttonNumber < 1 || buttonNumber > BOX_COUNT) {
    throw new RangeError(`Button number must be between 1 and ${BOX_COUNT}.`);
  }
  if (!serial.connected) {
    setStatus(`Connect the device to test button ${buttonNumber}.`, true);
    return;
  }

  Promise.resolve(window.onTest(buttonNumber))
    .then(() => setStatus(`Test command sent for button ${buttonNumber}.`))
    .catch((error) => setStatus(`Could not test button ${buttonNumber}: ${error.message}`, true));
}

function getContrast(hex) {
  const value = hex.replace("#", "");
  const red = parseInt(value.slice(0, 2), 16);
  const green = parseInt(value.slice(2, 4), 16);
  const blue = parseInt(value.slice(4, 6), 16);
  return (red * 299 + green * 587 + blue * 114) / 1000;
}

function loadCustomThemes() {
  try {
    const stored = JSON.parse(localStorage.getItem("macropad-custom-themes") ?? "[]");
    if (Array.isArray(stored)) {
      customThemes = Array.from({ length: 5 }, (_, index) => stored[index] ?? null);
    }
  } catch {
    customThemes = Array.from({ length: 5 }, () => null);
  }

  customThemes.forEach((theme, index) => {
    const existing = themeSelect.querySelector(`[value="custom-${index}"]`);
    if (existing) {
      existing.remove();
    }
    if (theme?.name) {
      const option = document.createElement("option");
      option.value = `custom-${index}`;
      option.textContent = theme.name;
      themeSelect.append(option);
    }
  });
}

function setTheme(theme) {
  const root = document.documentElement;
  if (theme.startsWith("custom-")) {
    const slotIndex = Number(theme.slice("custom-".length));
    const customTheme = customThemes[slotIndex];
    if (!customTheme) {
      return;
    }
    root.dataset.theme = "custom";
    root.style.colorScheme = getContrast(customTheme.page) > 128 ? "light" : "dark";
    root.style.setProperty("--page", customTheme.page);
    root.style.setProperty("--panel", customTheme.panel);
    root.style.setProperty("--ink", customTheme.text);
    root.style.setProperty("--field-text", customTheme.text);
    root.style.setProperty("--label-text", customTheme.text);
    root.style.setProperty("--accent", customTheme.accent);
    root.style.setProperty("--accent-dark", customTheme.accent);
  } else {
    root.dataset.theme = theme;
    root.removeAttribute("style");
  }
  themeSelect.value = theme;
}

function isBoxState(value) {
  return value !== null
    && typeof value === "object"
    && typeof value.homeassistant === "boolean"
    && typeof value.keyIdentifier === "string"
    && (() => {
      try {
        validateKeyIdentifier(value.keyIdentifier);
        return true;
      } catch {
        return false;
      }
    })();
}

function getBoxStates() {
  return Array.from(boxGrid.querySelectorAll(".box-card"), (card) => {
    const keyInput = card.querySelector('[name="Key identifier"]');
    const keyIdentifier = validateKeyIdentifier(keyInput.value.trim());
    keyInput.value = keyIdentifier;
    return {
      homeassistant: card.querySelector('[name="Homeassistant"]').getAttribute("aria-pressed") === "true",
      keyIdentifier,
    };
  });
}

function setBoxStates(states) {
  if (!Array.isArray(states) || states.length !== BOX_COUNT || !states.every(isBoxState)) {
    throw new TypeError(`Expected exactly ${BOX_COUNT} box states with homeassistant and keyIdentifier values.`);
  }

  states.forEach((state, index) => {
    const card = boxGrid.querySelector(`[data-box-index="${index}"]`);
    const keyInput = card.querySelector('[name="Key identifier"]');
    card.querySelector('[name="Homeassistant"]').setAttribute("aria-pressed", String(state.homeassistant));
    keyInput.value = state.keyIdentifier;
    keyInput.removeAttribute("aria-invalid");
  });
  setDirty(false);
}

function applyDeviceMessage(message) {
  if (message?.type === "config" && Array.isArray(message.boxes)) {
    setBoxStates(message.boxes);
    setStatus("Loaded button assignments from the connected device.");
    return;
  }

  setStatus("Received serial data, but it was not a configuration message.");
}

function onSerialData(data) {
  incomingBuffer += data;
  const lines = incomingBuffer.split(/\r?\n/);
  incomingBuffer = lines.pop() ?? "";

  for (const line of lines) {
    if (!line.trim()) {
      continue;
    }
    try {
      applyDeviceMessage(JSON.parse(line));
    } catch (error) {
      setStatus(`Could not read device data: ${error.message}`, true);
    }
  }
}

const serial = new SerialConnection({
  onData: onSerialData,
  onStateChange: (connected) => {
    if (!connected) {
      callbackConnected = false;
    }
    updateConnectionUi(connected);
    if (connected) {
      setStatus("Connected. Requesting the device's current button assignments…");
      sendSerialCommand(JSON.stringify({ type: "get-config" })).catch((error) => {
        setStatus(`Connected, but could not request configuration: ${error.message}`, true);
      });
    } else if (!serial.closing) {
      setStatus("The serial connection was closed.");
    }
  },
  onError: (error) => setStatus(`Serial read failed: ${error.message}`, true),
});

async function sendSerialCommand(command) {
  if (typeof command !== "string" || command.length === 0) {
    throw new TypeError("A serial command must be a non-empty string.");
  }
  await serial.send(`${command.replace(/[\r\n]+$/, "")}\n`);
}

async function onSave(states) {
  if (!Array.isArray(states) || states.length !== BOX_COUNT || !states.every(isBoxState)) {
    throw new TypeError(`Save callback expected exactly ${BOX_COUNT} valid button states.`);
  }
  await sendSerialCommand(JSON.stringify({ type: "save-config", boxes: states }));
}

async function onTest(buttonNumber) {
  if (!Number.isInteger(buttonNumber) || buttonNumber < 1 || buttonNumber > BOX_COUNT) {
    throw new RangeError(`Test callback button number must be between 1 and ${BOX_COUNT}.`);
  }
  await sendSerialCommand(JSON.stringify({ type: "test-button", buttonNumber }));
}

async function onConnect() {
  await serial.connect();
  return null;
}

async function onDisconnect() {
  if (serial.connected) {
    await serial.disconnect();
  }
}

async function saveConfiguration() {
  if (!serial.connected) {
    setStatus("Connect the macropad before saving its configuration.", true);
    return;
  }

  try {
    const states = getBoxStates();
    await Promise.resolve(window.onSave(states));
    setDirty(false);
    setStatus("Configuration sent to the macropad.");
  } catch (error) {
    setStatus(`Could not save configuration to the macropad: ${error.message}`, true);
  }
}

boxGrid.append(...Array.from({ length: BOX_COUNT }, (_, index) => createBoxCard(index)));

loadCustomThemes();

const preferredTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
setTheme(preferredTheme);
try {
  const savedTheme = localStorage.getItem("macropad-theme");
  if (savedTheme) {
    setTheme(savedTheme);
  }
} catch (error) {
  setStatus(`Could not load the saved theme preference: ${error.message}`, true);
}

themeSelect.addEventListener("change", () => {
  setTheme(themeSelect.value);
  try {
    localStorage.setItem("macropad-theme", themeSelect.value);
  } catch (error) {
    setStatus(`Theme changed, but the preference could not be saved: ${error.message}`, true);
  }
});

function readCustomThemeForm() {
  return {
    name: customName.value.trim() || `Custom ${Number(customSlot.value) + 1}`,
    page: customPage.value,
    panel: customPanel.value,
    text: customText.value,
    accent: customAccent.value,
  };
}

function loadCustomThemeForm(index) {
  const theme = customThemes[index];
  customName.value = theme?.name ?? "";
  customPage.value = theme?.page ?? "#f4f6f8";
  customPanel.value = theme?.panel ?? "#ffffff";
  customText.value = theme?.text ?? "#172533";
  customAccent.value = theme?.accent ?? "#286b62";
}

themeCustomizeButton.addEventListener("click", () => {
  loadCustomThemeForm(Number(customSlot.value));
  if (typeof themeDialog.showModal === "function") {
    themeDialog.showModal();
  } else {
    themeDialog.setAttribute("open", "");
  }
});

themeDialogClose.addEventListener("click", () => themeDialog.close());
customSlot.addEventListener("change", () => loadCustomThemeForm(Number(customSlot.value)));

themeApplyButton.addEventListener("click", () => {
  const index = Number(customSlot.value);
  const theme = readCustomThemeForm();
  customThemes[index] = theme;
  try {
    localStorage.setItem("macropad-custom-themes", JSON.stringify(customThemes));
  } catch (error) {
    setStatus(`Theme applied, but it could not be saved: ${error.message}`, true);
  }
  loadCustomThemes();
  setTheme(`custom-${index}`);
  try {
    localStorage.setItem("macropad-theme", `custom-${index}`);
  } catch (error) {
    setStatus(`Theme applied, but it could not be saved: ${error.message}`, true);
  }
});

themeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const index = Number(customSlot.value);
  const theme = readCustomThemeForm();
  customThemes[index] = theme;
  try {
    localStorage.setItem("macropad-custom-themes", JSON.stringify(customThemes));
  } catch (error) {
    setStatus(`Could not save the custom theme: ${error.message}`, true);
    return;
  }
  loadCustomThemes();
  setTheme(`custom-${index}`);
  try {
    localStorage.setItem("macropad-theme", `custom-${index}`);
  } catch (error) {
    setStatus(`Theme saved, but it could not remain selected: ${error.message}`, true);
  }
  themeDialog.close();
});

function exportBackup() {
  try {
    const backup = {
      version: 1,
      boxes: getBoxStates(),
      theme: themeSelect.value,
      customThemes,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "macropad-backup.json";
    link.click();
    URL.revokeObjectURL(url);
    setStatus("Backup exported.");
  } catch (error) {
    setStatus(`Could not export backup: ${error.message}`, true);
  }
}

function isHexColor(value) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

function isCustomTheme(value) {
  return value !== null
    && typeof value === "object"
    && typeof value.name === "string"
    && isHexColor(value.page)
    && isHexColor(value.panel)
    && isHexColor(value.text)
    && isHexColor(value.accent);
}

async function importBackup(file) {
  try {
    const backup = JSON.parse(await file.text());
    if (backup.version !== 1
      || !Array.isArray(backup.boxes)
      || !backup.boxes.every(isBoxState)
      || backup.boxes.length !== BOX_COUNT) {
      throw new TypeError("This is not a supported macropad backup.");
    }

    if (backup.customThemes !== undefined) {
      if (!Array.isArray(backup.customThemes)
        || backup.customThemes.length !== 5
        || backup.customThemes.some((theme) => theme !== null && !isCustomTheme(theme))) {
        throw new TypeError("The backup contains invalid custom themes.");
      }
      customThemes = backup.customThemes;
      localStorage.setItem("macropad-custom-themes", JSON.stringify(customThemes));
      loadCustomThemes();
    }

    setBoxStates(backup.boxes);
    setDirty(true);

    if (typeof backup.theme === "string") {
      setTheme(backup.theme);
      localStorage.setItem("macropad-theme", backup.theme);
    }
    setStatus("Backup imported. Save it to the macropad when ready.");
  } catch (error) {
    setStatus(`Could not import backup: ${error.message}`, true);
  } finally {
    importFile.value = "";
  }
}

exportButton.addEventListener("click", exportBackup);
importButton.addEventListener("click", () => importFile.click());
importFile.addEventListener("change", () => {
  if (importFile.files?.[0]) {
    importBackup(importFile.files[0]);
  }
});

connectButton.addEventListener("click", async () => {
  if (serial.connected || callbackConnected) {
    try {
      await Promise.resolve(window.onDisconnect());
      callbackConnected = false;
      updateConnectionUi(false);
      setStatus("Device disconnected.");
    } catch (error) {
      setStatus(`Could not disconnect cleanly: ${error.message}`, true);
    }
    return;
  }

  try {
    const result = await Promise.resolve(window.onConnect());
    const states = Array.isArray(result) ? result : result?.boxes;
    if (Array.isArray(states)) {
      setBoxStates(states);
      setStatus("Connected and loaded button assignments.");
    } else if (!serial.connected) {
      setStatus("Connected.");
    }
    callbackConnected = true;
    updateConnectionUi(true);
  } catch (error) {
    setStatus(`Could not connect to the device: ${error.message}`, true);
  }
});

saveButton.addEventListener("click", saveConfiguration);

window.getBoxStates = getBoxStates;
window.setBoxStates = setBoxStates;
window.onSerialData = onSerialData;
window.sendSerialCommand = sendSerialCommand;
window.testButton = testButton;
window.onSave = onSave;
window.onTest = onTest;
window.onConnect = onConnect;
window.onDisconnect = onDisconnect;
