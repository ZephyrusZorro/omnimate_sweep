import {
  createUserService,
  getActiveUsersService,
  getRestoreBinService,
  softDeleteUserService,
  restoreUserService
} from "../services/user.service.js";

export const createUser = async (req, res, next) => {
  try {
    const user = await createUserService(req.body);

    res.status(201).json({
      success: true,
      message: "User created successfully",
      data: user
    });
  } catch (error) {
    next(error);
  }
};

export const getActiveUsers = async (req, res, next) => {
  try {
    const users = await getActiveUsersService();

    res.status(200).json({
      success: true,
      message: "Active users fetched successfully",
      count: users.length,
      data: users
    });
  } catch (error) {
    next(error);
  }
};

export const getRestoreBin = async (req, res, next) => {
  try {
    const users = await getRestoreBinService();

    res.status(200).json({
      success: true,
      message: "Restore bin fetched successfully",
      count: users.length,
      data: users
    });
  } catch (error) {
    next(error);
  }
};

export const softDeleteUser = async (req, res, next) => {
  try {
    const user = await softDeleteUserService(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "User moved to restore bin successfully",
      data: user
    });
  } catch (error) {
    next(error);
  }
};

export const restoreUser = async (req, res, next) => {
  try {
    const user = await restoreUserService(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "User restored successfully",
      data: user
    });
  } catch (error) {
    next(error);
  }
};