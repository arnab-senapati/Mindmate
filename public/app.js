// ═══════════════════════════════════════════════════════
// CONFIG — point to your backend
// In production (Vercel), change this to your Render URL
// ═══════════════════════════════════════════════════════
const BACKEND_URL = window.BACKEND_URL || "https://mindmate-backend-z60c.onrender.com/api/chat";

let currentPersona = "Friend";
let conversationHistory = [];
let lastInputWasVoice = false; // Fix 1: track whether last send came from voice

// ─── PAGE NAVIGATION ────────────────────────────────────
function showPage(id) {
  ["page-landing","page-chat","page-journal"].forEach(p => {
    const el = document.getElementById(p);
    if (el) el.style.display = "none";
  });
  const target = document.getElementById(id);
  if (!target) return;
  // Fix 4: landing page is a block container; chat/journal are flex columns
  target.style.display = (id === "page-landing") ? "block" : "flex";
  // Fix 4: scroll to top when returning home
  if (id === "page-landing") window.scrollTo(0, 0);
}

function openChat() {
  showPage("page-chat");
  conversationHistory = [];
  document.getElementById("chat-messages").innerHTML = `
    <div class="msg-time">Today, just now</div>
    <div class="msg-row">
      <div class="msg-avatar ai">🌸</div>
      <div><div class="msg-bubble ai">Hi there, I'm so glad you're here. I'm MindMate — your safe space to talk about anything. How are you feeling today?</div></div>
    </div>`;
  document.getElementById("chat-input").focus();
}

function closeChatPage() {
  showPage("page-landing");
  window.speechSynthesis.cancel();
  stopVoiceInput();
}

function openJournal() {
  showPage("page-journal");
  renderJournalEntries();
}

function closeJournal() {
  // Fix 4: always go back to landing from journal; chat has its own journal open path
  showPage("page-landing");
}

// ─── DAILY QUOTE (Feature 3) ─────────────────────────────
const QUOTES = [
  { text: "You are allowed to rest.", author: "Daily Affirmation" },
  { text: "One difficult day does not define your life.", author: "MindMate" },
  { text: "You are doing better than you think.", author: "Daily Affirmation" },
  { text: "It's okay to ask for help. That is strength, not weakness.", author: "MindMate" },
  { text: "Your feelings are valid. All of them.", author: "Daily Affirmation" },
  { text: "Healing is not linear. Be patient with yourself.", author: "MindMate" },
  { text: "You have survived every difficult day so far. Today is no different.", author: "Daily Affirmation" },
  { text: "Small steps still move you forward.", author: "MindMate" },
  { text: "You deserve kindness — especially from yourself.", author: "Daily Affirmation" },
  { text: "Not every day has to be productive. Some days, existing is enough.", author: "MindMate" },
  { text: "Your mind deserves the same care as your body.", author: "Daily Affirmation" },
  { text: "You are not your anxiety. You are not your fear.", author: "MindMate" },
];

let currentQuoteIndex = 0;
let quoteInterval;

function initQuotes() {
  const today = new Date().getDate();
  currentQuoteIndex = today % QUOTES.length;
  renderQuote();
  renderQuoteDots();
  quoteInterval = setInterval(() => {
    currentQuoteIndex = (currentQuoteIndex + 1) % QUOTES.length;
    renderQuote();
    renderQuoteDots();
  }, 8000);
}

function renderQuote() {
  const q = QUOTES[currentQuoteIndex];
  const textEl = document.getElementById("quote-text");
  const authorEl = document.getElementById("quote-author");
  textEl.classList.add("fading");
  authorEl.classList.add("fading");
  setTimeout(() => {
    textEl.textContent = q.text;
    authorEl.textContent = "— " + q.author;
    textEl.classList.remove("fading");
    authorEl.classList.remove("fading");
  }, 350);
}

function renderQuoteDots() {
  const dotsEl = document.getElementById("quote-dots");
  dotsEl.innerHTML = QUOTES.map((_, i) =>
    `<div class="quote-dot${i === currentQuoteIndex ? ' active' : ''}"></div>`
  ).join('');
}

initQuotes();

// ─── BREATHING EXERCISE (Feature 2) ──────────────────────
const BREATH_STEPS = [
  { phase: "Inhale", instruction: "Breathe in slowly...", duration: 4, emoji: "🌬️" },
  { phase: "Hold",   instruction: "Hold gently...",       duration: 4, emoji: "✨" },
  { phase: "Exhale", instruction: "Release slowly...",    duration: 6, emoji: "🌊" },
  { phase: "Hold",   instruction: "Rest peacefully...",   duration: 2, emoji: "🌸" },
];
const TOTAL_CYCLES = 5;

