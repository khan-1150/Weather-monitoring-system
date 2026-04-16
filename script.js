/* ====== CONFIG ====== */
// Replace with your API keys
const OPENWEATHER_KEY = "YOUR_OPENWEATHER_KEY";
const NEWSAPI_KEY = "YOUR_NEWSAPI_KEY";

/* ====== DOM ====== */
const cityInput = document.getElementById("cityInput");
const cityBtn = document.getElementById("cityBtn");
const locBtn = document.getElementById("locBtn");
const weatherCard = document.getElementById("weatherCard");
const cityNameEl = document.getElementById("cityName");
const descEl = document.getElementById("desc");
const tempEl = document.getElementById("temp");
const humidityEl = document.getElementById("humidity");
const windEl = document.getElementById("wind");
const pressureEl = document.getElementById("pressure");
const weatherIcon = document.getElementById("weatherIcon");
const forecastCanvas = document.getElementById("forecastChart");

const newsList = document.getElementById("newsList");
const newsSearch = document.getElementById("newsSearch");
const newsBtn = document.getElementById("newsBtn");
const categorySelect = document.getElementById("categorySelect");
const countrySelect = document.getElementById("countrySelect");
const breakingInner = document.getElementById("breakingInner");
const savePrefBtn = document.getElementById("savePref");
const themeToggle = document.getElementById("themeToggle");

let forecastChart = null;
const voiceAssistantBtn = document.getElementById("voiceAssistant");
const voiceStatus = document.getElementById("voiceStatus");
const voiceLanguageSelect = document.getElementById("voiceLanguage");

console.log('Voice elements found:', {
  voiceAssistantBtn: !!voiceAssistantBtn,
  voiceStatus: !!voiceStatus,
  voiceLanguageSelect: !!voiceLanguageSelect
});

// Voice Assistant variables
let recognition = null;
let isListening = false;
let speechSynth = window.speechSynthesis;
let currentLanguage = 'en-US';
let availableVoices = [];

// Simple i18n strings for English and Hindi
const i18n = {
  en: {
    language_changed: 'Language changed',
    getting_weather: 'Getting weather for {city}',
    specify_city: 'Please specify a city name for weather information',
    searching_news: 'Searching news about {topic}',
    getting_latest_news: 'Getting latest news',
    getting_location: 'Getting weather for your current location',
    switching_dark: 'Switching to dark mode',
    switching_light: 'Switching to light mode',
    help_text: 'I can help with weather, news, location, and theme switching. Try saying: weather in Mumbai, news about technology, my location, or dark mode.',
    test_ok: 'Voice assistant is working perfectly!',
    unknown_command: 'I\'m not sure what you mean. Try saying help for available commands.',
    not_supported_browser: 'Voice recognition is not supported in this browser. Please use a modern browser like Chrome or Edge.',
    mic_denied: 'Microphone access denied. Please allow microphone permissions.',
    no_speech: 'No speech detected. Please speak clearly.',
    voice_error_generic: 'Sorry, I didn\'t catch that. Please try again.'
  },
  hi: {
    language_changed: 'भाषा बदल दी गई',
    getting_weather: '{city} के लिए मौसम ला रही हूँ',
    specify_city: 'कृपया मौसम के लिए शहर का नाम बताएं',
    searching_news: '{topic} के बारे में खबरें खोज रही हूँ',
    getting_latest_news: 'हाल की खबरें ला रही हूँ',
    getting_location: 'आपके वर्तमान स्थान के लिए मौसम ले रही हूँ',
    switching_dark: 'डार्क मोड चालू कर रही हूँ',
    switching_light: 'लाइट मोड चालू कर रही हूँ',
    help_text: 'मैं मौसम, खबरें, स्थान और थीम बदलने में मदद कर सकती हूँ। कहें: मुंबई में मौसम, टेक्नोलॉजी के बारे में खबरें, मेरा स्थान, या डार्क मोड।',
    test_ok: 'वॉइस असिस्टेंट सही काम कर रहा है!',
    unknown_command: 'मुझे समझ नहीं आया। उपलब्ध कमांड के लिए मदद कहें।',
    not_supported_browser: 'यह ब्राउज़र वॉइस रिकग्निशन का समर्थन नहीं करता। कृपया Chrome या Edge का उपयोग करें।',
    mic_denied: 'माइक्रोफ़ोन एक्सेस अस्वीकृत। कृपया माइक्रोफ़ोन अनुमति दें।',
    no_speech: 'कोई आवाज़ नहीं मिली। कृपया स्पष्ट रूप से बोलें।',
    voice_error_generic: 'क्षमा करें, मैं सुन नहीं पायी। कृपया फिर प्रयास करें।'
  }
};

