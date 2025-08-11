require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
const axios = require('axios');
const Message = require('./models/Message'); // Import the Message model
const Conversation = require('./models/Conversation'); // Import the Conversation model

const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Connect to MongoDB
console.log('MongoDB URI:', process.env.MONGODB_URI);
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => {
    console.error('MongoDB connection error:', err);
    console.error('Make sure MongoDB is running on the specified URI');
  });

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'Server is running',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

// Get chat history
// Get all conversations
app.get('/api/conversations', async (req, res) => {
  try {
    const conversations = await Conversation.find().sort({ createdAt: -1 });
    res.json(conversations);
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

// Create a new conversation
app.post('/api/conversations', async (req, res) => {
  try {
    const { title } = req.body;
    const conversation = new Conversation({ title });
    await conversation.save();
    res.json(conversation);
  } catch (error) {
    console.error('Error creating conversation:', error);
    res.status(500).json({ error: 'Failed to create conversation' });
  }
});

// Rename a conversation
app.patch('/api/conversations/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title } = req.body;
    const updated = await Conversation.findByIdAndUpdate(id, { title }, { new: true });
    res.json(updated);
  } catch (error) {
    console.error('Error renaming conversation:', error);
    res.status(500).json({ error: 'Failed to rename conversation' });
  }
});

// Delete a conversation and its messages
app.delete('/api/conversations/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await Message.deleteMany({ conversationId: id });
    await Conversation.findByIdAndDelete(id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting conversation:', error);
    res.status(500).json({ error: 'Failed to delete conversation' });
  }
});

// Get messages for a conversation
app.get('/api/conversations/:id/messages', async (req, res) => {
  try {
    const { id } = req.params;
    const messages = await Message.find({ conversationId: id }).sort({ timestamp: 1 });
    res.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// Ollama route
app.post('/api/chat', async (req, res) => {
  try {
    const { message, model = 'qwen2.5:0.5b', conversationId } = req.body;

    if (!message || !conversationId) {
      return res.status(400).json({ error: 'Message and conversationId are required' });
    }

    console.log('Sending request to Ollama:', { model, message });

    const response = await axios.post('http://localhost:11434/api/chat', {
      model,
      messages: [{ role: 'user', content: message }],
      stream: false
    });

    console.log('Ollama response:', response.data);

    // Save both question and answer in one document
    let dbStatus = 'not saved';
    let aiResponse = '';

    if (response.data && response.data.message && response.data.message.content) {
      aiResponse = response.data.message.content;
      const chatEntry = new Message({ question: message, answer: aiResponse, conversationId });
      console.log('Chat entry to be saved:', chatEntry);
      try {
        const saved = await chatEntry.save();
        console.log('Chat entry saved to MongoDB:', saved);
        dbStatus = 'saved';
      } catch (dbError) {
        console.error('Error saving chat entry to MongoDB:', dbError);
        dbStatus = dbError.message || 'error';
      }
    } else {
      console.error('Ollama response missing content:', response.data);
      aiResponse = 'Sorry, I could not generate a response.';
    }

    res.json({
      message: { content: aiResponse },
      dbStatus
    });
  } catch (error) {
    console.error('Ollama error:', error.message);
    if (error.code === 'ECONNREFUSED') {
      res.status(503).json({ error: 'Ollama service is not running. Please start Ollama first.' });
    } else {
      res.status(500).json({ error: 'Failed to get response from Ollama' });
    }
  }
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));