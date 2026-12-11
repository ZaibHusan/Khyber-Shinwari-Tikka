import jwt from "jsonwebtoken";

export const authenticateAdmin = (req, res, next) => {
    try {
        const token = req.cookies?.token;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            })
        }

        const decodedToken = jwt.verify(token, process.env.JWT_SECRET_KEY);

        if (decodedToken.role !== "admin") {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            })
        }

        req.admin = decodedToken;
        next();
    } catch {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
}