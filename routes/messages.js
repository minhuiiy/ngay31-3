const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { CheckLogin } = require('../utils/authHandler');
const messageSchema = require('../schemas/messages');

// GET "/:userID" - Get all messages between current user and userID
router.get('/:userID', CheckLogin, async (req, res) => {
    try {
        const currentUserId = req.user._id;
        const targetUserId = req.params.userID;
        
        const messages = await messageSchema.find({
            $or: [
                { from: currentUserId, to: targetUserId },
                { from: targetUserId, to: currentUserId }
            ]
        }).sort({ createdAt: 1 });
        
        res.status(200).send({
            success: true,
            data: messages
        });
    } catch (error) {
        res.status(500).send({
            success: false,
            message: error.message
        });
    }
});

// POST "/" - Send a message
// Expected format: { "to": "userID", "type": "text/file", "text": "path or text content" } or similar
router.post('/', CheckLogin, async (req, res) => {
    try {
        const currentUserId = req.user._id;
        const { to, type, text, file } = req.body;
        
        // Handling file or text type
        const messageType = type === 'file' ? 'file' : 'text';
        let messageText = '';
        if (messageType === 'file') {
            // If the user uploads a file path directly via text or file property
            messageText = file || text;
        } else {
            messageText = text;
        }
        
        const newMessage = await messageSchema.create({
            from: currentUserId,
            to: to,
            messageContent: {
                type: messageType,
                text: messageText
            }
        });
        
        res.status(201).send({
            success: true,
            data: newMessage
        });
    } catch (error) {
        res.status(500).send({
            success: false,
            message: error.message
        });
    }
});

// GET "/" - Get the last message of each conversation
router.get('/', CheckLogin, async (req, res) => {
    try {
        const currentUserId = req.user._id;

        // Find the last message for each user the current user has messaged or received from
        const lastMessages = await messageSchema.aggregate([
            {
                $match: {
                    $or: [
                        { from: currentUserId },
                        { to: currentUserId }
                    ]
                }
            },
            {
                $sort: { createdAt: -1 } // Sort by newest first
            },
            {
                $group: {
                    _id: {
                        $cond: [
                            { $eq: ["$from", currentUserId] },
                            "$to",
                            "$from"
                        ]
                    },
                    lastMessage: { $first: "$$ROOT" }
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "partnerInfo"
                }
            },
            {
                $unwind: {
                    path: "$partnerInfo",
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $project: {
                    _id: 0,
                    partnerId: "$_id",
                    partnerName: "$partnerInfo.username",
                    partnerAvatar: "$partnerInfo.avatarUrl",
                    lastMessage: 1
                }
            },
            {
                $sort: { "lastMessage.createdAt": -1 } // Sort entire list by recency
            }
        ]);

        res.status(200).send({
            success: true,
            data: lastMessages
        });
    } catch (error) {
        res.status(500).send({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;