function t(key, params){
  const lang = currentLanguage && currentLanguage.startsWith('hi') ? 'hi' : 'en';
  let s = (i18n[lang] && i18n[lang][key]) || (i18n.en && i18n.en[key]) || key;
  if(params){ Object.keys(params).forEach(k=> { s = s.replace(`{${k}}`, params[k]); }); }
  return s;
}

// Initialize voice assistant
function initVoiceAssistant() {
  console.log('Initializing voice assistant...');
  
  // Check browser support
  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    console.warn('Speech recognition not supported');
    voiceAssistantBtn.disabled = true;
    voiceAssistantBtn.textContent = '🎤 Not Supported';
    voiceAssistantBtn.title = 'Voice assistant not supported in this browser';
    return;
  }

  if (!speechSynth) {
    console.warn('Speech synthesis not supported');
    voiceAssistantBtn.disabled = true;
    voiceAssistantBtn.textContent = '🎤 No Speech';
    voiceAssistantBtn.title = 'Speech synthesis not supported';
    return;
  }

  // Initialize speech recognition
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = currentLanguage;

  // Load voices
  loadVoices();

  // Set up event handlers
  recognition.onstart = () => {
    isListening = true;
    voiceAssistantBtn.classList.add('listening');
    showVoiceStatus('Listening...', '🎤');
    console.log('Voice recognition started');
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript.toLowerCase().trim();
    console.log('Heard:', transcript);
    hideVoiceStatus();
    resetVoiceButton();

    // Show what was heard
    showVoiceStatus(`"${transcript}"`, '💬');
    setTimeout(() => hideVoiceStatus(), 2000);

    processVoiceCommand(transcript);
  };

  recognition.onerror = (event) => {
    console.error('Speech recognition error:', event.error);
    hideVoiceStatus();
    resetVoiceButton();

    let errorMessage = t('voice_error_generic');
    if (event.error === 'not-allowed') {
      errorMessage = t('mic_denied');
    } else if (event.error === 'no-speech') {
      errorMessage = t('no_speech');
    }

    speak(errorMessage);
  };

  recognition.onend = () => {
    isListening = false;
    resetVoiceButton();
    console.log('Voice recognition ended');
  };

  // Language selector
  voiceLanguageSelect.addEventListener('change', (e) => {
    currentLanguage = e.target.value;
    if (recognition) {
      recognition.lang = currentLanguage;
    }
    speak(t('language_changed'));
  });

  // Enable button
  voiceAssistantBtn.disabled = false;
  voiceAssistantBtn.textContent = '🎤 Voice Assistant';
  voiceAssistantBtn.title = 'Click to start voice assistant';

  // Attach click handler
  voiceAssistantBtn.addEventListener('click', toggleVoiceAssistant);

  console.log('Voice assistant initialized successfully');
}

// Toggle voice assistant
function toggleVoiceAssistant() {
  if (!recognition) {
    speak(t('voice_error_generic'));
    return;
  }

  if (isListening) {
    recognition.stop();
    return;
  }

  try {
    recognition.start();
  } catch (error) {
    console.error('Error starting recognition:', error);
    speak(t('voice_error_generic'));
  }
}

