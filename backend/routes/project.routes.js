import { Router } from 'express';
import { body } from 'express-validator';
import * as projectController from '../controllers/project.controller.js';
import * as authMiddleWare from '../middleware/auth.middleware.js';

// =========================================================================
// Project Routes (Base Path: /projects)
// Link -> Mounted in: app.js (app.use('/projects', projectRoutes))
// All routes are protected by authMiddleWare.authUser
// =========================================================================
const router = Router();

// Route: Create New Project
// Flow -> authUser -> Validation -> Link -> controllers/project.controller.js (createProject)
router.post('/create',
    authMiddleWare.authUser,
    body('name').isString().trim().isLength({ min: 2, max: 40 }).withMessage('Project name must be 2 to 40 characters'),
    projectController.createProject
);

// Route: Get All Projects for Logged-in User
// Flow -> authUser -> Link -> controllers/project.controller.js (getAllProject)
router.get('/all',
    authMiddleWare.authUser,
    projectController.getAllProject
);

// Route: Add Collaborators to Project
// Flow -> authUser -> Validation -> Link -> controllers/project.controller.js (addUserToProject)
router.put('/add-user',
    authMiddleWare.authUser,
    body('projectId').isString().withMessage('Project ID is required'),
    body('users').isArray({ min: 1 }).withMessage('Users must be an array of strings').bail()
        .custom((users) => users.every(user => typeof user === 'string')).withMessage('Each user must be a string'),
    projectController.addUserToProject
);

// Route: Get Single Project Details by ID (populates users & fileTree)
// Flow -> authUser -> Link -> controllers/project.controller.js (getProjectById)
router.get('/get-project/:projectId',
    authMiddleWare.authUser,
    projectController.getProjectById
);

// Route: Save/Update Project File Tree (called from code editor on frontend)
// Flow -> authUser -> Validation -> Link -> controllers/project.controller.js (updateFileTree)
router.put('/update-file-tree',
    authMiddleWare.authUser,
    body('projectId').isString().withMessage('Project ID is required'),
    body('fileTree').isObject().withMessage('File tree is required'),
    projectController.updateFileTree
);

export default router;