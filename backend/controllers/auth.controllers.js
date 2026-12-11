import { isLogin } from "../services/auth.services.js";
import jwt from "jsonwebtoken";
import { delay } from "../utils/delay.js";


export const authLogin = async (req, res) => {
  try {

    if (!req.body?.email || !req.body?.password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const isValid = await isLogin(req.body);

    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

  

    const token = jwt.sign(
      { role: "admin" },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "1d" }
    );

    const isHttps = Boolean(
      req.secure || req.headers["x-forwarded-proto"] === "https"
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
    });
  } catch (error) {
    console.error("Auth Login Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


export const authVerify = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      message: "Authorized",
    });
  } catch (error) {
    console.error("Auth Verify Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// LOGOUT
export const authLogout = (req, res) => {
  try {
    const isHttps = Boolean(
      req.secure || req.headers["x-forwarded-proto"] === "https"
    );

    res.clearCookie("token", {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
    });

    return res.status(200).json({
      success: true,
      message: "Logout successful",
    });
  } catch (error) {
    console.error("Auth Logout Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};