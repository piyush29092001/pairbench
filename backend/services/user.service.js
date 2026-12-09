import userModel from '../models/user.model.js';

// =========================================================================
// User Services: Database business logic for User operations
// Link -> Called by: controllers/user.controller.js
// =========================================================================

// Function: Naya user database me register/create karta hai
// Link -> Called by: controllers/user.controller.js (createUserController)
// Flow -> Validates inputs -> Hashes password (user.model.js) -> Saves in MongoDB -> Returns user object
export const createUser = async ({
    email, password
}) => {
    if (!email || !password) {
        throw new Error('Email and password are required');
    }

    // Step 1: Password hash karo (userModel ke static method se)
    // Link -> models/user.model.js ka hashPassword method call hota hai
    const hashedPassword = await userModel.hashPassword(password);

    // Step 2: Hashed password ke saath naya user document create karo
    const user = await userModel.create({
        email,
        password: hashedPassword
    });

    return user;
};

// Function: Logged-in user ke alawa baaki sabhi users ki list deta hai
// Link -> Called by: controllers/user.controller.js (getAllUsersController)
// Flow -> MongoDB query -> Returns other users (collaborator modal me show karne ke liye)
export const getAllUsers = async ({ userId }) => {
    const users = await userModel.find({
        _id: { $ne: userId } // Current user ko list se exclude karta hai
    });
    return users;
};