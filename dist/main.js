import { encryptWithPassword, decryptWithPassword } from "./crypto.js";
function mustGet(id) {
    const el = document.getElementById(id);
    if (!el)
        throw new Error(`Brak elementu #${id}`);
    return el;
}
const inputEl = mustGet("msg-input");
const passwordEl = mustGet("msg-password");
const outputEl = mustGet("msg-output");
const statusEl = mustGet("msg-status");
const encryptBtn = mustGet("btn-encrypt");
const decryptBtn = mustGet("btn-decrypt");
const copyBtn = mustGet("btn-copy");
function setBusy(busy, label = "") {
    encryptBtn.disabled = busy;
    decryptBtn.disabled = busy;
    statusEl.textContent = label;
}
function loadCiphertextFromQuery() {
    const params = new URLSearchParams(window.location.search);
    const ciphertext = params.get("ciphertext") ?? "";
    if (!ciphertext)
        return;
    inputEl.value = ciphertext;
    statusEl.textContent = "Wczytano ciphertext z GET. Wpisz hasło i kliknij Deszyfruj.";
}
loadCiphertextFromQuery();
function formatError(err) {
    if (err instanceof DOMException && err.name === "OperationError") {
        return "Błędne hasło lub uszkodzony szyfrogram.";
    }
    return err instanceof Error ? err.message : "Nieznany błąd.";
}
encryptBtn.addEventListener("click", async () => {
    try {
        setBusy(true, "Szyfrowanie...");
        outputEl.value = await encryptWithPassword(inputEl.value, passwordEl.value);
        statusEl.textContent = "Gotowe.";
    }
    catch (err) {
        statusEl.textContent = formatError(err);
    }
    finally {
        setBusy(false, statusEl.textContent || "");
    }
});
decryptBtn.addEventListener("click", async () => {
    try {
        outputEl.value = "";
        setBusy(true, "Deszyfrowanie...");
        outputEl.value = await decryptWithPassword(inputEl.value, passwordEl.value);
        statusEl.textContent = "Odszyfrowano.";
    }
    catch (err) {
        statusEl.textContent = formatError(err);
    }
    finally {
        setBusy(false, statusEl.textContent || "");
    }
});
copyBtn.addEventListener("click", async () => {
    if (!outputEl.value)
        return;
    try {
        await navigator.clipboard.writeText(outputEl.value);
        statusEl.textContent = "Skopiowano wynik.";
    }
    catch {
        outputEl.select();
        document.execCommand("copy");
        statusEl.textContent = "Zaznaczono wynik (fallback).";
    }
});
//# sourceMappingURL=main.js.map