// Load available voices
function loadVoices() {
  availableVoices = speechSynth.getVoices();
  console.log('Loaded', availableVoices.length, 'voices');

  // If voices not loaded yet, try again
  if (availableVoices.length === 0) {
    setTimeout(loadVoices, 100);
  }
}

// Process voice commands
function processVoiceCommand(command) {
  console.log('Processing command:', command);

  const lowerCommand = command.toLowerCase();

  // Weather commands (English + Hindi)
  if (lowerCommand.includes('weather') || lowerCommand.includes('temperature') || lowerCommand.includes('forecast') || lowerCommand.includes('मौसम') || lowerCommand.includes('तापमान') || lowerCommand.includes('पूर्वानुमान')) {
    let city = extractCityFromCommand(command);
    if (city) {
      // Update the city input so UI reflects spoken city
      try { cityInput.value = city; cityInput.placeholder = city; } catch(e) { /* ignore if element missing */ }
      speak(t('getting_weather', { city }));
      fetchWeatherByCity(city);
    } else {
      speak(t('specify_city'));
    }
    return;
  }

  // News commands (English + Hindi)
  if (lowerCommand.includes('news') || lowerCommand.includes('headlines') || lowerCommand.includes('समाचार') || lowerCommand.includes('खबर') || lowerCommand.includes('हेडलाइंस')) {
    if (lowerCommand.includes('about') || lowerCommand.includes('on') || lowerCommand.includes('के बारे में') || lowerCommand.includes('बारे में') || lowerCommand.includes('पर')) {
      const topic = extractTopicFromCommand(command);
      if (topic) {
        speak(t('searching_news', { topic }));
        fetchNews({ q: topic });
      } else {
        speak(t('getting_latest_news'));
        fetchNews({});
      }
    } else {
      speak(t('getting_latest_news'));
      fetchNews({});
    }
    return;
  }

  // Location command (English + Hindi)
  if (lowerCommand.includes('location') || lowerCommand.includes('my location') || lowerCommand.includes('current location') || lowerCommand.includes('स्थान') || lowerCommand.includes('मेरा स्थान') || lowerCommand.includes('वर्तमान स्थान') || lowerCommand.includes('लोकेशन')) {
    speak(t('getting_location'));
    useGeolocation();
    return;
  }

  // Theme commands (English + Hindi)
  if (lowerCommand.includes('dark mode') || lowerCommand.includes('dark theme') || lowerCommand.includes('dark') || lowerCommand.includes('डार्क मोड') || lowerCommand.includes('डार्क थीम') || lowerCommand.includes('अंधेरा')) {
    speak(t('switching_dark'));
    toggleTheme();
    return;
  }

  if (lowerCommand.includes('light mode') || lowerCommand.includes('light theme') || lowerCommand.includes('light') || lowerCommand.includes('लाइट मोड') || lowerCommand.includes('लाइट थीम') || lowerCommand.includes('रोशनी') || lowerCommand.includes('हल्का')) {
    speak(t('switching_light'));
    toggleTheme();
    return;
  }

  // Help command (English + Hindi)
  if (lowerCommand.includes('help') || lowerCommand.includes('commands') || lowerCommand.includes('what can you do') || lowerCommand.includes('मदद') || lowerCommand.includes('कमांड') || lowerCommand.includes('क्या कर सकते')) {
    speak(t('help_text'));
    return;
  }

  // Test command
  if (lowerCommand.includes('test') || lowerCommand.includes('परीक्षण') || lowerCommand.includes('टेस्ट') || lowerCommand.includes('जाँच')) {
    speak(t('test_ok'));
    return;
  }

  // Unknown command
  speak(t('unknown_command'));
}

// Load available voices
function loadVoices() {
  availableVoices = speechSynth.getVoices();
  console.log('Loaded', availableVoices.length, 'voices');

  // If voices not loaded yet, try again
  if (availableVoices.length === 0) {
    setTimeout(loadVoices, 100);
  }
}

