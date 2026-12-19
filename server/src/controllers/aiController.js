import mongoose from 'mongoose';
import CoachChat from '../models/CoachChat.js';
import { AppError } from '../utils/AppError.js';
import {
  generateChatResponse,
  generateRecommendations,
} from '../services/aiCoachService.js';
import {
  aiChatSchema,
  createCoachChatSchema,
  renameCoachChatSchema,
} from '../validators/aiValidators.js';

function buildChatTitleFromMessage(message) {
  const cleaned = message.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 44) return cleaned;
  return `${cleaned.slice(0, 41)}...`;
}

function serializeChatSummary(chat) {
  const messages = chat.messages || [];
  const last = messages[messages.length - 1];
  return {
    id: chat._id.toString(),
    title: chat.title,
    messageCount: messages.length,
    lastMessage: last ? last.content : '',
    updatedAt: chat.updatedAt,
    createdAt: chat.createdAt,
  };
}

function serializeChatDetail(chat) {
  return {
    id: chat._id.toString(),
    title: chat.title,
    updatedAt: chat.updatedAt,
    createdAt: chat.createdAt,
    messages: (chat.messages || []).map((m) => ({
      id: m._id.toString(),
      role: m.role,
      content: m.content,
      source: m.source,
      isWarning: Boolean(m.isWarning),
      createdAt: m.createdAt,
    })),
  };
}

export async function getAiRecommendations(req, res, next) {
  try {
    const data = await generateRecommendations(req.user._id);
    return res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listAiChats(req, res, next) {
  try {
    const chats = await CoachChat.find({ userId: req.user._id })
      .sort({ updatedAt: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      chats: chats.map(serializeChatSummary),
    });
  } catch (error) {
    return next(error);
  }
}

export async function createAiChat(req, res, next) {
  try {
    const parsed = createCoachChatSchema.parse(req.body || {});
    const chat = await CoachChat.create({
      userId: req.user._id,
      title: parsed.title,
      messages: [],
    });

    return res.status(201).json({
      success: true,
      chat: serializeChatDetail(chat),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAiChat(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new AppError('Invalid chat id', 400);
    }

    const chat = await CoachChat.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!chat) {
      throw new AppError('Chat session not found', 404);
    }

    return res.status(200).json({
      success: true,
      chat: serializeChatDetail(chat),
    });
  } catch (error) {
    return next(error);
  }
}

export async function renameAiChat(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new AppError('Invalid chat id', 400);
    }

    const parsed = renameCoachChatSchema.parse(req.body);
    const chat = await CoachChat.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: { title: parsed.title } },
      { new: true }
    );

    if (!chat) {
      throw new AppError('Chat session not found', 404);
    }

    return res.status(200).json({
      success: true,
      chat: serializeChatSummary(chat),
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteAiChat(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new AppError('Invalid chat id', 400);
    }

    const deleted = await CoachChat.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!deleted) {
      throw new AppError('Chat session not found', 404);
    }

    return res.status(200).json({
      success: true,
      message: 'Chat deleted',
    });
  } catch (error) {
    return next(error);
  }
}

export async function postAiChat(req, res, next) {
  try {
    const parsed = aiChatSchema.parse(req.body);

    let chat = null;
    if (parsed.chatId) {
      if (!mongoose.Types.ObjectId.isValid(parsed.chatId)) {
        throw new AppError('Invalid chat id', 400);
      }
      chat = await CoachChat.findOne({
        _id: parsed.chatId,
        userId: req.user._id,
      });
      if (!chat) {
        throw new AppError('Chat session not found', 404);
      }
    }

    const effectiveHistory =
      chat && chat.messages.length > 0
        ? chat.messages.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          }))
        : parsed.history;

    const data = await generateChatResponse(req.user._id, {
      message: parsed.message,
      history: effectiveHistory,
    });

    if (!chat) {
      chat = await CoachChat.create({
        userId: req.user._id,
        title: buildChatTitleFromMessage(parsed.message),
        messages: [
          { role: 'user', content: parsed.message, source: 'user', isWarning: false },
          {
            role: 'assistant',
            content: data.reply,
            source: data.source,
            isWarning: Boolean(data.isWarning),
          },
        ],
      });
    } else {
      if (chat.messages.length === 0 && chat.title === 'New Eco Chat') {
        chat.title = buildChatTitleFromMessage(parsed.message);
      }
      chat.messages.push(
        { role: 'user', content: parsed.message, source: 'user', isWarning: false },
        {
          role: 'assistant',
          content: data.reply,
          source: data.source,
          isWarning: Boolean(data.isWarning),
        }
      );
      await chat.save();
    }

    return res.status(200).json({
      success: true,
      ...data,
      chat: serializeChatDetail(chat),
    });
  } catch (error) {
    return next(error);
  }
}
