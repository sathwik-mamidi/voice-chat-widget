const widget = document.getElementById("chat-widget");
const header = document.getElementById("chat-header");
const messagesEl = document.getElementById("messages");
const input = document.getElementById("chat-input");
const sendButton = document.getElementById("send-button");
const voiceButton = document.getElementById("voice-button");
const statusEl = document.getElementById("status");

const widgetConfig = window.VoiceChatWidgetConfig || {};
const apiBaseUrl = String(widgetConfig.apiBaseUrl || widget.dataset.apiBase || "").replace(/\/$/, "");

let messages = [{ role: "assistant", content: "How can I help you?" }];
let recorder = null;
let audioChunks = [];
let isRecording = false;
let isSending = false;

function renderMessages() {
  messagesEl.replaceChildren();
  for (const message of messages) {
    const node = document.createElement("div");
    node.className = `message ${message.role}`;
    node.textContent = message.content;
    messagesEl.appendChild(node);
  }
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function setStatus(message, isError = false) {
  statusEl.textContent = message || "";
  statusEl.style.color = isError ? "#b42318" : "";
}

function setSendingState(nextState) {
  isSending = nextState;
  sendButton.disabled = nextState;
  voiceButton.disabled = nextState && !isRecording;
}

function appendUserMessage(content) {
  messages.push({ role: "user", content });
  renderMessages();
}

async function sendConversation(audioBlob = null) {
  setStatus("Thinking...");
  setSendingState(true);
  const formData = new FormData();
  formData.append("messages", JSON.stringify(messages));
  if (audioBlob) formData.append("audio", audioBlob, "recording.webm");

  try {
    const response = await fetch(`${apiBaseUrl}/api/chat`, {
      method: "POST",
      body: formData,
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      setStatus(data.error || "Could not send message.", true);
      return;
    }

    messages = data.messages;
    renderMessages();
    setStatus(data.source === "fallback" ? "Local fallback response." : "");
  } finally {
    setSendingState(false);
  }
}

async function sendTextMessage() {
  if (isSending) return;
  const content = input.value.trim();
  if (!content) return;
  input.value = "";
  appendUserMessage(content);
  await sendConversation();
}

async function startRecording() {
  if (isSending) return;
  if (!navigator.mediaDevices?.getUserMedia) {
    setStatus("Audio recording is not supported in this browser.", true);
    return;
  }

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  audioChunks = [];
  recorder = new MediaRecorder(stream);
  recorder.addEventListener("dataavailable", (event) => {
    if (event.data.size) audioChunks.push(event.data);
  });
  recorder.addEventListener("stop", async () => {
    stream.getTracks().forEach((track) => track.stop());
    const audioBlob = new Blob(audioChunks, { type: "audio/webm" });
    appendUserMessage("[Voice message]");
    await sendConversation(audioBlob);
  });
  recorder.start();
  isRecording = true;
  voiceButton.classList.add("is-recording");
  voiceButton.setAttribute("aria-label", "Stop voice recording");
  setStatus("Recording...");
}

function stopRecording() {
  recorder?.stop();
  recorder = null;
  isRecording = false;
  voiceButton.classList.remove("is-recording");
  voiceButton.setAttribute("aria-label", "Start voice recording");
}

header.addEventListener("click", () => {
  const isOpen = widget.classList.toggle("is-open");
  header.setAttribute("aria-expanded", String(isOpen));
  if (isOpen) input.focus();
});
sendButton.addEventListener("click", () => sendTextMessage().catch((error) => setStatus(error.message, true)));
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    sendTextMessage().catch((error) => setStatus(error.message, true));
  }
});
voiceButton.addEventListener("click", () => {
  if (isRecording) {
    stopRecording();
  } else {
    startRecording().catch((error) => setStatus(error.message, true));
  }
});

renderMessages();