// Toggle voice assistant
function toggleVoiceAssistant() {
  console.log('Voice assistant button clicked');
  if (!recognition) {
    console.log('Recognition not available');
    alert(t('not_supported_browser'));
    return;
  }

  if (isListening) {
    console.log('Stopping recognition');
    recognition.stop();
    return;
  }

  console.log('Starting recognition');
  try {
    recognition.start();
  } catch (error) {
    console.error('Error starting recognition:', error);
    speak(t('voice_error_generic'));
  }
}

// Extract topic from news command
function extractTopicFromCommand(command) {
  const patterns = [
    /(?:news|headlines)(?:\s+(?:about|on|regarding))?\s+(.+)/i,
    /(?:about|on|regarding)\s+(.+)/i,
    // Hindi patterns: 'समाचार के बारे में टेक्नोलॉजी', 'के बारे में', 'बारे में', 'पर'
    /(?:समाचार|खबर|हेडलाइंस)(?:\s+(?:के बारे में|बारे में|पर))?\s+(.+)/i,
    /(?:के बारे में|बारे में|पर)\s+(.+)/i
  ];

  for (const pattern of patterns) {
    const match = command.match(pattern);
    if (match) {
      return match[1].trim();
    }
  }

  return null;
}

// Extract city from weather command
function extractCityFromCommand(command) {
  const patterns = [
    /(?:weather|temperature|forecast)(?:\s+(?:in|for|of))?\s+(.+)/i,
    /(?:in|for|of)\s+(.+)/i,
    // Hindi patterns: 'मुंबई में मौसम', 'मुंबई का मौसम', 'का मौसम', 'में'
    /(?:मौसम|तापमान|पूर्वानुमान)(?:\s+(?:में|का|की|के))?\s+(.+)/i,
    /(.+)\s+(?:में|का|की|के)\s*(?:मौसम)?/i,
    /(?:में|का|की|के)\s+(.+)/i
  ];

  for (const pattern of patterns) {
    const match = command.match(pattern);
    if (match) {
      return match[1].trim();
    }
  }

  return null;
}

// Speak text
function speak(text) {
  console.log('Speaking:', text);

  // Show text feedback
  showVoiceStatus(text, '💬');
  setTimeout(() => hideVoiceStatus(), 3000);

  if (!speechSynth) {
    console.warn('Speech synthesis not available');
    return;
  }

  // Cancel any ongoing speech
  speechSynth.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = currentLanguage;
  utterance.rate = currentLanguage.startsWith('hi') ? 0.8 : 0.9;
  utterance.pitch = 1;
  utterance.volume = 0.8;

  // Find suitable voice
  const suitableVoice = availableVoices.find(voice =>
    voice.lang.startsWith(currentLanguage.split('-')[0])
  );

  if (suitableVoice) {
    utterance.voice = suitableVoice;
    console.log('Using voice:', suitableVoice.name);
  } else {
    console.log('Using default voice');
  }

  // Update button status
  updateVoiceStatus('speaking');

  utterance.onend = () => {
    updateVoiceStatus('idle');
  };

  utterance.onerror = (error) => {
    console.error('Speech error:', error);
    updateVoiceStatus('idle');
  };

  speechSynth.speak(utterance);
}

// Voice status functions
function showVoiceStatus(text, icon = '🎤') {
  const voiceIcon = voiceStatus.querySelector('.voice-icon');
  const voiceText = voiceStatus.querySelector('.voice-text');

  if (voiceIcon) voiceIcon.textContent = icon;
  if (voiceText) voiceText.textContent = text;

  voiceStatus.style.display = 'block';
}

function hideVoiceStatus() {
  voiceStatus.style.display = 'none';
}

function resetVoiceButton() {
  voiceAssistantBtn.classList.remove('listening', 'speaking');
}

function updateVoiceStatus(status) {
  resetVoiceButton();
  if (status === 'listening') {
    voiceAssistantBtn.classList.add('listening');
  } else if (status === 'speaking') {
    voiceAssistantBtn.classList.add('speaking');
  }
}

