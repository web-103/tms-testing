const aesjs = require("aes-js");
const dotenv = require("dotenv");
const path = require("path");

// Load .env file
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const decrypt = (text) => {
  try {
    const key = process.env.SECRET_KEY ? JSON.parse(process.env.SECRET_KEY) : [];
    const iv = process.env.SECRET_IV ? JSON.parse(process.env.SECRET_IV) : [];
    const encryptedBytes = aesjs.utils.hex.toBytes(text);
    const aesOfb = new aesjs.ModeOfOperation.ofb(key, iv);
    const decryptedBytes = aesOfb.decrypt(encryptedBytes);
    const decryptedText = aesjs.utils.utf8.fromBytes(decryptedBytes);

    return {
      status: 1,
      message: "",
      data: decryptedText,
    };
  } catch (error) {
    console.error("Decryption error:", error);
    return {
      status: 0,
      message: "Error while using the decryption function",
      data: "",
    };
  }
};

module.exports = { decrypt };
