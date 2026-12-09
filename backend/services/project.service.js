import projectModel from '../models/project.model.js';
import mongoose from 'mongoose';

const assertId = (id, label) => {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        throw new Error(`Invalid ${label}`);
    }
};

export const createProject = async ({ name, userId }) => {
    if (!name?.trim()) throw new Error('Name is required');
    assertId(userId, 'userId');

    try {
        return await projectModel.create({ name: name.trim(), users: [ userId ] });
    } catch (error) {
        if (error.code === 11000) {
            throw new Error('A project with this name already exists');
        }
        throw error;
    }
};

export const getAllProjectByUserId = async ({ userId }) => {
    assertId(userId, 'userId');
    return projectModel.find({ users: userId }).select('-fileTree').sort({ updatedAt: -1 });
};

export const addUsersToProject = async ({ projectId, users, userId }) => {
    assertId(projectId, 'projectId');
    assertId(userId, 'userId');
    if (!Array.isArray(users) || users.some(u => !mongoose.Types.ObjectId.isValid(u))) {
        throw new Error('Invalid userId(s) in users array');
    }

    const project = await projectModel.findOne({ _id: projectId, users: userId });
    if (!project) throw new Error('You are not a member of this project');

    return projectModel.findByIdAndUpdate(
        projectId,
        { $addToSet: { users: { $each: users } } },
        { new: true }
    ).populate('users', 'email');
};

// Only returns the project when the requesting user is a member.
export const getProjectById = async ({ projectId, userId }) => {
    assertId(projectId, 'projectId');
    assertId(userId, 'userId');
    return projectModel.findOne({ _id: projectId, users: userId }).populate('users', 'email');
};

export const updateFileTree = async ({ projectId, fileTree, userId }) => {
    assertId(projectId, 'projectId');
    assertId(userId, 'userId');
    if (!fileTree) throw new Error('fileTree is required');

    return projectModel.findOneAndUpdate(
        { _id: projectId, users: userId },
        { fileTree },
        { new: true }
    );
};

export const isMember = async ({ projectId, userId }) => {
    if (!mongoose.Types.ObjectId.isValid(projectId) || !mongoose.Types.ObjectId.isValid(userId)) return null;
    return projectModel.findOne({ _id: projectId, users: userId }).select('_id name');
};