/* ====== INIT ====== */
document.addEventListener("DOMContentLoaded", initApp);
cityBtn.addEventListener("click", () => fetchWeatherByCity(cityInput.value.trim()));
locBtn.addEventListener("click", useGeolocation);
newsBtn.addEventListener("click", () => fetchNews({q: newsSearch.value.trim(), category: categorySelect.value}));
savePrefBtn.addEventListener("click", savePreferences);
countrySelect.addEventListener("change", () => fetchNews({}));
themeToggle.addEventListener("click", toggleTheme);

function initApp(){
  loadTheme();
  const prefs = loadPreferences();
  if(prefs?.defaultCity) {
    cityInput.value = prefs.defaultCity;
    fetchWeatherByCity(prefs.defaultCity);
  } else {
    // Try geolocation, but also set a fallback
    useGeolocation();
    setTimeout(() => {
      if (cityNameEl.textContent === '—') {
        fetchWeatherByCity("Mumbai");
        cityInput.value = "Mumbai";
      }
    }, 3000);
  }

  fetchNews({}); // load news
  loadBreakingNewsTicker();
  
  // Initialize voice assistant
  initVoiceAssistant();
}

/* ====== THEME & PREFS ====== */
function toggleTheme(){
  document.body.classList.toggle("dark");
  localStorage.setItem("isDark", document.body.classList.contains("dark") ? "1":"0");
}
function loadTheme(){
  const isDark = localStorage.getItem("isDark");
  if(isDark === "1") document.body.classList.add("dark");
}
function savePreferences(){
  const prefs = {
    defaultCity: cityInput.value.trim() || null,
    newsCategory: categorySelect.value || null,
    newsCountry: countrySelect.value || "in"
  };
  localStorage.setItem("infosphere_prefs", JSON.stringify(prefs));
  alert("Preferences saved locally.");
}
function loadPreferences(){
  const s = localStorage.getItem("infosphere_prefs");
  if(!s) return null;
  try { return JSON.parse(s); } catch(e){ return null; }
}

/* ====== WEATHER (OpenWeatherMap) ====== */
async function fetchWeatherByCity(city){
  console.log('🌤️ fetchWeatherByCity called with city:', city);
  if(!city) {
    console.error('No city provided');
    return alert("Enter a city name.");
  }
  // reflect the requested city in the input/placeholder
  try { cityInput.value = city; cityInput.placeholder = city; } catch(e) { /* ignore */ }
  const cacheKey = `weather_${city.toLowerCase()}`;
  const cached = getCache(cacheKey, 10*60); // 10 minutes
  if(cached){ renderWeather(cached); return; }

  // For demo purposes, use mock data if API keys are invalid
  console.log('🌤️ Attempting to fetch real weather data...');
  
  try {
    // Current weather
    const curUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=metric&appid=${OPENWEATHER_KEY}`;
    console.log('🌤️ Fetching current weather from:', curUrl);
    const curResp = await fetch(curUrl);
    console.log('🌤️ Current weather response status:', curResp.status);
    
    if(!curResp.ok) {
      const errorText = await curResp.text();
      console.error('🌤️ Current weather API error:', curResp.status, errorText);
      throw new Error(`Weather API error: ${curResp.status} - ${errorText}`);
    }
    const curData = await curResp.json();
    console.log('🌤️ Current weather data received:', curData);

    // 7-day forecast using 5-day forecast API
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&units=metric&appid=${OPENWEATHER_KEY}`;
    console.log('🌤️ Fetching forecast from:', forecastUrl);
    const forecastResp = await fetch(forecastUrl);
    console.log('🌤️ Forecast response status:', forecastResp.status);
    
    if(!forecastResp.ok) {
      const errorText = await forecastResp.text();
      console.error('🌤️ Forecast API error:', forecastResp.status, errorText);
      throw new Error(`Forecast API error: ${forecastResp.status} - ${errorText}`);
    }
    const forecastData = await forecastResp.json();
    console.log('🌤️ Forecast data received:', forecastData);

    // Group forecast data by day
    const dailyForecast = groupForecastByDay(forecastData.list);

    const payload = { cur: curData, forecast: forecastData, daily: dailyForecast, fetchedAt: Date.now() };
    setCache(cacheKey, payload);
    renderWeather(payload);

  } catch (err) {
    console.error('🌤️ Real API failed, using mock data:', err.message);
    console.log('🌤️ Using mock weather data for demo');
    
    // Mock data for demonstration
    const mockData = {
      cur: {
        name: city,
        sys: { country: "IN" },
        weather: [{ description: "clear sky", icon: "01d" }],
        main: { temp: 28, humidity: 65, pressure: 1013 },
        wind: { speed: 3.5 }
      },
      daily: [
        { dt: Date.now()/1000, temp: { day: 28, min: 24, max: 32 }, weather: [{ description: "clear sky", icon: "01d" }], pop: 0.1 },
        { dt: Date.now()/1000 + 86400, temp: { day: 29, min: 25, max: 33 }, weather: [{ description: "few clouds", icon: "02d" }], pop: 0.2 },
        { dt: Date.now()/1000 + 172800, temp: { day: 27, min: 23, max: 31 }, weather: [{ description: "scattered clouds", icon: "03d" }], pop: 0.3 },
        { dt: Date.now()/1000 + 259200, temp: { day: 26, min: 22, max: 30 }, weather: [{ description: "broken clouds", icon: "04d" }], pop: 0.4 },
        { dt: Date.now()/1000 + 345600, temp: { day: 25, min: 21, max: 29 }, weather: [{ description: "shower rain", icon: "09d" }], pop: 0.7 },
        { dt: Date.now()/1000 + 432000, temp: { day: 24, min: 20, max: 28 }, weather: [{ description: "rain", icon: "10d" }], pop: 0.8 },
        { dt: Date.now()/1000 + 518400, temp: { day: 23, min: 19, max: 27 }, weather: [{ description: "thunderstorm", icon: "11d" }], pop: 0.9 }
      ],
      fetchedAt: Date.now()
    };
    
    // Cache the mock data
    setCache(cacheKey, mockData);
    renderWeather(mockData);
    
    alert("Using demo weather data. Real APIs may be unavailable.");
  }
}

