# ChatbotQwen

A full-stack AI chatbot web application built with the MERN stack (MongoDB, Express, React, Node.js) and Ollama for local LLM inference. Inspired by ChatGPT, this project features multi-conversation tabs, markdown support, typing effects, and a modern, professional UI.

## Features

- **Multi-tab Conversations:** Start new chats, switch between conversations, and delete tabs (with all messages).
- **AI-Powered Chat:** Uses Ollama for local LLM responses (Qwen).
- **Markdown Support:** AI responses are rendered with full markdown formatting.
- **Typing Effect:** AI responses appear with a smooth typing animation.
- **Tab Renaming:** Tabs are automatically renamed based on the conversation topic.
- **Modern UI:** Clean, responsive design with a sidebar for chat tabs, inspired by ChatGPT.
- **MongoDB Persistence:** All chats and conversations are stored in MongoDB.

## Tech Stack

- **Frontend:** React, react-markdown, CSS
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB
- **AI Model:** Ollama (local LLM server)

## Getting Started

### Prerequisites

- Node.js & npm
- MongoDB (local or cloud)
- Ollama (local LLM server)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/chatbotQwen.git
   cd chatbotQwen
   ```
2. **Install dependencies:**
   ```bash
   cd server
   npm install
   cd ../client
   npm install
   ```
3. **Configure environment variables:**
   - Create a `.env` file in the `server` folder:
     ```env
     MONGODB_URI=mongodb://localhost:27017/chatbotQwen
     PORT=5000
     ```
4. **Start MongoDB** (if running locally)
5. **Start Ollama** (see [Ollama docs](https://ollama.com/))
6. **Run the backend:**
   ```bash
   cd server
   npm start
   ```
7. **Run the frontend:**
   ```bash
   cd client
   npm start
   ```
8. **Open your browser:**
   - Visit `http://localhost:3000`

## Usage

- Start a new chat by clicking the `+` button in the sidebar.
- Switch between conversations by clicking tabs.
- Delete a conversation by clicking the `×` button on a tab.
- Type your message and press Enter to chat with the AI.
- AI responses support markdown formatting and display with a typing effect.

## Customization

- **Change AI Model:** Edit the default model in `server/server.js` (`model = 'qwen2.5:0.5b'`).
- **Intents & Responses:** Customize `server/config/intent.json` for intent-based features.
- **Styling:** Edit `client/src/App.css` for UI tweaks.

## License

MIT

---
