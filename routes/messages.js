const express = require('express');
const router = express.Router();
const { CheckLogin } = require('../utils/authHandler');
const messageSchema = require('../schemas/messages');

router.get('/:userID', CheckLogin, async (req, res) => {
    try {
        let messages = await messageSchema.find({
            $or: [
                { from: req.user._id, to: req.params.userID },
                { from: req.params.userID, to: req.user._id }
            ]
        }).sort({ createdAt: 1 });

        res.status(200).send(messages);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.post('/', CheckLogin, async (req, res) => {
    try {
        let newMessage = await messageSchema.create({
            from: req.user._id,
            to: req.body.to,
            messageContent: {
                type: req.body.type,
                text: req.body.text
            }
        });

        res.status(201).send(newMessage);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.get('/', CheckLogin, async (req, res) => {
    try {
        let userId = req.user._id.toString();

        let allMessages = await messageSchema.find({
            $or: [{ from: req.user._id }, { to: req.user._id }]
        }).sort({ createdAt: -1 }).populate('from to');

        let mapTinNhan = new Map();

        for (let msg of allMessages) {
            let isAmISender = msg.from._id.toString() === userId;
            let partner = isAmISender ? msg.to : msg.from;
            let partnerId = partner._id.toString();

            if (!mapTinNhan.has(partnerId)) {
                mapTinNhan.set(partnerId, {
                    partner: {
                        _id: partner._id,
                        username: partner.username,
                        avatarUrl: partner.avatarUrl
                    },
                    lastMessage: msg
                });
            }
        }

        let results = Array.from(mapTinNhan.values());

        res.status(200).send(results);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

module.exports = router;