async function fetchWeatherByCoords(lat, lon){
  const cacheKey = `weather_${lat.toFixed(3)}_${lon.toFixed(3)}`;
  const cached = getCache(cacheKey, 10*60);
  if(cached){ renderWeather(cached); return; }

  try {
    const curUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${OPENWEATHER_KEY}`;
    const curResp = await fetch(curUrl);
    const curData = await curResp.json();

    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${OPENWEATHER_KEY}`;
    const forecastResp = await fetch(forecastUrl);
    const forecastData = await forecastResp.json();

    // Group forecast data by day
    const dailyForecast = groupForecastByDay(forecastData.list);

    const payload = { cur: curData, forecast: forecastData, daily: dailyForecast, fetchedAt: Date.now() };
    setCache(cacheKey, payload);
    renderWeather(payload);

  } catch (err) {
    alert("Weather fetch error: " + err.message);
    console.error(err);
  }
}

function renderWeather(data){
  const cur = data.cur;
  const daily = data.daily;
  cityNameEl.textContent = `${cur.name}, ${cur.sys?.country || ""}`;
  // update the input placeholder/value so the UI shows the resolved location
  try {
    if(cur.name) {
      cityInput.placeholder = cur.name;
      cityInput.value = cur.name;
    }
  } catch(e) { /* ignore if inputs missing */ }
  descEl.textContent = cur.weather?.[0]?.description || "—";
  tempEl.textContent = `${Math.round(cur.main?.temp || 0)}°C`;
  humidityEl.textContent = cur.main?.humidity ?? "--";
  windEl.textContent = cur.wind?.speed ?? "--";
  pressureEl.textContent = cur.main?.pressure ?? "--";
  const icon = cur.weather?.[0]?.icon;
  weatherIcon.src = icon ? `https://openweathermap.org/img/wn/${icon}@2x.png` : "";

  // forecast chart (7 day)
  if(daily){
    console.log('Rendering forecast with', daily.length, 'days of data');
    const labels = daily.slice(0,7).map((d,i) => {
      const dt = new Date(d.dt * 1000);
      return dt.toLocaleDateString(undefined, { weekday: 'short' });
    });
    const temps = daily.slice(0,7).map(d=>Math.round(d.temp.day));
    renderChart(labels, temps);

    // Render 7-day forecast cards
    try{
      console.log('Calling renderForecastCards with', daily.slice(1,8).length, 'cards');
      renderForecastCards(daily.slice(1,8));
    } catch(e){ console.error('Forecast render error:', e.message, e.stack); }
  }
}