let breathRunning = false;
let breathTimer = null;
let breathCycle = 0;
let breathStep = 0;
let breathCount = 0;

function openBreathing() {
  document.getElementById("page-breathing").style.display = "flex";
  resetBreathing();
}

function closeBreathing() {
  document.getElementById("page-breathing").style.display = "none";
  resetBreathing();
}

function renderBreathProgress() {
  const el = document.getElementById("breath-progress");
  el.innerHTML = Array.from({length: TOTAL_CYCLES}, (_, i) =>
    `<div class="breath-step-dot${i < breathCycle ? ' active' : ''}"></div>`
  ).join('');
}

function startBreathing() {
  if (breathRunning) return;
  breathRunning = true;
  breathCycle = 0;
  breathStep = 0;
  document.getElementById("breath-start-btn").textContent = "Running...";
  document.getElementById("breath-start-btn").disabled = true;
  renderBreathProgress();
  runBreathStep();
}

function runBreathStep() {
  if (!breathRunning) return;
  if (breathCycle >= TOTAL_CYCLES) {
    document.getElementById("breath-phase").textContent = "Done";
    document.getElementById("breath-instruction").textContent = "Well done. Take a moment.";
    document.getElementById("breath-count").textContent = "";
    document.getElementById("breath-start-btn").textContent = "Start Again";
    document.getElementById("breath-start-btn").disabled = false;
    breathRunning = false;
    return;
  }

  const step = BREATH_STEPS[breathStep];
  document.getElementById("breath-phase").textContent = step.phase;
  document.getElementById("breath-instruction").textContent = step.instruction;

  let remaining = step.duration;
  document.getElementById("breath-count").textContent = remaining;

  clearInterval(breathTimer);
  breathTimer = setInterval(() => {
    remaining--;
    document.getElementById("breath-count").textContent = remaining > 0 ? remaining : "";
    if (remaining <= 0) {
      clearInterval(breathTimer);
      breathStep++;
      if (breathStep >= BREATH_STEPS.length) {
        breathStep = 0;
        breathCycle++;
        renderBreathProgress();
      }
      runBreathStep();
    }
  }, 1000);
}

function resetBreathing() {
  breathRunning = false;
  clearInterval(breathTimer);
  breathCycle = 0;
  breathStep = 0;
  document.getElementById("breath-phase").textContent = "Ready";
  document.getElementById("breath-instruction").textContent = "Press Start when you're ready";
  document.getElementById("breath-count").textContent = "";
  document.getElementById("breath-start-btn").textContent = "Start";
  document.getElementById("breath-start-btn").disabled = false;
  renderBreathProgress();
}

// ─── MOOD JOURNAL (Feature 1) ────────────────────────────
let selectedMoodEmoji = "";
let selectedMoodLabel = "";

function selectMood(btn, emoji, label) {
  document.querySelectorAll(".journal-mood-btn").forEach(b => b.classList.remove("selected"));
  btn.classList.add("selected");
  selectedMoodEmoji = emoji;
  selectedMoodLabel = label;
}

function getJournalEntries() {
  try {
    return JSON.parse(localStorage.getItem("mindmate_journal") || "[]");
  } catch { return []; }
}

function saveJournalEntry() {
  const text = document.getElementById("journal-text").value.trim();
  if (!text && !selectedMoodLabel) {
    document.getElementById("journal-text").focus();
    return;
  }
  const entries = getJournalEntries();
  const entry = {
    id: Date.now(),
    date: new Date().toLocaleDateString("en-IN", { weekday:"short", year:"numeric", month:"short", day:"numeric" }),
    time: new Date().toLocaleTimeString("en-IN", { hour:"2-digit", minute:"2-digit" }),
    emoji: selectedMoodEmoji || "📝",
    mood: selectedMoodLabel || "Journal Entry",
    text: text || "(No note added)"
  };
  entries.unshift(entry);
  localStorage.setItem("mindmate_journal", JSON.stringify(entries));
  document.getElementById("journal-text").value = "";
  document.querySelectorAll(".journal-mood-btn").forEach(b => b.classList.remove("selected"));
  selectedMoodEmoji = "";
  selectedMoodLabel = "";
  showToast("Entry saved!");
  renderJournalEntries();
}

function deleteJournalEntry(id) {
  const entries = getJournalEntries().filter(e => e.id !== id);
  localStorage.setItem("mindmate_journal", JSON.stringify(entries));
  renderJournalEntries();
}

