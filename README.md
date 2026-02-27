# Raaja AI - Voice Studio

A premium, unified AI audio intelligence platform designed for seamless transcription, translation, and dubbing.

## 🚀 Features

- **Professional Voice Studio**: A modern, dark-themed dashboard built for high-performance audio processing.
- **AI Transcription**: High-accuracy speech-to-text integration via ElevenLabs Scribe.
- **AI Dubbing**: Seamlessly translate audio content while preserving the original speaker's voice characteristics.
- **Neural Translation**: Fast and accurate translation across 8+ languages including Tamil, Hindi, French, and Japanese.
- **Mic Fallback**: Built-in browser speech recognition to ensure continuity even when API permissions are limited.

## 🛠️ Technology Stack

- **Frontend**: React.js + Vite
- **AI Engine**: ElevenLabs API (STT & Dubbing)
- **Translation**: Google Neural Machine Translation
- **Styling**: Modern CSS with Glassmorphism and Fluid Animations

## 🚦 Getting Started

1. **Clone the repository**
   ```bash
   git clone https://github.com/raajamech/BNG-Project1.git
   cd BNG-Project1
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```

4. **Access the platform**
   Open `http://localhost:5173` and log in with your ElevenLabs API Key.

## ⚠️ Configuration Note

Ensure your ElevenLabs API key has the **'Scribe' (Speech-to-Text)** permission enabled for automatic transcription. If transcription is locked, use the integrated **Mic Fallback** tool to dictate or paste text manually.

---

Built with ❤️ for Black n Green.