function renderForecastCards(dailyArr){
  console.log('renderForecastCards called with', dailyArr?.length, 'items');
  const container = document.getElementById('forecastCards');
  console.log('Container element:', container);
  if(!container) {
    console.error('forecastCards container not found!');
    return;
  }
  container.innerHTML = '';
  dailyArr.forEach((d, idx) => {
    const dt = new Date(d.dt * 1000);
    const day = dt.toLocaleDateString(undefined, { weekday: 'short' });
    const icon = d.weather?.[0]?.icon ? `https://openweathermap.org/img/wn/${d.weather[0].icon}@2x.png` : '';
    const desc = d.weather?.[0]?.description || '';
    const min = Math.round(d.temp?.min ?? 0);
    const max = Math.round(d.temp?.max ?? 0);
    const pop = typeof d.pop !== 'undefined' ? Math.round(d.pop * 100) : '--';

    const card = document.createElement('div');
    card.className = 'forecast-card';
    card.innerHTML = `
      <div class="day">${day}</div>
      <div class="icon">${icon ? `<img src="${icon}" alt="icon" width="48" height="48">` : ''}</div>
      <div class="muted">${desc}</div>
      <div class="temp">${max}° / ${min}°</div>
      <div class="muted">Precip: ${pop}%</div>
    `;
    container.appendChild(card);
  });
  console.log('Forecast cards rendered:', dailyArr.length);
}

function renderChart(labels, data){
  if(forecastChart){
    forecastChart.data.labels = labels;
    forecastChart.data.datasets[0].data = data;
    forecastChart.update();
    return;
  }

  const ctx = forecastCanvas.getContext('2d');
  forecastChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Day Temp (°C)',
        data,
        tension: 0.35,
        fill: true,
        borderWidth: 2,
        pointRadius: 2
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: false }
      }
    }
  });
}

function groupForecastByDay(list) {
  const days = {};
  list.forEach(item => {
    const date = new Date(item.dt * 1000).toDateString();
    if (!days[date]) {
      days[date] = {
        dt: item.dt,
        temp: { min: item.main.temp_min, max: item.main.temp_max, day: item.main.temp },
        weather: item.weather,
        pop: item.pop || 0,
        count: 1
      };
    } else {
      days[date].temp.min = Math.min(days[date].temp.min, item.main.temp_min);
      days[date].temp.max = Math.max(days[date].temp.max, item.main.temp_max);
      days[date].temp.day = (days[date].temp.day * days[date].count + item.main.temp) / (days[date].count + 1);
      days[date].pop = Math.max(days[date].pop, item.pop || 0);
      days[date].count++;
    }
  });
  return Object.values(days).sort((a, b) => a.dt - b.dt);
}

function useGeolocation(){
  if(!navigator.geolocation) {
    alert("Geolocation not supported.");
    return;
  }
  navigator.geolocation.getCurrentPosition((pos)=>{
    const { latitude, longitude } = pos.coords;
    fetchWeatherByCoords(latitude, longitude);
  }, (err)=>{
    console.warn("Geo error", err);
    // fallback to saved city
    const prefs = loadPreferences();
    if(prefs?.defaultCity) fetchWeatherByCity(prefs.defaultCity);
    else fetchWeatherByCity("New Delhi");
  });
}