function renderJournalEntries() {
  const entries = getJournalEntries();
  const container = document.getElementById("journal-entries");
  const title = document.getElementById("entries-title");
  if (!entries.length) {
    title.textContent = "";
    container.innerHTML = `
      <div class="journal-empty">
        <div class="journal-empty-icon">📓</div>
        <div style="font-size:0.95rem;font-weight:500;color:var(--text-mid);margin-bottom:0.5rem;">No entries yet</div>
        <div style="font-size:0.85rem;">Write your first mood entry above to get started.</div>
      </div>`;
    return;
  }
  title.textContent = `${entries.length} saved ${entries.length === 1 ? 'entry' : 'entries'}`;
  container.innerHTML = entries.map(e => `
    <div class="journal-entry-card">
      <button class="journal-delete-btn" onclick="deleteJournalEntry(${e.id})">✕ Delete</button>
      <div class="journal-entry-top">
        <div class="journal-entry-emoji">${e.emoji}</div>
        <div class="journal-entry-meta">
          <div class="journal-entry-mood">${e.mood}</div>
          <div class="journal-entry-date">${e.date} at ${e.time}</div>
        </div>
      </div>
      <div class="journal-entry-text">${e.text}</div>
    </div>
  `).join('');
}

function showToast(msg) {
  const t = document.getElementById("journal-toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2500);
}

// ─── CHAT LOGIC ──────────────────────────────────────────
function setPersona(btn, name) {
  currentPersona = name;
  document.querySelectorAll(".persona-chip").forEach(c => c.classList.remove("active"));
  btn.classList.add("active");
}

function quickSend(btn) {
  document.getElementById("chat-input").value = btn.textContent.trim();
  sendMessage();
}

function autoResize(el) {
  el.style.height = "auto";
  el.style.height = Math.min(el.scrollHeight, 120) + "px";
}

function handleKey(e) {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
}

function detectEmotion(text) {
  const t = text.toLowerCase();
  if (/\b(anxious|anxiety|panic|worry|scared|nervous)\b/.test(t)) return {label:"Anxious",color:"#FDEEF1",textColor:"#C0697A",emoji:"😰"};
  if (/\b(sad|lonely|alone|empty|hopeless|depressed|crying)\b/.test(t)) return {label:"Sad",color:"#EDE9FF",textColor:"#7C6FCD",emoji:"😢"};
  if (/\b(angry|frustrated|mad|annoyed|rage)\b/.test(t)) return {label:"Frustrated",color:"#FFE8E8",textColor:"#C0697A",emoji:"😤"};
  if (/\b(tired|exhausted|burnout|drained|fatigue)\b/.test(t)) return {label:"Exhausted",color:"#EDE9FF",textColor:"#7C6FCD",emoji:"😴"};
  if (/\b(happy|great|wonderful|amazing|excited|grateful)\b/.test(t)) return {label:"Positive",color:"#E4F4EC",textColor:"#6BAD8C",emoji:"😊"};
  if (/\b(stressed|stress|overwhelm|pressure)\b/.test(t)) return {label:"Stressed",color:"#FDEEF1",textColor:"#C0697A",emoji:"😓"};
  return null;
}

function appendMessage(role, text, emotion) {
  const el = document.getElementById("chat-messages");
  const row = document.createElement("div");
  row.className = `msg-row${role === "user" ? " user" : ""}`;
  const avatar = document.createElement("div");
  avatar.className = `msg-avatar ${role === "user" ? "user-av" : "ai"}`;
  avatar.textContent = role === "user" ? "Y" : "🌸";
  const content = document.createElement("div");
  const bubble = document.createElement("div");
  bubble.className = `msg-bubble ${role === "user" ? "user" : "ai"}`;
  bubble.textContent = text;
  content.appendChild(bubble);
  if (emotion && role === "user") {
    const pill = document.createElement("div");
    pill.className = "emotion-pill";
    pill.style.cssText = `background:${emotion.color};color:${emotion.textColor}`;
    pill.textContent = `${emotion.emoji} Detected: ${emotion.label}`;
    content.appendChild(pill);
  }
  row.appendChild(avatar);
  row.appendChild(content);
  el.appendChild(row);
  el.scrollTop = el.scrollHeight;
}

function setTyping(show) {
  document.getElementById("typing-indicator").style.display = show ? "flex" : "none";
  document.getElementById("send-btn").disabled = show;
  document.getElementById("chat-messages").scrollTop = 99999;
}

// ─── FIX 1: Strip emojis from TTS so it doesn't read emoji names ───
function cleanTextForSpeech(text) {
  return text
    // Remove all emoji characters using a broad Unicode range
    .replace(/[\u{1F000}-\u{1FFFF}]/gu, '')
    .replace(/[\u{2600}-\u{27BF}]/gu, '')
    .replace(/[\u{FE00}-\u{FEFF}]/gu, '')
    .replace(/[\u{1F900}-\u{1F9FF}]/gu, '')
    // Clean up leftover whitespace
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function speakReply(text) {
  window.speechSynthesis.cancel();
  const cleanText = cleanTextForSpeech(text); // ← FIX 1 applied here
  if (!cleanText) return;
  let voices = window.speechSynthesis.getVoices();
  if (!voices.length) {
    speechSynthesis.onvoiceschanged = () => speakReply(text);
    return;
  }
  const speech = new SpeechSynthesisUtterance(cleanText);
  speech.lang = "en-US";
  speech.rate = 0.95;
  speech.pitch = 1;
  speech.volume = 1;
  const preferredVoice = voices.find(v =>
    v.name.includes("Google UK English Female") ||
    v.name.includes("Samantha") ||
    v.name.includes("Female")
  );
  if (preferredVoice) speech.voice = preferredVoice;
  window.speechSynthesis.speak(speech);
}

async function sendMessage() {
  const input = document.getElementById("chat-input");
  const text = input.value.trim();
  if (!text) return;
  // Fix 1: capture whether this send came from voice, then reset
  const sentViaVoice = lastInputWasVoice;
  lastInputWasVoice = false;
  const emotion = detectEmotion(text);
  appendMessage("user", text, emotion);
  conversationHistory.push({ role:"user", content:text, emotion:emotion?.label || "Neutral" });
  input.value = "";
  input.style.height = "auto";
  setTyping(true);
  try {
    const res = await fetch(BACKEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: conversationHistory, persona: currentPersona })
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    const reply = data.reply;
    setTyping(false);
    conversationHistory.push({ role:"assistant", content:reply });
    await new Promise(r => setTimeout(r, 600));
    appendMessage("ai", reply);
    if (sentViaVoice) setTimeout(() => speakReply(reply), 400);
  } catch (err) {
    setTyping(false);
    appendMessage("ai", "I'm having a little trouble connecting right now. Please try again in a moment.");
  }
}

// ─── FIX 2 & FIX 3: Voice input — continuous accumulation ────────
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isListening = false;
let accumulatedTranscript = ""; // ← FIX 2: store accumulated text across sessions

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = "en-US";

  recognition.onresult = function(event) {
    let interimTranscript = "";
    let finalTranscript = "";

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const t = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += t;
      } else {
        interimTranscript += t;
      }
    }

    // FIX 2: Append new speech to whatever was already in the box
    const input = document.getElementById("chat-input");
    const base = accumulatedTranscript;
    const separator = base && (finalTranscript || interimTranscript) ? " " : "";
    input.value = base + separator + (finalTranscript || interimTranscript);
    autoResize(input);

    // When a final result comes in, lock it into accumulatedTranscript
    if (finalTranscript) {
      accumulatedTranscript = input.value.trim();
    }
  };

  recognition.onend = function() {
    const voiceBtn = document.getElementById("voice-btn");
    const listeningStatus = document.getElementById("listening-status");
    voiceBtn.classList.remove("listening");
    isListening = false;
    listeningStatus.innerHTML = "Voice captured — tap mic again to add more";
    setTimeout(() => { listeningStatus.style.display = "none"; }, 2500);
  };

  recognition.onerror = function(event) {
    const voiceBtn = document.getElementById("voice-btn");
    const listeningStatus = document.getElementById("listening-status");
    voiceBtn.classList.remove("listening");
    isListening = false;
    listeningStatus.innerHTML = "Voice recognition failed. Please try again.";
    setTimeout(() => { listeningStatus.style.display = "none"; }, 2500);
  };
}

function toggleVoiceInput() {
  if (!recognition) {
    alert("Voice input is not supported in this browser. Please use Chrome.");
    return;
  }
  if (isListening) {
    stopVoiceInput();
  } else {
    startVoiceInput();
  }
}

function startVoiceInput() {
  const voiceBtn = document.getElementById("voice-btn");
  const listeningStatus = document.getElementById("listening-status");
  // FIX 2: When starting, read whatever is already in the input box
  accumulatedTranscript = document.getElementById("chat-input").value.trim();
  voiceBtn.classList.add("listening");
  listeningStatus.style.display = "block";
  listeningStatus.innerHTML = "🎤 Listening... speak freely";
  isListening = true;
  lastInputWasVoice = true; // Fix 1: mark that user is using voice
  recognition.start();
}

function stopVoiceInput() {
  if (recognition && isListening) {
    recognition.stop();
    isListening = false;
  }
}

// Clear accumulated transcript when the user manually types or sends
document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("chat-input");
  if (input) {
    input.addEventListener("input", () => {
      if (!isListening) {
        accumulatedTranscript = input.value.trim();
        lastInputWasVoice = false; // Fix 1: typing resets voice flag
      }
    });
  }
});