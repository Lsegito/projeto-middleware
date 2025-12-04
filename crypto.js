const crypto = require('crypto');

// Lê chave do .env (qualquer tamanho)
const rawKey = process.env.AES_KEY || "default_key";

// Converte para 32 bytes fixos com SHA-256 → AES-256
const key = crypto.createHash("sha256").update(rawKey).digest();

// AES-256-CBC usa IV de 16 bytes
const algorithm = "aes-256-cbc";

function encryptAES(text) {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(algorithm, key, iv);

    let encrypted = cipher.update(text, "utf8", "base64");
    encrypted += cipher.final("base64");

    return iv.toString("base64") + ":" + encrypted;
}

function decryptAES(payload) {
    try {
        const parts = payload.split(":");
        const iv = Buffer.from(parts[0], "base64");
        const encryptedText = parts[1];

        const decipher = crypto.createDecipheriv(algorithm, key, iv);

        let decrypted = decipher.update(encryptedText, "base64", "utf8");
        decrypted += decipher.final("utf8");

        return decrypted;
    } catch (err) {
        console.error("Erro ao descriptografar:", err.message);
        return null;
    }
}

module.exports = { encryptAES, decryptAES };