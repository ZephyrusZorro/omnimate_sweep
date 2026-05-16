import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/user.model.js";
import { connectDB } from "../config/db.js";


dotenv.config();

connectDB()

const users = [];

for (let i = 1; i <= 200; i++) {
  users.push({
    name: `User ${i}`,
    address: `Address ${i}`,
    number: `9000000${i}`,
    isDeleted: false
  });
}

await User.insertMany(users);

console.log("200 users inserted successfully");