async function fetchNews({q="", category=""} = {}){
  newsList.innerHTML = "<p>Loading news...</p>";
  const country = countrySelect.value || "in";
  const pageSize = 12;

  let url;
  if(q){
    url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(q)}&pageSize=${pageSize}&sortBy=publishedAt&apiKey=${NEWSAPI_KEY}`;
  } else {
    url = `https://newsapi.org/v2/top-headlines?country=${country}&pageSize=${pageSize}&apiKey=${NEWSAPI_KEY}`;
    if(category) url += `&category=${category}`;
  }

  const cacheKey = `news_${country}_${category || 'top'}_${q || 'q'}`;
  const cached = getCache(cacheKey, 5*60); // 5 min
  if(cached){ renderNews(cached.articles); loadBreakingFromArticles(cached.articles); document.querySelector('.news-panel').scrollIntoView({ behavior: 'smooth' }); return; }

  try {
    const resp = await fetch(url);
    if(!resp.ok) throw new Error("News fetch failed");
    const data = await resp.json();
    if(data.status !== "ok") throw new Error(data.message || "News error");
    setCache(cacheKey, data);
    renderNews(data.articles);
    loadBreakingFromArticles(data.articles);
    document.querySelector('.news-panel').scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    newsList.innerHTML = `<p>Error loading news: ${err.message}</p>`;
    console.error(err);
    speak('Sorry, I couldn\'t load the news. Please check your internet connection or try again later.');
  }
}

function renderNews(articles){
  if(!articles || !articles.length){
    newsList.innerHTML = "<p>No articles found.</p>"; return;
  }
  newsList.innerHTML = "";
  articles.forEach(a => {
    const item = document.createElement("div");
    item.className = "news-item";
    item.innerHTML = `
      <img src="${a.urlToImage || 'https://via.placeholder.com/200x120?text=No+Image'}" alt="img"/>
      <div class="meta">
        <h3>${a.title || 'Untitled'}</h3>
        <p>${summarizeText(a.description || a.content || "", 24)}</p>
        <a href="${a.url}" target="_blank" rel="noopener">Read full article →</a>
      </div>
    `;
    newsList.appendChild(item);
  });
}

function loadBreakingFromArticles(articles){
  const headlines = (articles || []).slice(0,8).map(a => a.title).filter(Boolean);
  const text = headlines.length ? headlines.join(' •   ') : 'No breaking news.';
  const marqWrap = document.getElementById('marqWrap');
  function escapeHtml(s){
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  if(marqWrap){
    const safe = escapeHtml(text);
    marqWrap.innerHTML = `<span class="marq-item">${safe}</span><span class="marq-item">${safe}</span>`;
  } else {
    breakingInner.textContent = text;
  }
}

function loadBreakingNewsTicker(){
  // fetch general top headlines for ticker
  fetchNews({});
}

function summarizeText(text, maxWords = 30){
  if(!text) return "";
  const sents = text.split(/[.?!]\s/).filter(Boolean);
  let base = sents[0] || text;
  const words = base.split(/\s+/);
  if(words.length <= maxWords) return base;
  return words.slice(0,maxWords).join(" ") + "…";
}

function setCache(key, value){
  const payload = { v: value, t: Date.now() };
  localStorage.setItem(key, JSON.stringify(payload));
}

function getCache(key, maxAgeSeconds){
  try{
    const raw = localStorage.getItem(key);
    if(!raw) return null;
    const parsed = JSON.parse(raw);
    if(!parsed.t) return parsed.v;
    const age = (Date.now() - parsed.t)/1000;
    if(maxAgeSeconds && age > maxAgeSeconds) { localStorage.removeItem(key); return null; }
    return parsed.v;
  } catch(e) { return null; }
}

(function autoLoadSavedPrefs(){
  const prefs = loadPreferences();
  if(prefs){
    if(prefs.newsCategory) categorySelect.value = prefs.newsCategory;
    if(prefs.newsCountry) countrySelect.value = prefs.newsCountry;
    if(prefs.defaultCity) cityInput.value = prefs.defaultCity;
  }
})();