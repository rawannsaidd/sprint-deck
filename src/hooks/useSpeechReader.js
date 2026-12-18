import { useCallback, useEffect, useRef, useState } from 'react';

export const SPEECH_RATES = [0.75, 1, 1.25, 1.5];
export const ARABIC_VOICE_UNAVAILABLE_MESSAGE =
  'القراءة الصوتية بالعربية غير متاحة حالياً لعدم توفر صوت عربي على هذا الجهاز.';
const MAX_CHUNK_LENGTH = 200;
const MERGE_TARGET_LENGTH = 185;
const VOICE_LOAD_PLAY_TIMEOUT_MS = 700;
const VOICE_LOAD_IDLE_TIMEOUT_MS = 1500;

function checkSpeechSupport() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

function hasArabicText(text) {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(String(text || ''));
}

/**
 * Pick the best available Arabic voice:
 * 1) ar-EG (Egyptian Arabic)
 * 2) any ar-* Arabic voice
 * 3) null (no Arabic voice available)
 */
export function pickBestArabicVoice(voices = []) {
  if (!Array.isArray(voices) || voices.length === 0) return null;

  const normalized = voices.map((voice) => ({
    voice,
    lang: String(voice?.lang || '').trim().toLowerCase().replace(/_/g, '-'),
  }));

  const egyptian = normalized.find(
    (entry) => entry.lang === 'ar-eg' || entry.lang.startsWith('ar-eg-')
  );
  if (egyptian) return egyptian.voice;

  const anyArabic = normalized.find(
    (entry) => entry.lang === 'ar' || entry.lang.startsWith('ar-')
  );
  if (anyArabic) return anyArabic.voice;

  return null;
}

/**
 * Clean study text for natural TTS playback while stripping Markdown/LaTeX syntax
 * and preserving sentence punctuation.
 */
