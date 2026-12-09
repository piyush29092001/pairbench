import jwt from 'jsonwebtoken';
import userModel from '../models/user.model.js';
import * as userService from '../services/user.service.js';
import { validationResult } from 'express-validator';
import tokenStore from '../services/redis.service.js';

const firstError = (errors) => errors.array()[ 0 ]?.msg || 'Invalid input';

const publicUser = (user) => ({ _id: user._id, email: user.email });

export const createUserController = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ error: firstError(errors) });
    }

    try {
        const exists = await userModel.findOne({ email: req.body.email.toLowerCase() });
        if (exists) {
            return res.status(409).json({ error: 'An account with this email already exists.' });
        }

        const user = await userService.createUser(req.body);
        const token = user.generateJWT();
        res.status(201).json({ user: publicUser(user), token });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};

export const loginController = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ error: firstError(errors) });
    }

    try {
        const { email, password } = req.body;
        const user = await userModel.findOne({ email: email.toLowerCase() }).select('+password');

        if (!user || !(await user.isValidPassword(password))) {
            return res.status(401).json({ error: 'Email or password is incorrect.' });
        }

        const token = user.generateJWT();
        res.status(200).json({ user: publicUser(user), token });
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: 'Could not sign you in. Try again.' });
    }
};

export const profileController = async (req, res) => {
    const user = await userModel.findOne({ email: req.user.email });
    if (!user) {
        return res.status(401).json({ error: 'Account not found.' });
    }
    res.status(200).json({ user: publicUser(user) });
};

// Revoke the current token until it would have expired anyway.
export const logoutController = async (req, res) => {
    try {
        const decoded = jwt.decode(req.token);
        const secondsLeft = Math.max(1, (decoded?.exp ?? 0) - Math.floor(Date.now() / 1000));
        await tokenStore.revoke(req.token, secondsLeft);
        res.status(200).json({ message: 'Signed out' });
    } catch (err) {
        console.log(err);
        res.status(400).json({ error: err.message });
    }
};

export const getAllUsersController = async (req, res) => {
    try {
        const loggedInUser = await userModel.findOne({ email: req.user.email });
        const allUsers = await userService.getAllUsers({ userId: loggedInUser._id });
        return res.status(200).json({ users: allUsers.map(publicUser) });
    } catch (err) {
        console.log(err);
        res.status(400).json({ error: err.message });
    }
};
