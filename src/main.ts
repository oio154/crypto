import { encryptWithPassword, decryptWithPassword } from "./crypto.js";

function mustGet<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Brak elementu #${id}`);
  return el as T;
}

const inputEl = mustGet<HTMLTextAreaElement>("msg-input");
const passwordEl = mustGet<HTMLInputElement>("msg-password");
const outputEl = mustGet<HTMLTextAreaElement>("msg-output");
const statusEl = mustGet<HTMLElement>("msg-status");

const encryptBtn = mustGet<HTMLButtonElement>("btn-encrypt");
const decryptBtn = mustGet<HTMLButtonElement>("btn-decrypt");
const copyBtn = mustGet<HTMLButtonElement>("btn-copy");

function setBusy(busy: boolean, label = ""): void {
  encryptBtn.disabled = busy;
  decryptBtn.disabled = busy;
  statusEl.textContent = label;
}

function loadCiphertextFromQuery(): void {
  const params = new URLSearchParams(window.location.search);
  const ciphertext = params.get("ciphertext") ?? "";

  if (!ciphertext) return;

  inputEl.value = ciphertext;
  statusEl.textContent = "Wczytano ciphertext z GET. Wpisz hasło i kliknij Deszyfruj.";
}

loadCiphertextFromQuery();

function formatError(err: unknown): string {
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
  } catch (err) {
    statusEl.textContent = formatError(err);
  } finally {
    setBusy(false, statusEl.textContent || "");
  }
});

decryptBtn.addEventListener("click", async () => {
  try {
    outputEl.value = "";
    setBusy(true, "Deszyfrowanie...");
    outputEl.value = await decryptWithPassword(inputEl.value, passwordEl.value);
    statusEl.textContent = "Odszyfrowano.";
  } catch (err) {
    statusEl.textContent = formatError(err);
  } finally {
    setBusy(false, statusEl.textContent || "");
  }
});

copyBtn.addEventListener("click", async () => {
  if (!outputEl.value) return;
  try {
    await navigator.clipboard.writeText(outputEl.value);
    statusEl.textContent = "Skopiowano wynik.";
  } catch {
    outputEl.select();
    document.execCommand("copy");
    statusEl.textContent = "Zaznaczono wynik (fallback).";
  }
});