export function cleanTextForSpeech(rawText) {
  if (!rawText) return '';

  let text = String(rawText);

  // Strip fenced code blocks and inline code backticks
  text = text.replace(/```[\s\S]*?```/g, (block) =>
    block.replace(/^```[^\n]*\n?/, '').replace(/```$/, '')
  );
  text = text.replace(/`([^`]+)`/g, '$1');

  // Convert markdown images/links to readable label text
  text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1');
  text = text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');

  // Strip markdown headings, blockquotes, horizontal rules, and table syntax
  text = text.replace(/^\s{0,3}#{1,6}\s+/gm, '');
  text = text.replace(/^\s{0,3}>\s?/gm, '');
  text = text.replace(/^\s*(?:[-*_]\s*){3,}$/gm, '');
  text = text.replace(/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?\s*$/gm, '');
  text = text.replace(/\|/g, ' ');

  // Strip markdown emphasis and strikethrough
  text = text.replace(/\*\*\*([\s\S]*?)\*\*\*/g, '$1');
  text = text.replace(/___([\s\S]*?)___/g, '$1');
  text = text.replace(/\*\*([\s\S]*?)\*\*/g, '$1');
  text = text.replace(/__([\s\S]*?)__/g, '$1');
  text = text.replace(/~~([\s\S]*?)~~/g, '$1');
  text = text.replace(/(^|[\s(«"'\[])\*([^*\n]+)\*(?=$|[\s.,،؛:!؟?)»"'\]]|$)/g, '$1$2');
  text = text.replace(/(^|[\s(«"'\[])_([^_\n]+)_(?=$|[\s.,،؛:!؟?)»"'\]]|$)/g, '$1$2');

  // Strip LaTeX math delimiters ($$...$$, $...$, \[...\], \(...\))
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, '$1');
  text = text.replace(/\\\[([\s\S]*?)\\\]/g, '$1');
  text = text.replace(/\\\(([\s\S]*?)\\\)/g, '$1');
  text = text.replace(/(^|[^\w\\])\$([^$\n]+?)\$(?!\w)/g, '$1$2');

  // Unwrap common LaTeX formatting and math commands (2 passes for simple nesting)
  for (let pass = 0; pass < 2; pass += 1) {
    text = text.replace(/\\(?:frac|dfrac|tfrac)\{([^{}]+)\}\{([^{}]+)\}/g, '$1 / $2');
    text = text.replace(
      /\\(?:sqrt|text|mathrm|mathbf|mathit|textbf|textit|operatorname|bar|hat|vec|overline|underline)\{([^{}]+)\}/g,
      '$1'
    );
  }
  text = text.replace(/\\(?:left|right)\b/g, '');
  text = text.replace(/\\(?:begin|end)\{[^}]*\}/g, ' ');
  text = text.replace(/\\times\b/g, '×');
  text = text.replace(/\\div\b/g, '÷');
  text = text.replace(/\\pm\b/g, '±');
  text = text.replace(/\\(?:leq|le)\b/g, '≤');
  text = text.replace(/\\(?:geq|ge)\b/g, '≥');
  text = text.replace(/\\(?:neq|ne)\b/g, '≠');
  text = text.replace(/\\approx\b/g, '≈');
  text = text.replace(/\\(?:cdot|cdots|ldots|dots)\b/g, ' ');
  text = text.replace(/\\([a-zA-Z]+)/g, '$1');
  text = text.replace(/\\\\/g, ' ');
  text = text.replace(/[{}\\$^]/g, ' ');

  // Clean fill-in-the-blank underscores and subscript underscores
  text = text.replace(/_{2,}/g, ' ');
  text = text.replace(/([a-zA-Z0-9])_([a-zA-Z0-9]+)/g, '$1 $2');

  // Remove emojis, pictographs, variation selectors, and stray symbols
  text = text.replace(
    /[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0E\uFE0F\u200D\u20E3]/gu,
    ' '
  );
  text = text.replace(/[★☆✓✔✗✕⚠•●◦▪▫▸▹◆◇]/g, ' ');

  // Replace directional arrows with natural comma pauses
  text = text.replace(/\s*(?:->|<-|=>|<=|[←→↔⇒⇐])\s*/g, '، ');

  // Strip standalone UI section labels if present
  text = text.replace(
    /^\s*(?:CHAPTER OVERVIEW|KEY TAKEAWAYS|CORE CONCEPTS|ANALOGY|KEYWORDS)\s*:?\s*$/gim,
    ''
  );

  // Clean bullet markers and numbered parenthesis prefixes per line
  const lines = text
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^\s*[-*+]\s+/, '')
        .replace(/^\s*(\d+)\)\s+/, '$1. ')
        .replace(/[ \t]+/g, ' ')
        .trim()
    )
    .filter(Boolean);

  if (lines.length === 0) return '';

  // Ensure each line ends with punctuation so TTS pauses naturally between lines
  const punctuatedLines = lines.map((line) =>
    /[.!?؟؛,:،—-]$/.test(line) ? line : `${line}.`
  );

  return punctuatedLines
    .join(' ')
    .replace(/([.!?؟])\s*[.]+/g, '$1')
    .replace(/\s+([.,،؛:!؟?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function splitLongSegment(segment, maxLength) {
  const results = [];
  const clauses = segment.match(/[^,،:;—]+(?:[,،:;—]+|$)/g) || [segment];

  let buffer = '';
  for (const rawClause of clauses) {
    const clause = rawClause.trim();
    if (!clause) continue;

    if (clause.length > maxLength) {
      if (buffer) {
        results.push(buffer);
        buffer = '';
      }
      // Fall back to word boundaries
      const words = clause.split(/\s+/);
      let wordBuf = '';
      for (const word of words) {
        if (word.length > maxLength) {
          if (wordBuf) {
            results.push(wordBuf);
            wordBuf = '';
          }
          for (let i = 0; i < word.length; i += maxLength) {
            results.push(word.slice(i, i + maxLength));
          }
        } else if (!wordBuf) {
          wordBuf = word;
        } else if (wordBuf.length + 1 + word.length <= maxLength) {
          wordBuf = `${wordBuf} ${word}`;
        } else {
          results.push(wordBuf);
          wordBuf = word;
        }
      }
      if (wordBuf) results.push(wordBuf);
      continue;
    }

    if (!buffer) {
      buffer = clause;
    } else if (buffer.length + 1 + clause.length <= maxLength) {
      buffer = `${buffer} ${clause}`;
    } else {
      results.push(buffer);
      buffer = clause;
    }
  }

  if (buffer) results.push(buffer);
  return results;
}

/**
 * Split cleaned text into ~180-200 char chunks on sentence/clause boundaries
 * to prevent mobile speechSynthesis from cutting off mid-utterance.
 */
export function splitTextIntoChunks(text, maxLength = MAX_CHUNK_LENGTH) {
  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) return [];

  const sentences = cleaned.match(/[^.!?؟؛]+(?:[.!?؟؛]+|$)/g) || [cleaned];
  const chunks = [];
  let current = '';

  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;

    if (sentence.length > maxLength) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      const subChunks = splitLongSegment(sentence, maxLength);
      chunks.push(...subChunks);
      continue;
    }

    if (!current) {
      current = sentence;
    } else if (current.length + 1 + sentence.length <= MERGE_TARGET_LENGTH) {
      current = `${current} ${sentence}`;
    } else {
      chunks.push(current);
      current = sentence;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

/**
 * Reusable client-side Web Speech API reader hook.
 */
export function useSpeechReader() {
  const [isSupported] = useState(() => checkSpeechSupport());
  const [status, setStatus] = useState('idle'); // 'idle' | 'playing' | 'paused'
  const [rate, setRateState] = useState(1);
  const [currentItem, setCurrentItem] = useState(null);
  const [voicesReady, setVoicesReady] = useState(false);
  const [hasArabicVoice, setHasArabicVoice] = useState(false);
  const [noArabicVoiceWarning, setNoArabicVoiceWarning] = useState(false);

  const voiceRef = useRef(null);
  const voicesReadyRef = useRef(false);
  const rateRef = useRef(1);
  const statusRef = useRef('idle');
  const queueRef = useRef([]);
  const itemIndexRef = useRef(0);
  const chunkIndexRef = useRef(0);
  const sessionIdRef = useRef(0);
  const activeUtteranceRef = useRef(null);
  const pendingPlayRef = useRef(null);
  const voiceWaitTimerRef = useRef(null);

  const updateStatus = useCallback((nextStatus) => {
    statusRef.current = nextStatus;
    setStatus(nextStatus);
  }, []);

  const clearPendingPlay = useCallback(() => {
    if (voiceWaitTimerRef.current !== null) {
      window.clearTimeout(voiceWaitTimerRef.current);
      voiceWaitTimerRef.current = null;
    }
    pendingPlayRef.current = null;
  }, []);

  const resetPlaybackState = useCallback(() => {
    activeUtteranceRef.current = null;
    queueRef.current = [];
    itemIndexRef.current = 0;
    chunkIndexRef.current = 0;
    setCurrentItem(null);
    updateStatus('idle');
  }, [updateStatus]);

  const speakChunk = useCallback(
    (itemIdx, chunkIdx, sessionId) => {
      if (!isSupported || sessionId !== sessionIdRef.current) return;

      const queue = queueRef.current;
      if (itemIdx >= queue.length) {
        resetPlaybackState();
        return;
      }

      const item = queue[itemIdx];
      if (!item || chunkIdx >= item.chunks.length) {
        speakChunk(itemIdx + 1, 0, sessionId);
        return;
      }

      itemIndexRef.current = itemIdx;
      chunkIndexRef.current = chunkIdx;
      setCurrentItem({ id: item.id, title: item.title });
      updateStatus('playing');

      const chunkText = item.chunks[chunkIdx];
      const isArabic = item.isArabic || hasArabicText(chunkText);

      try {
        const utterance = new window.SpeechSynthesisUtterance(chunkText);
        utterance.rate = rateRef.current;

        if (isArabic) {
          const liveVoices =
            typeof window.speechSynthesis.getVoices === 'function'
              ? window.speechSynthesis.getVoices() || []
              : [];
          const selectedVoice = voiceRef.current || pickBestArabicVoice(liveVoices);
          if (selectedVoice) {
            voiceRef.current = selectedVoice;
            utterance.voice = selectedVoice;
          }
          utterance.lang = 'ar-EG';
        } else {
          utterance.lang = 'en-US';
        }

        utterance.onend = () => {
          if (sessionIdRef.current !== sessionId) return;
          if (statusRef.current === 'paused') {
            chunkIndexRef.current = chunkIdx + 1;
            return;
          }
          speakChunk(itemIdx, chunkIdx + 1, sessionId);
        };

        utterance.onerror = (event) => {
          if (sessionIdRef.current !== sessionId) return;
          const err = event?.error;
          if (err === 'interrupted' || err === 'canceled') return;
          resetPlaybackState();
        };

        activeUtteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      } catch {
        resetPlaybackState();
      }
    },
    [isSupported, resetPlaybackState, updateStatus]
  );

  const startPreparedQueue = useCallback(
    (prepared, sessionId) => {
      if (sessionId !== sessionIdRef.current) return;
      queueRef.current = prepared;
      itemIndexRef.current = 0;
      chunkIndexRef.current = 0;
      speakChunk(0, 0, sessionId);
    },
    [speakChunk]
  );

  const syncVoices = useCallback(
    (fromEvent = false) => {
      if (!isSupported) return { voices: [], bestArabic: null };
      const synth = window.speechSynthesis;
      let voices = [];
      try {
        voices = typeof synth.getVoices === 'function' ? synth.getVoices() || [] : [];
      } catch {
        voices = [];
      }

      const bestArabic = pickBestArabicVoice(voices);
      voiceRef.current = bestArabic;

      if (voices.length > 0 || fromEvent) {
        voicesReadyRef.current = true;
        setVoicesReady(true);
        setHasArabicVoice(Boolean(bestArabic));
        if (bestArabic) {
          setNoArabicVoiceWarning(false);
        }
      }

      const pending = pendingPlayRef.current;
      if (
        pending &&
        pending.sessionId === sessionIdRef.current &&
        (voices.length > 0 || fromEvent)
      ) {
        clearPendingPlay();
        if (pending.requiresArabic && !bestArabic) {
          setNoArabicVoiceWarning(true);
          resetPlaybackState();
        } else {
          setNoArabicVoiceWarning(false);
          startPreparedQueue(pending.prepared, pending.sessionId);
        }
      }

      return { voices, bestArabic };
    },
    [clearPendingPlay, isSupported, resetPlaybackState, startPreparedQueue]
  );

  // Load voices and wait for async voiceschanged events on first load
  useEffect(() => {
    if (!isSupported) return undefined;

    const synth = window.speechSynthesis;
    const handleVoicesChanged = () => {
      syncVoices(true);
    };

    const { voices } = syncVoices(false);

    // Ensure voicesReady settles if a device/browser never fires voiceschanged
    const idleTimer =
      voices.length === 0
        ? window.setTimeout(() => {
            if (!voicesReadyRef.current) {
              syncVoices(true);
            }
          }, VOICE_LOAD_IDLE_TIMEOUT_MS)
        : null;

    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', handleVoicesChanged);
      return () => {
        if (idleTimer !== null) window.clearTimeout(idleTimer);
        synth.removeEventListener('voiceschanged', handleVoicesChanged);
      };
    }

    synth.onvoiceschanged = handleVoicesChanged;
    return () => {
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      if (synth.onvoiceschanged === handleVoicesChanged) {
        synth.onvoiceschanged = null;
      }
    };
  }, [isSupported, syncVoices]);

  const stop = useCallback(() => {
    sessionIdRef.current += 1;
    clearPendingPlay();
    if (isSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser cancel errors
      }
    }
    resetPlaybackState();
  }, [clearPendingPlay, isSupported, resetPlaybackState]);

  // Stop speech automatically on component unmount
  useEffect(() => {
    return () => {
      sessionIdRef.current += 1;
      clearPendingPlay();
      if (checkSpeechSupport()) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore unmount cancel errors
        }
      }
    };
  }, [clearPendingPlay]);

  const play = useCallback(
    (itemsOrText) => {
      if (!isSupported) return false;

      const rawItems = Array.isArray(itemsOrText)
        ? itemsOrText
        : typeof itemsOrText === 'string'
          ? [{ id: 'text', title: 'Reading', text: itemsOrText }]
          : itemsOrText
            ? [itemsOrText]
            : [];

      const prepared = rawItems
        .map((item, idx) => {
          const chunks = splitTextIntoChunks(item.text || '');
          return {
            id: item.id ?? `item-${idx}`,
            title: item.title || '',
            chunks,
            isArabic: hasArabicText(chunks.join(' ')),
          };
        })
        .filter((item) => item.chunks.length > 0);

      if (prepared.length === 0) {
        stop();
        return false;
      }

      const requiresArabic = prepared.some((item) => item.isArabic);

      sessionIdRef.current += 1;
      const sessionId = sessionIdRef.current;
      clearPendingPlay();

      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors before starting fresh
      }

      const { voices, bestArabic } = syncVoices(false);

      if (voices.length === 0 && !voicesReadyRef.current) {
        pendingPlayRef.current = { prepared, requiresArabic, sessionId };
        voiceWaitTimerRef.current = window.setTimeout(() => {
          if (
            pendingPlayRef.current &&
            pendingPlayRef.current.sessionId === sessionId
          ) {
            syncVoices(true);
          }
        }, VOICE_LOAD_PLAY_TIMEOUT_MS);
        return true;
      }

      if (requiresArabic && !bestArabic) {
        setNoArabicVoiceWarning(true);
        resetPlaybackState();
        return false;
      }

      setNoArabicVoiceWarning(false);
      startPreparedQueue(prepared, sessionId);
      return true;
    },
    [
      clearPendingPlay,
      isSupported,
      resetPlaybackState,
      startPreparedQueue,
      stop,
      syncVoices,
    ]
  );

  const clearWarning = useCallback(() => {
    setNoArabicVoiceWarning(false);
  }, []);

  const pause = useCallback(() => {
    if (!isSupported || statusRef.current !== 'playing') return;
    try {
      window.speechSynthesis.pause();
    } catch {
      // Ignore pause errors on unsupported mobile engines
    }
    updateStatus('paused');
  }, [isSupported, updateStatus]);

  const resume = useCallback(() => {
    if (!isSupported || statusRef.current !== 'paused') return;
    const synth = window.speechSynthesis;

    try {
      if (synth.paused) {
        synth.resume();
        updateStatus('playing');
        return;
      }
    } catch {
      // Fall through to chunk restart if resume fails
    }

    // Fallback if browser dropped paused utterance (e.g., mobile Chrome or after rate change)
    if (!synth.speaking) {
      sessionIdRef.current += 1;
      speakChunk(itemIndexRef.current, chunkIndexRef.current, sessionIdRef.current);
      return;
    }

    try {
      synth.resume();
    } catch {
      // Ignore
    }
    updateStatus('playing');
  }, [isSupported, speakChunk, updateStatus]);

  const setRate = useCallback(
    (nextRate) => {
      if (!SPEECH_RATES.includes(nextRate)) return;
      rateRef.current = nextRate;
      setRateState(nextRate);

      if (!isSupported) return;

      if (statusRef.current === 'playing') {
        sessionIdRef.current += 1;
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
        speakChunk(itemIndexRef.current, chunkIndexRef.current, sessionIdRef.current);
      } else if (statusRef.current === 'paused') {
        // Cancel stale utterance so resume() replays current chunk at the updated speed
        sessionIdRef.current += 1;
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    },
    [isSupported, speakChunk]
  );

  const cycleRate = useCallback(() => {
    const idx = SPEECH_RATES.indexOf(rateRef.current);
    const nextRate = SPEECH_RATES[(idx + 1) % SPEECH_RATES.length];
    setRate(nextRate);
  }, [setRate]);

  return {
    isSupported,
    status,
    isPlaying: status === 'playing',
    isPaused: status === 'paused',
    isActive: status === 'playing' || status === 'paused',
    rate,
    currentItem,
    activeId: currentItem?.id ?? null,
    voicesReady,
    hasArabicVoice,
    noArabicVoice: isSupported && voicesReady && !hasArabicVoice,
    noArabicVoiceWarning,
    fallbackMessage: ARABIC_VOICE_UNAVAILABLE_MESSAGE,
    play,
    pause,
    resume,
    stop,
    setRate,
    cycleRate,
    clearWarning,
  };
}
