/**
 * Secure CLI utility for provisioning an authorized CampusHire Admin account.
 *
 * Usage:
 *   node scripts/createAdmin.js --name "Placement Admin" --email admin@university.edu --password "StrongPassword123"
 * Or set ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD in the environment, or enter interactively.
 */
const readline = require("readline");
const mongoose = require("mongoose");
require("dotenv").config();

const User = require("../models/user");

const parseArgs = () => {
  const args = {};
  for (let i = 2; i < process.argv.length; i += 1) {
    const token = process.argv[i];
    if (token.startsWith("--") && process.argv[i + 1]) {
      args[token.slice(2)] = process.argv[i + 1];
      i += 1;
    }
  }
  return args;
};

const promptValue = (rl, label) =>
  new Promise((resolve) => rl.question(label, (answer) => resolve(answer.trim())));

(async () => {
  const args = parseArgs();
  let name = args.name || process.env.ADMIN_NAME || "";
  let email = args.email || process.env.ADMIN_EMAIL || "";
  let password = args.password || process.env.ADMIN_PASSWORD || "";

  if (!name || !email || !password) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    if (!name) name = await promptValue(rl, "Admin Full Name: ");
    if (!email) email = await promptValue(rl, "Admin Email: ");
    if (!password) password = await promptValue(rl, "Admin Password (min 8 chars): ");
    rl.close();
  }

  if (!name || !email || !password) {
    console.error("Error: Name, email, and password are all required.");
    process.exit(1);
  }

  if (password.length < 8) {
    console.error("Error: Password must be at least 8 characters long.");
    process.exit(1);
  }

  const normalizedEmail = email.toLowerCase().trim();

  try {
    await mongoose.connect(process.env.MONGO_URI);

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      if (existing.role === "admin") {
        console.log(`Admin account already exists for ${normalizedEmail}.`);
        process.exit(0);
      }
      console.error(
        `Error: ${normalizedEmail} is already registered with role "${existing.role}".`
      );
      process.exit(1);
    }

    const admin = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: "admin",
      headline: "University Placement Cell Administrator",
    });

    console.log(`Created admin account successfully: ${admin.email} (id: ${admin._id})`);
  } catch (error) {
    console.error("Failed to create admin account:", error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
})();
