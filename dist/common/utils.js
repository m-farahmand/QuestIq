"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.contentHash = contentHash;
exports.hasExamples = hasExamples;
exports.clarityScore = clarityScore;
exports.startOfDayUTC = startOfDayUTC;
exports.escapeMarkdownV2 = escapeMarkdownV2;
exports.truncate = truncate;
exports.sleep = sleep;
const crypto_1 = require("crypto");
function contentHash(title, tags) {
    return (0, crypto_1.createHash)('sha256')
        .update(`${title}:${tags.sort().join(',')}`)
        .digest('hex');
}
function hasExamples(text) {
    const patterns = [
        /\bfor example\b/i,
        /\be\.g\.\b/i,
        /\bi\.e\.\b/i,
        /\bsuch as\b/i,
        /example:/i,
        /"[^"]{10,}"/,
        /'[^']{10,}'/,
    ];
    return patterns.some((p) => p.test(text));
}
function clarityScore(text) {
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    if (sentences.length === 0)
        return 0;
    const avgLength = sentences.reduce((sum, s) => sum + s.trim().split(/\s+/).length, 0) /
        sentences.length;
    if (avgLength >= 8 && avgLength <= 25)
        return 10;
    if (avgLength >= 5 && avgLength <= 35)
        return 5;
    return 2;
}
function startOfDayUTC(date = new Date()) {
    const d = new Date(date);
    d.setUTCHours(0, 0, 0, 0);
    return d;
}
function escapeMarkdownV2(text) {
    return text.replace(/([_*\[\]()~`>#+\-=|{}.!\\])/g, '\\$1');
}
function truncate(text, maxLength) {
    if (text.length <= maxLength)
        return text;
    return text.slice(0, maxLength - 3) + '...';
}
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
//# sourceMappingURL=utils.js.map