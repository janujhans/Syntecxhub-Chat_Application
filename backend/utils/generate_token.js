import jwt from "jsonwebtoken";

const generate_tokens_and_cookies = (userId, res, options = {}) => {
  const refreshSecret = process.env.REFRESH_TOKEN_SECRET || process.env.JWT_SECRET;
  const tokenVersion = options.tokenVersion || 0;
  const sessionId = options.sessionId || "";

  const refreshToken = jwt.sign({ userId, tokenVersion, sessionId }, refreshSecret, {
    expiresIn: "7d",
  });

  const accessToken = jwt.sign({ userId, tokenVersion, sessionId }, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: "7d",
  });

  res.cookie("refreshToken", refreshToken, {
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV !== "development",
  });

  return { accessToken, refreshToken };
};

export default generate_tokens_and_cookies;
