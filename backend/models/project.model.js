import mongoose from 'mongoose';

// =========================================================================
// Project Schema: Collaborative project spaces aur unke fileTree ka structure
// Link -> Used in: services/project.service.js, controllers/project.controller.js, server.js
// =========================================================================
const projectSchema = new mongoose.Schema({
    // Project ka unique naam
    name: {
        type: String,
        lowercase: true,
        required: true,
        trim: true,
        unique: [ true, 'Project name must be unique' ],
    },

    // Collaborators list: Is project se jude sabhi users ki ObjectIds
    // Link -> models/user.model.js ko refer karta hai (populate karne par user details milti hain)
    users: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'user'
        }
    ],

    // Project ka code & file structure (JSON object)
    // Link -> WebContainer: Ye fileTree frontend (Project.jsx) me webContainer.mount(fileTree) me use hoti hai
    fileTree: {
        type: Object,
        default: {}
    },
}, { timestamps: true, minimize: false });

const Project = mongoose.model('project', projectSchema);

export default Project;