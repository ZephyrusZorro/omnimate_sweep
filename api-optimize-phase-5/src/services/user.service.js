import User from "../models/user.model.js";

export const createUserService = async (data) => {
  return await User.create(data);
};

export const getActiveUsersService = async () => {
  return await User.find({ isDeleted: false }).sort({ createdAt: -1 });
};

export const getRestoreBinService = async () => {
  return await User.find({ isDeleted: true }).sort({ deletedAt: -1 });
};

export const softDeleteUserService = async (id) => {
  return await User.findByIdAndUpdate(
    id,
    {
      isDeleted: true,
      deletedAt: new Date()
    },
    { new: true }
  );
};

export const restoreUserService = async (id) => {
  return await User.findByIdAndUpdate(
    id,
    {
      isDeleted: false,
      deletedAt: null
    },
    { new: true }
  )
};


export const scanUsersService = async (
  page = 1,
  limit = 200
) => {

  const skip = (page - 1) * limit;

  const users = await User.find({
    isDeleted: false
  })

    .select("name address number isDeleted createdAt")

    .sort({ createdAt: -1 })

    .skip(skip)

    .limit(limit)

    .lean();

  return users;

};