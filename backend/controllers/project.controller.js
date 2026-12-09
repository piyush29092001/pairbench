import * as projectService from '../services/project.service.js';
import userModel from '../models/user.model.js';
import { validationResult } from 'express-validator';

const currentUserId = async (req) => {
    if (req.user._id) return req.user._id;
    const user = await userModel.findOne({ email: req.user.email }).select('_id');
    return user?._id?.toString();
};

const fail = (res, err, status = 400) => {
    console.log(err.message);
    res.status(status).json({ error: err.message });
};

const validate = (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        res.status(400).json({ error: errors.array()[ 0 ].msg });
        return false;
    }
    return true;
};

export const createProject = async (req, res) => {
    if (!validate(req, res)) return;
    try {
        const project = await projectService.createProject({ name: req.body.name, userId: await currentUserId(req) });
        res.status(201).json({ project });
    } catch (err) {
        fail(res, err);
    }
};

export const getAllProject = async (req, res) => {
    try {
        const projects = await projectService.getAllProjectByUserId({ userId: await currentUserId(req) });
        res.status(200).json({ projects });
    } catch (err) {
        fail(res, err);
    }
};

export const addUserToProject = async (req, res) => {
    if (!validate(req, res)) return;
    try {
        const { projectId, users } = req.body;
        const project = await projectService.addUsersToProject({ projectId, users, userId: await currentUserId(req) });
        res.status(200).json({ project });
    } catch (err) {
        fail(res, err);
    }
};

export const getProjectById = async (req, res) => {
    try {
        const project = await projectService.getProjectById({
            projectId: req.params.projectId,
            userId: await currentUserId(req),
        });
        if (!project) return res.status(404).json({ error: 'Project not found' });
        res.status(200).json({ project });
    } catch (err) {
        fail(res, err);
    }
};

export const updateFileTree = async (req, res) => {
    if (!validate(req, res)) return;
    try {
        const { projectId, fileTree } = req.body;
        const project = await projectService.updateFileTree({ projectId, fileTree, userId: await currentUserId(req) });
        if (!project) return res.status(404).json({ error: 'Project not found' });
        res.status(200).json({ ok: true });
    } catch (err) {
        fail(res, err);
    }
};
